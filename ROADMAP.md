# Arbetsplan

**Aktuell P5-status inför granskning, 9 december 2026:** P5.2 är färdigt inom den överenskomna omfattningen. P5.1 har en lokal DEV-prototyp men ingen produktionssökning. Län och sammansatta kommunområden är endast modeller utan verkligt kartval; verifierade källor, identifierare och geometriårgångar saknas fortfarande. Fysisk mobilprovning och fullständig tangentbordskontroll av geometrin återstår. **Hela P5 är inte avslutat.**

P5.2 är committat i `e9c4ab3`, `3f2b204` och `97374f7`, P5.1 i `9bd6ca5` och administrativa modeller i `239976c`, på `feat/5-2-ritat-omrade-state`. Granskningen gäller feature-grenen; dessa tillägg är ännu inte mergade till `main` eller publicerade som ny appversion. GitHub CI kontrollerar installation/produktionsbygge inklusive TypeScript, inte hela runtime-testsviten. Se [README:s aktuella status](README.md#status) för avgränsning och lokala testresultat.

## Historik – daterade delstatusar

Tidigare daterade uppgifter i detta dokument, inklusive ”inte committat”, gäller respektive historiskt delsteg. De ersätts som aktuell status av sammanfattningen ovan; P5:s klartkriterier ändras inte.

**Aktuellt P5.2, oberoende kommun/eget område 5 december 2026:** lyckat kommunbyte ändrar bara grön gräns och kommunens P4. Samma blå polygon ligger kvar; kommunval ändrar varken polygonhistorik eller Redo-gren. Ångra/Gör om och borttagning påverkar enbart blått. Väntan/fel/429 bevarar tidigare bekräftade områden och P4. Kommunöversikt anger kommunen och legenden visar båda synliga lagren. 279/279 runtime-tester, typkontrakt, TypeScript/bygge samt 35/35 simulerade Edge-klientkontroller och 37/37 API-fria GIS-kontroller passerade. Ingen live-API-/produktionskontroll, nya bibliotek eller Git-publiceringsåtgärder. Äldre regler nedan om borttagning vid kommunbyte/P4-rensning är ersatta. Fysisk mobil och övriga P5-krav återstår.

**Aktuellt P5.2, gränsklient 4 december 2026:** minnescache, delade anrop per kod, konsumentsäker abort, bevarad hämtningstid och gränsbegränsad 429/Retry-After utan automatisk retry finns lokalt. Blått bekräftat område bevaras även vid väntande/misslyckat kommunval; endast framgång ersätter det. 282/282 runtime-tester, typkontrakt, TypeScript/bygge och 55/55 lokala Edge-kontroller (18 simulerad gränsklient + 37 API-fritt GIS) passerade utan live-API-anrop. Vertikal toolbar, geometri, popup, legend och P4-logik bevaras. Verklig API-kvot/återhämtning och CORS-exponering av Retry-After är inte verifierade. Ingen commit, push, PR, merge eller publicering. Övriga P5-krav och fysisk mobil återstår. Tidigare datumstycken är historiska delstatusar.

**Aktuellt P5.2-UI 2 december 2026:** alltid vertikal toolbar under zoom med åtta 18 px-ikoner/44×44 px-träffytor och intern skrollning vid platsbrist. All automatisk horisontell växling är borttagen; inga panelknappar återinförs. Den gamla statistiktexten ”i steg 1” är rättad. 240/240 runtime-tester, typkontrakt, TypeScript/bygge och 37/37 API-fria lokala Edge-kontroller passerade på desktop och mobilbredder inklusive 320×640, utan kart-api-/SCB-anropsförsök eller JavaScript-undantag. Geometri, Ångra/Gör om, P4-logik, popup och legend är bevarade. Ingen commit, push, PR, merge eller publicering. HTTP 429-hantering är ett separat steg; fysisk mobil och övriga Issue #5-krav återstår. Äldre, delvis ersatta statusar följer nedan.

**Senaste P5.2-UI, automatisk orientering 2 december 2026:** toolbaren behåller vertikalt läge när höjden räcker och växlar annars till en eller två horisontella rader ovanför attributionen. 44×44 px-träffytor och samtliga GIS-funktioner bevaras. 240/240 runtime-tester, typkontrakt, TypeScript/bygge och 177/177 lokala Edge-kontroller passerade, inklusive tre små skärmstorlekar och återgång till vertikalt desktopläge. Ändringarna är lokala utan commit/publicering. Övriga kvarstående P5-krav är oförändrade. Tidigare delstatusar följer.

**Senaste P5.2-UI, 2 december 2026:** kompakt vertikal toolbar under zoom med åtta 18 px-ikoner och bibehållna 44×44 px-träffytor; alla syns utan skrollning när utrymmet räcker. Dubblerade panelknappar är borttagna och Rita eget område visar bara kort instruktion/status under rubriken. GIS-funktioner och Ångra/Gör om är bevarade. 238/238 runtime-tester, typkontrakt, TypeScript/bygge och 175/175 lokala Edge-kontroller passerade på desktop och tre små viewportstorlekar. Tidigare lokala ändringar inklusive index-textkorrigeringen är bevarade. Ingen commit eller publicering. Flytta kant, fysisk mobil, fullständig tangentbordsgeometri och övriga Issue #5-krav återstår. Äldre daterade statusar följer nedan.

**Aktuellt – Ångra/Gör om lokalt 2 december 2026:** historik för bekräftad ritning, hörnredigering, flytt och borttagning, inklusive utan polygon, är införd lokalt i samma åttaknapps-toolbar. Avbryt/Esc/ogiltig eller oförändrad Klar ändrar inte historiken; ny faktisk ändring rensar redo. Befintligt kommunbyte tar bort blått vid loading, men geometrin och möjligheten att återställa den bevaras i historiken även vid fel. Historiken återställer inga kommunval eller P4-data och lever bara under sidans livstid. Intern skrollning behåller 44×44 px-knappar och tar hänsyn till attribution. 237/237 runtime-tester, typkontrakt, TypeScript/bygge och 172/172 lokala Edge-kontroller passerade, inklusive historik, kommunbyte, knapptangentbord, tre små skärmstorlekar och faktisk toolbar-skrollning med mushjul/emulerad touch vid 320×640. Inga nya bibliotek eller ändringar i index.html. Flytta kant, fysisk mobil, fullständig tangentbordsgeometri och övriga Issue #5-krav återstår. Senaste lokala commit är fortfarande `3f2b204`; ingen commit, push, PR, merge eller publicering görs i detta steg. Följande stycken är tidigare delstatusar.

**Aktuellt – Flytta område 2 december 2026:** efter Gabrielas godkännande är tidigare redigering, borttagning, toolbar och legend sparade i lokal commit `3f2b204` (16 filer) på `feat/5-2-ritat-omrade-state`. Den äldre textändringen i `index.html` ligger fortsatt utanför commit. Därefter finns Flytta område lokalt i samma toolbar och samma session som övriga verktyg. Endast kopian kan dras; giltig Klar ersätter blått aktivt område, Avbryt/Esc behåller tidigare plats, grön referens och P4-separation bevaras. 221/221 runtime-tester, typkontrakt, TypeScript/bygge och 145/145 lokala Edge-kontroller passerade. Sex 44×44 px-knappar ryms med 360 px minsta karthöjd på testade små skärmar. Flyttsteget är ej committat. Flytta kant, Ångra/Gör om, fysisk mobil, fullständig tangentbordsgeometri och övriga Issue #5-krav återstår; hela P5 är inte klart. Inga nya bibliotek, push, PR, merge eller publicering. Följande daterade stycken är historiska delstatusar.

**Aktuellt – områdeslegend 2 december 2026:** P5.2:s ritning/popup/kommunreferens är sparad i lokal commit `e9c4ab3` på `feat/5-2-ritat-omrade-state`; den äldre textkorrigeringen i `index.html` ligger kvar lokalt utanför committen. Därefter finns lokalt redigering via kopia, borttagning med bevarad ofylld kommunreferens, permanent vertikalt Geoman-verktygsfält och kompakt legend uppe till höger. Legend visar vald kommun/referens och Eget område enbart för synliga bekräftade lager. Polygon, Flytta hörn, Klar, Avbryt och Ta bort område delar kontrollfunktioner med panelen och bevarar P4-separationen. 210/210 runtime-tester, typkontrakt, TypeScript/bygge och 127/127 lokala Edge-kontroller passerade, inklusive alla legendtillstånd, popup, mus/touch, knapptangentbord och 320×640/390×844/667×375. Dessa nya steg är ännu inte committade. Flytta kant, Flytta område och Ångra/Gör om planeras som utbyggnad av samma toolbar. Fysisk mobil, fullständig tangentbordsritning/-redigering och övriga Issue #5-krav återstår. Ingen push eller publicering ingår. Area/perimeter är uppskjutet och GeographicLib är inte installerat. Daterade statusar nedan beskriver tidigare delsteg.

**Aktuellt 9 november 2026:** P5.1 är sammanslaget och publicerat genom PR #19 (`a0ee551`). P5.2:s första delsteg för områdestillstånd och testad avskiljning från kommunstatistik finns lokalt på `feat/5-2-ritat-omrade-state`. Rit-UI återstår och Issue #5 är fortfarande öppet. Förslaget om filtrering av platstyper avvaktar Gabrielas avstämning med Henrik; sökbeteendet ändras inte här.

**Historiskt, P5 påbörjat lokalt 7 november 2026:** P5.1 beskrivs nedan. P4:s avslutsdokumentation är mergad genom PR #18 (`8a0daf5`) och Issue #4 är stängt. Följande daterade status föregick avslutet och starten av P5.1.

Alla produktionsuppgifter ägs av Gabriela. Henrik ger kravstöd och återkoppling. Arbetet ska ge både lärande och en användbar geografisk tittfunktion. Rubrikerna P1–P9 används även för GitHub-issues; aktuell detaljstatus följs där.

**Aktuellt, verifierat 7 november 2026:** P1–P4 är sammanslagna till `main`. P4 levererades genom [PR #16](https://github.com/gislab-se/platsorientering/pull/16), commit `50fe0e3`. De efterföljande UI-förbättringarna levererades separat genom [PR #17](https://github.com/gislab-se/platsorientering/pull/17), commit `d7e63eb`. Båda har lyckade projektkontroller och automatiska publiceringar. Nuvarande GitHub Pages-version innehåller båda; se [DEPLOYMENT](docs/DEPLOYMENT.md#verifierad-publicering-av-p4-och-pr-17-7-november-2026). Issue #4 var öppet vid kontrollen och stängs inte genom denna dokumentationsuppdatering. P5 är inte påbörjat. Äldre daterade statusar nedan beskriver dåvarande läge; gränsårgång och lookup-CRS förblir obekräftade.

**Historisk status 2 november 2026:** P1 är sammanslaget genom PR #10. P2:s slutkontroller är godkända: 65/65 tester, typkontrakt, TypeScript och produktionsbygge. Kompletteringarna är pushade till `feat/2-slutfor-datakallor` och ingår i PR #14; merge inväntar Gabrielas godkännande. Delar av P3 (klick/kodval och polygonvisning) ingår redan i PR #12 på `main` och den tidigare publicerade kartan; P3 är inte avslutat. P4–P8 är kommande arbete och P9 en senare utredning. Aktuell funktionsstatus finns i README.

Första funktionsmålet P1–P4, en kommunöversikt med befolkning, är levererat på GitHub Pages via `yakimovskagabriela-ctrl`. Regioner och sammansatta områden införs därefter i avgränsade steg. Slutpublicering på gislab.se ingår i P8.

## P1 – Skapa och förstå en körbar projektgrund

Status: **implementerad och sammanslagen till `main` genom PR #10**. De daterade manuella kontrollerna finns i P1-guiden. Gabrielas fortsatta genomgång av hur delarna hänger ihop och test på fysisk mobil är lärande-/kvalitetsuppföljning och ändrar inte Git-historiken.

Ansvarig: Gabriela. Beroenden: inga.

Skapa TypeScript/Vite/Leaflet-grunden och dokumentera lokal installation. Välj och lås aktuella stödda versioner. Skapa bara den struktur som behövs för första delmålet.

Klart när:

- En ny klon kan installeras och startas med dokumenterade kommandon.
- En karta visas och anpassas till skärmstorleken.
- Typkontroll och produktionsbygge passerar.
- Node-version och låsfil finns; Gabriela kan förklara hur HTML, TypeScript, CSS och kartbibliotek hänger ihop.
- CI kör typkontroll och bygge vid pull requests.

## P2 – Verifiera datakällor och skriv datakontrakt

### Avslutsbedömning 2 november 2026

**Slutkontroller godkända och godkänd push genomförd; PR #14 inväntar merge-godkännande.** `npm.cmd test` gav 65/65 godkända runtime-tester samt godkända typkontrakt. `npm.cmd run build` passerade med TypeScript-kontroll och produktionsbygge. Arbetskopian var ren efter kontrollerna och GitHub-grenens commit verifierades mot lokal HEAD efter push. Följande bedömning gäller godkänt, avgränsat källval och befintliga P2-kontrakt, inte färdig SCB-integration. Den ersätter de historiska statusformuleringarna nedan utan att göra obekräftad metadata till fakta.

| Ursprungligt P2-kriterium | Bedömning och belägg | Kvarstående avgränsning |
| --- | --- | --- |
| Källregister och metadata | Uppfyllt inom dokumenterad avgränsning: endpoints, urval, referensdagar, CRS-underlag, licenser och kontroller finns i DATA_SOURCES. | Lookup/geocode-CRS, gränsårgång och vissa WFS-gränser är uttryckligen okända; ingen geografisk kompatibilitet utlovas. |
| Lokala browserprov och åtkomstgränser | Uppfyllt med begränsningar: TAB628 har nytt Edge-prov 1 november; WFS ett äldre redovisat localhost-browserprov och Node-paginering 28 oktober. | WFS-browserprovets exakta datum/original-URL saknas. Produktionsåtkomst, full kapacitet och alla felvägar är inte verifierade. |
| Provsvar, interna typer, tomt/fel/begränsat | Uppfyllt för P2: fem kontrakt, runtime-validering, fyra syntetiska och tre verkliga SCB-fixturer samt senast 65 godkända runtime-tester. | Färdiga SCB-adaptrar och rumslig analys hör till senare implementation, inte nya P2-krav. |
| Återpublicering separat bedömd | Uppfyllt för aktuell användning: SCB:s CC0 och kart-api:s visnings-/distributionsvillkor är åtskilda. | Inga verkliga kart-api-fixturer får införas utan klarlagd rätt för sådan lagring/publicering. |
| Käll-/serverbeslut dokumenterat | Uppfyllt inom godkänd omfattning: kart-api och direkt TAB628; SCB WFS valt med direktåtkomst som inledande riktning. Se DECISIONS. | Omprövning vid belagda hinder; WFS är inte verifierad produktionsfunktionalitet. |

**Överlämning till P3–P6:** leverantörsbesked behövs före beroende användning av obekräftat koordinatsystem eller geografisk årgångsmatchning. Cache-/kvot-/timeoutstrategi, WFS-browser-/produktionsåtkomst, ID-stabilitet, nullable-värden, XML-fel och korrekt EPSG:3006 → WGS84-transformation ska hanteras inför respektive implementation. Hela gränsrutor får inte bli exakt befolkning för ett ritat område. Ingen sådan implementation eller dispens från GIS-reglerna godkänns genom P2-avslutet.

**Kvar för avslut:** granska PR #14 och invänta Gabrielas uttryckliga merge-godkännande. Sluttester och push är redan genomförda; lyckade tester och live-/browserprov upprepas inte för denna statusrättelse. Ingen merge, publicering, ändring av GitHub-issue eller backup genomförs av statusrättelsen.

### Historisk status 28 oktober 2026

Status 28 oktober 2026: **delvis uppfyllt, inte avslutat**. De fem klartkriterierna nedan motsvarar Issue #2 enligt kravtexten från Gabriela. Fem interna kontrakt, runtime-validering, fyra syntetiska och tre verkliga SCB-fixturer finns. Senaste typkontrakt, 63 runtime-tester och typkontroll passerade. kart-api-adaptrarna har liveprovats; SCB WFS-paginering har återtestats med 17 unika objekt samt tom-/felprov. Källor och rättighetsbedömning finns i [DATA_SOURCES](docs/DATA_SOURCES.md).

Direkt kart-api-åtkomst utan nyckel/server är beslutad i samråd med Henrik. Åtkomst för SCB och kommungränser är fortsatt ett förslag, se [DECISIONS](docs/DECISIONS.md). Kvar för P2-bedömningen är att fastställa dessa käll-/åtkomstval och hantera öppna metadatafrågor, särskilt kart-api:s CRS/referenstid och kommungränsernas årgång. Dokumentationen skiljer dem från senare implementation: P3-gränssnitt och färdiga SCB-adaptrar införs inte för att avsluta P2. Ingen ny testkörning eller ändring av GitHub-status har gjorts vid denna dokumentsynkronisering.

Ansvarig: Gabriela. Beroenden: P1.

Kontrollera kart-api och SCB mot riktiga svar och leverantörernas dokumentation. Utred de datakällor som behövs för kommunval, platsökning, kommunstatistik och befolkningsrutor i Sverige.

Klart när:

- DATA_SOURCES har endpoints, parametrar, täckning, referenstider, CRS, licens, attribution, kvoter och hämtningsdatum för valda källor.
- Browseranrop från lokal miljö har provats; krav på nyckel, CORS, paginering och storleksgränser är utredda.
- Små tillåtna provsvar och interna typer finns. Tomt, felaktigt och begränsat svar hanteras.
- Återpublicering av data har bedömts separat från rätt att visa data.
- Eventuellt serverbehov är avgjort i DECISIONS innan beroende funktioner byggs.

## P3 – Välj kommun och visa rätt område

### Slutbedömning 3 november 2026

**Funktionalitet och P3-kontroller klara; redo för PR-granskning.** P3.1a, P3.1b, P3.2 och P3.3 ingår i commitkedjan till `2382d4b`, pushad på `feat/3-3-felmeddelanden`. Ingen PR, merge eller publicering har genomförts genom dokumentationsuppdateringen.

| Ursprungligt P3-kriterium | Bedömning och belägg |
| --- | --- |
| Kommunval i Uppsala, Malmö och Kiruna utan särskild kod | Uppfyllt: samma sök-/valflöde använder SCB-listans 290 namn/koder. Gabriela har godkänt localhost-flödet i Uppsala, Malmö och Kiruna `2584`; Kiruna var den sista manuella kontrollen. Register-/söktester och browser-UI-prov omfattar alla 290 kodval, men inte alla verkliga kommunpolygoner. |
| Centrering och gemensamt apptillstånd | Uppfyllt: kartklick och vald sökträff använder samma `AreaOfInterest`-baserade tillstånd. Gräns, centrering och panel följer samma val; söktexten är separat. Tillståndstester och Gabrielas fyra manuella P3.2-kontroller är godkända. |
| Ett gammalt nätverkssvar kan inte ersätta ett nyare val | Uppfyllt: `AbortController` och `requestId` bevaras. Automatiska tester täcker sena polygon-/uppslagssvar och sena fel; ett syntetiskt browserprov verifierade att ett sent svar inte ändrar vyn. |
| Tydlig laddning, tomt resultat och fel; tangentbordsval | Uppfyllt: separata tillstånd/meddelanden och rensning av gammal gräns. Sex browser-UI-prov och verkligt Tab/Enter/Space-val är godkända. Gabriela har godkänt klick utanför Sverige, svenskt Offline-fel och återhämtning efter No throttling med nytt val av Uppsala. Ogiltig JSON och bevarade avbrott är automatiskt testade. |

Senaste automatiska kontroller: **90/90 runtime-tester samt godkänt TypeScript och produktionsbygge**. Tidigare lyckade tester upprepas inte för denna dokumentationsändring. De separata browserproven ingår inte i `npm test`; PR-konflikter och GitHub-CI har ännu inte bedömts för en P3-PR.

**Kvarstående begränsningar:** gränsen är förenklad för visning och årgången är okänd; detta visas uttryckligen i appen och lagras som `unknown`. Lookup-indatas CRS är fortfarande inte officiellt bekräftat. Ingen geografisk kompatibilitet med SCB-årgångar eller analysnoggrannhet utlovas. Befolkningsdata/analys hör till P4–P6 och bredare browser-/mobil-/helflödeskontroller till fortsatt kvalitetsarbete, bland annat P7. Dessa funktioner eller metadatafrågor blir inte bekräftade genom P3-bedömningen. Kvar i GitHub-flödet är att, efter godkännande, öppna/granska PR och kontrollera CI före separat merge-beslut.

### Historiska delstatusar före slutbedömningen

P3.2, 3 november 2026 på `feat/3-2-gemensamt-tillstand`, från `0926f33`: gemensamt kommunval med befintligt `AreaOfInterest`, separat söktext och samma tillstånd som underlag för karta/panel. Nya val, tomma uppslag och fel lämnar ingen gammal gräns. `AbortController` och `requestId` bevaras; gränsårgång förblir okänd. 87/87 runtime-tester inklusive 12 nya tillstånds-/svarsracetester samt TypeScript/bygge passerade. Sex browser-UI-tester, tangentbord och ett syntetiskt browserprov av kart-/sökval och felvägar passerade; inget nytt live-API-prov gjordes. Gabriela har godkänt alla fyra manuella localhost-kontroller den 3 november: byte mellan Uppsala och Malmö med gräns/centrering/panel, söktext utan nytt val, kartval med bevarad söktext och klick utanför Sverige utan kvarvarande gammal gräns. P3.2 är därmed manuellt godkänt; P3 är inte slutligt avslutat.

P3.1b är därefter committat och pushat som `0926f33` på `feat/3-1b-kommunval-sokning`. Följande stycke bevarar statusen före den committen.

P3.1b, lokalt 2 november 2026: grenen `feat/3-1b-kommunval-sokning` bygger på P3.1a-commit `174df1b`. Panelen kopplar namn-/kodsökning till befintlig `selectMunicipality()` genom vald fyrsiffrig kod; kartklick använder fortsatt samma valflöde. SCB-registret och sökalgoritmen är oförändrade. 75 runtime-tester, sex separata browser-UI-tester inklusive alla 290 kodval, verklig Tab/Enter/Space-styrning samt TypeScript/bygge passerade. Liveval av Uppsala och Upplands Väsby ritade gränsen. Gabrielas manuella kontroll återstår före commit/push; P3 är inte slutligt avslutat och gränsårgång/lookup-CRS förblir öppna.

Lokalt påbörjat 30 oktober 2026 på `feat/3-kommunval-panel`: panel i tre steg och kommunval med kartklick eller kod är implementerade. Bygge och 65 tester passerar. Webbläsarverifiering och namnval återstår; P3 är inte avslutat. Befolkningsdata och analys är fortsatt planerade. GitHub Issue #3 kunde inte läsas från miljön; uppgiften följer användarens avgränsning och kriterierna nedan. Grenen bygger på aktuell P2-arbetskopia med befintliga lokala ändringar bevarade; dessa behöver hållas åtskilda vid senare commit/PR.

Ansvarig: Gabriela. Beroenden: P2.

Bygg val av kommun med namn och kod. Behåll inledande nollor i kommunkoder och visa vald gräns med årgång.

Klart när:

- Kommunval fungerar i Uppsala, Malmö och Kiruna utan särskild kod per plats.
- Valet centrerar kartan och uppdaterar gemensamt apptillstånd.
- Ett gammalt nätverkssvar kan inte ersätta ett nyare områdesval.
- Laddning, tomt resultat och fel är tydliga. Valet fungerar med tangentbord.

## P4 – Visa befolkning och täthet för kommuner

### Avslutsbedömning 6 november 2026

**P4:s leverans är klar enligt avgränsningen som Gabriela återrapporterat efter samtal med Henrik.** Gabriela bekräftar att hon visat den fungerande Kommunöversikt för Henrik och fått hans godkännande. Okänd gränsårgång accepteras som dokumenterad begränsning för kommunöversikten, enligt [beslutet](docs/DECISIONS.md#p4--accepterad-metadataosäkerhet-och-godkänd-demonstration-6-november-2026). Detta ersätter verifierad geografisk överensstämmelse som avslutshinder för just P4; det är ingen bekräftelse av gränsårgången.

| Kriterium | Bedömning |
| --- | --- |
| Folkmängd, officiell landareal och publicerad täthet med år, enhet och källa | Implementerat i Kommunöversikt för valt kommunnummer, med SCB-källänk och skilda referenstider. |
| Testkommuner och avrundning | Uppsala, Malmö och Kiruna jämförs med sparade SCB-värden; publicerad täthet visas och kontrolltoleransen är dokumenterad. |
| Dubbletter, okända koder, saknade värden och ogiltiga nämnare | Duplicerade JSON-stat-index och ogiltiga svar avvisas; okända koder, null, noll och ogiltig landareal hanteras utan påhittade statistikvärden. |
| Meningsfulla tester utan nätverk | Senaste kodkontroller gav 110/110 runtime-tester, typkontrakt och produktionsbygge. Nio separata browserprov och dokumenterade liveprov finns. Inga tester har körts om för denna statusändring. |
| Demonstration för Henrik | Gabriela har den 6 november bekräftat genomförd demonstration och Henriks godkännande. |

Uppföljning 7 november 2026: PR #16 är sammanslaget till `main` i `50fe0e3` den 6 november kl. 23:31 svensk tid. P4:s projektkontroller och automatiska publicering lyckades. Efterföljande PR #17 med UI-förbättringar är sammanslaget i `d7e63eb` och också publicerat. Den ordinarie publika sidan och dess JS/CSS gav HTTP 200 vid kontrollen; det är inget nytt interaktivt browserprov. Se [DEPLOYMENT](docs/DEPLOYMENT.md#verifierad-publicering-av-p4-och-pr-17-7-november-2026). Issue #4 var fortfarande öppet och stängs inte här. De ursprungliga kriterierna nedan bevaras som historiskt kravunderlag och läses tillsammans med beslutet ovan.

Ansvarig: Gabriela. Beroenden: P3.

Koppla kommunstatistik via kod och verifierad indelning. Använd sammanhängande årgångar för befolkning, officiell landareal och täthet.

Klart när:

- Folkmängd, landareal och täthet visas med år, enhet och källa.
- Resultat för testkommunerna stämmer mot källtabellen med dokumenterad avrundning.
- Dubbletter, okända koder, saknade värden och felaktiga nämnare ger begriplig hantering.
- Analysen har meningsfulla tester och kan köras utan nätverk.
- Gabriela visar den första fungerande kommunöversikten för Henrik.

## P5 – Sök plats och hantera fler områdesval

### P5.1 – Platsökning för kommunval

Godkänd avgränsning 8 november 2026: Gabriela väljer kommungrupper med antal visade träffposter som mål för denna lilla fas. Antalet gäller endast poster i aktuellt svar, inte unika fysiska platser eller alla matchningar i kommunen; sökningen begränsas till 20 träffar. Alla poster bevaras i `hits`, medan UI får sammanfatta identiska namn/typer i en textetikett. Endast uttryckligt kommunval ändrar kommungräns och P4-statistik. Exakt platsval, kartmarkörer, separat Platsinformation och geografisk särskiljning skjuts fram eftersom geocode-CRS inte är bekräftat. Detta ändrar inte hela P5:s ursprungliga klartkriterier och stänger inte Issue #5.

Avslut för den avgränsade fasen: klart lokalt den 9 november 2026. Avgränsningen är dokumenterad och browserprovet av fyra likadana namn i samma kommun är godkänt. Kontroll 8 november: 118/118 runtime-tester och typkontrakt samt 8/8 plats-UI-prov och 10/10 kommunpanelprov i isolerad Edge passerade. Browserproven använde syntetiska svar utan externa API-anrop. Gabriela har den 9 november bekräftat att det beskrivna Edge-flödet med kommunfilter, gruppantal, bevarad Uppsala-statistik under sökning och uttryckligt kommunval fungerar. TypeScript och produktionsbygge med `/platsorientering/` passerade den 9 november. Runtime-/browserproven upprepades inte för avslutsdokumentationen. Arbetet är fortfarande endast lokalt; ingen commit, push eller PR har gjorts. Hela Issue #5 stängs inte av detta delsteg.

Första avgränsade delen av Issue #5, lokalt på `feat/5-1-platsokning` den 7 november 2026: sök ort/plats efter uttrycklig submit, visa högst 20 träffar grupperade per kommun och erbjud valfritt kommunfilter. Kommunnamn kommer från befintlig SCB-kodlista. Ett uttryckligt kommunval går genom befintligt kommunval och kommunstatistik. Saknad/omatchad kommunkod visas utan valknapp. Ingen enskild plats väljs automatiskt; koordinaterna används inte.

Ändrad fråga/filter rensar träffar och avbryter pågående sökning. Sena svar/fel kan inte ersätta aktuell fråga. Sökladdning, tomt svar och fel är skilda tillstånd och ändrar inte befintlig kommunstatistik. UI redovisar begränsad täckning och API-attribution, även för tomt svar. Inga nya beroenden eller rådatabaser införs.

Kontroller: 116/116 runtime-tester samt typkontrakt och produktionsbygge passerade. Sju plats-UI-prov och tio tidigare kommunpanelprov passerade i isolerad Edge. Verkligt localhost-flöde: Uppsala behölls under Fridhem-sökningen; Enter på Vallentunas valknapp valde `0115` och visade kommunstatistik. Emulerad 390 px-bredd gav ingen horisontell överströmning. Fysisk mobil och alla kommuner/felvägar är inte liveprovade.

P5 är inte klart: exakt val/markering av en ort bland flera likadana namn kräver fortsatt CRS-underlag; regioner och sammansatta områden är separata uppgifter; ritning, redigering, borttagning, geometrivalidering och tillhörande mobil-/tangentbordskontroller återstår. P5.1 är inte committat eller publicerat.

### P5.2 – Eget ritat område, första delsteget

Lokalt 9 november 2026: `selectDrawnArea(geometry, geometryCrs)` skapar/ersätter ett eget område efter befintlig grundvalidering av struktur och uttryckligt WGS84-CRS. Fel returneras begripligt och bevarar tidigare val. `clear()` rensar det aktiva valet och avbryter pågående anrop utan att återställa någon gammal kommun. Sena kommunuppslag, gränssvar och SCB-svar får inte återinföra gammalt område eller statistik. Integrationstester använder samma prenumerationskoppling som appen; ritning/redigering/radering gör inga SCB-anrop, och efterföljande kommunval fungerar igen.

Kontroll: 140/140 runtime-tester och typkontrakt godkända, varav 22 nya tester för detta delsteg. TypeScript och produktionsbygge med `/platsorientering/` passerade. Testkörning och bygge behövde köras utanför sandlådan efter `spawn EPERM`. Testerna använder syntetiska geometrier och simulerade svar utan nätverk eller Leaflet. Detta är inte ett browserprov eller en färdig ritfunktion. Nästa delsteg ska välja/ansluta ritverktyg, anpassa kartpanelens presentation och införa fullständig topologisk kontroll, följt av mobil-/tangentbordsprov. P6:s befolkningsberäkningar ingår inte. Ingen commit, push eller PR har gjorts för P5.2.

### Administrativa och sammansatta områden – fristående modell, 8 december 2026

Första godkända delsteget är lokalt implementerat: modell och validering för geografiska län och sammansatta urval av minst två befintliga kommuner, separat från regionala organisationer. Kommunidentiteter kontrolleras mot befintlig SCB-kodlista; medlemsgeometrier och metadata bevaras separat utan dissolve eller sammansatt statistik. Okänd årgång uppgraderas aldrig. Detta ändrar inte P1–P4, P5.1 eller P5.2 och inför ingen ny kartfunktion.

Kontroll: 28/28 nya modelltester, totalt 385/385 runtime-tester, typkontrakt, TypeScript och produktionsbygge passerade. Testgeometrier och läns-/organisationsreferenser är syntetiska; kommunernas koder/namn återanvänds från befintligt underlag. Ingen källhämtning eller ny browserkontroll gjordes.

Verkligt val av dessa områden återstår: verifierat länsregister/källidentifierare/länsgeometri med årgång och gemensamt bekräftat kommungränsunderlag saknas. Modellens metadatabedömning är endast en struktur-/fullständighetskontroll och ingen oberoende källverifiering. P4:s dokumenterade undantag för okänd kommungränsårgång uppfyller inte automatiskt P5-kriteriet nedan. Hela P5 kan fortfarande inte avslutas; riktig platsökning, nya områdestypers kartval och återstående mobil-/tangentbordskontroller är inte slutligt verifierade. Inga nya källhämtningar eller publiceringar har gjorts.

### Hela P5:s omfattning och klartkriterier

Ansvarig: Gabriela. Beroenden: P3; kan genomföras efter P4.

Inför platsökning. Utvidga områdesvalet stegvis med regioner, områden sammansatta av flera kommuner eller regioner och ett ritverktyg för polygoner. Avgränsa varje områdestyp i en egen liten uppgift och håll dess statistik skild från kommunstatistiken.

Klart när:

- Flera orter med samma namn presenteras så att användaren kan välja rätt.
- Regioner och sammansatta områden har tydliga identifierare, geometriårgångar och källor innan de visas som valbara.
- Polygoner kan ritas, redigeras och tas bort. Ogiltig eller tom geometri avvisas begripligt.
- Gammal kommunstatistik visas inte som statistik för ett nytt ritat område.
- Områdesvalet och geometrin kan testas oberoende av kartans utseende.
- Ritning och kompletterande kontroller har provats på mobil och med dokumenterad tangentbordshantering.

## P6 – Visa och analysera befolkningsrutor

Ansvarig: Gabriela. Beroenden: P2 och P5.

Hämta rutdata för det valda utsnittet och följ ANALYSIS_METHODS. Behåll hela rutornas geometri och geografiska referens.

Klart när:

- Samma hämtning fungerar för flera svenska områden, med kontrollerad paginering och fullständighet.
- Teckenförklaring, statistikår och noll/saknatillstånd är tydliga.
- Helt inkluderade rutor och gränsrutor redovisas separat utan dubbelräkning.
- Varken totalen för överlappande rutor eller areaviktad uppskattning presenteras som exakt befolkning i polygonen.
- Tester täcker en hel ruta, en delvis överlappande ruta, hål i polygon, MultiPolygon, tomt urval och ofullständigt svar.
- Rimliga storleksgränser har uppmätts och dokumenterats för mobil och dator.

## P7 – Testa hela användarflödet och förbättra begripligheten

Ansvarig: Gabriela. Beroenden: P4–P6.

Sammanför funktionerna till en sammanhängande app och låt en kollega på Lablab prova den.

Klart när:

- Platsval → kommunresultat → rutlager → ritat område fungerar i ett webbläsartest.
- Mobil, tangentbord, fokus, läsbarhet och färglegend har kontrollerats.
- Timeout, kvotfel, avbrutna anrop och saknade data ger användbara meddelanden.
- Ingen resultatruta blandar olika områdesval eller årgångar utan förklaring.
- Gabriela har dokumenterat användartest, åtgärder och kvarstående kända fel.

## P8 – Slutpublicera version 1 på gislab.se och lämna över

Ansvarig: Gabriela. Beroenden: P7 och driftsuppgifter från Henrik.

Utgå från erfarenheten från den tidigare GitHub-förhandsversionen. Fyll i DEPLOYMENT med faktisk målmiljö och genomför en reproducerbar slutrelease. Henrik ordnar tillgång till domän/webbhotell; Gabriela ansvarar för genomförandet.

Klart när:

- Slutlig URL, publiceringssätt och eventuell serverdel är dokumenterade.
- Appen fungerar på mål-URL:en med HTTPS, korrekta resurssökvägar, attribution och riktiga dataanrop.
- En angiven commit/tagg kan byggas om och föregående version kan återställas.
- Byggkontroller, analyskontroller och releasekontroll passerar.
- HANDOVER är ifylld med drift, datakällor, uppdatering, felhantering och kända begränsningar.
- Henrik har provat leveransen och Gabriela har demonstrerat och dokumenterat resultatet.

## P9 – Utred en senare havsnivåanalys

Ansvarig: Gabriela. Beroenden: färdig version 1 och prioritering med Henrik.

Utred datatillgång och metod innan ny analys byggs. Leveransen är först ett metodförslag.

Klart när:

- Höjdmodell, upplösning, licens, vertikalt referenssystem och vald havsnivå är dokumenterade.
- Det framgår hur kontakt med havet och lågt belägna inlandssänkor hanteras.
- En enkel höjdtröskel skiljs från en modell för kustöversvämning; ingen punktfråga används som ytmodell.
- Antaganden, osäkerheter, testområde och behov av serverberäkning är beskrivna.
- Henrik och Gabriela har valt om och hur implementationen ska fortsätta.
