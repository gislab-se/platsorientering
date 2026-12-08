# Beslut och öppna frågor

## Administrativa områden – modell först, verkliga kartval spärrade, 8 december 2026

Gabriela godkänner endast det föreslagna minimisteget med fristående modell, validering och simulerade tester. Geografiskt län och regional organisation får olika typer; organisationsidentitet används inte som bevis för länsgeometri. Ett sammansatt kommunurval behåller unika verifierade kommunidentiteter och varje ursprunglig geometri/källa/årgång. Okänd geometriårgång förblir okänd, och olika deklarerade årgångar/källprodukter ger en uttrycklig kompatibilitetsspärr. Ingen dissolve, gemensam geometri eller sammansatt P4-statistik införs.

Detta första steg har ingen UI-/kartkoppling och ändrar inte P1–P4, P5.1/P5.2, toolbar, blå polygon eller historik. Verkliga län kräver fortsatt verifierade källidentifierare/gränser/årgångar; sammansatta områden kräver gemensamt bekräftat gränsunderlag. Kompletta deklarerade metadata i syntetiska tester får inte beskrivas som verifierade verkliga områden. Hela P5 förblir ofärdigt enligt ROADMAP. Inga nya uppgifter, källhämtningar, bibliotek, hosting eller Git-publiceringsåtgärder påbörjas i detta steg.

## P5.1 – kompakt lista utan ny infrastruktur, 8 december 2026

Efter egen godkänd Edge-kontroll ber Gabriela om en kompaktare resultatlista och en bedömning av vad som saknas för verklig sökning. Bara listpresentationen ändras: kort namn-/kontextetikett, kommun/län, mindre typ-/OSM-rad och bevarad full tillgänglig kontext. Platsdata, markörer, val, P4 och P5.2 lämnas orörda. TypeScript och 28/28 lokala Edge-kontroller passerade. Ingen ny bibliotek-/API-undersökning, livehämtning eller infrastruktur införs. Kärnan är inte en färdig driftsatt tjänst: hosting, verklig lagrings-/låskoppling, HTTP-transport/endpoint och frontendens riktiga sökprovider/söktillstånd återstår. Dessa dokumenteras som beroenden och införs inte utan nästa avgränsade uppgift.

## P5.1 – lokal resultatlista och kartpunkter med fasta provdata, 8 december 2026

Gabriela godkänner lokal resultatlista, konkret platsval och Leaflet-markörer med de fyra tidigare observerade Fridhem i Vallentuna. Sökningen simuleras med fasta OSM-poster och märks tydligt som lokal provfunktion, inte produktionssökning. Den befintliga ordinarie kart-api-sökningen lämnas kvar. Platsval äger egen state/markörer/Platsinformation och får inte ändra kommun, P4, blå polygon eller historik. Inga nya färger, toolbarändringar eller GIS-kommandon införs. Under en pågående geometrisession blockeras platsval och markörerna släpper igenom pekarhändelser till kartan. Först ett uttryckligt platsval centrerar på dess punkt; upprepat val visar samma punkt igen efter panorering.

Endast DEV laddar provmodulen och dess data; produktions-JavaScript innehåller inte Fridhem-utdraget eller Nominatim-transport. Hosting och verklig tjänsteadapter återstår före offentlig sökning. Testutfall: 357/357 runtime-tester och 26/26 lokala Edge-kontroller, TypeScript/bygge godkända. Tidiga Edge-harnessfel i för brett URL-filter, serialisering av Leaflet-returvärden och automatisk skroll/klickposition rättades; rättad skriptkörning gav inga oönskade API-försök eller JS-undantag. Ingen produktions-/fysisk mobilkontroll eller publicering gjordes.

## P5.1 – förbered centraltjänsten utan offentlig anslutning, 8 december 2026

Gabriela väljer att förbereda tjänsten som en oberoende komponent med simulerade tester medan hosting saknas. Den lokala tjänstekärnan har cache, globalt koordinationskontrakt, avbokning, timeout och Retry-After; endast testadapter för gemensam lagring finns. Ingen HTTP-server, riktig transport, publik anslutning eller hemlighet införs. Hosting måste senare tillhandahålla varaktig policy/cache, globalt exklusivt lås med säker återhämtning och begränsad kö. Två oberoende minnesräknare eller en vanlig serverless-instans per anrop godtas inte som ersättning. Produktionsgarantin är tills vidare uttryckligen obekräftad. Resultatlista/platsval/Leaflet följer som separat steg; P4, P5.2 och tidigare index.html-textändring bevaras.

## P5.1 – fristående OSM-platsmodell, 7 december 2026

Gabriela driver denna del självständigt och har valt att fortsätta med OSM som underlag för konkret platsval. Första genomförda delsteget är en neutral platsmodell, ett sökproviderkontrakt och en ren parser med automatiska tester. Befintlig platsökning, kommunval, P4, blå polygon, historik och UI är inte inkopplade eller ändrade. Källobjektens identitet och dokumenterade CRS ger inte en garanti för fysisk platsidentitet, fullständighet eller aktuell lägesnoggrannhet.

