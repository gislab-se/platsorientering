import type { Completeness } from './contracts';

declare const placePointBrand: unique symbol;

// Webbpunkt i OGC:CRS84 (WGS84, longitud–latitud). Märkningen transformerar inget.
export type Wgs84PlacePoint = {
  readonly type: 'Point';
  readonly coordinates: readonly [longitude: number, latitude: number];
  readonly [placePointBrand]: true;
};

// Källreferensen identifierar ett källobjekt, inte en garanterat beständig fysisk plats.
export interface Place {
  readonly name: string;
  readonly type: string;
  readonly context: string;
  readonly municipality: string | null;
  readonly county: string | null;
  readonly position: Wgs84PlacePoint;
  readonly source: {
    readonly provider: string;
    readonly objectId: string;
    readonly url: string;
  };
}

export interface PlaceResults {
  readonly places: readonly Place[];
  readonly attribution: readonly string[];
  readonly licenseUrl: string;
  readonly completeness: Completeness;
}

// Ingen Leaflet-, kommunvals- eller statistikberoende koppling. Anrop implementeras senare.
export interface PlaceSearchProvider {
  search(input: { query: string }, signal: AbortSignal): Promise<PlaceResults>;
}
