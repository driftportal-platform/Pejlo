# Pejlo brugervejledning – 0.8.112

Opdateret 3. december 2026. Skærmbilleder og gamle versionsnoter kan vise tidligere menuer. Denne vejledning beskriver kodeversion 0.8.112; kontrollér versionen i den app, du har åbnet.

## Konto og profil

Opret en konto og bekræft e-mailen. Opret en profil med navn, type og eventuelt foto. Knyt en klargjort tracker til med ID og parringskode under Indstillinger → Tracker. En profil uden tracker viser eksempeldata. Under Profil markeres trackeren som påsat, taget af eller ukendt. Gem valget; ved trackerskift skal påsætning bekræftes igen.

## Kortforsiden

Kort, Hjemmeområde og Oplysninger er synlige som faner. Find-knappen på kortet åbner søgevisningen for den valgte profil. Centrér-knappen viser markøren og genoptager følgning. Manuel flytning af kortet pauser følgningen. Kortmenuen samler øvrige kortlag, rutevisning og genveje. Bundmenuen giver adgang til Kort, Ture og Indstillinger.

Online betyder kontakt til serveren. Det er ikke en garanti for frisk GPS, bevægelse eller hvile. Tryk på profilens statusikoner for forklaring og aktuelle målinger. Kontakt, GPS-position og Wi-Fi har forskellige tidspunkter.

### Wi-Fi-estimat ved hjemmet

Et hjemmepunkt skal være placeret og gemt på kortet. Der kræves ikke en postadresse. Sæt midtpunktet på selve huset, hvis det skal være centrum for Wi-Fi-visningen. Cirkel/polygon til områdebeskeder er et andet valg end den faste Wi-Fi-visningscirkel på 20 meter.

Når en online tracker ser et af hjemmets gemte Wi-Fi-punkter med mindst −75 dBm, kan markøren vises ved hjemmepunktet med teksten Wi-Fi-estimat og en stiplet 20-meter-cirkel. Et indlært udemønster undertrykker denne visning. De 20 meter er et valgt visningsområde, ikke dokumenteret målenøjagtighed eller bevis for, at dyret er indenfor.

Efter to minutter uden en ny scanning er Wi-Fi-målingen gammel. I 0.8.91 kan hjemmevisningen blive stående i højst 60 minutter som Sidst set på hjemmets Wi-Fi med alder og aktuel placering usikker. Ny scanning uden hjemmets punkter, svagt signal, kalibreret udemønster, offline eller troværdig GPS-bevægelse kan ophæve estimatet. Afkortet historik kan også forhindre brug af det gamle estimat. Tiden bliver ikke fornyet af GPS-, batteri- eller heartbeatrapporter.

**Det grå Wi-Fi-ikon betyder manglende frisk måling, ikke manglende radiodækning.** Ikonet kan derfor være gråt, mens et gammelt Wi-Fi-sted stadig vises på kortet. Hjemmeområdets GPS-status kan samtidig sige hjemme; den er ikke i sig selv en ny Wi-Fi-måling.

Wi-Fi-estimatet ændrer kun visningen. GPS-historik, rutekilometer, områdealarmer og automatisk hvilestop bruger fortsat deres egne GPS-data. En router tæt ved haven kan også høres udenfor; signalstyrke er ingen sikker inde/ude-detektor.

## Wi-Fi-opsætning

Åbn Indstillinger → Profil → Hjemmets Wi-Fi eller genvejen fra trackeroplysninger.

1. Start inde-delen med trackeren inde. Guiden samler tre forskellige, friske scanninger og gemmer dem.
2. Eksisterende valgte hjemmepunkter genbruges. Nye punkter foreslås og skal bekræftes; fjern naboers punkter. Der bruges Wi-Fi-adresser og signalstyrke, ikke adgangskode.
3. Flyt trackeren udenfor og start ude-delen. Guiden samler tre nye passende scanninger efter dette trin. Sene inde-rapporter må ikke tælle som nye udemålinger.