Publik Nominatim-integration får inte använda separata klienträknare som globalt skydd. Planen är en central tjänst med delad cache, sammanslagning av identiska frågor och en gemensam kö med minst 1,1 sekund mellan utgående anropsstarter. Omstart, 429-spärr och eventuell framtida skalning måste omfattas av samma skydd. Ingen centraltjänst, hosting, registrering eller publicering har genomförts i detta delsteg. [Användningsregler](https://operations.osmfoundation.org/policies/nominatim/).

## P5.2 – tydligt åtskilda panelsektioner, 5 december 2026

Gabriela konstaterar att rubriken VALT OMRÅDE – Eget område direkt ovanför kommunstatistiken fortfarande är missvisande trots separata valkanaler. UI-delningen som tidigare endast föreslagits genomförs nu. Två semantiska sektioner visar polygonens status respektive kommunens SCB-data. Polygonsektionen innehåller bara Eget område/Bekräftat. När båda finns visar kommunsektionen Referenskommun: namn (kod), en tydlig förklaring om att siffrorna gäller kommunen och samtliga befintliga mått/källor/referenstider. Utan polygon döljs dess sektion och kommunrubriken blir Vald kommun. Ingen statistik flyttas till polygonen och inga GIS-, P4-beräknings-, historik-, legend- eller zoomregler ändras.

Vite på 127.0.0.1:5180 levererade före ändringen samma ofullständiga UI som fanns på disk. Efter ändringen kontrollerades nya HTML-sektioner/main-bindningar och HTTP 200; gammal servercache var inte orsaken. 279/279 runtime-tester, typkontrakt, TypeScript/bygge, 17/17 nya Edge-panelkontroller och 12/12 browserkomponenttester samt 35/35 simulerade regressionskontroller passerade utan JavaScript-undantag. Solna/Uppsala-provet använder enbart syntetiska testrektanglar och siffervärden; de är inga nya belägg för verklig geografi eller SCB-statistik. Provad skillnad mellan bevarat lager och synlig kartvy: samma blå polygon ligger kvar utanför vyn efter befintlig centrering på den nya kommunen. Panelen är visuellt granskad på desktop och 320 px. Inga live-kart-api-/SCB-anrop, bibliotek eller Git-publiceringsåtgärder. Tidigare lokala ändringar och den äldre index.html-textkorrigeringen är bevarade.

## P5.2 – oberoende kommunval och eget område, 5 december 2026

Gabriela godkänner att Vald kommun och Eget område hanteras oberoende. Ett lyckat kommunbyte ska enbart ändra grön gräns och kommunens P4; bekräftad blå geometri och dess Ångra/Gör om-historik ska bestå. Inget kommunbyte får registrera ett polygonsteg eller kapa Redo. Vid väntan/fel, inklusive 429, behålls tidigare bekräftad kommun och dess statistik. Detta ersätter det tidigare beslutet nedan om att ett lyckat kommunval skulle ta bort blått och registrera null.

Två separata prenumerationer införs i befintlig valmodul, med separat polygonrensning. Kartlagren uppdateras oberoende med identitetskontroll. Historikåterställning skriver enbart till polygonkanalen; varken kommun/P4 eller nätverk påverkas. Återställning av borttagen polygon fungerar även efter kommunbyte. När blått saknas kan en bevarad Redo-gren återställa det efter kommunbyte. Kommunöversikt visar kommunens namn/kod även när panelens aktiva område är Eget område; statistiken gäller hela kommunen. Ingen klippning, rumslig statistik, koordinatförskjutning eller ny bibliotekskoppling införs. Kartvyn centrerar fortfarande vald kommun; polygonen kan ligga utanför vyn utan att vara borttagen.

Kontroll: 279/279 runtime-tester, typkontrakt, TypeScript och produktionsbygge godkända. Äldre tester för det ersatta beteendet har skrivits om/sammanslagits; därför är totalsiffran lägre än tidigare 282. Lokal Edge: 35/35 kontroller med Fetch-interception och lokala gräns-/SCB-fixturer, plus 37/37 API-fria GIS-/toolbar-kontroller. A→B och A→B→A verifierar samma blå lager/koordinater, aktiv Redo, rätt kommun/P4/legend, borttagning och återställning. Befintlig cache/429/Retry-After, abort och gamla svar har också provats, liksom redigering/flytt, tangentbord och emulerad touch/mobilbredd. Inga live-kart-api-/SCB-anrop eller JavaScript-undantag. Det är ingen ny verifiering av verklig API-kvot, CORS eller offentlig webbplats; fysisk mobil återstår.

Under arbetet stoppades först Node-testprocesser av sandboxens EPERM; testerna kördes därefter med tillåten processåtkomst. Äldre testförväntningar och ett syntaxfel under testomskrivningen rättades före slutkörningen. Första Edge-körningen stoppade efter tio godkända kontroller eftersom hörnet som skulle dras låg utanför vyn efter kommuncentrering; endast testet anpassades genom att visa polygonens hörn före riktigt musdrag. Omprovet passerade samtliga 35 kontroller. Inga nya bibliotek, commit, push, PR, merge eller publicering. Tidigare lokala ändringar och index.html är bevarade.

## P5.2 – gränsklient och bevarad blå polygon vid fel, 4 december 2026

Gabriela godkänner en sidlokal minnescache för framgångsrikt hämtade/validerade kommungränser, delning av samtidiga anrop för samma kod, säker abort och 429/Retry-After utan automatiska återförsök. Cache returnerar oberoende kopior med originalattribution och hämtningstid. Sista konsumentens abort tar bort pågående post direkt och spärrar sena svar från att fylla cache. Upprepat pågående kodval startar inte om hämtningen. Cache omfattar bara kommungränser, inte lookup, platsökning eller SCB/P4.

Giltigt Retry-After tolkas som heltalssekunder eller HTTP-datum och spärrar nya nätverkshämtningar genom gränsklienten tills angiven tid. Cache kan användas under spärren; andra tjänster använder inte den. Saknat, felaktigt eller CORS-dolt värde ger ett begripligt meddelande utan påhittad deadline. Ingen timer eller automatiskt försök görs när tiden gått ut. [HTTP-kontraktet för Retry-After](https://www.rfc-editor.org/rfc/rfc9110.html#section-10.2.3) lästes 4 december 2026; ingen liveförfrågan gjordes till kart-api. Verklig kvot, reset-tid och CORS-exponering förblir obekräftade.

För att misslyckat kommunval/429 inte ska radera blått område görs även nödvändiga integrationsändringar i main.ts och busy-signaleringen i drawArea.ts. Ready med samma egna area behålls under väntan och fel, medan kontrollern är busy och felet kan visas i befintlig ritstatus. Samma kartlager, grön referens, popup, legend och historik bevaras. Endast lyckat kommunval ersätter blått och registrerar ett null-steg i historiken. P4-modulen, geometri-/historikmodulerna, toolbar, popup och legend ändras inte. Detta ersätter det tidigare beteendet där loading alltid tog bort blått område.

Kontroll: 282/282 runtime-tester, typkontrakt, TypeScript/produktionsbygge, 18/18 lokala Edge-klientkontroller med Fetch-interception samt 37/37 API-fria Edge-GIS-kontroller passerade. Testerna omfattar A→B/A→B→A, upprepat val, samtidighet, abort, sena svar, fel/ogiltiga data, cachekopior/hämtningstid, Retry-After-varianter, ingen automatisk retry, cache/P4 under spärr och bevarat blått lager/popup/legend/historik vid 429/annat fel. Tidiga kontroller hittade en TypeScript-typangivelse, gamla ofullständiga testfixturer, gamla förväntningar om borttagning vid fel och testets skillnad mellan stor/liten bokstav. Dessa rättades. Första Edge-försöket hade felaktigt tre SCB-kommuner i mocksvaret; endast mocksvaret begränsades enligt befintligt adapterkontrakt. Inga live-kart-api-/SCB-anrop eller nya bibliotek. Ingen commit, push, PR, merge eller publicering. Tidigare lokala ändringar bevaras.

## P5.2 – alltid vertikal toolbar och rättad statistiktext, 2 december 2026

Gabriela godkänner nu en fast vertikal layout på alla skärmar. Detta ersätter samtliga tidigare horisontella reservlägen. Alla åtta verktyg ligger i en kolumn under zoom till vänster med 18 px-ikoner och minst 44×44 px träffytor. Höjdbrist löses enbart genom intern vertikal skrollning. Horisontell logik/CSS/grid och dess schemalagda legendmätning tas bort. Storleks-/lagerändringar justerar maxhöjd utan att nollställa toolbarens skrollposition. Panelknappar återinförs inte.

Den kvarvarande dynamiska P4-vilotexten rättas till ”Välj en kommun under Välj område för att läsa kommunstatistik.” Detta är en textändring, ingen ändring av statistiklogik. Geometri, områdesval, Ångra/Gör om, kommunreferens, popup och legendmoduler bevaras; tidigare index.html-textändring bevaras också.

240/240 runtime-tester, typkontrakt, TypeScript och produktionsbygge passerade. Det separata Edge-provet `node .local/p52-geoman-edge-check.mjs --toolbar-layout` passerade 37/37 kontroller utan JavaScript-undantag. Kart-api-/SCB-anrop blockerades före navigation; varken verkliga anrop eller blockerade anropsförsök gjordes. Verklig Geoman-ritning/hörnredigering/flytt, Klar, Avbryt/Esc, borttagning, Ångra/Gör om, popup, tangentbord samt mus/emulerad touch provades. Toolbar var vertikal på 1280×900, 320×640, 667×375 och 390×844; alla åtta verktyg nåddes genom intern skrollning där det behövdes. Skrollning påverkade inte kartvy, polygon eller sidposition, och kartzoom fungerade utanför toolbaren. Desktop- och 320 px-bilder granskades visuellt.

Detta verifierar UI utan kommun-/statistik-API och ersätter inte ett live-P4-prov. Tidigare HTTP 429 är inte åtgärdat här; cache, deduplicering och 429-hantering kräver separat godkännande. Ingen ny biblioteksinstallation, commit, push, PR, merge eller publicering. Fysisk mobil återstår.

## P5.2 – horisontellt reservläge upptill, 2 december 2026

Gabriela korrigerar placeringen: horisontellt läge ska ligga uppe, inte nere. Toolbar placeras därför under zoom med extra marginal vid högre legend. En efterföljande bildrutemätning fångar legendens storlek efter lageruppdatering. Vertikalt läge, 44×44 px-träffytor, geometri, historik, P4, popup och legendfunktioner behålls.

240/240 runtime-tester passerade. Bygget stoppade först på TS2774 i en ny requestAnimationFrame-vakt; vakten korrigerades till typeof. Ombyggnaden fick inte körgodkännande, så TypeScript/bygge efter rättningen är inte bekräftat. Live-Edge stannade efter sju godkända initierings-/UI-kontroller på HTTP 429 vid Uppsala-gränsen, utan JavaScript-undantag. Inga omedelbara API-retryer eller adapterändringar gjordes. Ett separat läsbart UI-prov utan kart-api-/SCB-anrop är förberett med flaggan --toolbar-layout men startades inte när körgodkännandet saknades. Slutlig browserverifiering av topplaceringen återstår. Ingen commit, push, PR, merge eller publicering.

## P5.2 – horisontellt reservläge vid otillräcklig höjd, 2 december 2026

Gabriela godkänner horisontell layout om de åtta verktygen inte ryms vertikalt. Detta ersätter det tidigare beslutet om enbart vertikal toolbar vid platsbrist. Verktygsfältet är fortsatt vertikalt under zoom när det finns höjd. Reservläget ligger nere till vänster ovanför attributionen, med en rad vid tillräcklig bredd eller två balanserade rader på smal karta. Träffytorna förblir 44×44 px, ikonerna 18 px. Tillgänglig orientering uppdateras och vänster/höger stöds vid horisontell layout. Inget layoutbyte ändrar urval, geometri, historik, P4, popup eller legend.

Kontroll: 240/240 runtime-tester, typkontrakt, TypeScript/produktionsbygge och 177/177 lokala Edge-kontroller passerade. 320×640 gav 4×2, 667×375 gav 8×1 och 390×844 samt desktop behöll vertikalt läge. Alla verktyg var synliga utan skrollning och utan att täcka legend eller attribution i provade lägen. Tangentbord, mus/touch och hela befintliga GIS-flödet passerade utan JavaScript-undantag. Två nya automatiska tester täcker layoutbyte/återgång utan GIS-kommandon och horisontell tangentbordsnavigering. Fysisk mobil återstår. Tidigare lokala ändringar bevaras; ingen commit, push, PR, merge eller publicering.

## P5.2 – kompakt vertikal toolbar utan panelknappar, 2 december 2026

Gabriela bekräftar att de åtta verktygen fungerar vid manuell provning och väljer fortsatt vertikal placering till vänster under zoom. Verktygsfältet görs visuellt mer avskalat med 18 px-ikoner, mindre hörnradie/skugga och 6 px avstånd under zoom. Åtta separata 44×44 px-träffytor kräver minst 352 px plus ram; skrollning behålls vid faktisk platsbrist, men alla verktyg visas när höjden räcker. Ingen horisontell layout införs.

Gabriela godkänner att de dubblerade knapparna tas bort från panelen. Rita eget område behåller rubrik, kort instruktion och live-status. Ändringen i index.html är nu uttryckligen godkänd för detta UI-steg; den äldre separata textkorrigeringen under Resultat och analys bevaras. Kontrollern kan monteras utan panelknappar och toolbar-kommandona/fokus används genomgående, utan dolda ersättningskontroller. GIS-sessioner, validering, Ångra/Gör om, grön referens, popup, legend och P4 ändras inte. Inga nya bibliotek.

Kontroll: 238/238 runtime-tester, typkontrakt, TypeScript/produktionsbygge och 175/175 lokala Edge-kontroller passerade. Ett nytt regressionstest täcker kontrollern utan panelknappar. Edge-scriptet använder nu enbart toolbar och provar alla åtta funktioner, 18 px-ikoner, separata 44×44 px-träffytor, full synlighet utan desktop-skroll, 320×640/390×844/667×375, tangentbord samt mushjul/emulerad touch utan kartpåverkan. Inga JavaScript-undantag. Fysisk mobil och fullständig tangentbordsgeometri återstår. Ingen commit, push, PR, merge eller publicering.

## P5.2 – Ångra/Gör om och bevarad historik vid kommunbyte, 2 december 2026

Gabriela godkänner historik för enbart bekräftad blå geometri inklusive utan polygon. Giltig Klar för ritning/hörnredigering/flytt och uttrycklig borttagning ger steg. Avbryt, Esc, avvisad och oförändrad geometri påverkar inte historiken. Ny faktisk bekräftad ändring rensar redo. Ångra/Gör om delar befintlig kontrollmodul och validering; knapparna finns i samma vertikala toolbar, utan nya bibliotek eller ändring i `index.html`.

Förkontrollen visade att befintliga `areaSelection.selectMunicipality()` publicerar loading före anrop och `areaLayers.update()` då rensar både blått och grönt lager. Därför genomförs **inte** det tidigare förslaget att tömma historiken vid kommunbyte. I stället registreras övergången till utan polygon medan tidigare geometri bevaras, även vid fel/tomt kommunsvar. Återställning väljer bara eget område, behåller aktuell kommungräns som eventuell referens och rensar P4 genom befintlig logik. Historiken återställer aldrig äldre kommunstatistik eller tidigare kommungräns. Återställd polygon kan ligga utanför aktuell kartvy, eftersom historiksteget inte ändrar vyn. Historiken är inte beständig och försvinner vid sidomladdning/stängning.

Historikmodulen kopierar geometri och flyttar sin markör först efter lyckad återställning. Ångra/Gör om spärras under laddning och aktiva utkast; flyttningar före Klar bildar inga delsteg. P4, områdesval, lager-, popup- och legendmoduler ändras inte. Toolbar behåller 44×44 px-knappar och får intern skrollning. Dess höjd tar hänsyn till zoom samt radbruten attribution; skrollning ska inte zooma/panorera kartan eller flytta polygonen. Inaktiverat historikverktyg lämnar tangentbordsfokus till ett aktivt verktyg.

237/237 runtime-tester (16 nya jämfört med föregående 221), typkontrakt och TypeScript/produktionsbygge passerade. Tidiga Edge-prov upptäckte dels felaktiga testförväntningar om obligatoriskt skrollbehov när fältet rymdes, dels behovet att reservera höjd för radbruten attribution på 320 px. Testskriptets väntan/knappmätning förbättrades och toolbarens höjdberäkning kompletterades. Slutlig Edge-omkontroll passerade 172/172 på `http://127.0.0.1:5180/`, utan JavaScript-undantag. Provat: första polygonen/utan polygon, redigering/flytt/borttagning, återställning, redo-grenar, Avbryt/Esc/ogiltig Klar, kommunbyte utan P4-återställning, popup/legend, Enter/Space, 320×640/390×844/667×375 samt verkligt mushjul och emulerad touch för intern skrollning. Fysisk mobil och fullständig tangentbordsgeometri återstår. Inga Git-publiceringsåtgärder genomförs; tidigare lokala ändringar bevaras.

## P5.2 – lokal delcommit och Flytta område via kopia, 2 december 2026

Gabriela godkänner att färdig redigering, borttagning, toolbar och legend sparas före fortsatt arbete. Lokal commit `3f2b204` omfattar de föreslagna 16 filerna. Staged diff kontrollerades; den äldre textändringen från ”i steg 1” till ”under Välj område” i `index.html` samt ignorerade `.local/` hölls utanför. Ingen push, PR, merge eller publicering godkändes eller genomfördes.

Nästa godkända steg är Flytta område i samma vertikala Geoman-toolbar. Befintlig Geoman Free 2.20.8 har lagerbaserat `enableLayerDrag()`, `disableLayerDrag()`, `layerDragEnabled()` och `dragging()` i installerade typer och implementation; se [officiellt dragkontrakt](https://geoman.io/docs/leaflet/modes/drag-mode), kontrollerat 2 december 2026. Bara en separat kopia får dragläge. Befintlig kontrollmodul äger en enda session och återanvänder Klar/Avbryt/Esc, polygonvalidering, popupspärr och `selectDrawnArea()`. Kommunreferens och bekräftat original är fortsatt undantagna från Geoman. Ingen global dragning, hörnändring, snapping, klippning eller rotation införs genom flyttverktyget. Ingen ny biblioteksinstallation behövs.

Klar sparar först efter släppt drag och giltig geometri; Avbryt/Esc kastar kopian. Ett nytt kommunval avbryter kopian och följer ordinarie P4-flöde. Kommunstatistik överförs aldrig till flyttat område och inga extra API-anrop orsakas av flyttningen. Geoman flyttar hörnen med samma longitud-/latituddifferens; detta är inte en beräkning som bevarar exakta geodetiska längder eller ytor. Area/perimeter är fortsatt uppskjutet. Sex 44×44 px-kontroller kräver minsta karthöjd 360 px i stället för 320; befintligt panelupplägg behålls.

Kontroll: 221/221 runtime-tester (elva nya och utökad P4-integration), typkontrakt, TypeScript/produktionsbygge och 145/145 lokala Edge-kontroller passerade. Första runtime-körningen gav 220/221 på grund av saknad import i ett nytt test; importen rättades och samtliga passerade. Browserproven omfattar riktig mus, emulerad touch, Klar, Avbryt/Esc även under nedtryckt musknapp, syntetiskt ogiltig kopia, kommunbyte, popup/legend och P4, samt alla sex knappar vid 320×640/390×844/667×375. Inga JavaScript-undantag registrerades. Flyttsteget är ännu inte committat. Fysisk mobil, fullständig tangentbordsgeometri, Flytta kant och Ångra/Gör om återstår.

## P5.2 – legend för synliga bekräftade områdeslager, 2 december 2026

Gabriela godkänner ett kompakt vitt Felt-inspirerat kort uppe till höger i kartan, avskilt från zoom och Geoman till vänster. Kommunnamnet följer lagrets data. Enbart aktiv kommun visas som Namn – vald kommun; kommun med aktiv blå polygon visas som Namn – referens och Eget område; enbart ritad polygon ger endast Eget område. Utan lager döljs hela kortet. Efter borttagning av blå polygon visas en eventuell kvarvarande grön gräns fortsatt som referens. Utkast/ogiltiga former ändrar inte legendens bekräftade lagerinformation.

Legend är en presentationsfunktion. Områdesval, geometri, popupinnehåll/-logik och P4 ändras inte. Namn/visningsroll bevaras tillsammans med kartlagret och exponeras som kopierad metadata. Ett tidigt Edge-prov upptäckte överlapp med popupens stängningsknapp på mobil; enbart legendkortet flyttas nu undan vid kollision och återgår när popupen stängs. Gränsernas referenssystem/årgång eller statistikens geografiska giltighet ändras inte av legendtexten.

Kontroll: 210/210 runtime-tester, typkontrakt, TypeScript/produktionsbygge och 127/127 lokala Edge-kontroller passerade. Provat: samtliga legendtillstånd, dynamiska namn, säker text, linjefärger, klick utan kommunval, popup/touch, lång text och 320×640/390×844/667×375 utan verktygsöverlapp. Fysisk mobil återstår. Tidigare ändringar bevaras och ingen commit, push, PR, merge eller publicering ingår.

## P5.2 – permanent vertikalt Geoman-verktygsfält, första fem kontrollerna

Gabriela ersätter det tidigare förslaget om sessionsvis synlighet med en permanent vertikal Geoman-toolbar till vänster under zoom. Första godkända steget omfattar Polygon, Flytta hörn, Klar, Avbryt och Ta bort område. De är anpassade kontroller över samma områdeskontroller som vänsterpanelen, med lämpliga aktiva/inaktiva tillstånd. Inga parallella eller globala rit-/redigerings-/borttagningslägen får införas. Kommungränsen är fortsatt skyddad referens; bara en temporär kopia av eget område redigeras. P4 och befintlig popup bevaras. [Geoman toolbar-kontrakt](https://geoman.io/docs/leaflet/customize/toolbar) och installerade 2.20.8:s implementation/typer granskades.

Flytta kant, Flytta område, Ångra och Gör om ska senare byggas in i samma kontrollmodul; de är ännu inte implementerade. Ingen ny biblioteksinstallation görs. Befintliga panelknappar behålls som alternativ. Toolbar har svenska tillgängliga namn, 44 px träffytor, en tabbpunkt med piltangenter/Home/End, Enter/Space och dokumenterad återföring av fokus.

Kontroll: 200/200 runtime-tester, typkontrakt, TypeScript/produktionsbygge och 104/104 lokala Edge-kontroller passerade. Bekräftat: blandade panel-/toolbar-sessioner, giltig/ogiltig Klar, redigeringskopia, Esc, popup, borttagning, kommun-/P4-skydd, touch och små mobilvyer. Tidigt touchfel var fel träffpunkt efter mobil scrollankring; testet rättades med layout/paint-väntan och hit-test, utan produktändring för felet. Fysisk mobil och fullständig tangentbordsplacering/-förflyttning av hörn återstår. Tidigare lokala ändringar bevaras; ingen ny commit, push, PR, merge eller publicering ingår.

## P5.2 – Ta bort område behåller endast kommunreferens, 30 november 2026

Efter Gabrielas klartecken införs Ta bort område som separat lokal funktion. Den tar bort bekräftad blå geometri, dess popup och det aktiva valet, men behåller en eventuell ofylld grön kommungräns som visuell referens. Den tidigare kommunen blir inte aktiv igen och ingen P4-statistik återställs eller hämtas. Utan kommunreferens blir kartan utan polygonlager. Knappen är spärrad under laddning, ritning och redigering samt utan eget område. Fokus återgår till Rita område efter borttagning.

Befintliga `clear()` och P4-modulen ändras inte. Referensundantaget avgränsas till den synkrona UI-rensningen och gäller bara kartvisningens idle med ett befintligt ritat lager. Vanlig clear och nytt kommunvals loading/fel/tomt svar rensar fortsatt samtliga lager. Ny ritning återanvänder referensen; nytt uttryckligt kommunval ersätter den och visar endast den nya kommunens statistik. Ingen ny biblioteksinstallation, area/perimeter eller P6-analys införs.

Kontroll: 193/193 runtime-tester, typkontrakt, TypeScript/produktionsbygge och 81/81 lokala Edge-kontroller passerade, inklusive klick, Enter/Space, emulerad touch, popup, ofylld referens, ritning efter borttagning, kommunbyte/P4 och borttagning utan referens. Fysisk mobil och fullständig tangentbordsritning/-redigering återstår. Redigera är även manuellt godkänt av Gabriela efter eget Edge-prov. Redigering/borttagning lämnas lokalt utan ytterligare commit, push, PR, merge eller publicering.

## P5.2 – lokal grundcommit och redigering via kopia, 30 november 2026

Efter Gabrielas klartecken att fortsätta sparas hittills färdig P5.2 i en lokal commit med de föreslagna 21 filerna, `e9c4ab3`. Den äldre textkorrigeringen i `index.html` hålls utanför; prototyper och Edge-skriptet i ignorerade `.local/` ingår inte. ROADMAP:s aktuella grundstatus uppdaterades till då senast verifierade 175 runtime-/50 Edge-kontroller före committen. Inga paketversioner ändrades utöver den tidigare godkända Geoman-installationen.

Nästa lokala, ej committade steg använder befintlig Geoman Free 2.20.8 för att flytta hörn på en separat redigeringskopia. Originalpolygonen och kommunreferensen förblir undantagna från Geoman. Bara giltig Klar går genom `selectDrawnArea()`; Avbryt/Esc kastar kopian. Inget globalt redigeringsläge, nya hörn, hörnborttagning, rotation, klippning eller helområdesdragning införs. Popupen stängs vid start, kartval blockeras under sessionen och uttryckligt kommunval avbryter redigeringen. P4 ändras inte. [Officiellt lagerbaserat redigeringskontrakt](https://geoman.io/docs/leaflet/modes/edit-mode) och den installerade versionens typer används som underlag.

Kontroll efter redigering: 184/184 runtime-tester, typkontrakt, TypeScript/produktionsbygge och 66/66 lokala Edge-kontroller passerade, med riktiga musdrag, emulerade touchdrag, Avbryt/Esc, Tab/Enter, giltig bekräftelse, syntetiskt ogiltig kopia, popup och kommunbyte/P4. Fysisk mobil och hörnförflyttning helt med tangentbord är inte verifierade/införda. Ta bort område återstår. Area/perimeter och GeographicLib har skjutits upp. Ingen ytterligare commit, push, PR, merge eller publicering ingår.

## P5.2 – kommungräns som separat visuell referens, 30 november 2026

Gabriela godkänner två separata kartlager: efter ett giltigt eget område behålls senast valda kommungräns som mörkgrön, ofylld och icke-interaktiv referens. Den blå polygonen är ensam aktivt Eget område och behåller befintlig popup. Kommunreferensen ger ingen statistisk eller analytisk koppling till polygonen; `selectDrawnArea()` och P4:s rensning förblir oförändrade. Tidigare kommungeometri och attribution återanvänds utan nya API-anrop. Ingen klippning eller kontroll av inneslutning införs.

Avbryt och ogiltiga polygoner bevarar tidigare visning. Bekräftad ersättning byter endast blått lager. Nytt kommunval, inklusive laddning/fel/tomt svar, rensar tidigare lager; en färdig ny kommun visas med befintlig grön fyllning och P4. Utan kommunreferens fungerar ritning som tidigare. Kontroll: 175/175 runtime-tester, typkontrakt, TypeScript/produktionsbygge och 50/50 lokala Edge-kontroller passerade, inklusive Solna, bevarad referensgeometri/attribution, emulerad touch och korrekt P4-separation. Fysisk mobil återstår. Ingen commit eller publicering ingår.

## P5.2 – information på bekräftat eget område, 30 november 2026

Gabriela godkänner en stängbar Leaflet-popup med Felt-inspirerad presentation på den blå, bekräftade polygonen: Eget område, Bekräftat och en kort upplysning om att kommunstatistik saknas och befolkningsanalys ännu inte är tillgänglig. Inga nya bibliotek, P6-resultat, redigerings- eller borttagningsverktyg införs. Kommuner förblir gröna och deras P4-flöde ändras inte.

Popupklick får inte välja kommun. Under en ritsession måste klick på tidigare område nå Geoman utan popup. Ny ritning och ändrat områdesval stänger informationen; stängning ändrar inget områdesval. Kontroll: 167/167 runtime-tester, typkontrakt, TypeScript/produktionsbygge och 43/43 lokala Edge-kontroller passerade, inklusive klick, emulerad touch, Esc, ny polygon inuti tidigare område och återgång till kommun/P4. Tidiga hinder i browserprovet gällde testinspektion/Leaflet-uttoning och rättades endast i det ignorerade skriptet. Fysisk mobil återstår. Arbetet är lokalt, utan commit eller publicering.

## P5.2 – ett eget område med separat utkast och uttrycklig Klar, 30 november 2026

Gabriela godkänner det första riktiga ritsteget: en polygon utan hål, med Rita område, Klar och Avbryt i en separat kompakt del under kommunsökningen, före vald kommun/statistik. Befintlig Leaflet/OpenStreetMap-karta och övriga paneler behålls. Ingen Geoman-verktygsrad, redigering, borttagning av bekräftade områden eller nya GIS-verktyg läggs till.

Utkast, även slutna, är skilda från bekräftat område. Bara Klar med godkänd geometri använder befintlig `selectDrawnArea()` och rensar P4. Ofärdigt/ogiltigt utkast, Avbryt och Esc bevarar tidigare område och statistik. Avbruten ersättningsritning bevarar även ett tidigare eget område. Kommunval genom ritklick spärras under hela sessionen; uttryckligt kommunval via sökning avbryter utkastet och följer ordinarie flöde. Ny ritning är inte tillgänglig under kommunladdningen.

Valideringen omfattar bara en enkel Polygon i Leaflets GeoJSON-kontrakt. Generell topologi, fysisk mobil, fullständig tangentbordsplacering av hörn och P6-befolkningsanalys återstår. Tester gav 162/162 runtime och 31/31 Edge-kontroller samt godkända typkontrakt/TypeScript/bygge. Under arbetet korrigerades en ny felaktig TypeScript-typangivelse och det upptäckta fallet där Geomans `finishDraw()` returnerar true utan skapad degenererad polygon. Edge-skriptets kontextväntan förbättrades efter CDP-laddningsavbrott. Ingen leverantörs- eller statistikmetod ändrades.

Allt finns bara lokalt. Tidigare P5.2-tillståndslogik och den äldre textändringen i `index.html` bevaras. Ingen commit, push, PR, merge eller publicering ingår.

## P5.2 – verifieringsutfall och obekräftad HTTP 500-orsak, 29 november 2026

Det fristående läsbara Edge-skriptet passerade 13/13 lokala kontroller med riktiga API-anrop. Geoman-initiering, opt-in, undantagna kommunpolygoner, kommunval och P4-prenumeration kan därför användas som verifierad grund för nästa avgränsade ritsteg. Detta är inte ett godkännande av färdig polygonritning, fullständig topologisk validering, fysisk mobil eller tangentbordsritning.

Den första fristående körningen gav fyra godkända initieringskontroller och stannade sedan efter HTTP 500 från Uppsalas kommungränsanrop. Den 29 november gav direkta GET-anrop för Uppsala, Malmö och Vallentuna HTTP 200, och samma Edge-skript passerade utan kod- eller teständringar. Ett tillfälligt API-/serverproblem är en möjlig förklaring, men exakt orsak och tidigare omfattning är inte bekräftade. Utfallet motiverar ingen kodkorrigering, automatisk retry, längre timeout eller leverantörsbyte. [Detaljerat underlag](DATA_SOURCES.md#p52--kommungränser-och-http-500-uppföljning-29-november-2026).

Gabriela godkänner nu uppdatering av dokumentationen och ett förslag till nästa lilla steg med knappen ”Rita område”. Ritning ska inte implementeras innan förslaget har granskats och godkänts. Ingen commit, push, PR, merge eller publicering ingår.

## P5.2 – begränsad lokal Geoman-provintegration, 25 november 2026

Gabriela godkänner installation av Leaflet-Geoman Free exakt `2.20.8` samt enbart initiering på befintlig Leaflet-karta. Tillåtna projektfiler för detta steg är `package.json`, `package-lock.json`, `src/map/createMap.ts`, `README.md`, `ARCHITECTURE.md` och detta dokument. Paketet har MIT-licens och inbyggda TypeScript-typer; dess deklarerade Leaflet-intervall `^1.2.0` omfattar befintlig version `1.9.4`.

Opt-in används: alla lager undantas som standard, och endast kartan får uttryckligt `pmIgnore: false`. Befintliga kommungeometrier ska därmed inte vara tillgängliga för Geomans rit-, redigerings- eller borttagningsverktyg. Ingen verktygsrad eller sådana lägen aktiveras, och inget nytt geometrianrop, områdesval eller statistikanrop införs. Tidigare P5.2-logik och den äldre textändringen i `index.html` bevaras.

Installationen och den begränsade kodkopplingen är gjorda lokalt. Efteråt passerade 140 runtime-tester, typkontrakt och TypeScript/produktionsbygge. npm rapporterade 0 sårbarheter. Det första begärda dynamiska Edge-kommandot nekades före start. Senare kördes ett fristående läsbart skript; resultatet och HTTP 500-uppföljningen redovisas i anteckningen för 29 november ovan. Detta godkännande omfattar inte ett färdigt ritverktyg eller commit, push, PR, merge eller publicering. [Paketmetadata](https://registry.npmjs.org/@geoman-io%2Fleaflet-geoman-free/2.20.8), [dokumenterad opt-in](https://geoman.io/docs/leaflet/getting-started/free-version#opt-in).

## P5.2 – börja med områdestillstånd och skydd för P4, 9 november 2026

Gabriela godkänner första lilla delsteget: stöd för att skapa, ersätta och rensa ett eget område i befintligt områdestillstånd samt automatiska tester av sena svar och avskiljning från P4. Ett aktivt eget område ersätter kommunvalet. Radering ger inget val och återställer inte tidigare kommunstatistik. Befintlig P4-logik återanvänds utan ändrad statistikmetod.

Inkommande geometri kräver belagt EPSG:4326 med longitud–latitud; inget CRS antas från koordinatvärden och ingen transformation görs. Befintlig strukturvalidering återanvänds, medan fullständig topologisk kontroll och anslutning av ritverktyg/områdespresentation återstår. Ett avvisat geometri-/CRS-försök ska ge ett felresultat och bevara tidigare val och statistik. Det interna ID:t `drawn:active` betecknar endast appens enda aktiva egna område.

Platsökningens beteende lämnas oförändrat. Förslaget om tillåtna platstyper inväntar Gabrielas avstämning med Henrik och är inte ett beslutat filter. Geocode-markörer och P6:s befolkningsanalys ingår inte. Ingen commit, push, PR eller publicering ingår i detta godkännande.

## P5.1 – avgränsad fas med kommungrupper och antal, 8 november 2026

Gabriela beslutar att tills vidare behålla platsökningen som hjälp för kommunval. UI grupperar per kommun och redovisar antalet visade träffposter från det aktuella API-svaret. Identiska namn/typer får sammanfattas textmässigt, men alla poster räknas och bevaras i modellens `hits`. Antalet är inte ett verifierat antal unika geografiska platser eller alla sökträffar; högst 20 poster hämtas per sökning.

Denna lilla fas omfattar inte markörer, exakt platsval, separat Platsinformation eller komplettering med närliggande orter. Geocode-CRS och säkert geografiskt särskiljande är fortsatt öppna frågor. Koordinaterna används inte för positionering, och inga ID:n härleds från träffordningen. Leverantörsmejl och ny Lantmäteriet-integration ingår inte. Ett uttryckligt val av kommun fortsätter att styra P3/P4; sökning, tomma svar och sökfel ändrar inte bekräftat kommunval eller dess statistik. Hela P5 och Issue #5 förblir ofärdiga även när denna lilla fas avslutas.

## P5.1 – börja med platsökning för kommunval, 7 november 2026

Första lokala implementationen av Issue #5 avgränsas till att söka platser, visa begränsade träffar per kommun och låta användaren välja kommunen via svarens kommunkod. Det återanvänder P3/P4:s val, gräns och kommunstatistik. Kodmatchning innebär inte verifierad geografisk årgångsmatchning. Samma ortnamn kan förekomma flera gånger även i samma kommun; grupperna beskriver visade träffar och utgör inte ett exakt ortval.

Geocode-koordinaternas CRS/datum är fortsatt obekräftat efter kontraktskontrollen. P5.1 använder därför inte lat/lon eller bbox för centrering, markering, lookup eller analys. Exakt platsval/markering kräver fortsatt underlag före beroende implementation. Kommunfilter erbjuds uttryckligt, och ett nytt sökresultat ändrar aldrig kommunvalet automatiskt. Spridning, begränsat antal och attribution visas.

Detta är en teknisk avgränsning för det första testbara steget, inte en ändring av hela P5:s klartkriterier eller ett nytt Henrik-godkännande. Regioner, sammansatta områden och polygonritning införs i separata uppgifter. Befolkning i ett ritat område hör fortsatt till P6 och följer ANALYSIS_METHODS.

## P4 – accepterad metadataosäkerhet och godkänd demonstration, 6 november 2026

Gabriela uppger efter dagens samtal med Henrik att de använder det senaste dokumenterade underlaget för kommungränserna och går vidare med P4 även om gränsårgången inte kan beläggas där. Hon bekräftar också att hon visat den fungerande Kommunöversikt för Henrik och fått hans godkännande. Detta är Gabrielas återrapportering, inte en separat granskning eller leverantörsbekräftelse inhämtad av AI.

För P4:s kommunöversikt accepteras därför okänd kart-api-gränsårgång som en uttrycklig begränsning. Det tidigare kravet på verifierad geografisk överensstämmelse är inte ett kvarstående avslutshinder för denna avgränsade leverans. Statistikens kommunkod, SCB-källa, referenstider och officiella landareal behålls, liksom den synliga upplysningen om okänd gränsårgång och obekräftad överensstämmelse. Ingen årgång får anges som verifierad utan belägg.

Beslutet gäller visning av SCB:s publicerade kommunstatistik tillsammans med en förenklad visningsgräns. Det godkänner inte geografisk analys med okänd indelning, omfördelning av befolkning till ritade områden eller ändringar av GIS-reglerna för senare etapper. Nytt officiellt underlag ska bedömas och dokumenteras när det finns. P4 kan bedömas klart enligt denna ändrade avgränsning och den godkända demonstrationen; GitHub-granskning, merge och uppdatering av Issue #4 hanteras separat.

## Aktuell P2-beslutsstatus, 2 november 2026

Gabriela har godkänt kart-api för kommunval/visningsgränser, SCB TAB628 för kommunstatistik 2025 via direkt browseråtkomst utan separat server och SCB WFS `stat:befolkning_1km_2025` för 1 km-rutor med direktåtkomst som inledande riktning. De daterade besluten nedan är styrande inom denna omfattning och ersätter äldre förslagsstatus för samma frågor. Historiska formuleringar innebär inte att besluten saknas i dag. Separat Henrik-godkännande påstås inte för besluten den 2 november.

P2:s fem kriterier är bedömda som uppfyllda inom dokumenterad avgränsning i [ROADMAP](../ROADMAP.md#avslutsbedömning-2-november-2026); slutkontroller och Gabrielas avslutsgodkännande återstår. [DATA_SOURCES](DATA_SOURCES.md#aktuell-p2-sammanställning-2-november-2026) skiljer faktiskt browserprov från Node-kontroll: TAB628 har ett precist Edge-prov 1 november, medan WFS har ett äldre redovisat browserprov med begränsad proveniens och senare Node-paginering. Inget nytt test genomförs genom denna statusuppdatering.

Lookup/geocode-CRS, kommungränsernas version/giltighet och kompatibilitet med SCB-statistik är fortsatt öppna. Källvalet godkänner inte koordinatantaganden eller geografisk join. Cache-/kvotstrategi, fullständighet, WFS-ID/null-/XML-hantering, produktionens browseråtkomst och transformation till WGS84 kvarstår inför beroende P3–P6-implementation. Serverinriktningen omprövas vid belagda hinder. Oklara rättigheter till verkliga kart-api-fixturer ger inget lagringstillstånd; befintliga syntetiska fixturer används. Inga nya funktioner, implementation, push, merge eller publicering godkänns av dokumentsynken.

## Beslutade ramar den 15 oktober 2026

| Beslut | Motiv |
| --- | --- |
| Sverige i version 1 | Beställarens uttryckliga avgränsning |
| Gabriela ansvarar för hela produktionen | Beställarens ansvarsfördelning; Henrik handleder och granskar |
| Lärande och användning är likvärdiga mål | Gabriela ska förstå och själv kunna förvalta det som byggs samtidigt som LABLAB får ett användbart tittfönster |
| Separat privat repo under gislab-se | Tydlig projektgräns och gemensam GitHub-åtkomst |
| Första publicering via `yakimovskagabriela-ctrl` | Ger en stegvis förhandsversion; exakt repo, metod och URL verifieras före publicering |
| Publik app på gislab.se som slutmål | Beställarens slutliga publiceringsmål; den privata källkodens synlighet ändras inte automatiskt |
| TypeScript, Vite och Leaflet som startarkitektur | Liten statisk klient som bygger på Gabrielas erfarenhet |
| API-adaptrar med egna datatyper | Isolerar leverantörsförändringar från kartan och analysen |
| Först kommunöversikt, sedan platsökning och rutanalys | Gör första resultatet litet och demonstrerbart |
| Havsnivåanalys efter version 1 | Kräver separat datakontroll och metodval |

Teknikvalen kan ändras av Gabriela när ett konkret behov visas. Dokumentera orsak och konsekvens innan större omtag.

## Öppna frågor och ansvar

| Fråga | Nästa steg | Ansvarig |
| --- | --- | --- |
| Uppföljning av valda API:er, villkor, CORS och nyckelbehov | Källval godkända; följ dokumenterade villkor inför beroende P3–P6-arbete | Gabriela |
| Gemensam statistikårgång och gränsindelning | Öppet leverantörsunderlag; krävs före verifierad geografisk koppling | Gabriela |
| Ritbibliotek och geometrioperationer | P1/P5, välj underhållna verktyg med lämpliga licenser | Gabriela |
| Uppföljning av åtkomstlösningar | kart-api/TAB628 beslutade; WFS har godkänd inledande direktåtkomst. Ompröva vid verifierade hinder före beroende implementation. | Gabriela med Henrik |
| Repo, metod och URL för första GitHub-publiceringen | Välj en stabil commit och verifiera åtkomst, bygge och Pages-stöd | Gabriela |
| Exakt URL och åtkomst till webbhotell | Före P8 och efter GitHub-förhandsversionen | Henrik tillhandahåller, Gabriela verifierar |
| Visuellt uttryck och eventuell GISLAB-profil | Före användartest i P7 | Gabriela med Henrik |
| Öppen källkodslicens för projektet | Beslut före eventuell publik källkod | Henrik |
| Förvaltning efter LIA-perioden | Fyll HANDOVER före avslut | Gabriela och Henrik |

## Arkitekturbeslut

### P1 – bakgrundskarta för lokal utveckling, 15 oktober 2026

- Leaflet visar OpenStreetMaps standardraster via `https://tile.openstreetmap.org/{z}/{x}/{y}.png` med synlig attribution. Kartbilder laddas för aktuell vy; ingen egen offlinecache eller masshämtning införs.
- Villkor lästa: https://operations.osmfoundation.org/policies/tiles/ . Tjänsten har ingen tillgänglighetsgaranti. Lämpligheten för publik drift ska bedömas före P8.
- Node.js 24.20.0 LTS och npm 11.19.0 är installerade. Exakta installerade versioner: Leaflet 1.9.4, TypeScript 7.0.2, Vite 8.3.4 och @types/leaflet 1.9.22. Låsfil finns. Ren installation med `npm ci`, typkontroll, bygge och serverstart har verifierats i en separat kopia av arbetsfilerna. Gabriela har bekräftat kartvisning, zoom, panorering, återställning och layout på dator och i simulerat mobilformat med smal skärm. Faktisk ny klon och test på fysisk mobil återstår.
- Musrullszoom är aktiverad för att underlätta utforskning på dator. Gabriela har bekräftat funktionen med musens scrollhjul. Kartan använder rullningen för zoom när pekaren är över kartan; sidrullningen påverkas där. Zoomknapparna finns kvar. Typkontroll och produktionsbygge passerade med inställningen aktiverad.
- Grundfilerna håller kartstarten separat från sidans uppstart. Vites relativa bas tillåter framtida publicering i underkatalog.
- Startvyns koordinater ligger i `src/config/mapConfig.ts` och läses av kartmodulen. De behåller Leaflets ordning [latitud, longitud] och är en visningsutbredning, inte en administrativ gräns. Flytten ändrar inte kartans startvy och inför inga nya beroenden.
- Gabriela identifierade [issue #1 – Skapa och förstå en körbar projektgrund](https://github.com/gislab-se/platsorientering/issues/1) manuellt på GitHub. AI:n har inte läst issue-innehållet; genomförandet kontrolleras mot P1 i ROADMAP.md. Ingen ändring på GitHub, commit, push, PR eller publicering är genomförd.

## P2 – beslutsunderlag för källval och åtkomst, 22 oktober 2026

**Status den 22 oktober: föreslagen arbetsinriktning, inte slutligt fastställda beslut.** Underlaget har därefter kompletterats med kontroller och det avgränsade kart-api-beslutet nedan. Underlag: [DATA_SOURCES.md](DATA_SOURCES.md), [P2 i ROADMAP](../ROADMAP.md#p2--verifiera-datakällor-och-skriv-datakontrakt) och [ARCHITECTURE.md](../ARCHITECTURE.md). Gabriela har tillhandahållit de fem klartkriterierna från [Issue #2](https://github.com/gislab-se/platsorientering/issues/2); de motsvarar ROADMAP. Direkt läsning av issuen och PR #11 på GitHub har inte verifierats.


Statusuppdatering 28 oktober 2026: För kart-api ersätts den föreslagna åtkomsten av beslutet i samråd med Henrik nedan. För SCB och kommungränser finns verifieringsunderlag och ett åtkomstförslag, men inget bekräftat slutligt åtkomstbeslut. P2 är därför fortsatt delvis uppfyllt. Denna dokumentsynkronisering inför inga nya beslut eller testresultat.

### Föreslagna källor och deras underlag

Underlaget nedan omfattar både Gabrielas tidigare redovisade browserprov och projektets senare live-/fixturkontroller enligt DATA_SOURCES. Dokumenterade villkor hålls åtskilda från observerade svar. Färdiga gränssnittsfunktioner ingår inte i P2.

Implementationsstatus uppdaterad 28 oktober 2026: [contracts.ts](../src/domain/contracts.ts) och [validation.ts](../src/domain/validation.ts) innehåller fem interna kontrakt och runtime-validering. Senaste `npm.cmd test` passerade med typkontrakt och **63 runtime-tester**; även `npm.cmd run typecheck` passerade. Fyra syntetiska och tre verkliga SCB-fixturer används av [käll-/adaptertesterna](../tests/source-fixtures.test.mjs). SCB-fixturerna omfattar nio TAB628-värden för tre kommuner, en hel WFS-ruta och ett tomt WFS-svar, med källa, hämtningsdatum, referenstid och CC0-underlag; se [fixturernas README](../tests/fixtures/README.md). Inga verkliga kart-api-fixturer har sparats. [municipalityLookup.ts](../src/providers/municipalityLookup.ts) och [geocode.ts](../src/providers/geocode.ts) är implementerade och liveprovade via Node men ännu inte inkopplade i gränssnittet. SCB kontrolleras med delscheman och semantiska tester; färdiga SCB-adaptrar är inte ett extra P2-krav. [DATA_SOURCES](DATA_SOURCES.md) redovisar exakta anrop, utfall och kvarvarande begränsningar. Tester har inte körts om vid denna dokumentsynkronisering.

| Behov och föreslagen arbetsinriktning | Redovisat underlag och motiv | Kända risker och öppna frågor |
| --- | --- | --- |
| Platsökning: kart-api `/v1/geocode` | Lokal browseråtkomst med HTTP 200 och CORS, strukturerat 422-svar, kommunfilter och begränsning med `limit` är redovisade. Ger ett konkret kontraktsunderlag för svensk platsökning. | Resultatlistan är begränsad; kontraktet anger högst 20 träffar och ingen dokumenterad paginering. Tomt filtrerat svar betyder inte att platsen saknas. CRS/axelordning, referenstid, uppdatering och geografiska luckor återstår att belägga. |
| Kommunuppslag: kart-api `/v1/kommun/lookup` | Tidigare browserprov och projektets liveprov med 200/404/422 finns. Rätt koder kontrollerades för Finspång, Uppsala, Malmö och Kiruna. Kommunguiden anger Lantmäteriet som gränskälla. | Uttryckligt CRS för lookup-indata och gränsårgång återstår. Indelningen måste jämföras med vald kommungeometri. Node-provens CORS-headers ersätter inte browserprov. |
| Kommunstatistik: SCB TAB628, PxWeb API v2 | Tidigare uttag med 290 kommuner/870 värden, officiell metadata och ett sparat verkligt prov med tre kommuner finns. Referensdagarna 2025-12-31 respektive 2026-01-01 och CC0 är belagda. | Praktisk cache-/uppdateringsstrategi och exakt felhantering följs upp inför beroende implementation. Koppling till vald gränsårgång återstår. |
| Befolkningsrutor: SCB WFS `stat:befolkning_1km_2025` | Fyra exakta URL:er återtestade 28 oktober: 5+5+5+2 objekt, 17 unika ID:n. Tom-/felprov och schema finns. EPSG:3006 och referenstid 20251231 är bekräftade. Små verkliga CC0-fixturer finns. | Ingen nationell nedladdning behövs för P2. Numerisk anropskvot, hård maxgräns och exakt cachetid hittades inte i granskade källor. ID-stabilitet vid uppdateringar, variabelspecifika saknatillstånd och testad omprojektion återstår inför beroende implementation. |
| Kommungeometri: SCB:s förenklade kommungränser som kandidat | Tidigare kontroll av 290 objekt och kodmatchning finns. Ny `.prj`-kontroll tillsammans med officiella produktuppgifter stöder EPSG:3006. CC0 är bekräftat. | Gränsårgång är okänd; filnamn och arkivtidsstämplar fastställer den inte. Kodmatchning bevisar inte samma indelning. Statisk GeoJSON-leverans och omprojektion är föreslagna, inte genomförda. SCB anger att produkten är avsedd för tematisering, inte analys. |

### Rättigheter, attribution och cache

- **kart-api, dokumenterade villkor:** visning och rimlig cache med korrekt attribution; 200 anrop/dygn/IP utan nyckel och 10 000/månad med nyckel under betan. Beta utan garanterad servicenivå. Egen databas/bulkdistribution tillåts inte. Faktiska svarets attribution ska bevaras. Exakt cachetid och rätt att spara verkliga provsvar i privat respektive offentligt repo är öppna frågor.
- **TAB628 och WFS:** SCB:s officiella villkor anger CC0 1.0 för öppna statistikdata och geodata; små verkliga provsvar är nu sparade med proveniens. `Källa: SCB` bevaras för projektets spårbarhet. PxWeb:s dokumenterade gränser är 150 000 dataceller/uttag och 30 anrop/10 sekunder/IP; dessa överförs inte till WFS. WFS 2.0.0 annonserar CountDefault=1000000, vilket inte är en uppmätt hård maxgräns. Exakt cachetid är inte belagd.
- **Kommungränser:** SCB:s produktsida anger CC0 för den aktuella produkten. Lokal konvertering och statisk leverans har därför licensstöd, men är inte genomförda. Källa, okänd/bekräftad geometriårgång och bearbetning ska redovisas; cache-/uppdateringsstrategi är inte fastställd.

### Åtkomst: beslutad för kart-api, föreslagen för övriga källor

**För kart-api är direkt browseråtkomst utan API-nyckel beslutad den 28 oktober 2026; serveradapter behövs inte i nuläget. För övriga källor är direkt browseråtkomst fortsatt ett förslag och åtkomstlösningen inte slutligt avgjord.** Lokal åtkomst för begränsade prov är inte en garanti för alla anrop, storlekar eller framtida driftförhållanden.

- kart-api ska enligt beslutet den 28 oktober användas direkt utan nyckel inom dokumenterad kvot. Kvotens lämplighet för avsedd användning behöver följas upp. Om hemlig nyckel krävs hör den hemma i en serveradapter, inte i webbläsarkod.
- TAB628 och begränsade, paginerade WFS-uttag föreslås nås direkt. Åtkomstvillkor, tekniska gränser och fel-/fullständighetskontroller måste kompletteras innan lösningen fastställs.
- För kommungränser föreslås lokal förberedelse av SCB:s förenklade gränser till GeoJSON/WGS84 och statisk leverans med appen för visualisering. CC0 ger distributionsstöd; gränsårgång, konvertering och leverans är ännu inte verifierade. Förbearbetning innebär inte i sig en server i drift.

En serveradapter löser inte oklar licens, okänd geometriårgång eller leverantörens kapacitetsgränser. Enligt arkitekturen kan även annan tillåten källa eller ett tillåtet förberett utdrag väljas om direktåtkomst inte räcker.

### Återstående beslut och ansvar

Gabriela ansvarar för fortsatt källverifiering, metadata, datakontrakt, tester och dokumentation. Källvalen behöver slutligt fastställas med belägg för CRS, referenstider, kompatibel gränsindelning, rättigheter, cache och åtkomstgränser. Detta avsnitt avslutar inte P2 och inför inga funktioner från P3–P6.

**Serverfrågan för kart-api är avgjord i samråd med Henrik den 28 oktober: ingen serveradapter behövs i nuläget.** Gabriela tillsammans med Henrik bedömer återstående åtkomstlösningar för SCB och kommungränser före beroende implementation. Lösningen för kart-api omprövas om nya behov eller begränsningar uppstår. Relevanta avstämningar med Henrik är om kart-api:s kvot och betaegenskaper motsvarar avsedd användning, om konstaterade begränsningar i gränser/indelning är acceptabla för syftet och vilka driftkonsekvenser en eventuell serveradapter får. Detta är befintligt krav-/GIS-stöd och gemensam granskning, inte nya formella godkännandekrav.


### P2 – API-åtkomst, 28 oktober 2026

**Status: Beslut fattat i samråd med Henrik.**

- **Beslut:** Använda kart-api direkt från webbläsaren utan API-nyckel.
- **Motivering:** API- och CORS-tester har fungerat.
- **Serveradapter:** Behövs inte i nuläget.
- **Genomfört 28 oktober:** Båda kart-api-adaptrarna finns och har passerat syntetiska tester och liveprov via Node. Kommunkoder, attribution, begränsade/tomma söksvar och HTTP 404/422 kontrollerades; inga fel konstaterades i de verifierade fallen. Inget nytt browsertest eller gränssnittsprov gjordes.
- **Nästa steg för P2:** Komplettera återstående källmetadata och SCB-verifiering samt fastställ åtkomst för SCB och kommungränser enligt [DATA_SOURCES](DATA_SOURCES.md#återstående-p2-dokumentation-och-beslut). Inkoppling i gränssnittet hör till kommande funktionsetapper.
- **Uppföljning:** Ompröva lösningen om nya behov eller begränsningar uppstår.


## P2 – beslutsförslag: direkt TAB628-åtkomst för kommunstatistik, 1 november 2026

**Historisk status 1 november: förslag för granskning, inte slutligt godkänd arkitektur.** Det avgränsade käll- och åtkomstvalet har därefter godkänts av Gabriela den 2 november 2026 enligt beslutet nedan. Förslagets underlag och begränsningar bevaras; godkännandet omfattar inte implementation eller verifierad geografisk överensstämmelse.

### Föreslagen lösning och motiv

Låt webbläsaren hämta kommunstatistik direkt från SCB:s PxWeb API v2, tabell TAB628, utan separat server eller API-nyckel. Hämta ett begränsat urval för den valda kommunen och ett uttryckligt statistikår. TAB628 innehåller folkmängd, officiell landareal och publicerad befolkningstäthet i samma tabell. Direktåtkomst passar den statiska Vite-/Leaflet-appen på GitHub Pages och undviker en server med separat driftbehov när ingen hemlig nyckel eller CORS-proxy behövs för de testade anropen. Bedömningen gäller kommunstatistik, inte befolkningsrutor, eget ritat område eller analysgeometri.

### Underlag: dokumenterat respektive praktiskt verifierat

- SCB:s [API-översikt](https://www.scb.se/vara-tjanster/oppna-data/pxwebapi/) och [v2-dokumentation](https://www.scb.se/vara-tjanster/oppna-data/pxwebapi/pxwebapi-v2/) beskriver GET-uttag. Aktuella referenser, exakta testadresser, värden och datum finns i [TAB628-kontrollerna i DATA_SOURCES](DATA_SOURCES.md#scb-tab628-kommunstatistik). Dessa kontroller är beslutsunderlag, inte en generell tillgänglighetsgaranti.
- Node-provet den 1 november 2026 gav HTTP 200 och `Access-Control-Allow-Origin: *` för metadata och ett litet datauttag utan nyckel eller autentisering. Dimensionsordning, kommunkoder och nio numeriska värden kontrollerades med assertions.
- Det separata, lyckade browserprovet samma dag kördes från `http://127.0.0.1:53896` i Microsoft Edge 156 headless med normal CORS-säkerhet, isolerad profil och `credentials: 'omit'`. Metadata och tre kommuners data gav läsbart JSON, HTTP 200 och `Response.type = 'cors'`, utan registrerade nätverks- eller konsolfel. Assertions och efterkontroll av server-/processavslutning passerade. Provet omfattade Uppsala `0380`, Malmö `1280` och Kiruna `2584`, totalt kön, statistikåret 2025 och tre mått; det bevisar inte alla kommunvärden eller färdig appfunktion.
- Sparade SCB-fixturer och befintliga kontraktstester ger underlag för validering och koppling av mått. De ersätter inte browserprovet. Ingen ny körning av hela testsviten gjordes för detta beslutsförslag.

### Ansvarsfördelning mellan kart-api och SCB

kart-api används för kommunval: `/v1/kommun/lookup` kopplar en kartpunkt till kommunkod och `/v1/kommun/{kod}` ger visningsgeometrin. SCB TAB628 föreslås ge statistik via samma fyrsiffriga kommunkod, bevarad som sträng med eventuella inledande nollor. Ingen namnmatchning, beräkning från polygonens yta eller fördelning av kommunbefolkning till mindre områden ska göras. Uppgifterna från kart-api är inte SCB-statistik och ska behålla sin egen källa/attribution. SCB-värden ska visas med `Källa: SCB`, mått, enhet och referensdatum. Gemensamma koder bevisar inte att gränsindelning och statistikårgång överensstämmer; det ska kontrolleras före join. CRS för lookup-indata och kommungränsernas årgång förblir öppna enligt DATA_SOURCES.

### Risker, begränsningar och villkor före implementation

- **Tillgänglighet och CORS:** förslaget innebär ett direkt beroende av SCB:s API och framtida CORS-konfiguration. Fel, timeout och kvotbegränsning ska visas begripligt; gammal statistik får inte bli statistik för ett nytt kommunval. Ingen tjänstegaranti har belagts. Produktionsdomänens åtkomst/CSP och andra browsers är inte provade här.
- **Anropsgränser:** SCB dokumenterar högst 150 000 dataceller per uttag och 30 anrop per 10 sekunder och IP-adress. En arbetsplats kan dela IP och därmed kvot. Begränsa uttag, undvik upprepade identiska anrop och planera återanvändning, avbrytning samt kontrollerad återhämtning. Exakt cache-/uppdateringsstrategi och hantering av exempelvis HTTP 429 återstår inför implementation. De här gränserna gäller PxWeb, inte automatiskt SCB WFS.
- **Tid och mått:** provat statistikår är 2025 och var senaste tillgängliga år vid kontrollen. Folkmängden avser **2025-12-31**, landarealen **2026-01-01** och tätheten relaterar dessa mått enligt tabellmetadata. Referensdagarna får inte ersättas med hämtningsdatum eller tabellens `updated`. Landareal är inte kommunpolygonens totala geometriska yta. Val av nästa statistikår kräver ny metadatakontroll och kontroll av indelningen.
- **Datakvalitet:** saknat, sekretess och noll ska hållas åtskilda. CKM-röjandeskydd kan göra att summerade delvärden avviker från publicerade totaler. Dimensionsindex, enheter och metadata behöver valideras i en framtida SCB-adapter; någon sådan färdig adapter införs inte genom detta förslag.
- **Omprövning:** om senare krav innebär hemlig nyckel, otillräcklig CORS-åtkomst eller behov av gemensam cache/kapacitet ska alternativ utredas. En serveradapter kan vara ett alternativ men löser inte okänd årgång, datarättigheter eller leverantörens begränsningar av sig själv.

### Historisk beslutsstatus den 1 november 2026

Gabriela och Henrik behöver ta ställning till detta avgränsade förslag om källa och direktåtkomst för kommunstatistik innan beroende implementation startar. Ett godkännande ska dokumenteras separat med datum, omfattning och accepterade begränsningar. WFS-åtkomst, analysgeometri och övriga öppna P2-frågor är inte avgjorda av förslaget. P2 markeras därför inte som avslutat här.

### Godkänt avgränsat P2-beslut, 2 november 2026

**Status: godkänt av Gabriela i projektkonversationen.** Ett separat godkännande från Henrik dokumenteras inte här. Beslutet gäller källval och åtkomst för kommunval, visningsgränser och kommunstatistik. Det ersätter tidigare förslagsstatus för just dessa delar, inte övriga öppna P2-frågor.

- **kart-api:** används för kommunval genom `/v1/kommun/lookup` och för visningsgränser genom `/v1/kommun/{kod}`. Befintliga P3-funktioner ändras inte av beslutet.
- **SCB TAB628:** väljs för folkmängd, officiell landareal och publicerad befolkningstäthet för statistikåret **2025**, via direkt GET-åtkomst från webbläsaren utan separat server eller API-nyckel. Källa, enhet och referensdatum ska följa statistiken. Skälet är att den statiska appen kan använda den verifierade åtkomsten utan ytterligare serverdrift.
- **Underlag:** Node- och browserproven den 1 november samt [kontrollen av alla 290 kommuner den 2 november](DATA_SOURCES.md#fullständigt-kommunurval-för-2025-kontrollerat-2-november-2026): 290 unika fyrsiffriga koder och 870 numeriska värden, utan observerade saknade värden eller statusfält i just det uttaget. Det är inte en färdig appintegration eller en garanti om framtida svar.
- **Begränsningar som kvarstår:** samtliga risker i avsnittet ovan gäller fortsatt, inklusive beroendet av SCB:s tillgänglighet/CORS, oprövad produktionsorigin/CSP, högst 150 000 dataceller per uttag och 30 anrop per 10 sekunder/IP, delad arbetsplatskvot, fel-/timeout-/cachehantering inför implementation samt CKM-röjandeskydd. Frånvaro av statusmarkeringar innebär inte statistisk exakthet eller garanterad summerbarhet. Folkmängden gäller **2025-12-31**, landarealen **2026-01-01**, och tätheten relaterar dessa mått. Ingen polygonarea får ersätta SCB:s landareal.
- **Uttryckligen öppet:** CRS för lookup-indata och kart-api-gränsernas giltighetsdatum/indelningsår. WGS84-beskedet för polygongeometrin bekräftar inte lookup-indatats CRS. **Geografisk kompatibilitet med TAB628 2025 är inte bekräftad eller godkänd genom beslutet.** Den fyrsiffriga kommunkoden ger en teknisk kopplingsnyckel men bevisar inte samma geografiska indelning. Se [årgångskontrollen](DATA_SOURCES.md#kontroll-av-kommunpolygonernas-årgång-och-tab628-koppling-2-november-2026).
- **Utanför godkännandet:** ingen implementation, geografisk join, merge, push eller publicering är beställd genom detta beslut. Befolkningsrutor/WFS, analysgeometri och övriga P2-frågor är fortsatt separata. P2 markeras inte som färdigt. Direktåtkomsten omprövas om nya krav eller verifierade hinder uppkommer.

## P2 – avgränsat källval för befolkningsrutor, 2 november 2026

**Status: godkänt av Gabriela i projektkonversationen.** SCB:s WFS vid `https://geodata.scb.se/geoserver/stat/wfs`, lager **`stat:befolkning_1km_2025`**, väljs som källa för befolkningsrutor på **1 km** med referenstid **2025-12-31**. Detta ersätter tidigare kandidat-/förslagsstatus för just källvalet. Det innebär inte godkännande av implementation eller att produktionens funktionalitet är verifierad.

**Åtkomstinriktning:** direkt åtkomst från webbläsaren utan separat server är den inledande lösningen att utgå från inför senare implementation. Begränsade uttag har fungerat utan API-nyckel eller autentisering. Något verifierat behov av en server är inte belagt i dessa prov; det är inte en garanti att serverstöd aldrig behövs. Åtkomsten ska omprövas om browser/CORS, kapacitet eller andra krav ger belagda hinder.

**Befintligt underlag:** [WFS-kontrollerna i DATA_SOURCES](DATA_SOURCES.md#scb-wfs-befolkningsrutor) dokumenterar schemakontroll och Node-prov den 28 oktober: fyra sidor med 5+5+5+2 objekt, 17 unika ID:n, referenstid och EPSG:3006, samt tomma svar och felaktigt lager. Observerade CORS-huvuden är inte ett nytt browserprov. Små verkliga SCB-fixturer och SCB:s dokumenterade CC0-stöd finns. Inga tester upprepades för detta beslut och ingen nationell rutdatabas laddades ned.

### Öppna villkor inför beroende implementation

- **Browser/CORS och drift:** direkt åtkomst från verklig browser och produktionsorigin är inte fullständigt verifierad för WFS genom Node-proven. Produktionsfunktionalitet, andra browsers och tillgänglighet får inte beskrivas som bekräftade. Inget tillgänglighetslöfte har belagts.
- **Kvoter och cache:** numerisk WFS-anropskvot, hård servermaxgräns och exakt cachetid är obekräftade. `CountDefault=1000000` i WFS 2.0.0 är inte en kapacitetsgaranti eller automatiskt maxgräns för WFS 1.1.0. TAB628:s PxWeb-kvoter får inte överföras till WFS. Uttag ska begränsas geografiskt; storleks- och återhämtningsstrategi behöver bestämmas inför implementation.
- **Paginering och fullständighet:** det lyckade 17-objektsprovet gäller ett enda utsnitt. Stabila ID:n över uppdateringar, avduplicering och oföränderlighet mellan sidor är inte garanterade. WFS 2.0.0 annonserar `PagingIsTransactionSafe=FALSE`. Ofullständigt uttag får inte presenteras som fullständig täckning eller total.
- **Nullable-fält och värden:** schemat tillåter null eller frånvaro för flera ID-, referenstids-, befolknings- och geometrifält. Tolkning per variabel ska fastställas före normalisering; noll, saknat och sekretess får inte blandas. Produkten omfattar befolkade rutor; noll får inte automatiskt beskrivas som obebodd yta. Köns-/åldersdelar får inte förutsättas summera till publicerad total.
- **XML-fel:** ett verifierat felprov gav HTTP 200 med XML `ows:ExceptionReport`. Innehållstyp och felkropp måste kontrolleras; status 200 betyder inte ensamt giltiga data. Provet fastställer inte formatet för alla felvarianter eller när JSON uttryckligen begärs.
- **Koordinater:** källagrets CRS är **EPSG:3006**. Korrekt koordinattransformation och validering till **GeoJSON/WGS84 med longitud före latitud** krävs före webbvisning. Att byta CRS-etikett räcker inte. Transformationen är inte implementerad eller testad genom beslutet.
- **Geografisk tolkning:** rutvärdet gäller hela rutan, inte den del som överlappar ett godtyckligt ritat område. Helt inkluderade rutor och gränsrutor ska hållas isär enligt [ANALYSIS_METHODS](ANALYSIS_METHODS.md). Ingen areaviktad fördelning införs och inga exakta befolkningstal för ett ritat område utlovas. Röjandeskyddets summeringsbegränsningar ska följa analysresultatet.

**Avgränsning och nästa beslut:** källvalet och den inledande åtkomstinriktningen är fastställda för P2; ovanstående villkor kvarstår inför beroende uttags-/normaliserings-/analysarbete. Lookup-CRS, kommungränsernas årgång och deras kompatibilitet med SCB-statistik avgörs inte här. Befintliga P3-funktioner ändras inte. Ingen implementation, push, merge eller publicering är beställd genom beslutet, och P2 markeras inte som helt avslutat här.

## Mall för nya arkitekturbeslut

Lägg till ett kort numrerat beslut när en fråga blir avgjord:

- Datum och status.
- Problem och observerade begränsningar.
- Vald lösning och varför.
- Alternativ som faktiskt övervägdes.
- Konsekvenser för användare, data, drift och tester.
- Länk till issue eller pull request.
# Lokalt P3-beslut – kommunval, 30 oktober 2026

På uppdrag införs tre panelsteg och val av en kommun genom kartklick. Befolkning och analys markeras som planerade. Kommunpolygonen hämtas direkt från kart-api:s `/v1/kommun/{kod}` efter punktuppslag; inga nationella rådatafiler lagras eller återpubliceras. Detta väljer kart-api för denna avgränsade visualisering och ändrar inte öppna beslut om analysgeometri eller SCB. Gränsårgången visas som okänd. Kommunkod är tangentbordsalternativ. Flera kommuner, regioner och ritade områden implementeras senare.
