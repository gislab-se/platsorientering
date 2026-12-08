import { municipalityDirectory } from '../data/municipalities.ts';
import type { AreaOfInterest, Known, MunicipalityCode, SourceCrs, SourceMetadata, Wgs84AreaGeometry } from './contracts';
import { parseAreaOfInterest, parseKnown, parseSourceMetadata, parseWgs84AreaGeometry, ValidationError } from './validation.ts';

export interface SourcedIdentifier {
  value: string;
  sourceUrl: string;
}

// Län är geografisk administrativ enhet. Inget organisations-ID används som läns-ID.
export interface CountyArea {
  kind: 'county';
  name: string;
  identifier: Known<SourcedIdentifier>;
  geometry: Wgs84AreaGeometry | null;
  geometryVintage: Known<string>;
  geometrySource: SourceMetadata | null;
}

// En regional organisation är INTE ett geografiskt områdesval i detta kontrakt.
export interface RegionalOrganizationReference {
  kind: 'regional-organization';
  name: string;
  identifier: Known<SourcedIdentifier>;
}

export type MunicipalityMember = AreaOfInterest & {
  selection: { kind: 'municipality'; municipalityCode: MunicipalityCode };
};

export interface MunicipalitySetArea {
  kind: 'municipality-set';
  // Internt medlemskaps-ID, inte officiellt områdes-ID eller geometriårgång.
  id: string;
  members: readonly MunicipalityMember[];
}

export type AdministrativeArea = CountyArea | MunicipalitySetArea;
export type AdministrativeMetadataStatus =
  | { status: 'blocked'; reasons: readonly string[] }
  | { status: 'metadata-complete' };

function object(value: unknown, path: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new ValidationError(path, 'förväntade ett objekt');
  }
  return value as Record<string, unknown>;
}

function text(value: unknown, path: string): string {
  if (typeof value !== 'string' || !value.trim()) throw new ValidationError(path, 'förväntade en icke-tom sträng');
  return value;
}

function sourceUrl(value: unknown, path: string): string {
  const result = text(value, path);
  try {
    const url = new URL(result);
    if (url.protocol !== 'https:' || url.username || url.password) throw new Error();
  } catch {
    throw new ValidationError(path, 'förväntade en HTTPS-källadress utan inloggningsuppgifter');
  }
  return result;
}

function identifier(value: unknown, path: string): Known<SourcedIdentifier> {
  const result = parseKnown(value, (value, path) => {
    const item = object(value, path);
    return { value: text(item.value, `${path}.value`), sourceUrl: sourceUrl(item.sourceUrl, `${path}.sourceUrl`) };
  }, path);
  if (result.status === 'unknown') text(result.reason, `${path}.reason`);
  return result;
}

function vintage(value: unknown, path: string): Known<string> {
  // known är deklarerad källmetadata, inte något som härleds från hämtningstid/filnamn.
  const result = parseKnown(value, text, path);
  if (result.status === 'unknown') text(result.reason, `${path}.reason`);
  return result;
}

export function parseRegionalOrganization(value: unknown): RegionalOrganizationReference {
  const item = object(value, 'organization');
  if (item.kind !== 'regional-organization' || Object.hasOwn(item, 'geometry')) {
    throw new ValidationError('organization', 'kräver regional-organization utan områdesgeometri; en organisation är inte ett län');
  }
  return { kind: 'regional-organization', name: text(item.name, 'organization.name'),
    identifier: identifier(item.identifier, 'organization.identifier') };
}