Der skal være mindst 20 sekunder mellem accepterede målinger. Guiden stopper efter højst 15 minutter pr. del; gemte inde-data bevares, så ude-delen kan fortsættes senere. Genopsætning erstatter den tidligere indlæring. Manuel opsætning og ekstra målinger findes i det sammenfoldelige afsnit.

Trackeren bestemmer, hvornår Wi-Fi-data rapporteres. Godt Wi-Fi på telefonen og hyppige GPS-rapporter garanterer ikke hyppige scanninger fra trackeren. Appen har ingen bekræftet kommando til at tvinge en Wi-Fi-scanning på Q8_H. En ufærdig indlæring eller overlappende inde/ude-mønstre giver usikker vurdering. Gemte adresser er heller ikke en ny signalmåling.

## Find-visning og tidsbegrænset Find

Find på kortet åbner søgevisningen. Med tilladelse kan telefonens placering og kompas vise retning og fugleflugtsafstand til en brugbar position. Det er ikke en sikker gangrute. Ved Wi-Fi-hjemmeestimat vises Ved hjemmet eller Sidst set hjemme uden en præcis kompasretning til et anslået dyrepunkt. Skærmen kan holdes vågen under søgning, når telefonen tillader det.

Tidsbegrænset Find findes under Indstillinger → Tracker → Automatik og Find. Vælg 5, 10, 15 eller 30 minutter og Start Find. Det ønsker 30 sekunders rapportering fra en godkendt online tracker. Der vises nedtælling og Afslut Find nu. En aktiv eller ventende Find-periode kan ikke startes igen fra knappen.

Serveren håndterer tilbagevending til automatik eller tidligere manuelt interval, også når appen er lukket. Minutkontrol og offline kan forsinke tilbagevendingen. Status læses cirka hvert 15. sekund, mens feltet er synligt, uden at disse opslag selv sender trackerkommandoer. Find-visning og ændring af trackerinterval er separate funktioner. En sendt kommando er ikke garanti for GPS-opvågning eller et fix hvert 30. sekund.

## Automatisk og manuel hvile

Automatisk start er som standard slået til under **Automatisk start og stop af hvile** på kortsiden. Efter mindst 15 minutters ro kan den starte via to datakilder:

- **GPS:** lav hastighed (højst 1 km/t), mindst 6 satellitter, positioner inden for 25 meter, højst 5 minutter mellem målinger og bekræftet batteridrift.
- **Indendørs estimat:** hjemmets gemte Wi-Fi registreres ved mindst -85 dBm sammen med eksplicit `ignitionOff` og batteridrift. Ingen GPS eller satellitter kræves. Kalibreret udemønster accepteres ikke. Wi-Fi og seneste ignition-/opladningsstatus må være op til 60 minutter gamle; trackeren skal være online med serverkontakt inden for 6 minutter. Den lidt længere grænse tillader de observerede 5-minutters heartbeats. Kontakt alene er ikke bevis på ro; den holder kun en allerede etableret Wi-Fi/ignition-vurdering i live.

Perioden markeres **estimeret indendørs hvile (Wi-Fi + ignitionOff)** i loggen. Ignition tolkes her efter brugerens ønske som en praktisk bevægelsesindikator for denne tracker, ikke som målt søvn. Loui kan godt være vågen eller bevæge sig uden et nyt signal. Hjemmets Wi-Fi kan også høres i haven; dette er ikke en sikker inde/ude-måling.

Uden det friske Wi-Fi-alternativ uden GPS i 0.8.103 stopper `ignitionOn` indendørs hvile uden at vente på GPS. Opladning, taget-af, offline, en ny scanning uden passende hjemmenetværk og udløbet kontakt/status afslutter også estimatet. En ny off-periode skal vare mindst 15 minutter før genstart. Heartbeats fornyer ikke Wi-Fi-målingens alder. **Stop hvile** afslutter både manuelle og automatiske perioder; manuel start er stadig mulig. For manuel hvile kan en observeret off→on-overgang uden opladning også stoppe perioden. Eksisterende GPS-stopregler bevares.

