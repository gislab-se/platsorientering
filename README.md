# Platsorientering Sverige

GISLABs webbapp för en första geografisk orientering av en plats i Sverige. Kollegor på LABLAB ska kunna välja en kommun, en region eller ett område sammansatt av flera kommuner eller regioner och få en begriplig överblick utan att arbeta i ett GIS-program.

Projektet har två lika viktiga mål: Gabriela ska lära sig bygga kartor och program med AI i Codex, och resultatet ska bli användbart för LABLAB. Gabriela deltar därför själv i utveckling, test och publicering. Henrik är beställare, handledare och GIS-stöd.

## Status

**P5.2, områdeslegend lokalt 2 december 2026:** en kompakt vit teckenförklaring med rundade hörn och diskret skugga visas uppe till höger i kartan. Den beskriver faktiska bekräftade lager: mörkgrönt **Kommunnamn – vald kommun** vid kommunval; mörkgrönt **Kommunnamn – referens** och blått **Eget område** när båda visas; bara Eget område utan kommun; ingen synlig legend när inga lager finns. Borttagning av blå polygon lämnar bara referensraden om grön gräns finns kvar. Namnet kommer från kommunvalet, inte från hårdkodad platsdata. Utkast och avvisade former ändrar inte legendens innehåll. Klick på kortet väljer ingen kommun. Om en öppen popup skulle överlappas flyttas endast legendkortet undan inom kartan och återgår uppe till höger efter stängning; popupens geometri, innehåll och beteende ändras inte.

Kontroll: **210/210 runtime-tester** (tio nya samt kompletterade lagertester), typkontrakt, TypeScript och produktionsbygge med `/platsorientering/` passerade. **127/127 lokala Edge-kontroller** passerade på `http://127.0.0.1:5180/`, inklusive alla legendtillstånd, kommunbyte, utkast, borttagning med/utan referens, popup med touch, text/färger och bibehållen P4-separation. Legend och fem toolbar-knappar ryms utan överlapp vid 320×640, 390×844 och 667×375; långt syntetiskt namn radbryts. Ett tidigt mobilprov upptäckte att legendkortet täckte popupens stängningsknapp; enbart legendens placering korrigerades och omprovet passerade. Granskningsbild finns i `.local/p52-legend-edge.png`. Områdesval, geometrier, popupmodul, P4 och tidigare lokala ändringar är bevarade. Ingen ny commit, push, PR, merge eller publicering har gjorts. Fysisk mobil återstår.

Prova legendflödet i Edge: välj Solna och se **Solna – vald kommun**, bekräfta ett eget område och se **Solna – referens** plus **Eget område**, ta bort det blå området och kontrollera att endast referensraden återstår. Ett nytt kommunval uppdaterar namnet. På en ny sida utan kommun visas bara Eget område efter ritning och legendkortet försvinner när det området tas bort.

**P5.2, permanent Geoman-verktygsfält lokalt:** kartan har ett vertikalt Geoman-verktygsfält till vänster under zoomknapparna med **Polygon**, **Flytta hörn**, **Klar**, **Avbryt** och **Ta bort område**. Det ligger kvar även vid vanligt kommunval. Kontrollerna är anpassade Geoman-knappar som använder exakt samma kommandon och tillstånd som vänsterpanelen; inga parallella eller globala rit-/redigerings-/borttagningslägen införs. Endast ett eget område kan vara aktivt. Kommunreferensen och det bekräftade originalet förblir skyddade; redigering gäller bara kopian. P4, popupen och borttagningsbeteendet är bevarade. Inga nya bibliotek är installerade.

Knapparna har svenska tillgängliga namn, aktiv/inaktiv-status och 44×44 px träffytor. Tab går in i verktygsfältet; Pil upp/ned samt Home/End navigerar mellan aktiva verktyg och Enter/Space aktiverar dem. Inaktiva kontroller hoppas över. Vid start från kartan går fokus till Klar och återgår till startverktyget efter Klar/Avbryt/Esc; start från panelen återför fokus dit. Flytta kant, Flytta område, Ångra och Gör om är planerade till samma verktygsfält men ingår inte i detta steg.

Kontroll: **200/200 runtime-tester** (sju nya), typkontrakt, TypeScript och produktionsbygge med `/platsorientering/` passerade. **104/104 lokala Edge-kontroller** passerade på `http://127.0.0.1:5180/`, inklusive verktygsfält/panel i kombination, giltig/ogiltig Klar, redigeringskopia, Esc, popup, borttagning, P4 och kommunskydd. Mus, tangentbord och emulerad touch provades. Alla fem kontroller ryms under zoom inom kartan vid 390×844 och 667×375. Ett tidigt touchprov träffade Avbryt i stället för Ta bort efter mobil scrollankring; det ignorerade testskriptet korrigerades med väntan på layout/paint och kontroll av träffytan, utan appändring för detta fel. Granskningsbild sparas i `.local/p52-toolbar-edge.png`. Fysisk mobil och placering/förflyttning av hörn helt med tangentbord återstår. Ingen ny commit eller publicering har gjorts.

Prova på den lokala adressen: välj en kommun, klicka **Polygon** i kartans vänstra verktygsfält, placera minst tre hörn och välj **Klar**. Prova **Flytta hörn**, flytta ett hörn och jämför Klar med Avbryt/Esc. Klicka på den blå ytan för popupen och prova **Ta bort område**: kommunreferensen ska ligga kvar utan P4. Panelens knappar kan användas i samma session. Prova även Tab och piltangenter mellan kartans verktyg.

**P5.2, Ta bort område lokalt 30 november 2026:** en bekräftad blå polygon kan tas bort med **Ta bort område**. Polygonen, dess popup och det aktiva områdesvalet rensas. En befintlig mörkgrön, ofylld kommunreferens ligger kvar enbart som kartreferens; P4-statistik återställs inte och inga kommun-/SCB-anrop görs av borttagningen. Utan tidigare kommun blir kartan utan polygonlager. Knappen är inaktiv utan eget område och under laddning, ritning eller redigering. Efter borttagning visas **Inget område valt**, Redigera/Ta bort inaktiveras och fokus återgår till Rita område. Ny ritning kan använda samma referens; ett uttryckligt nytt kommunval ersätter referensen och visar P4 som tidigare.

