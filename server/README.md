# Fristående komponent för central platsökning

Status 8 december 2026: `nominatimService.ts` är en testbar tjänstekärna, **inte en startad HTTP-server eller en driftsatt Nominatim-proxy**. Den importeras inte av frontend. Ingen ny tjänst anropas av appen. Tester använder endast injicerad transport, kontrollerad klocka och simulerat gemensamt lager.

## Ansvar

- Samma normaliserade fråga använder gemensam cache. Attribution, licens och begränsningar följer svaret. Kopior lämnas ut till beställarna.
- Lyckade svar lagras 24 timmar, tomma/bortfiltrerade svar fem minuter. Lagret ska begränsas till 500 poster. Inga automatiska uppdateringar eller cachade fel.
- Samtidiga identiska frågor inom en instans delar arbete. Olika instanser återkontrollerar gemensam cache efter det globala låset och behöver då inget ytterligare upstream-anrop.
- Alla cachemissar går genom **samma exklusiva lås och kö för hela applikationen**. Kärnan väntar konservativt minst 1 100 ms efter föregående anrops avslut. Låset hålls under väntan, transport, validering och sparande. Högst 20 jobb får vänta globalt.
- Före transport sparas en konservativ reservation som omfattar timeout (standard tio sekunder) plus 1 100 ms. Ny instans/omstart får inte hoppa över reservationen. Vid normal avslutning sparas nästa tillåtna tid. Lagrings-/låsfel får aldrig ge oskyddad direktåtkomst.
- 429 med giltigt Retry-After sparar en gemensam spärr (sekunder eller HTTP-datum). Äldre köjobb avvisas genom en versionsmarkör även om tiden hinner gå ut. Utan giltig väntetid hittas ingen tid på, men gamla köjobb fortsätter inte automatiskt. Nya försök måste initieras manuellt. Cache kan läsas under spärren.
- En beställares avbrott påverkar inte andra beställare av samma arbete. Sista avbrottet avbokar väntande jobb/transport. Ett sent avbrutet transportsvar får inte fylla cache. Inga automatiska återförsök görs.

## Obligatoriskt före offentlig användning

1. Välj hosting. Implementera `NominatimStore` med varaktig policy/cache och ett exklusivt globalt FIFO-lås, global kögräns och avbokning. Alla instanser och miljöer som använder appens offentliga tjänst måste dela detta skydd. Ett vanligt processlokalt mutex, en browserräknare eller fristående serverless-minnen uppfyller inte kontraktet. Testets `SimulatedStore` är uttryckligen ingen driftadapter. Låsägarskap/fencing, kraschåterhämtning och klockhantering måste verifieras i vald miljö.
2. Implementera transportadaptern på servern med fast upstream-URL, tydlig identifierande User-Agent och begränsade svarsstorlekar. Sökningen ska använda dokumenterad GeoJSON med svenska resultat, `countrycodes=se`, `addressdetails=1`, `accept-language=sv`, `limit=10` och standarddeduplicering. Den ska respektera AbortSignal/timeout. Klienten får inte skicka godtycklig upstream-URL eller fria API-parametrar.
3. Lägg till en smal HTTP-endpoint, åtkomst-/belastningsskydd och säkert felkontrakt. CORS ersätter inte anropsbegränsning eller skydd mot missbruk. Håll hemligheter på servern. Byt källa genom central serverkonfiguration/adapter bakom oförändrat klientkontrakt; ingen Nominatim-URL ska hårdkodas i frontend.
4. Prova driftmiljöns verkliga globala lås och beständighet, inklusive samtidiga instanser och omstarter, innan offentlig anslutning. GitHub Pages kan fortsatt servera frontend men kan inte ensamt köra denna centraltjänst.
5. Koppla därefter den redan lokalt provade resultatlistan, platsvalet och Leaflet-punkterna till riktig sökning. Visa © OpenStreetMap contributors och länk till ODbL/källan. Platsval får inte ändra kommun, P4 eller blå polygon.

Inget av dessa driftssteg är genomfört. Den globala garantin i testerna är villkorad av att lagrets lås-/beständighetskontrakt uppfylls; en faktisk produktionsgaranti kan inte utlovas före vald och verifierad hosting.

## Återstående koppling till riktig sökning

Kodgranskning 8 december 2026, utan nya nätverks-/källundersökningar:

- **Redan lokalt klart:** platsmodell, Nominatim-svarsparser, tjänstekärna med simulerade beroenden, fristående platsval, resultatlista, Platsinformation och Leaflet-markörer. `providers/placePreview.ts` läser fyra fasta tidigare observerade OSM-poster. Den tar inte emot godtyckliga sökfrågor.
- **Extern beroendepunkt:** välj hosting som kan tillhandahålla tjänstens gemensamma lås/kö och varaktiga cache/policy. Den verkliga `NominatimStore`-adaptern finns ännu inte. Ett nytt konto/en driftsplattform skapas inte inom liständringen.
- **Serverkod som saknas:** riktig `NominatimTransport`, identifierande serveranrop med timeout/svarsgräns samt en begränsad HTTP-endpoint som anropar kärnan och ger säkra svar/fel. Det finns ännu ingen lyssnande server att koppla frontend till.
- **Klientkod som saknas:** HTTP-implementation av `PlaceSearchProvider` och koppling av ett uttryckligt sökformulär till den neutrala resultatmodellen, med laddning, tomt/fel, avbrott och skydd mot sena svar. Dagens ordinarie `state/placeSearch.ts`/`ui/placeSearch.ts` är fortfarande kart-api-flödet för kommunval; de blir inte konkreta OSM-platsval genom att bara byta URL. Kommunfiltret hör till det äldre kontraktet och kan inte förutsättas fungera likadant med Nominatim. Ingen direkt frontendåtkomst till publika Nominatim införs.
- **Kontroll före offentlig anslutning:** verklig hostinglagring/låsning, omstart, samtidiga användare, cache och 429 ska verifieras i vald miljö, därefter kopplas det befintliga UI:t. Provdata får inte beskrivas som fungerande produktionssökning eller som en fullständig ortförteckning.

## Tester

`npm.cmd test` kör även `tests/nominatim-service.test.mjs`. Testet skapar inte någon lyssnande server och gör inga nätverksanrop. `npm.cmd run build` typkontrollerar även `server/`, men Vite bygger enbart befintlig frontend eftersom den inte importerar serverkomponenten.

Kontroll 8 december 2026: 33/33 nya tjänstetester, totalt 345/345 runtime-tester, typkontrakt, TypeScript och produktionsbygge passerade. Detta är belägg för kärnans beteende med simulerade beroenden, inte för verklig hosting, nätverksåtkomst, distribuerad lagring eller kraschåterhämtning i produktion.

Källor: [Nominatims användningsregler](https://operations.osmfoundation.org/policies/nominatim/), [sökparametrar](https://nominatim.org/release-docs/latest/api/Search/), [resultatformat](https://nominatim.org/release-docs/latest/api/Output/), [OpenStreetMap/ODbL](https://www.openstreetmap.org/copyright). Publik tjänst: högst ett anrop per sekund totalt per applikation, ingen autocomplete eller massökning, tydlig identifikation/attribution och möjlighet att byta tjänst.