De 15 bekræftede minutter medregnes fra starten af det kvalificerede forløb. Automatisk tid forlænges kun frem til det nyeste understøttende data-/kontakttidspunkt. Dagsoverblikket samler estimater uden dobbelttælling og bevarer særskilt manuel registrering. Trackeren skal være markeret som påsat dyret. Automatisk hvile starter ikke under opladning.

Automatikken læser kun serverens data og ændrer ikke trackerens interval eller strømtilstand. Minutjobbet skal køre for kontrol med lukket app. Wi-Fi-hjemmevisningens kortkoordinater bliver ikke brugt som GPS-bevis på ro.

### Manuel hvile

På kortsiden starter Start hvile en periode, når du ved, at dyret hviler. Stop hvile afslutter den. Perioden og varigheden gemmes i loggen og indgår i hvileoverblikket; det er en manuel registrering, ikke målt søvn.

Under Automatisk start og stop af hvile vælges 10, 20, 30, 40 eller 50 meter. Standard er 40 meter. Grænsen er forskydning i et kvalificeret GPS-forløb, ikke summen af små GPS-udsving. Ændrer du en aktiv grænse, gælder den fra gemningen; tidligere målinger genvurderes ikke efter den nye grænse.

Automatisk stop bruger gode GPS-målinger med særskilte tidspunkter, passende satellitter, kendt batteridrift og plausibel flytning. To gode bevægelsesmålinger kan være nok; yderligere forløb håndterer lav øjeblikshastighed. En enkelt GPS-afviger, heartbeat, manglende data eller gamle målinger før start skal ikke stoppe perioden. Der kan gå flere minutter, før trackeren har sendt tilstrækkelige data.

Ny hvile kan ikke startes, mens en frisk rapport siger opladning. En allerede manuelt startet periode **stopper ikke alene ved opladning**. Den fortsætter som din manuelle registrering; GPS under opladning bruges ikke til bevægelsesstop, og der forbindes ikke hen over opladningen. Manuelt stop og eksplicit markering som taget af er stadig mulige. Find ændrer ikke i sig selv manuel hvile.

## Ture, motion og automatisk hvile

Ture er opdelt i Overblik, Grafer, Dagstal, Ruter og Alarmer. Vælg periode efter danske datoer. Dækningen afhænger af Traccars gemte data. Manglende punkter er ukendte; de er ikke nul motion eller målt hvile. Et valgfrit kilometermål er brugerens eget mål, ikke et standardmål for alle dyr.

Manuelle hvileperioder, automatiske estimater og dagsrettelser er forskellige datakilder. Appens samlede overblik og mulighed for rettelse skal læses med kildeangivelserne. En dagsrettelse erstatter det relevante dagstal. Automatisk hvile/dvale kræver friske oplysninger og korrekt påsætning; online og stilstand alene beviser ikke søvn. Rå dvalerapporter kræver den separate statuslæser.

For dyreprofiler udelades udtrykkeligt rapporterede opladningspunkter normalt fra ruter og GPS-kilometer. Ruter forbindes ikke hen over opladningen. Ruter har en kontrolvisning, der medtager opladningspunkter igen; motionsberegningen udelader dem fortsat. Originale Traccar-data slettes ikke. Ukendt opladning og 100 % alene er ikke bevis for opladning.

## Batteri og automatik

Ejeren kan vælge 30, 60 eller 120 sekunder for en specifikt godkendt tracker. Manuelt intervalvalg afbryder automatik og Find. 120-sekunders manuelt valg har fortsat en bekræftelse; batterigevinsten er ikke målt.

Automatik kræver tre gemte scanninger inde og tre ude og aktiveres med Gem automatik. Den ønsker 120 sekunder efter tre forskellige friske hjemmemønstre over mindst to minutter. Ude, gamle eller usikre scanninger giver 60 sekunder. Den gamle Wi-Fi-hjemmevisning på kortet bruges ikke som frisk grundlag for batteriautomatik. Upload aktiverer ikke automatik.

Batterigrafen viser rapporterede procenter og opladning pr. time/døgn. Huller forbindes ikke; 100 % under opladning er ikke en fuld-opladningskvittering. Kommandolog viser appens egne intervalønsker, ikke alle SMS- eller Traccar-ændringer. Læs [batterivejledningen](batteri-og-kommandoer.md).

