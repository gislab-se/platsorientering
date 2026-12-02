# Arkitektur

Aktuell status: P1–P4 samt den avgränsade P5.1-platsökningen är sammanslagna och publicerade, senast genom PR #19 (`a0ee551`). P5.2:s ritning, popup och kommunreferens är sparade i lokal commit `e9c4ab3`. Redigering av befintliga hörn, borttagning, permanent Geoman-verktygsfält och områdeslegend finns därefter lokalt men är ännu inte committade. Flytta kant, Flytta område, Ångra/Gör om, fysisk mobil, fullständig tangentbordsritning/-redigering, fler administrativa områdestyper, befolkningsrutlager och rumslig analys återstår. Aktuell funktionsstatus finns i README och beslut dokumenteras i docs/DECISIONS.md. Daterade avsnitt nedan beskriver respektive delsteg.

## Grundval

P5.2, legend 2 december 2026: `areaLayers.ts` bevarar kommunnamn och presentationsrollen selected/reference tillsammans med kommunlagret och lämnar en kopierad `AreaLegendState` via `getLegendState()`. Namn och roll nollställs när lagret tas bort, men behålls vid uttrycklig borttagning av enbart ritad geometri. Detta är kartmetadata, inte ett nytt områdesval. `main.ts` monterar en Leaflet Control på topright och renderar efter varje lageruppdatering. `areaLegend.ts` bygger säkra DOM-textnoder och dekorativa linjer; den innehåller inga GIS-anrop eller statistikberäkningar. Leaflet-kontrollens klass bevaras vid omrendering. Tom legend får hidden och explicit display:none, så inget tomt kort visas.

Legendlayouten lyssnar på popupopen/popupclose och moveend/resize, och flyttar endast kortet om dess ruta kolliderar med popupen. Kortet placeras under popupen om det ryms, annars ovanför när det finns plats; normal placering återställs när popupen stängs. Popupens position, alternativ och innehåll muteras inte. Klick/scroll på legendkortet skickas inte till kartvalet. 210 runtime-tester och 127 lokala Edge-kontroller samt TypeScript/bygge passerade, inklusive alla legendtillstånd och tre små viewportstorlekar. Inga kontrakt för områdesval/geometri eller P4-logik ändras.

P5.2, permanent verktygsfält: `src/map/areaToolbar.ts` skapar fem anpassade Geoman-kontroller i ett vertikalt block på topleft, efter befintlig zoomkontroll. Alla inbyggda rit-/redigeringsblock är avstängda; egna kontroller använder `toggle: false` och avaktiverar inte andra kontroller på egen hand. `drawArea.ts` exponerar samma kommandon som panelens händelselyssnare samt en prenumeration på mode/busy/hasDrawnArea. Verktygsfältet har inget eget rit-/redigeringstillstånd och får aldrig ändra kommungeometri eller P4. `main.ts` monterar det efter områdeskontrollern. Geoman kan bygga om kontroll-DOM vid ordningsändring, så knapparnas element och tillgänglighet kopplas först efter slutlig ordning.

Kontrollern äger retur-fokus för sessionen. Toolbar använder en tabbpunkt och piltangenter/Home/End över aktiva kontroller; Enter/Space går genom samma kommandon. Namn, aria-disabled och aria-pressed synkas med panelen. Geomans publika toolbar-API används, utan privata kartlägesmetoder. Nya toolbar-tester använder DOM-/Geoman-dubblar utan runtime-import av Leaflet; två kompletterande kontrollertester verifierar delad session och fokus över panel/toolbar. 200 runtime- och 104 lokala Edge-kontroller passerade samt TypeScript/bygge. Bekräftad geometri, kommunreferens, borttagning och P4-moduler ändras inte i toolbarsteget.