Kontroll för borttagning: **193/193 runtime-tester** (nio nya samt utökad integration), typkontrakt, TypeScript och produktionsbygge med `/platsorientering/` passerade. **81/81 lokala Edge-kontroller** passerade på `http://127.0.0.1:5180/`, inklusive verkligt knappklick, Enter/Space, emulerad touch, popupstängning, bevarad ofylld referens, ritning efter borttagning, kommunbyte/P4 och borttagning utan referens. Inga JavaScript-undantag registrerades. Redigering och borttagning är fortsatt lokala och ej committade; grundcommitten är `e9c4ab3`. Inga nya bibliotek eller area-/befolkningsberäkningar har lagts till. Fysisk mobil och placering/förflyttning av hörn helt med tangentbord återstår. Daterade stycken nedan beskriver tidigare delsteg.

Prova i Edge: välj en kommun, rita och bekräfta ett område, öppna popupen och välj **Ta bort område**. Bara den ofyllda gröna referensen ska vara kvar, utan kommunstatistik. Prova därefter ny ritning och nytt kommunval. Knappen fungerar även med Enter och Space. Ingen ny commit, push, PR, merge eller publicering har gjorts för detta steg.

**P5.2, Redigera område lokalt 30 november 2026:** hittills färdig ritning/popup/kommunreferens är sparad i lokal commit `e9c4ab3` (21 filer). Den äldre textkorrigeringen i `index.html` ingick inte och är bevarad lokalt. Därefter har **Redigera område** lagts till som ett separat, ännu inte committat steg. Knappen är tillgänglig bara för ett bekräftat eget område. Den öppnar en tillfällig, streckad kopia där befintliga hörn kan flyttas med Geoman. Originalpolygon och kommunreferens får inga redigeringshandtag; ingen verktygsrad, nya hörn, hörnborttagning, hål, rotation eller helområdesdragning införs.

**Klar** validerar kopian med samma enkla polygonkontroll som ritningen och sparar bara giltig geometri genom `selectDrawnArea()`. Avvisad form lämnar kopian öppen för rättning och tidigare val orört. **Avbryt / Esc** kastar kopian och återför fokus till Redigera. Popupen stängs vid redigeringsstart och fungerar igen efter avslut. Kartklick väljer ingen kommun under sessionen; uttryckligt kommunval från sökning avbryter kopian och följer ordinarie P4-flöde. Kommunreferens, P4-logik och det korta Eget område-valet är bevarade. Inga nya bibliotek har installerats; area/perimeter och GeographicLib är uppskjutna.

Kontroll för redigering: **184/184 runtime-tester** (nio nya samt utökat P4-integrationstest), typkontrakt, TypeScript och produktionsbygge med `/platsorientering/` passerade. **66/66 lokala Edge-kontroller** passerade på `http://127.0.0.1:5180/`: verkliga musdrag, emulerade touchdrag, giltig Klar, Avbryt/Esc, Tab/Enter/Esc på knapparna, popup, grön referens och kommunbyte under redigering. Ett uttryckligen syntetiskt ogiltigt kopielager avvisades av Klar i Edge. Inga appundantag registrerades. Fysisk mobil och hörnplacering/-förflyttning helt med tangentbord återstår; detta är inte en publicerad version.

Prova i Edge: välj Solna, rita och bekräfta ett område, välj **Redigera område** och dra ett hörn. Prova först **Avbryt** och sedan **Esc**: tidigare form ska behållas. Flytta därefter ett hörn och välj **Klar**: bara det blå området ändras, den gröna kommunreferensen ligger kvar och popupen fungerar. Välj en kommun igen för att visa P4-statistik. **Ta bort område** återstår till nästa delsteg.

**P5.2, kommunreferens och eget område 30 november 2026:** efter att en kommun valts och ett eget område bekräftats ligger kommunens mörkgröna gräns kvar utan fyllning, bakom den blå polygonen. Bara den blå polygonen är aktivt **Eget område**, med befintlig popup. Kommunlagret är en icke-interaktiv visuell referens med bevarad geometri och attribution; det överför varken kommunkod, källa eller P4-statistik till det ritade området. P4 rensas efter giltig Klar som tidigare. Avbryt och ogiltig geometri bevarar tidigare lager och statistik. Nytt kommunval rensar båda gamla lagren redan vid laddning; fel/tomt svar visar inga gamla lager. Utan tidigare kommun visas bara det blå området. Polygonen klipps eller begränsas inte mot kommungränsen.

Kontroll för tvålagerssteget: **175/175 runtime-tester** (åtta nya), typkontrakt, TypeScript och produktionsbygge med `/platsorientering/` passerade. **50/50 lokala Edge-kontroller** passerade på `http://127.0.0.1:5180/`, inklusive Solna, samma gröna geometri utan fyllning och med bevarad attribution, blå aktiv polygon utan P4, Avbryt/ogiltig ersättning, popup med klick/touch/Esc och återgång till kommun/P4 utan gamla lager. Inga JavaScript-undantag registrerades. Touch/mobil är emulerat, inte provat på fysisk mobil. Allt är fortsatt lokalt och opublicerat.

**P5.2, kortare valbekräftelse 30 november 2026:** under Valt område visas bara **Eget område** för den bekräftade polygonen; den extra bekräftelsetexten i ritdelen och statistikförklaringen under valet har tagits bort. Kartpopupens innehåll är oförändrat. Områdesval och P4-logik påverkas inte. Kontroll efter textändringen: 167/167 runtime-tester, typkontrakt, TypeScript, produktionsbygge och 43/43 lokala Edge-kontroller passerade.

**P5.2, lokal områdesinformation 30 november 2026:** klick eller tryck på en bekräftad blå polygon öppnar en kompakt Leaflet-popup i Felt-inspirerad stil med **Eget område**, **Bekräftat** och information om att kommunstatistik och befolkningsanalys saknas för polygonen. Stäng med krysset eller Esc. Popupklick gör inga kommun-/SCB-anrop och ändrar inte valet. Ny ritning eller ändrat områdesval stänger popupen; under hela ritsessionen passerar klick över den gamla polygonen till Geoman utan popup. Kommunernas gröna stil och P4-logik är oförändrade.