## Hjemmeområde, beskeder og deling

Gem en cirkel eller polygon og aktiver overvågning. To nye brugbare GPS-positioner og den valgte margen understøtter en passage. Wi-Fi-hjemmeestimatet flytter ikke GPS-punkter i denne kontrol. Aktivér og test push fra den tilmeldte telefon; iPhone bruger hjemmeskærmsappen. Egne beskeder kan pauses i 1, 4 eller 12 timer. Fælles pause/håndtering har egne rettigheder og visning.

Ejeren kan invitere en anden bekræftet konto med læse- eller redigeringsret. Delte brugere bruger eget login. Dataadgang afgøres af serveren, ikke blot af den valgte profil. Profiler og registreringer ligger i D1; GPS-ruter i Traccar. Firebase bruges til login. Gamle Firestore-konti overføres én gang, uden at de gamle dokumenter slettes som led i normal læsning.

## Når noget ser forkert ud

| Symptom | Kontrol |
| --- | --- |
| Loui er inde, Wi-Fi-ikon er gråt | Se tidspunkt for sidste scanning. Det er ikke telefonens Wi-Fi-indikator. |
| Hjemmeplacering men gammel Wi-Fi | Læs Sidst set og alder. Det er ikke en aktuel inde-bekræftelse. |
| GPS viser 50–200 m væk inde | Sammenhold flere GPS-fix, satellitter og samtidige Wi-Fi-rapporter. |
| Hvile stopper ikke | Kontroller aktiv grænse, starttid og flere friske GPS-målinger efter start; opladning pauser GPS-vurderingen. |
| Batteri hopper til 100 % ved opladning | Se den rapporterede rå værdi; undlad at kalde det reel fuld opladning. |
| Find er udløbet men normalt interval mangler | Se afsendelsesstatus, offline og serverens minutkontrol. |

Se [teknisk drift](teknisk-drift.md) for logkontrol og [versionsoversigten](versionsoversigt.md) for ændringer.

Wi-Fi-ikonet viser sidste kendte hjemmenetværks styrke dæmpet gult med målingens alder, når scanningen er over to minutter og under en time gammel. Tryk på ikonet for dBm, alder og forklaring. Det er en tidligere måling, ikke bekræftet aktuel dækning. Offline eller manglende/ældre måling vises gråt; en frisk scanning uden hjemmenetværket vises fortsat rødt.

Trackeraktivitet har sit eget ikon ved månen: grønt playtegn for ignitionOn og blåt pausesymbol for ignitionOff. Tryk for status og målingens alder. Efter fem minutter er signalet dateret og dæmpet gult; efter en time eller ved offline, konflikt eller opladning er det ukendt. Det er et vejledende trackersignal, som også virker uden GPS. GPS-bevægelsesikonet er bevaret.

Kortet viser ikke længere en Wi-Fi-tekstboks. Tryk på Wi-Fi-ikonet i profilens statusrække for den daterede måling og forklaring af hjemmecirklens visningsradius.

Start/stop hvile ligger direkte under Find-knappen på kortet. Kortmenuen indeholder hvilestatus, indstillinger for automatisk start/stop og hvileloggen. Den tidligere hvileboks under kortet er flyttet ind i menuen. Centrer-knappen bruger et centreret SVG-sigtekorn.

Uden det friske hjemme-Wi-Fi-alternativ beskrevet nedenfor har ignitionOn forrang over GPS-ro og dvalerapporter. Aktivitet vises i playikonet og statusfeltet, mens månen ikke viser hvile. Et nyt On uden opladning afslutter både manuel og automatisk hvile uden krav om en tidligere Off-måling. Automatikken afventer derefter eksplicit ignitionOff og mindst 15 minutters ny ro. Det seneste aktivitetsforløb bevares ved stop, så stille GPS alene ikke kan genstarte perioden. Manuel hvile under opladning bevares. Uden ignition-data bruges fortsat GPS-reglen.

## Ugeplan for hvile