P5.2, uttrycklig borttagning 30 november 2026: `drawArea.ts` aktiverar Ta bort bara för bekräftad ritad geometri när ingen laddning/rit-/redigeringssession pågår. En injicerad callback i `main.ts` anropar befintliga `areaSelection.clear()`. Under den synkrona publiceringen markeras just denna rensning med `keepMunicipalityReferenceOnClear`; flaggan återställs i `finally`. Statistikens befintliga prenumeration går till idle, medan presentationen visar Inget område valt och inga statistiksiffror eller ersättningsförklaring.

`areaLayers.update()` tar en valfri visningsoption `keepMunicipalityReference`. Endast idle från uttrycklig borttagning med ett befintligt ritat lager får undantaget: blått lager tas bort, vilket även stänger popupen och avregistrerar dess lyssnare, men ofylld kommunreferens behålls. Vanlig clear samt loading/empty/error fortsätter rensa alla lager. Kommunreferensen är aldrig ett aktivt val och startar inga statistik-/geometrianrop. 193 runtime-tester och 81 lokala Edge-kontroller samt TypeScript/bygge passerade, inklusive mus/touch/Enter/Space, ritning efter borttagning och borttagning utan kommunreferens.

P5.2, redigeringskopia 30 november 2026: `drawArea.ts` hanterar även en redigeringssession med gemensam spärr för kartval och de befintliga Klar/Avbryt/Esc-kontrollerna. `main.ts` tillhandahåller aktuell ritad geometri och en fabrik som skapar en separat Polygon-kopia med `pmIgnore: false`. Bara kopian får `pm.enable()`, utan globalt redigeringsläge. Befintliga hörn kan flyttas; mellanmarkörer, hörntillägg/-borttagning, snapping, rotation, klippning och helområdesdragning är avstängda. Varken original eller kommunreferens aktiveras för Geoman. Kopian kommer från `parseDrawnPolygon()` och muterar aldrig det bekräftade områdets koordinater.

Klar validerar åter kopian och använder befintlig `selectDrawnArea()` endast vid giltig geometri; först då ersätts aktivt blått lager och dess popup. Avbryt/Esc inaktiverar och tar bort bara kopian. Nytt kommunval under redigering avbryter kopian före ordinarie lagerrensning. Popupen stängs vid redigeringsstart och dess befintliga sessionsspärr gäller även redigering. P4-modulen ändras inte. 184 runtime-tester och 66 lokala Edge-kontroller samt TypeScript/bygge passerade. Knappnavigering med Tab/Enter/Esc är provad; flyttning av hörn enbart via tangentbord och fysisk mobil återstår.

P5.2, två kartlager 30 november 2026: `src/map/areaLayers.ts` hanterar en kommunreferens och ett aktivt ritat lager, med en lagerfabrik från `main.ts`. Modulen ändrar aldrig områdes- eller statistiktillstånd. Vid giltigt ritat val återanvänds befintligt kommunlager med samma geometri/attribution, `fill: false` och placering bakom det blå lagret. Bara tidigare ritat lager ersätts, vilket också stänger dess popup. Ny kommun eller ett icke-färdigt tillstånd rensar båda lagren enligt befintligt laddnings-/felbeteende; en ny kommun får normal grön fyllning. Avvisad geometri publicerar inget nytt val och påverkar därför inte lagren. Avbryt sköts fortsatt av utkastmodulen utan lageruppdatering. Ingen klippning, rumslig join eller koppling mellan kommunstatistik och ritad geometri införs. Åtta nya lagertester samt 50 lokala Edge-kontroller, inklusive Solna, passerade.