Kontroll för popupsteget: **167/167 runtime-tester** (fem nya), typkontrakt, TypeScript och produktionsbygge med `/platsorientering/` passerade. **43/43 lokala Edge-kontroller** passerade på `http://127.0.0.1:5180/`, inklusive riktiga mus-/Esc-händelser, emulerade touchhändelser och bredd 390 px, bekräftad ersättningspolygon helt inuti den gamla samt återgång till kommun/P4. Inga JavaScript-undantag registrerades. Tre tidiga testhinder korrigerades endast i `.local/`-skriptet: väntan på Leaflets 200 ms uttoning, avgränsning till bekräftat lager under ritning och undvikande av att returnera hela kartobjektet via CDP. Fysisk mobil återstår; inget är publicerat.

Prova popupen i Edge på den lokala adressen ovan: rita och bekräfta ett område med **Klar**, klicka på den blå ytan och kontrollera rubrik/status/text. Stäng med krysset och med Esc. Öppna igen och välj **Rita område**: popupen stängs och en ny polygon kan ritas inuti den gamla. **Avbryt** bevarar den tidigare polygonen; **Klar** med giltig geometri ersätter den. Välj därefter en kommun: popupen försvinner och den gröna kommungränsen med P4-statistik återkommer. Touch är automatiskt provat via Edge-emulering, inte på fysisk mobil.

**P5.2, visuell åtskillnad 30 november 2026:** bekräftade egna områden visas med blå kontur (`#2563eb`, 3 px) och ljusblå fyllning (`#93c5fd`, 25 % opacitet). Kommuner behåller befintlig grön stil. Endast renderingsstilen ändras; områdesval och P4-logik är oförändrade. 162/162 runtime-tester, typkontrakt, TypeScript och produktionsbygge passerade. Lokala Edge-provet passerade 33/33 kontroller, inklusive faktisk SVG-stil efter Klar och återgång till grön kommun med P4-statistik. Testkörning/bygge behövde köras utanför sandlådan efter `spawn EPERM`. Ingen publicering har gjorts.

**P5.2, första riktiga polygonritningen lokalt 30 november 2026:** i befintliga **Välj område**, direkt under kommunsökningen och före vald kommun/statistik, finns **Rita eget område** med kompakta knappar **Rita område**, **Klar** och **Avbryt**. Leaflet/OpenStreetMap och panelerna Välj data samt Resultat och analys behåller sin layout. Geoman används utan standardverktygsrad. Bara en polygon utan hål kan bekräftas; redigering och borttagning av bekräftade områden är inte införda.

Ritning skapar bara ett tillfälligt utkast. Tidigare område och P4-statistik ligger kvar även om polygonen sluts genom klick på första hörnet. **Klar** sluter vid behov formen, kontrollerar den och anropar först därefter befintliga `selectDrawnArea()`. Ett godtaget område visas som **Eget område**, och P4-siffrorna rensas. Tomma/öppna/degenererade polygoner, självskärningar, självberöring, upprepade hörn, överlappande kanter, hål och separata delar avvisas. **Avbryt** eller **Esc** tar bort endast utkastet och bevarar tidigare val. Ritklick, inklusive avslutningsklick, väljer ingen kommun. Ett uttryckligt kommunval från sökning avbryter utkastet och följer befintligt P3/P4-flöde; ny ritning är spärrad under kommunladdningen.

Kontroll 30 november: **162/162 automatiska runtime-tester** (22 nya), typkontrakt, TypeScript och produktionsbygge med `/platsorientering/` passerade. Det läsbara `.local/p52-geoman-edge-check.mjs` passerade **31/31 kontroller** i isolerad Edge på localhost med riktiga API-anrop, musrörelser/klick och Esc. Det täcker utkast/ogiltig form, Klar, Avbryt/Esc, bevarad P4, kommunval efter ritning, undantagna geometrier och emulerad bredd 390 px. Inga kommun-/SCB-anrop görs av själva ritflödet. Fysisk mobil och fullständig tangentbordsplacering av hörn återstår; den publicerade sidan är inte uppdaterad eller kontrollerad för detta steg. P5.2 är inte committat eller publicerat och hela Issue #5 är fortsatt ofärdigt.

Prova den riktiga appen på den startade dev-servern `http://127.0.0.1:5180/`. Om servern behöver startas: `npm.cmd run dev -- --port 5180 --strictPort`. Välj Uppsala och invänta statistiken. Tryck Rita område, klicka ut två hörn och tryck Klar: ett fel ska visas utan ändrad statistik. Prova Avbryt och Esc. Rita sedan minst tre hörn som bildar ett område och tryck Klar: Eget område visas och kommunstatistiken försvinner. Välj en kommun igen för att återgå till P4. Befolkningsanalys för den ritade polygonen hör till P6 och finns ännu inte.

**P5.2, verifierad lokal Geoman-provintegration 29 november 2026:** det fristående skriptet `node .local/p52-geoman-edge-check.mjs` passerade 13/13 kontroller i isolerad Edge på `http://127.0.0.1:5180`, med riktiga API-anrop. Geoman finns på appens faktiska karta med opt-in, utan aktivt rit-/redigerings-/borttagningsläge eller verktygsrad. Kommunpolygonerna saknar Geoman-hanterare även efter kommunbyte och kartklick. Uppsala/Malmö kan väljas med Enter och P4:s tre mått/källinformation visas; enbart ny söktext ändrar inte valet eller statistiken. Kartklick återväljer Uppsala med samma mått. Emulerad mobilbredd 390 px gav ingen horisontell överströmning och inga JavaScript-undantag registrerades. Detta är ett lokalt browserprov, inte en kontroll av den publicerade sidan eller ett prov på fysisk mobil.