Åbn kortmenuen og derefter Hvile → Ugeplan for hvile. Slå Brug ugeplan til, markér de ønskede ugedage og vælg et starttidspunkt for hver dag. Tryk Gem ugeplan. Tiderne følger Europe/Copenhagen, også ved sommertid. Planen er fælles for profilen; ejeren og redaktører kan ændre den, læsebrugere kan kun se den.

Planen er uafhængig af automatisk start efter 15 minutters ro. Vil du kun bruge ugeplanen, slår du Start estimeret hvile automatisk fra i det andet hvileafsnit. Ved det valgte tidspunkt forsøger serveren én gang at starte planlagt hvile uden at vente 15 minutter. Trackeren skal være påsat, online med kontakt inden for seks minutter, uden opladning og senest have rapporteret ignitionOff inden for en time. Troværdig GPS-bevægelse forhindrer også starten. GPS og Wi-Fi er ikke nødvendige, hvis Off- og kontaktoplysningerne er tilgængelige. Betingelserne vurderes ved første serverkontrol efter tidspunktet, ikke nødvendigvis på sekundet.

Manglende betingelser betyder, at dagens planlagte start springes over. Resultatet ses under ugeplanen. Den prøver ikke igen senere samme dag. Et allerede passeret tidspunkt starter ikke straks, når du gemmer en ny plan. Efter mere end ti minutters forsinkelse indhentes starten ikke. Under skift til vintertid udføres samme lokale tidspunkt kun én gang; et tidspunkt, som ikke findes ved skift til sommertid, springes over.

Planlagt hvile vises særskilt i hvileloggen og stopper ved ignitionOn (undtagen det understøttede Wi-Fi-alternativ i 0.8.103), godkendt GPS-bevægelse, opladning, afmontering eller manglende aktuelle data. Stop hvile virker også. Slår du planen fra, aflyses fremtidige starter; en allerede aktiv periode fortsætter indtil stop. Ugeplanen har intet fast sluttidspunkt. Den virker med appen lukket, når det eksisterende serverjob kører. Hvile er en registrering/et estimat, ikke målt søvn.

Den lange placeringsforklaring under kortet er fjernet. Tryk på Wi-Fi-ikonet for hjemmecirklens forklaring; oplysninger om en omtrentlig mobilplacering findes ved GPS-ikonet.

Ved aktivitet får nyere, brugbar GPS nu forrang over en dateret Wi-Fi-hjemmevisning. Både ignitionOn og den godkendte GPS-position skal være højst fem minutter gamle og nyere end Wi-Fi-målingen. GPS kræver mindst seks rapporterede satellitter, kendt batteridrift og højst 25 meters angivet nøjagtighed, hvis den findes. En position, der afventer bekræftelse eller er markeret usikker, bruges ikke til denne regel. Derfor kan også små positionsændringer ved hjemmet vises, uden at der først kræves 40 meters afstand og to målinger med ganghastighed. IgnitionOn alene er stadig ikke en position. En frisk Wi-Fi-scanning bevarer den eksisterende prioritet. Hvile, geofence, rapporteringsinterval og rå GPS-data ændres ikke.

På kortet er der nu en opdateringsknap med cirkelpile ved siden af centrer-knappen. Den bruger Bed om ny position, som stadig findes i kortmenuen. Ikonet roterer under afsendelse og mens der ventes på position, i højst 90 sekunder efter forespørgslen. Der vises en kort besked om afsendelse, kø eller fejl, og en ny GPS-position bekræftes særskilt. En afsendt forespørgsel garanterer ikke en ny GPS-måling eller en Wi-Fi-scanning. Samme adgangsrettigheder som før gælder.

## Indendørs hvile i 0.8.103

Efter 15 minutters sammenhængende hjemme-Wi-Fi kan automatisk hvile nu starte, selv om ignitionOn gentages, når GPS udtrykkeligt mangler. Mindst ét gemt hjemmenetværk skal måles ved mindst −75 dBm; et kalibreret udemønster accepteres ikke. Wi-Fi-scanning, GPS-status og kendt batteridrift skal hver være højst seks minutter gamle. Trackeren skal være påsat og online med løbende kontakt. Heartbeats fornyer ikke målingerne. Der kræves nye observationer efter aktivering; tidligere hvile efterregistreres ikke.