// Parsern bevarar ofullständiga utkast; metadataStatus skiljer dem från komplett underlag.
// Geometrins CRS måste beläggas av anroparen. Ingen omprojektion eller dissolve utförs.
export function parseAdministrativeArea(value: unknown, geometryCrs: SourceCrs): AdministrativeArea {
  const item = object(value, 'administrativeArea');
  if (Object.hasOwn(item, 'statistics')) {
    throw new ValidationError('administrativeArea.statistics', 'kommunstatistik får inte användas som områdesstatistik');
  }
  if (item.kind === 'county') {
    return {
      kind: 'county', name: text(item.name, 'county.name'),
      identifier: identifier(item.identifier, 'county.identifier'),
      geometry: item.geometry === null ? null : parseWgs84AreaGeometry(item.geometry, geometryCrs, 'county.geometry'),
      geometryVintage: vintage(item.geometryVintage, 'county.geometryVintage'),
      geometrySource: item.geometrySource === null ? null : parseSourceMetadata(item.geometrySource, 'county.geometrySource'),
    };
  }
  if (item.kind !== 'municipality-set') {
    throw new ValidationError('administrativeArea.kind', 'förväntade county (geografiskt län) eller municipality-set, inte regional organisation');
  }
  if (Object.hasOwn(item, 'geometry')) {
    throw new ValidationError('administrativeArea.geometry', 'sammansatta områden behåller medlemsgeometrier, inte en sammanslagen geometri');
  }
  if (!Array.isArray(item.members) || item.members.length < 2) {
    throw new ValidationError('administrativeArea.members', 'minst två olika kommuner krävs');
  }
  const seen = new Set<string>();
  const members = Array.from(item.members, (value, index): MunicipalityMember => {
    const path = `administrativeArea.members[${index}]`;
    const member = parseAreaOfInterest(value, geometryCrs, path);
    if (member.selection.kind !== 'municipality') throw new ValidationError(path, 'medlemmen måste vara en kommun');
    const code = member.selection.municipalityCode;
    const entry = municipalityDirectory.find(entry => entry.code === code);
    if (!entry) throw new ValidationError(path, 'kommunkoden saknas i projektets verifierade SCB-kodlista');
    if (member.name !== entry.name) throw new ValidationError(path, 'kommunnamnet stämmer inte med projektets kodlista');
    if (seen.has(code)) throw new ValidationError(path, 'samma kommun får inte ingå mer än en gång');
    seen.add(code);
    member.geometryVintage = vintage(member.geometryVintage, `${path}.geometryVintage`);
    return member as MunicipalityMember;
  });
  members.sort((a, b) => a.selection.municipalityCode.localeCompare(b.selection.municipalityCode));
  return { kind: 'municipality-set', id: `municipality-set:${[...seen].sort().join('+')}`, members };
}

// Ingen karta ansluts av denna bedömning. Komplett deklarerad metadata är inte en ny
// oberoende verifiering av källan, geometrins topologi eller en organisations geografi.
export function administrativeMetadataStatus(area: AdministrativeArea): AdministrativeMetadataStatus {
  const reasons: string[] = [];
  const boundary = (name: string, geometry: Wgs84AreaGeometry | null, year: Known<string>, source: SourceMetadata | null) => {
    if (!geometry) reasons.push(`${name}: gränsgeometri saknas.`);
    if (year.status !== 'known') reasons.push(`${name}: geometriårgång är inte bekräftad.`);
    if (!source || !source.provider.trim() || !source.dataset.trim()) reasons.push(`${name}: gränskälla saknas.`);
    if (source) {
      try { sourceUrl(source.sourceUrl, 'source.sourceUrl'); }
      catch { reasons.push(`${name}: källadress saknas eller är ogiltig.`); }
      if (source.sourceCrs.status !== 'known') reasons.push(`${name}: källans CRS är inte bekräftat.`);
    }
  };
  if (area.kind === 'county') {
    if (area.identifier.status !== 'known') reasons.push(`${area.name}: länets källidentifierare är inte bekräftad.`);
    boundary(area.name, area.geometry, area.geometryVintage, area.geometrySource);
  } else {
    const years = new Set<string>(), sources = new Set<string>();
    for (const member of area.members) {
      boundary(`${member.name} (${member.selection.municipalityCode})`, member.geometry, member.geometryVintage, member.geometrySource);
      if (member.geometryVintage.status === 'known') years.add(member.geometryVintage.value);
      if (member.geometrySource) sources.add(JSON.stringify([member.geometrySource.provider, member.geometrySource.dataset]));
    }
    if (years.size > 1) reasons.push('Medlemsgeometrierna har olika årgångar; gemensam indelning är inte bekräftad.');
    if (sources.size > 1) reasons.push('Medlemsgeometrierna har olika källprodukter; kompatibilitet är inte bekräftad.');
  }
  return reasons.length ? { status: 'blocked', reasons } : { status: 'metadata-complete' };
}