Det första fristående Edge-provet stannade efter fyra godkända Geoman-kontroller när Uppsalas kommungränsanrop gav HTTP 500. P4 hann då inte verifieras. Den 29 november gav direkta GET-anrop för Uppsala `0380`, Malmö `1280` och Vallentuna `0115` HTTP 200 med kommungränser, och samma oförändrade Edge-skript passerade därefter samtliga 13 kontroller. Ett tillfälligt fel i API-anropet är en möjlig förklaring; den exakta orsaken till det tidigare HTTP 500-svaret är inte bekräftad. Ingen kod eller testskript ändrades för att få omprovet att passera. Se [API-underlaget](docs/DATA_SOURCES.md#p52--kommungränser-och-http-500-uppföljning-29-november-2026).

Senaste separata automatiska körning efter installationen gav 140/140 runtime-tester samt godkända typkontrakt, TypeScript och produktionsbygge. Dessa kördes inte om vid dagens dokumentationsuppdatering. Polygonritning är fortfarande inte implementerad och P5.2 är varken committat eller publicerat.

**P5.2, lokal Geoman-provintegration 25 november 2026:** Leaflet-Geoman Free är installerat med exakt version `2.20.8` (MIT). `src/map/createMap.ts` importerar biblioteket och dess CSS, anropar `L.PM.setOptIn(true)` före kartans skapande och ansluter endast kartan med `pmIgnore: false`. Befintliga lager, inklusive kommungeometrierna, är inte anslutna till Geoman. Ingen verktygsrad eller rit-/redigerings-/borttagningsfunktion aktiveras; områdesvalet och P4-logiken är inte ändrade.

Efter integrationen passerade 140/140 automatiska runtime-tester, typkontrakten och TypeScript-kontrollen. Produktionsbygget med bas-URL `/platsorientering/` lyckades. npm rapporterade 0 sårbarheter vid installationen. Det första begärda dynamiska Edge-kommandot nekades före start; därefter skapades ett separat läsbart skript. Den senare browserkontrollen och HTTP 500-uppföljningen redovisas i statusen för 29 november ovan och ersätter den tidigare osäkerheten om initiering och kommunflöde. Det här är fortfarande en lokal provintegration, inte en färdig ritfunktion eller en publicerad P5.2-version. Tidigare P5.2-tillståndslogik och textändringen i `index.html` har bevarats.

**Aktuellt 9 november 2026:** P5.1 är sammanslaget genom [PR #19](https://github.com/gislab-se/platsorientering/pull/19), commit `a0ee551`, och automatiskt publicerat. CI och publiceringsworkflow lyckades; den publika sidan och JS/CSS verifierades med HTTP 200. Det är inte ett slutfört interaktivt Edge-prov på den publika versionen. Platsökningen behåller sin befintliga avgränsning; ett förslag om filtrering av platstyper inväntar Gabrielas avstämning med Henrik.

**P5.2, första lokala delsteget:** på `feat/5-2-ritat-omrade-state` kan områdestillståndet ta emot och ersätta ett eget område med `selectDrawnArea(geometry, geometryCrs)` samt rensas med `clear()`. Inkommande geometri kräver uttryckligt belagt EPSG:4326 i longitud–latitud-ordning. Befintlig grundvalidering avvisar bland annat tomma/öppna ringar och fel CRS; avvisad geometri ger ett felresultat utan att ändra tidigare val. Giltigt val och rensning avbryter kommunanrop, ignorerar sena svar och rensar P4-statistik via befintlig prenumeration. Radering återställer inte föregående kommun.

Detta är stöd i tillståndslagret, inte en användbar ritfunktion i gränssnittet. `main.ts`/kartpanelen är ännu inte anpassade för ritade områden. Ritverktyg, fullständig topologisk kontroll (bland annat självskärningar och hålens läge), mobil-/tangentbordsprov och P6:s befolkningsanalys återstår. Inga geocode-koordinater eller nya beroenden används. Kontroll: `npm.cmd test` gav 140/140 godkända runtime-tester, inklusive 22 nya, samt godkända typkontrakt. TypeScript och produktionsbygge med `npm.cmd run build -- --base=/platsorientering/` passerade. Testkörning och bygge behövde köras utanför sandlådan efter `spawn EPERM`. Inget nytt browserprov eller någon publicering av P5.2 har gjorts.

Följande daterade P5.1-statusar beskriver läget före PR #19:s merge och publicering.

**P5.1 klar lokalt inom avgränsningen, 9 november 2026:** Gabriela har bekräftat att det beskrivna Edge-flödet fungerar: kommungrupper och antal, kommunfilter samt bevarat Uppsala-val fram till uttryckligt val av Vallentuna. TypeScript och produktionsbygge med bas-URL `/platsorientering/` passerade den 9 november. Senaste runtime-/browserresultat från den 8 november är 118/118 respektive 18/18 godkända; dessa tester upprepades inte för denna dokumentationsuppdatering. Commit, push och PR återstår. Hela P5/Issue #5 är fortsatt ofärdigt.

**P5.1-avgränsning, 8 november 2026:** Gabriela har valt att avsluta denna lilla fas med platsökning för kommunval: träffarna grupperas per kommun och varje grupp visar antalet poster i det aktuella API-svaret. Antalet är inte ett verifierat antal unika fysiska platser eller samtliga matchningar i kommunen. Högst 20 träffar visas per sökning; kommunfilter kan användas för att avgränsa sökningen. Modellen behåller alla fullständiga poster i `hits`, även vid identiska namn och kommuner; UI sammanfattar dem med unika textetiketter och räknar samtliga poster.

Markörer, exakt geografiskt platsval, separat Platsinformation och ytterligare geografisk särskiljning ingår inte i denna fas. Geocode-koordinaternas CRS är fortsatt obekräftat och koordinaterna används inte för karta eller analys. Ett uttryckligt val av kommun följer P3/P4:s befintliga flöde och visar kommunstatistik, aldrig statistik för ett enskilt ortnamn. Detta avslutar inte hela Issue #5/P5. Arbetet finns endast lokalt på `feat/5-1-platsokning`; Gabrielas Edge-bekräftelse den 9 november redovisas ovan.

Kontroll 8 november 2026 efter avgränsningen: `npm.cmd test` gav 118/118 godkända runtime-tester och godkända typkontrakt. I isolerad Edge passerade 8/8 plats-UI-prov och 10/10 befintliga kommunpanelprov. Det nya browserprovet använder syntetiska svar och bekräftar att fyra likadana namn inom samma kommun ger en grupp med fyra visade träffar, en kommunvalknapp och ingen automatisk ändring av kommunvalet. Browserkörningen gjorde inga externa API-anrop. Ingen produktkod ändrades vid denna kontroll; inget nytt produktionsbygge, live-API-prov eller fysiskt mobilprov gjordes.

**P5.1 lokalt, 7 november 2026:** första delen av Issue #5 finns på `feat/5-1-platsokning`. Öppna Sök ort eller plats under Välj område, skriv ett namn och tryck Sök plats. Högst 20 API-träffar grupperas per kommun, med ett frivilligt kommunfilter. Endast ett uttryckligt kommunval hämtar gräns och kommunstatistik genom befintligt P3/P4-flöde. Att skriva, söka, få tomt svar eller sökfel ändrar inte det bekräftade kommunvalet. Ändrad fråga/filter avbryter gamla sökningar och sena svar ignoreras. Attribution och begränsad träfftäckning visas.

Detta är platsökning för att hitta en kommun. Ingen enskild platspunkt väljs eller markeras, eftersom geocode-koordinaternas CRS är obekräftat. Exakt platsval, regioner, sammansatta områden och polygonritning återstår i P5. Arbetet är inte committat, mergat eller publicerat. Se [P5.1](ROADMAP.md#p51--platsökning-för-kommunval).

Kontroller 7 november: 116/116 runtime-tester, typkontrakt och produktionsbygge passerade. I isolerad Edge passerade sju nya plats-UI-prov och tio befintliga kommunpanelprov. Ett liveflöde från localhost verifierade att Fridhem-sökningen bevarade Uppsala tills Vallentuna `0115` valdes med Enter, varefter dess kommunstatistik visades. Emulerad mobilbredd 390 px gav dokumentbredd 390 px. Fysisk mobil och alla kommuner/felvägar har inte liveprovats.

P4-avslut: PR #18 (`8a0daf5`) är mergat och Issue #4 är stängt. Följande publiceringskontroll föregick avslutet och starten av P5.1.

**Verifierat 7 november 2026:** P4 är sammanslaget till `main` genom [PR #16](https://github.com/gislab-se/platsorientering/pull/16), commit `50fe0e3`, och automatiskt publicerat. De efterföljande UI-förbättringarna är sammanslagna genom [PR #17](https://github.com/gislab-se/platsorientering/pull/17), commit `d7e63eb`, och ingår i den nuvarande [GitHub Pages-versionen](https://yakimovskagabriela-ctrl.github.io/platsorientering/). Projektkontroller och publiceringsworkflow lyckades för båda committarna. Issue #4 var fortfarande öppet vid GitHub-kontrollen och stängs inte genom denna dokumentationsuppdatering. P5 är inte påbörjat.

UI-förbättringarna från PR #17: panelens rubriker är Välj område, Välj data och Resultat och analys, utan stegetiketter. Vald kommun har en liten etikett och större namn/kod. Statistiken visas en gång under valet, med två mått bredvid varandra och tätheten nedanför på desktop, följt av Källa: SCB och kartgränskällan. Källraden visas inte under statistikens laddning. På smala skärmar staplas måtten. Referenstider, licenser, CKM och originalnoter finns i den normalt stängda delen Källor och begränsningar. Gränssvarets attribution visas även i Leaflet. Sökhjälpen finns kvar för hjälpmedel men är visuellt dold. En enda sökträff väljs direkt efter Sök kommun eller Enter; flera träffar visas för val. Att bara skriva ändrar inte valet. Datakällor, API-anrop och kartval är oförändrade.

Den publika sidan och dess refererade JavaScript/CSS svarade med HTTP 200 den 7 november. JavaScript innehöll kommunstatistik och TAB628-referens. Det är en HTTP-/resurskontroll, inte ett nytt interaktivt browserprov. Se [publiceringsunderlaget](docs/DEPLOYMENT.md#verifierad-publicering-av-p4-och-pr-17-7-november-2026).

### Historiskt P4-underlag före merge

Följande daterade uppgifter beskriver utvecklingen före merge och ordinarie publicering. Formuleringar om ej sammanslaget eller ej publicerat gäller det dåvarande läget.

P4-bedömning 6 november 2026: leveransen är klar enligt den avgränsning Gabriela återrapporterat efter samtal med Henrik. Hon har visat Kommunöversikt för Henrik och fått hans godkännande. De använder senaste dokumenterade gränsunderlag och accepterar att gränsårgången förblir okänd när uppgift saknas; appens upplysning om osäkerheten behålls. Detta bekräftar inte geografisk överensstämmelse och omfattar inte senare rumslig analys. Se [P4-bedömningen](ROADMAP.md#avslutsbedömning-6-november-2026) och [beslutet](docs/DECISIONS.md#p4--accepterad-metadataosäkerhet-och-godkänd-demonstration-6-november-2026). Ingen merge av PR #16 eller stängning av Issue #4 görs genom denna dokumentationsändring. Äldre daterade uppgifter om återstående demonstration och gränsverifiering ersätts av denna bedömning för P4.

Offentlig P4-förhandsversion för Henriks granskning, publicerad och verifierad 6 november 2026: https://yakimovskagabriela-ctrl.github.io/platsorientering/p4/ . Endast byggartefakten från `9cfc0db` publicerades separat under `p4/`; ingen merge av PR #16 eller stängning av Issue #4 har gjorts. HTTP-/resurskontroll och verkligt Edge-flöde för Uppsala och Malmö är godkända. Gränsårgången är fortsatt okänd. Demonstrationen är genomförd och Henrik har godkänt Kommunöversikt enligt Gabrielas bekräftelse. Se [publiceringsunderlaget](docs/DEPLOYMENT.md#p4-förhandsversion-för-henrik-6-november-2026). De daterade statusarna nedan beskriver utvecklingsläget före förhandsversionens publicering.

P4 lokalt, 4 november 2026: Kommunöversikt följer P3:s bekräftade kommunval från sökning eller kartklick. Den hämtar TAB628-statistik för 2025 och visar folkmängd, officiell landareal och publicerad täthet med enheter, referenstider och SCB-källänk. Laddning, saknade/sekretessmarkerade värden och fel visas separat. Ett nytt val rensar gamla siffror och avbryter föregående statistikanrop; sena svar kan inte ersätta det nya valet. SCB-fel ändrar inte P3:s val eller karta. Gränsårgången är fortsatt okänd och geografisk överensstämmelse utlovas inte. Inget befolkningsrutlager är infört.

Kontroller för panelkopplingen: 110/110 runtime-tester och typkontrakt samt TypeScript/produktionsbygge passerade. Nio separata browserprov passerade i isolerad Edge på localhost, inklusive formatering, saknade värden och tidigare sökprov. Ett verkligt appflöde med sökval av Uppsala `0380` visade 249 726 invånare, 2 193,84 km² och 113,8 invånare/km² med datum, källa och begränsningar. Kommunbyten/sena svar är testade med simulerade svar; inget nytt automatiserat liveprov av kartklick, Malmö, Kiruna eller mobil gjordes för denna panelkoppling. Gabriela har därefter bekräftat att kartan fungerar på localhost; den manuella kontrollens exakta omfattning är inte dokumenterad. Demonstrationen är genomförd och Henrik har godkänt Kommunöversikt enligt Gabrielas bekräftelse. Panelkopplingen hör till P4-grenen och är ännu inte sammanslagen till `main` eller publicerad som webbplats.

Prova lokalt med `npm.cmd run dev`: välj Uppsala under Välj område och kontrollera värden/datum i kommunöversikten. Byt till Malmö och kontrollera att gamla siffror försvinner under laddningen. Prova även kartval och nätverksfel. Kartgränsen och statistikens källor ska visas åtskilda.

### Tidigare P4-delsteg

Följande kontroller beskriver läget före den nya panelkopplingen.

Panelkontroll 4 november 2026: 103/103 runtime-tester, typkontrakt och produktionsbygge passerade. Browserrapporten visade 7/7 godkända kontroller, inklusive översiktens placering/text och tidigare kommunvalstester. Edge-processen gav samtidigt ett internt avslutningsfel; testresultatet lästes ur den returnerade HTML-rapporten. Ingen ny kontroll av verkliga kommungränser ingick.

`src/providers/scbTab628.ts` har dels en ren omvandling av TAB628-urvalet för 2025 till `MunicipalityStatistics`, dels `fetchTab628Statistics(code, signal, fetcher)` som hämtar tre mått för en kommun och skapar källmetadata. Hämtningen hanterar nätverks-/HTTP-fel, oläsbara svar och avbrott. Se testerna i `tests/scb-tab628.test.mjs`.

Kontroll 4 november 2026 efter den nya hämtningsfunktionen: 103/103 runtime-tester, typkontrakt, TypeScript och produktionsbygge passerade. De nya hämtningstesterna använder simulerade svar utan nätverk. Ett separat liveprov av `fetchTab628Statistics()` i Edge 156 på localhost för Uppsala, Malmö och Kiruna gav HTTP 200 och giltiga resultat för 2025, utan CORS-/nätverksfel eller JavaScript-undantag. Panelvisning och produktionsåtkomst ingick inte i SCB-provet. P4-committarna `56325a7` (omvandling), `ba38651` (hämtning), `6836cef` (panelgrund) och `d31ca6d` (statistikvisning) är pushade till GitHub-grenen `feat/4-tab628-adapter`, men P4 är ännu inte sammanslaget till `main` eller publicerat som webbplats.

### Etappstatus

| Del | Status |
| --- | --- |
| P1 – projektgrund | Implementerad och sammanslagen till `main` genom PR #10. Kartan visar OpenStreetMap och har zoom, panorering och återställning. |
| P2 – datakällor och kontrakt | Fem kriterier är bedömda som uppfyllda inom dokumenterad avgränsning. Slutkontroller 2 november 2026: 65/65 tester, typkontrakt, TypeScript och produktionsbygge godkända. Push till `feat/2-slutfor-datakallor` är genomförd och verifierad; [PR #14](https://github.com/gislab-se/platsorientering/pull/14) är squash-mergad till `main` i commit `9f93cc7`. Se [P2-checklistan](ROADMAP.md#p2--verifiera-datakällor-och-skriv-datakontrakt). |
| P3 – kommunval | Funktionalitet och avgränsade P3-kontroller är klara: namn-/kodsökning för 290 kommuner, kartval, gemensamt tillstånd, markerad gräns/centrering och tydliga laddnings-/felmeddelanden. Gabriela har godkänt localhost-flödet i Uppsala, Malmö och Kiruna (2584). P3:s slutkontroll gav 90/90 runtime-tester samt godkänt TypeScript/bygge. P3 är squash-mergat till `main` genom PR #15 i commit `d094387`; detta innebär inte i sig verifierad webbpublicering. Gränsårgång och lookup-CRS förblir obekräftade. |
| P4 – kommunstatistik | Leveransen är klar enligt Henriks godkännande och dokumenterad avgränsning. PR #16 är sammanslaget i `50fe0e3` och publicerat; efterföljande UI-förbättringar från PR #17 i `d7e63eb` är också publicerade. Issue #4 var öppet vid kontrollen 7 november. Gränsårgång och geografisk kompatibilitet förblir obekräftade. |
| P3.1a – lokal kommunförteckning | SCB-lista med 290 namn/koder och testbar namn-/kodsökning finns i commit `174df1b`, pushad på `feat/3-1a-kommunregister`. |
| P3.1b – sökning i panelen | Namn-/kodsökning och val av träff i Välj område finns i commit `0926f33`, pushad på `feat/3-1b-kommunval-sokning`. Återanvänder samma kommunval som kartklick. |
| P3.2 – gemensamt tillstånd | På `feat/3-2-gemensamt-tillstand`, från `0926f33`: ett gemensamt val med `AreaOfInterest` styr karta och panel. Söktext hålls separat. 87/87 runtime-tester, TypeScript och bygge passerade 3 november 2026. Sex browser-UI-tester, tangentbord och syntetiska browserprov av valbyten/fel passerade. Gabriela har den 3 november godkänt alla fyra manuella localhost-kontroller: byte mellan Uppsala och Malmö med gräns/centrering/panel, söktext utan nytt val, kartval med bevarad söktext samt klick utanför Sverige som tar bort den gamla gränsen. |
| P3.3 – felmeddelanden | Svenska meddelanden för nätverksfel och ogiltig JSON vid gränshämtning finns i commit `2382d4b`, pushad på `feat/3-3-felmeddelanden`. Gabriela har godkänt Offline-felet och återhämtning med nytt val av Uppsala efter No throttling. |
| Senare funktioner | Befolkningslager och analys visas som planerade. Regioner, sammansatta och ritade områden är ännu inte implementerade. |
| Publicering | P4 och PR #17 är automatiskt publicerade på [GitHub Pages](https://yakimovskagabriela-ctrl.github.io/platsorientering/). Nuvarande källcommit är `d7e63eb`; sidan och refererade JS/CSS gav HTTP 200 vid kontroll 7 november 2026. |

Källkodsrepot är privat och ligger på `gislab-se/platsorientering`. En push till dess `main` bygger appen och överför endast den kontrollerade `dist/`-artefakten till det publika repot `yakimovskagabriela-ctrl/platsorientering`. Automatiken lyckades för P4 och PR #17; det äldre dokumenterade 403-felet är historik. Slutpublicering på **gislab.se** sker i projektets slutskede.

### P2 – godkänt källval och faktisk funktion, 2 november 2026

kart-api är vald för kommunval och visningsgränser; SCB TAB628 för folkmängd, landareal och täthet för 2025 med direkt browseråtkomst; SCB WFS `stat:befolkning_1km_2025` för 1 km-befolkningsrutor med direktåtkomst som inledande riktning. Se [beslut och villkor](docs/DECISIONS.md).

P2-läget före P4: kart-api-uppslag och polygonvisning var implementerade; platsökningsadapter utan gränssnitt, datakontrakt, runtime-validering och testfixturer var förberedda. SCB-kopplingen och kommunstatistikvisningen har därefter levererats i P4 enligt status ovan. Befolkningsrutlager och rumslig analys är fortsatt planerade.

TAB628 har ett verkligt Edge-prov från localhost den 1 november och ett Node-uttag för 290 kommuner/870 värden den 2 november. WFS har ett äldre redovisat browserprov med tre features (exakt datum/original-URL saknas) och Node-prov av 17 paginerade objekt den 28 oktober. Node genomdriver inte browser-CORS. Lookup/geocode-CRS, gränsårgång och geografisk kompatibilitet är inte verifierade; WFS-kvoter, ID-/nullhantering, koordinattransformation och produktionsåtkomst kvarstår inför beroende P3–P6-arbete. Se [källunderlaget](docs/DATA_SOURCES.md).

## Planerad första version

### Prova det lokala kommunvalet

Starta med `npm.cmd run dev`. Vänsterpanelen visar **Välj område**, **Välj data** och **Resultat och analys**. Klicka inom en svensk kommun: kommunens namn och kod visas och polygonen markeras grönt. Klicka på en annan kommun för att byta. Alternativt skriv kommunnamn eller exakt fyrsiffrig kod, tryck **Sök kommun** eller Enter. En enda träff väljs direkt; vid flera träffar väljer du en kommun med namn och kod. Tab flyttar mellan sökfält, sökknapp och resultatknappar; Enter eller mellanslag aktiverar en resultatknapp. Att bara skriva, en tom fråga eller en sökning utan träff ändrar inte det bekräftade valet. Prova `Uppsala`, `0380`, `upp` (flera träffar), `Luleå`, `Älmhult`, `Örebro` och ett påhittat namn. Prova också snabba byten, en okänd kod och en punkt utanför Sverige. Ett äldre svar ska inte ersätta det senaste valet.

**P3-slutbedömning 3 november 2026:** Gabriela har bekräftat fungerande kommunval, gränsvisning, centrering och panel i Uppsala, Malmö och nu även Kiruna `2584` på localhost. Hon har också godkänt separat söktext, byte genom kartklick, rensning efter klick utanför Sverige samt Offline-fel och återhämtning efter No throttling. De senaste automatiska kontrollerna gav 90/90 runtime-tester och godkänt TypeScript/produktionsbygge; sex separata browser-UI-prov och verkligt tangentbordsval är tidigare godkända. Ingen kontroll har upprepats för denna dokumentationsuppdatering. Det är inte en livekontroll av alla 290 kommungränser. Bredare browser-/mobil- och helflödeskontroller hör till fortsatt kvalitetsarbete, bland annat P7. Se [P3-bedömningen i ROADMAP](ROADMAP.md#p3--välj-kommun-och-visa-rätt-område).

För panelens separata offline-browserprov: öppna `/tests/municipality-search-ui.html` på samma dev-server. Sidan kör tio tester i riktig browser, inklusive Kommunöversikt, statistikformatering/saknatillstånd och att alla 290 koder skickas direkt till valcallbacken. Den kräver inget kart-api- eller SCB-anrop och ingår inte i produktionsbygget. `npm.cmd test` typkontrollerar även browser-testkoden men kör inte browserproven. Den 2 november 2026 passerade den dåvarande sidan i isolerad Edge tillsammans med separat styrning av verkliga Tab/Enter/Space-nedtryckningar. Ett begränsat liveprov i appen verifierade sökval och ritad gräns för Uppsala och Upplands Väsby; det är inte ett prov av alla kommunpolygoner eller ett nytt belägg för deras årgång.

P3.2, lokalt 3 november 2026: både sökträffar och kartklick går via `src/state/areaSelection.ts`. Tillstånden är inget val, laddning, bekräftat område, tomt uppslag och fel. Ett bekräftat område använder befintligt `AreaOfInterest` med validerad geometri, källa, hämtningstid och uttryckligen okänd gränsårgång/referenstid. Nytt val tömmer föregående område direkt; karta, panel och områdestext uppdateras från samma tillstånd. `AbortController` och `requestId` skyddar fortfarande mot sena svar och fel. Sökfältets text är en separat fråga och skrivs inte över av kommunvalet. Att skriva eller söka utan att välja en träff ändrar inte det bekräftade området, även om sökningen saknar träffar.

Prova P3.2: välj Uppsala, skriv `Malmö` utan att välja och kontrollera att Uppsala fortfarande är markerad. Välj sedan Malmö och kontrollera att både panel och gräns byts och kartan centreras. Klicka därefter på en annan kommun: söktexten ska ligga kvar, men bekräftat namn/kod och gräns ska följa kartvalet. Prova snabba byten och ett kartklick utanför Sverige; under laddning och efter tomt uppslag/fel ska ingen gammal gräns eller områdesinformation visas.

P3.2-kontroller: 12 nya offline-tester täcker tillståndsbyten, abort, sena polygon-/uppslagssvar och sena fel; totalt 87/87 runtime-tester passerade tillsammans med typkontroll/bygge. I isolerad Edge passerade de sex UI-proven och verkligt Tab/Enter/Space-val igen efter ändrad sökfälthantering. Ett separat tillfälligt browserprov med syntetiska API-svar verifierade kart-/sökval, oberoende söktext, rensning vid laddning/tomt/fel och skydd mot sent svar. Det provet gjorde inga liveanrop till kart-api och är inte ett nytt belägg för API-tillgänglighet, CRS eller gränsårgång; testverktyget ligger utanför Git i `.local`.

Historiskt P3-läge före merge av PR #15: kommungränsen hämtades via kart-api och var förenklad för visning, med okänd gränsårgång. Lookup-indatas CRS var inte officiellt bekräftat; P3-kontrollerna bekräftade varken detta CRS eller geografisk årgångsmatchning med SCB. Ingen befolkningsstatistik eller analys utfördes i den dåvarande P3-versionen. P3-funktionerna fanns då på arbetsgrenen, och den tidigare publiceringen innebar inte att dessa tillägg var publicerade. P4:s kommunstatistik ingår nu i `main` och den publika versionen enligt aktuell status ovan.

Historisk P2-/publiceringsstatus före merge av PR #14: slutkontrollerna den 2 november 2026 gav 65/65 godkända tester samt godkänd typkontroll och produktionsbygge. P2-kompletteringarna var pushade på P2-grenen och ingick i PR #14, men var vid den statusnoteringen ännu inte mergade eller publicerade. Kontrollerna upprepas inte för denna P3-dokumentationsuppdatering.

P3.3, 3 november 2026 på `feat/3-3-felmeddelanden`, från `5b21ea5`: nätverksfel vid kommungränshämtning visas som ”Kommungränsen kunde inte hämtas. Kontrollera internetanslutningen och försök igen.” Ogiltig JSON visas som ”Svaret med kommungränsen kunde inte läsas. Försök igen senare.” Avbrott, HTTP-fel och befintlig datavalidering behåller sin tidigare hantering. Tre nya offline-tester täcker nätverksfel, ogiltig JSON och bevarat avbrott under anrop/läsning; totalt 90/90 runtime-tester samt typkontroll/bygge passerade. Gabriela har godkänt den manuella localhost-kontrollen: Offline-läget gav rätt svenskt nätverksmeddelande; efter återgång till No throttling och nytt val av Uppsala visades kommungränsen korrekt. Ogiltig JSON har verifierats automatiskt, inte manuellt i browsern.

### Mål för kommande etapper

- Täcker Sverige och fungerar för olika platser utan kodändringar.
- Låter användaren söka plats och välja kommun. Regioner, sammansatta områden och ett eget ritat område införs stegvis.
- Visar befolkning och befolkningstäthet för kommuner samt ett lager med befolkningsrutor.
- Ger en enkel och metodmässigt tydlig sammanställning för ett ritat område.
- Visar källa, referensår, enhet och begränsningar nära resultatet.
- Fungerar på dator och mobil och förklarar saknade data och tillfälliga API-fel.

Havsnivåanalys ingår i en senare etapp. Det första fungerande delmålet är mindre: välj en kommun och se befolkning och täthet med källa och år.

## Kom igång

Projektet använder Node.js 24 (exakt version i `.nvmrc`) och npm. På Windows kan Node.js LTS installeras med `winget install --id OpenJS.NodeJS.LTS --exact`. Öppna en ny terminal efter installationen och kontrollera `node --version` och `npm.cmd --version`.

Följ [startguiden](docs/GETTING_STARTED.md). Beroendena är låsta i `package-lock.json`. Efter kloning:

```powershell
npm.cmd ci
npm.cmd run dev
# I en separat terminal:
npm.cmd run typecheck
npm.cmd run build
```

`npm.cmd run dev` visar en lokal adress i terminalen. Öppna den i webbläsaren; stoppa servern med Ctrl+C. `npm.cmd run build` kör också typkontroll och skapar `dist/`. `npm.cmd run preview` visar byggresultatet lokalt. `npm.cmd` undviker att PowerShell försöker köra npm som ett blockerat PowerShell-skript.

Historiskt verifierat för P1 på Windows med Node.js 24.20.0 och npm 11.19.0: ren installation i en separat kopia, typkontroll, produktionsbygge, serverstart och HTTP 200. Gabriela har kontrollerat kartvisning, zoom, panorering, återställning och smal layout. P1 är senare sammanslaget till `main`. Se [P1-guiden](docs/P1_STEG_FOR_STEG.md) för de daterade kontrollerna och [ROADMAP](ROADMAP.md) för aktuell status. Fysisk mobil är ännu inte dokumenterat testad.

```powershell
git clone https://github.com/gislab-se/platsorientering.git
cd platsorientering
git status
```

Du behöver GitHub-behörighet till det privata repot. En eventuell inbjudan måste accepteras före kloning. Kontrollera alltid aktuell gren och lokala ändringar med `git status` innan du fortsätter.

## Läsordning

| Fil | Innehåll |
| --- | --- |
| [PROJECT_BRIEF.md](PROJECT_BRIEF.md) | Användare, ansvar, omfattning och leveranskrav |
| [AGENTS.md](AGENTS.md) | Instruktioner till AI-agenter och språkregler |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Teknik, modulgränser, dataflöde och GIS-principer |
| [ROADMAP.md](ROADMAP.md) | Uppgifter i genomförandeordning och acceptanskriterier |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Grenar, pull requests och klartkriterier |
| [docs/DATA_SOURCES.md](docs/DATA_SOURCES.md) | Datakällor, API-utvärdering och källregister |
| [docs/ANALYSIS_METHODS.md](docs/ANALYSIS_METHODS.md) | Befolkning, täthet och gränsrutor |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Stegvis publicering via GitHub och senare gislab.se |
| [docs/DECISIONS.md](docs/DECISIONS.md) | Beslut, antaganden och öppna frågor |
| [docs/HANDOVER.md](docs/HANDOVER.md) | Mall för drift och överlämning |

## Teknik och tidigare arbete

Startförslaget är TypeScript, Vite och Leaflet med en statisk webbklient. API:er nås via egna adaptrar. Om data kräver hemliga nycklar eller saknar stöd för webbläsaranrop utvärderas en liten serverdel separat. Ingen infrastruktur behöver beställas för dokumentationsfasen.

Tidigare [DeSO- och befolkningskarta](https://github.com/yakimovskagabriela-ctrl/deso-karta) är referensmaterial. Kod och data återanvänds först efter kontroll av ursprung, metod och licens. Gabrielas [arbetsanteckningar i Drive](https://docs.google.com/document/d/1TzR5KzWUZ3Y8RgUgbUhuKB2iizMhvl8vjXnUid1qgpY/edit) ger praktikbakgrund och kan kräva separat åtkomst.

Ingen öppen källkodslicens är beslutad. Datakällornas respektive villkor gäller oberoende av repots synlighet.