Perioden mærkes **Estimeret indendørs ro (Wi-Fi uden GPS)**. IgnitionOn alene nulstiller eller stopper ikke denne vurdering; den kan derfor omfatte vågen aktivitet i hjemmets Wi-Fi-område og er ikke målt søvn. Gråt playikon forklarer det rå On-signal, mens månen kan vise mulig hvile. Gamle, uændrede koordinater bruges ikke som GPS-bevis på ro.

Godkendt GPS-bevægelse, opladning, afmontering, offline, manglende aktuelle data eller en frisk scanning uden passende hjemmenetværk afslutter det automatiske estimat. Når den særlige Wi-Fi-vurdering ikke er understøttet, gælder de almindelige ignitionOn/GPS-stopregler igen. Den eksisterende Wi-Fi + eksplicit Off-vej er bevaret med sin 60-minutters statusgrænse. Manuel hvile kan stadig startes under opladning og stoppes med **Stop hvile**. Ugeplanen kan også benytte det friske Wi-Fi-alternativ ved sit starttidspunkt, uden at vente 15 minutter; dens øvrige stopbetingelser gælder stadig.

Upload pakken over 0.8.102 som normalt, med web og API sammen. Bevar MapTiler-nøglen og eksisterende serveropsætning. Se [versionsnoten](OPDATERING-0.8.103.md).

## Fuldskærmskort og kompas i 0.8.104

Tryk på udvid-ikonet nederst til venstre på kortet for at åbne fuldskærm. Kortet fylder den synlige browserflade. Kontoheader og hovednavigation er gemt bag visningen. Luk med krydset øverst til højre eller Escape for at vende tilbage. På iPhone fylder visningen appens/browserens tilgængelige område; Safari kan fortsat vise sin egen adresselinje. Åbning fra hjemmeskærmen giver mere plads.

Kortmenuen er øverst til venstre. Ny position og centrering ligger langs højre kant. Nederst findes den valgte profil, statusikoner, Find og hvileknappen. De samme knapper og oplysninger genbruges, så adgangsrettigheder, ventetid på positionsforespørgsler og aktiv hvile følger med. Tryk på navnet for at vælge profil, på et statusikon for forklaring og på Flere oplysninger for genveje til hjemmeområde og ture. Kortmenuen indeholder fortsat kortlag, rute, visningsvalg og hvileindstillinger. Hjemmeområder, kortmarkører og usikkerhedscirkler bevares.

Kompasset nederst er en nordvendt skive med gradstreger. Tryk for at aktivere telefonens kompas og giv tilladelse, hvis telefonen spørger. En frisk retning viser en drejelig nål, grader og verdenshjørne. Kortet roteres ikke; nord er stadig op. Uden tilladelse, uden sensor eller efter ti sekunder uden frisk retning vises Nord op. Telefonens kompas fortæller ikke, hvor Loui bevæger sig. Retningsindsamling stopper ved lukning eller når appen skjules; kompas skal aktiveres igen efter skjulning. Funktionen starter ikke telefonens GPS, og sensortilladelse bliver først anmodet om ved et tryk.

Ændringen bygger på 0.8.103 og bevarer tidligere hvile-, Wi-Fi- og positionsrettelser. Der er ingen nye serverkommandoer, hemmelige nøgler eller databaseændringer. Upload ændringspakken over 0.8.103 som normalt, med web og API fra den eksisterende installation og build. Bevar MapTiler-nøglen.

[Versionsnote 0.8.104](OPDATERING-0.8.104.md).

## Rutespor og heatmap i 0.8.105

Åbn kortmenuen og vælg Visning på kortet. Vis rutespor og Vis heatmap kan slås til hver for sig eller samtidig, også i fuldskærm. Tidsrummet er seneste 10 minutter, 30 minutter (standard), én time, tre timer eller I dag. Oversigtskortet bruger den tilgængelige historik fra den aktuelle danske kalenderdag; et tidsrum går derfor ikke tilbage over midnat. Ved manglende punkter vises det i kortets status. Vis valgt rutespor tilpasser kortet til de tilgængelige punkter i tidsrummet. Sporfarven kan være orange, grøn, blå, lilla eller rød. Farve og tidsrum huskes på denne browser; valg af viste lag nulstilles ved profilskift som de eksisterende kortvalg. Andre brugeres indstillinger ændres ikke.