P5.2, områdespopup 30 november 2026: `main.ts` gör endast bekräftade ritade GeoJSON-polygoner interaktiva och skapar en Leaflet-popup med DOM-text och avgränsad CSS-klass. `src/map/drawnAreaPopup.ts` öppnar information vid polygonklick och stoppar just detta klicks vidarebefordran till kommunvalet. Under `blocksMapSelection()` öppnas ingen popup och klick passerar till kartan/Geoman, även inuti tidigare område och efter slutet utkast. `pm:drawstart` stänger popupen. När GeoJSON-gruppen tas bort vid områdesbyte tas popupen och dess händelselyssnare också bort. Esc stöds även utanför kartans eget fokus. Ingen popupåtgärd ändrar områdes- eller statistiktillståndet; ingen bindPopup-standardhanterare används eftersom den skulle öppna även under ritning. Fem nya Node-tester och 43 lokala Edge-kontroller verifierar flödet, inklusive emulerad touch och bekräftad ersättningspolygon. Fysisk mobil är inte verifierad.

P5.2, första ritflödet 30 november 2026: `src/map/drawArea.ts` äger en tillfällig ritsession och ett Geoman-utkast, aldrig det bekräftade områdesvalet. Rita område aktiverar bara Polygon, utan snapping, fortsatt ritning eller verktygsrad. Sessionen spärrar kommunval genom kartklick även efter automatisk slutning via första hörnet. Klar använder det publika `finishDraw()` om formen ännu inte är sluten, kräver att en faktisk `pm:create`-geometri finns och skickar den genom `parseDrawnPolygon()` innan `selectDrawnArea()`. Att förlita sig enbart på Geomans booleska returvärde är otillräckligt för degenererade former; detta har regressionstest.

`src/domain/drawnPolygon.ts` återanvänder befintlig CRS-/strukturvalidering och lägger till kontroll av en enkel Polygon utan hål: inga upprepade hörn, kollinearitet, självskärningar, självberöringar eller överlappande grannkanter. Orientering och segmentkontakt används, ingen geografisk area beräknas. GeoJSON kommer från Leaflets `toGeoJSON(false)`, med WGS84 och longitud–latitud som kontrakt; inga kart-api-geocode-koordinater används. Detta är en avgränsad polygonkontroll, inte generell topologisk validering av MultiPolygon eller geodetisk analys.

`main.ts` ansluter knapparna och ritsessionens spärr till befintligt kommunval. Under laddning av ett uttryckligt kommunval avbryts utkastet och ny ritning spärras. Ett godtaget eget område följer samma prenumeration som tidigare, vilket rensar P4 och spärrar sena SCB-svar. Det bekräftade området renderas en gång som GeoJSON utan Geoman-hanterare; utkastlagret tas bort. Kartvyn behålls vid ritbekräftelse, medan kommunval fortsätter använda befintlig gränscentrering. Områdesetikett och analysinformation skiljer eget område från kommun. Avbryt/Esc ändrar inget bekräftat tillstånd och lämnar fokus på Rita område.

162 runtime-tester, typkontrakt, TypeScript/bygge och 31 lokala Edge-kontroller passerade. Testerna i `tests/draw-area.test.mjs` använder syntetiska geometrier, kart-/knappdubblar och riktig statistikprenumeration utan DOM, Leaflet-runtime eller nätverk. Edge-skriptet provar riktiga Geoman-/kartklick och API:er; det hanterar CDP-kontextbyte under sidladdning men undertrycker inga appundantag. Ingen redigering, borttagning, fysisk mobil eller fullständig tangentbordsritning är införd/verifierad.

P5.2, browserverifiering 29 november 2026: det fristående `.local/p52-geoman-edge-check.mjs` inspekterar appens faktiska Leaflet-karta via Edge DevTools-protokollet, utan ändrad appkod eller extra testkarta. 13/13 kontroller passerade på localhost med riktiga API-anrop. De bekräftade Geoman-initiering/opt-in/inaktiva lägen, undantagna kommunpolygoner, kommunval med Enter och kartklick, P4-visning, bevarat val vid ändrad söktext, emulerad bredd 390 px och frånvaro av JavaScript-undantag. Skriptet är ignorerat av Git och inte del av `npm.cmd test` eller produktionsbygget. Ingen ritfunktion, fysisk mobil eller fullständig tangentbordsritning provades.