Heatmap viser **anslåede GPS-ophold** med bløde farver: grønt er kortere og rødt længere relativt til de andre områder i det valgte datasæt. Visningen samler punkter i omtrent 20 meters felter. Tiden tælles kun mellem GPS-punkter højst 30 meter fra hinanden, uden rapporteret hastighed over 2 km/t, med højst 10 minutters mellemrum. Hvert interval bidrager med højst fem minutter. En enkelt position giver ingen opholdstid. Gentagne kopier af samme tidsstempel giver ikke ekstra tid. Opladning, eksplicit manglende GPS, ugyldige positioner, Wi-Fi-/mobilestimater og afbrudte ruter bruges ikke til at udfylde ophold. Datamangler tælles ikke som ophold. Farverne er ikke målte varmegrader, sikker placering eller bevis på søvn. GPS-udsving kan stadig påvirke billedet; sammenlign perioder med omtanke, da farverne skaleres relativt.

For ældre datoer: gå til **Ture → Rutehistorik**, hent dato eller periode, og slå **Vis heatmap for den valgte periode** til. Det gælder hele den hentede periode, også mens et historisk punkt afspilles. Den eksisterende grænse på 31 dage og eventuel serverbegrænsning til 10.000 punkter gælder stadig. Opladningspunkter bidrager ikke til heatmap, selv hvis de er med i rutens kontrolvisning. Heatmap og spor nulstilles, når profilen skifter eller historikken ryddes.

Kortet tegnes lokalt med Canvas og den eksisterende Leaflet-installation. Ingen nye eksterne heatmap-tjenester eller trackerkommandoer bruges. Mens spor/heatmap er aktiveret, hentes dagens rute med den eksisterende ét-minutsrytme; skjulte faner fortsætter med at være sat på pause. Skift af farve og tidsrum bearbejder de allerede hentede punkter. Wi-Fi-hjemmevisning, hvile, geofence og rå historik ændres ikke.

[Versionsnote 0.8.105](OPDATERING-0.8.105.md).

## Minimér infopanelet i fuldskærm – 0.8.107

Tryk **Minimér info** øverst i infopanelet i kortets fuldskærmsvisning. Panelet bliver til en lille **Vis info**-bjælke nederst. Tryk på den for at få profil, statusikoner, Find og hvileknappen frem igen. Flere oplysninger lukkes ved minimering. Når fuldskærm åbnes på ny, starter panelet åbent.

Minimering ændrer kun visningen. Trackeropdateringer og aktiv hvile fortsætter som før, og de samme knapper og oplysninger genbruges. Kortet bevarer sin visning og zoom; kompas og kortknapper får plads efter panelets nye størrelse. Tastatur og skærmlæser kan betjene den samme åbne/lukke-knap, og skjulte kontroller er ikke i tab-rækkefølgen.

Bygger på **0.8.106**. Kortet fylder stadig hele visningsfladen bag panelet, og heatmap-teksten er fortsat fjernet fra kortet. Der er ingen ændringer i trackerkommandoer, hvilebetingelser, data eller serveropsætning.

## Satellit- og opladningsstatus i 0.8.108

GPS-ikonet bliver ikke længere grønt alene på grund af en nylig gemt GPS-position. Grønt kræver også et gyldigt, frisk satellitantal på mindst fire og en godkendt position. Mangler satellitantal i den seneste rapport, vises ikonet ukendt ligesom målekortet. Nul satellitter er stadig noget andet end ukendt. En gemt position på kortet slettes ikke, blot fordi en ny rapport mangler satellitantal.

Trackeroplysninger viser nu opladningsstatus direkte i det øverste statusafsnit: Oplader, Oplader ikke eller Opladningsstatus ukendt. De første to kræver en eksplicit opladningsværdi i friske trackerdata. En nylig serverkontakt, høj batteriprocent eller dvalerapport beviser ikke, at opladningsstatus er kendt. Dvale vises ikke længere som hovedstatus, når opladningsstatus er ukendt eller for gammel; en frisk, bekræftet opladning har fortsat forrang.

Dette er en visningsrettelse. Appen kan ikke udlede, at den fysiske lader er tilsluttet, hvis trackeren/serveren ikke har leveret opladningsflaget. Ved afvigelse kræves rå JT808-log omkring tilslutningen for at kontrollere signalet. Ingen ændring af trackerkommandoer, hvilebetingelser, GPS-filter eller rå data.

## Opladning fra statuslæseren – 0.8.109

Den rå rapport fra 3. december kl. 20.05.40 indeholder E4 02 00 64: tilsluttet ekstern strøm/opladning og rapporteret batteri 100 %. Feltet 31 01 04 angiver fire satellitter, og 30 01 10 er mobilsignal 16. De efterfølgende korte 0210-rapporter indeholder batteri og tidspunkt, men ingen ny opladningsværdi. Deres genbrugte GPS-fixTime er ikke en ny GPS-måling.

Statuslæseren afkoder allerede E4 og sender opladningsflaget i signerede position-/forespørgselsrapporter. Feltet gemmes i Pejlos statustabel, men blev ikke tidligere sendt videre til webappen. API'et medtager nu seneste eksplicitte opladningsværdi og dens oprindelige modtagelsestid. Korte batterirapporter/heartbeats overskriver ikke denne tid. Både sand og falsk er gyldige værdier; en nyere eksplicit afkoblingsmelding får forrang. Konflikt mellem samtidige signerede værdier giver ukendt.

Visning, batteriets opladningsanimation og aktivitetsstatus bruger chargingMeasuredAt for den signerede værdi i stedet for den seneste batterirapports tid. Frisk opladning har forrang over dvale og mulig hvile. En værdi ældre end fem minutter behandles ikke som aktuel opladning; den kan i op til en time vises som Sidst rapporteret med alder og afventer ny status. Kontakten gør den ikke frisk igen. En nyere eksplicit Traccar-værdi kan erstatte den; der tillades ti sekunders forskel for databasens modtagelsesforsinkelse. Andre felter, satellitter og GPS-tider opdateres ikke kunstigt.

Rettelsen bruger den allerede installerede signerede statuslæser. Mangler læseren, eller sender den ingen opladningsfelter, forbliver status ukendt; appen gætter ikke ud fra batteriprocenten. Ingen ny databasetabel, trackerkommando eller ændring af rapporteringsinterval. Den fysiske lader kan ikke kontrolleres herfra, men den fremsendte pakke bekræfter ekstern strøm på måletidspunktet.

## Kompas i hjørnet – 0.8.110

Når infopanelet er minimeret i fuldskærm, ligger kompasset nu nederst til højre ved siden af Vis info. Skiven fylder 82 px. Zoomknapperne ligger over kompasset i høj visning og ved siden af det på lave skærme, og kortkrediteringen ligger over infobjælken. Placeringen tager højde for telefonens sikre skærmkanter. Når panelet åbnes igen, bruges den eksisterende placering, så panelet ikke dækker kompasset. Kompasfunktionen og sensortilladelsen ændres ikke.

Ændringspakke over 0.8.109. Upload som normalt og genindlæs appen. Bevar kortnøglen og eksisterende serveropsætning.

## Daglig UTC-kommando – 0.8.112

Den afprøvede F142=00-kommando kan sendes automatisk til Loui én gang dagligt via eksisterende minut-cron, tidligst kl. 04 dansk tid og med mindst 24 timer mellem automatiske forsøg. Funktionen aktiveres særskilt med Cloudflare-variablen `PEJLO_UTC_DEVICES=080608317309`; den kræver online tracker og UTC i Traccar. Afsendelse registreres, men er ikke det samme som en bekræftet hardwareændring. Se [opsætning og kontrol](OPDATERING-0.8.112.md).