Första körningen av det fristående skriptet stannade vid ett HTTP 500-svar för Uppsalas kommungräns efter fyra godkända initieringskontroller. Efter direkta HTTP 200-svar för tre kommuner passerade samma oförändrade skript samtliga 13 kontroller den 29 november. Exakt orsak till det tidigare serversvaret är inte bekräftad; ingen ändring av Geoman, adapter eller test gjordes som felåtgärd. Den tidigare tidsgränsen i testet följde av det misslyckade kommunvalet och belägger inte ett för kort timeoutvärde. [API-underlag](docs/DATA_SOURCES.md#p52--kommungränser-och-http-500-uppföljning-29-november-2026).

P5.2, lokal Geoman-provintegration 25 november 2026: `createMap.ts` importerar `@geoman-io/leaflet-geoman-free` version `2.20.8` och tillhörande CSS. `L.PM.setOptIn(true)` anropas före kartans initiering, och bara kartan får `pmIgnore: false`. Befintliga kommuners GeoJSON-grupper och polygoner saknar detta uttryckliga medgivande och undantas därmed från Geomans lagerinitiering. Inga Geoman-kontroller, ritlägen eller händelsekopplingar till områdestillståndet aktiveras. Befintlig klickhantering, kommunval och P4-prenumeration lämnas orörda.

Paketet har MIT-licens, inbyggda TypeScript-definitioner och Leaflet-peerberoendet `^1.2.0`, vilket omfattar projektets `1.9.4`. npm låser den exakta direktversionen och dess beroenden i låsfilen. TypeScript/produktionsbygge och 140 automatiska runtime-tester passerade. Det ursprungliga dynamiska Edge-kommandot nekades före start. Den senare fristående browserverifieringen redovisas ovan; tester av tillståndslagret räknas inte som browserprov. Se [Geoman opt-in](https://geoman.io/docs/leaflet/getting-started/free-version#opt-in). Ritverktyg, geometritopologi, fysisk mobil och tangentbordsritning återstår till senare delsteg.

P5.2, lokalt tillståndsstöd 9 november 2026: `createAreaSelection()` har `selectDrawnArea(geometry, geometryCrs)` för att skapa/ersätta ett eget område och `clear()` för att rensa det aktiva valet och pågående anrop. Geometrin kopieras genom befintlig `parseWgs84AreaGeometry()` med krav på belagt EPSG:4326 och longitud–latitud. Ett valideringsfel returnerar `{ ok: false, message }` utan att publicera ett nytt tillstånd eller avbryta det tidigare valet. Detta är struktur-/CRS-kontroll, inte fullständig topologisk validering.

Ett godtaget eget område har `selection.kind = 'drawn'`, `geometrySource = null` och uttryckligen okänd officiell årgång. `drawn:active` betecknar appens enda aktiva egna område, inte en extern eller beständig platsidentitet. Redigering ersätter geometrin; rensning ger `idle` utan att återställa en tidigare kommun. Båda åtgärderna spärrar sena kommunuppslag/gränssvar. Den befintliga statistikprenumerationen rensar P4 och avbryter SCB-anrop för andra val än kommun; integrationstester provar även sena SCB-svar och återgång till kommunval. `main.ts` och rit-UI kopplas in först i nästa delsteg och är ännu inte anpassade för att presentera ritade områden.

Lokal modellkomplettering 8 november 2026: varje `PlaceMunicipalityGroup` har en `hits`-lista med alla fullständiga `GeocodeHit`-poster, även vid identiskt namn, kommun och övriga fält. Ingen deduplicering av poster eller härledning av ID görs. `places` är fortsatt en lista med unika visningsetiketter för befintligt UI; den ska inte användas som källa för individuella platsval. Gränssnitt, kommunstatistik och användning av koordinater ändras inte i detta steg.

Lokalt P5.1-tillägg 7 november 2026: `src/state/placeSearch.ts` äger sökladdning och API-resultat, med egen AbortController och requestId. `src/ui/placeSearch.ts` visar attribution, kommunfilter och grupper från den rena funktionen `groupPlacesByMunicipality()` i `src/domain/placeSearch.ts`. Kommunnamn matchas mot SCB-kodlistan. Endast uttryckligt kommunval skickar en kommunkod till P3:s `selectMunicipality()`; sökning ensam ändrar inte valt område eller statistik. P5.1 använder inga geocode-koordinater eller bbox och innebär ingen geometrisk matchning. Ett nytt kommunval rensar sökträffar och avbryter sökning via befintligt laddningstillstånd. Inga nya beroenden införs. Exakt platsval och övriga P5-områdestyper återstår.

P4:s levererade statistikkoppling: `main.ts` kopplar samma `areaSelection.subscribe()` till `createMunicipalityStatistics()` i `src/state/municipalityStatistics.ts`. Statistikmodulen äger endast statistikens `AbortController`, requestId och laddnings-/resultat-/feltillstånd; P3:s kommunval förblir oförändrat. Hämtning börjar efter bekräftat kommunval, och varje nytt områdestillstånd rensar föregående resultat. `src/ui/municipalityOverview.ts` renderar tillståndet med svenskt talformat, referenstider, SCB-källa och GIS-begränsningar. PR #17 ändrar presentationen och väljer en ensam sökträff direkt efter Sök kommun eller Enter; flera träffar kräver fortsatt val. Referenstider, licenser och noter finns i Källor och begränsningar, och gränssvarets attribution visas även i Leaflet. Datakällor och API-anrop är oförändrade. Detta är kodkopplad kommunstatistik, inte en verifierad geografisk join eller analys av visningspolygonen.

P3:s levererade kommunval: vänsterpanelen har områdesval och platser för dataval och analys. Kartklick använder kommunuppslaget och hämtar sedan endast vald kommun via `municipalityBoundary.ts`. GeoJSON valideras före rendering. Nya val avbryter tidigare anrop och ett löpnummer hindrar sena svar från att ändra valet. Namn, kod, attribution och geometri kommer från API:t. Dataval och rumslig analys är ännu planerade; gränsgeometrin används endast för visning.

En statisk webbklient byggs med TypeScript, Vite och Leaflet. Ingen server eller databas behövs innan ett verifierat behov finns. Valet bygger vidare på Gabrielas erfarenhet av Leaflet, HTML, CSS och JavaScript och lämpar sig för en första GitHub-publicering samt senare drift på gislab.se.

Välj aktuella stödda biblioteksversioner när projektgrunden skapas, ange Node-version och checka in package-lock.json. Rita-funktionen behöver ett Leaflet-kompatibelt verktyg; välj efter kontroll av underhåll, licens, mobilstöd och redigering. Biblioteket är ännu inte valt.

## Dataflöde

```mermaid
flowchart LR
    User[Kommun, region, sammansatt eller ritat område] --> State[Gemensamt apptillstånd]
    State --> Providers[Datakällornas adaptrar]
    Providers --> APIs[Verifierade API:er]
    APIs --> Validate[Validering och normalisering]
    Validate --> Analysis[Analys i avgränsat utsnitt]
    Analysis --> UI[Karta och resultat med källmetadata]
    State --> UI
```

Adaptrarna kapslar in leverantörernas svar och fel. UI och analys får interna, validerade datatyper. Byte av leverantör ska inte kräva ändringar i varje kartkomponent.

## Planerad struktur

Strukturen skapas successivt av Gabriela i P1–P7. Alla kataloger nedan finns inte ännu.

```text
src/
  main.ts                 start och komposition
  config/                 startvyns koordinater som konfigurationsdata
  map/                    kartlager, urval och ritverktyg
  ui/                     formulär, resultat, legend och status
  state/                  valt område, laddning och resultat
  providers/              kart-api, SCB och normalisering
  analysis/               rena beräkningar och rumsliga urval
  domain/                 gemensamma typer och validering
public/                    små tillåtna statiska resurser
scripts/                   reproducerbara data- och byggverktyg
tests/                     kontrakt, analys och användarflöden
docs/                      metoder, beslut och drift
```

## Interna kontrakt

P2 innehåller de fem typerna nedan samt runtime-validering och små lagligt delbara provsvar. Det nuvarande områdeskontraktet täcker kommun och ritat område; regioner och sammansatta områden kräver en senare, separat utvidgning.

| Objekt | Minsta information |
| --- | --- |
| AreaOfInterest | ID, namn, urvalstyp, geometri och geometriårgång |
| SourceMetadata | Leverantör, käll-URL, licens/attribution, referenstid, hämtningstid, CRS och geografisk täckning |
| MunicipalityStatistics | Kommunkod som text, folkmängd, landareal, täthet, enheter och saknatillstånd |
| PopulationGridCell | Stabilt rut-ID, hel rutgeometri, populationsvärde/saknatillstånd och källmetadata |
| AnalysisResult | Mått, värde, enhet, geografisk referens, metod, källmetadata, fullständighet och begränsningar |

Skilj mellan `loading`, `ready`, `empty` och `error`. Ett lyckat svar kan vara ofullständigt eller begränsat av ett API-tak. Det får inte visas som fullständig täckning.

## Koordinater och beräkningar

- Webbgeometrier: GeoJSON i WGS 84, EPSG:4326, med [longitud, latitud]. Leaflets egna koordinatpar följer bibliotekets kontrakt och måste konverteras uttryckligt vid gränsen.
- Källdata kan ha SWEREF 99 TM, EPSG:3006, eller andra CRS. Kontrollera metadata före omprojektion.
- Arealer: använd publicerad SCB-landareal för kommunstatistik. Geometrisk yta beräknas med dokumenterad geodetisk metod eller projektion avsedd för beräkningen; ytan är inte automatiskt landareal.
- Analysfunktioner ska kunna testas utan kartbibliotek eller nätverk.

## Nätverk och prestanda

Hämta ett begränsat utsnitt efter bekräftat områdesval. Avbryt inaktuella anrop, fördröj sökning under pågående skrivning och återanvänd identiska svar. Matcha varje svar mot det områdesval som startade anropet så att ett sent svar inte ersätter aktuell vy.

P2 ska verifiera CORS, paginering, maxstorlek, felkoder, geografiskt filter och villkor för cache. En godkänd dokumentationslänk är inte ett godkänt integrationstest. Nationella rådata får inte lastas in vid varje sidvisning.

Om datakällan inte kan användas direkt från webbläsaren väljs antingen en annan tillåten källa, ett tillåtet förberett utdrag eller en liten serveradapter. Hemliga nycklar kräver serveradapter. Det beslutet tas före implementation av beroende funktioner.

## Publicering och kvalitet

Vite ska stödja en underkatalog med korrekt bas-URL. En GitHub Actions-körning efter push till privata `gislab-se/platsorientering` på `main` ska bygga med bas-URL `/platsorientering/` och överföra endast den kontrollerade `dist/`-artefakten till det publika repot `yakimovskagabriela-ctrl/platsorientering`. Åtkomst sker med en separat, minimalt behörig Actions-hemlighet; privat källkod och P2-arbetsfiler ska inte kopieras. Den verkliga Pages-URL:en ska verifieras efter första publiceringen. Slutversionens resurser och dataanrop ska även fungera under den bekräftade sökvägen på gislab.se. Startversionen behöver ingen klientrouter eller SPA-omskrivning.

Gabriela inför typkontroll, enhetstester för analys och integrationstester med sparade provsvar. Ett webbläsartest ska täcka platsval → resultat → rita → sammanställning. Live-API-kontroll hålls separat så att kvoter och externa driftfel inte gör vanliga tester instabila.
