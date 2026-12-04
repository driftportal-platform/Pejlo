# Pejlo 0.8.113

PWA til GPS-trackere med personligt login, profiler, kort, Find, historik, familiedeling, områdebeskeder og registreret hvile. Dokumentation opdateret **4. december 2026** til kodeversion **0.8.113**. Versionsnummeret i den udgivne app afgør, hvilken kode der faktisk kører.

## Databaseoptimering – 0.8.111

Indekser til statusoprydning og hvilehistorik reducerer unødige D1-gennemlæsninger uden at sænke opdateringsfrekvensen. Oprettes automatisk ved brug efter udgivelse. [Test og opdatering](docs/OPDATERING-0.8.111.md).

## Daglig UTC-kommando – 0.8.112

Valgfri daglig afsendelse af den fysisk afprøvede F142=00-kommando til Loui via eksisterende minut-cron. Aktiveres særskilt med PEJLO_UTC_DEVICES. [Opsætning og begrænsninger](docs/OPDATERING-0.8.112.md).

## Start her

- [Upload og gendannelse](START_HER.md)
- [Brugervejledning](docs/brugervejledning.md)
- [Teknisk drift og indstillinger](docs/teknisk-drift.md)
- [Batteri, Find og trackerkommandoer](docs/batteri-og-kommandoer.md)
- [Versionsoversigt og vedligeholdelse af dokumentation](docs/versionsoversigt.md)
- [API-oversigt](apps/api/README.md)
- [IP- og serverskift](docs/ip-og-serverskift.md)

## Aktuel funktion

| Område | Adfærd i 0.8.106 |
| --- | --- |
| Kort | Find-knap på selve kortet; Kort, Hjemmeområde og Oplysninger er direkte tilgængelige. Andre handlinger ligger i kortmenuen. |
| Wi-Fi ved hjemmet | Et gemt Wi-Fi-punkt på mindst −75 dBm kan give et separat hjemmeestimat. Hjemmepunktet skal være bekræftet. Den stiplede 20 m-cirkel er et visningsområde, ikke dokumenteret præcision. |
| Gamle Wi-Fi-data | Efter to minutter er scanningen gammel. Sidst set på hjemmets Wi-Fi kan vises med alder og usikkerhed i højst 60 minutter, mens trackeren er online. Ny modstridende scanning eller troværdig GPS-bevægelse kan ophæve estimatet. |
| GPS og historik | Oprindelige GPS-data bevares. Wi-Fi-hjemmevisningen bliver ikke gemt som GPS og ændrer ikke ruter, GPS-kilometer, områdealarmer eller hvilestop. |
| Automatisk hvile | Starter efter 15 minutters GPS-ro eller hjemmets gemte Wi-Fi sammen med ignitionOff, uden GPS-krav. Indendørs kilden mærkes særskilt; ignitionOn stopper estimatet, med undtagelse af det friske Wi-Fi-alternativ uden GPS i 0.8.103. Mærkes estimeret hvile, tæller kun til sidste bekræftede måling og afsluttes ved bevægelse, opladning eller manglende data. Kan slås fra. |
| Manuel hvile | Start/stop på kortsiden, log og dagsoverblik. Valgbar stopafstand 10/20/30/40/50 m; standard 40 m. Automatisk stop kræver et kvalificeret GPS-forløb. Opladning alene stopper ikke perioden. |
| Find-periode | 5/10/15/30 minutter med ønsket interval 30 sekunder, nedtælling og stopknap. Serveren håndterer tilbagevending med lukket app. Afsendelse er ikke aflæsning af trackerens faktiske interval. |
| Batteriautomatik | Ønsker 120 sekunder ved stabilt, indlært Wi-Fi-hjemmemønster og 60 ved ude/usikkerhed. Aktiveres af ejeren, ikke ved upload. |
| Bundmenu | Mobilplaceringen tilpasses den synlige skærm ved rulning, vinduesændring og tastatur. Den fysiske iPhone skal stadig efterprøves. |

Online betyder serverkontakt, ikke ny GPS, bevægelse eller bekræftet hvile. Gråt Wi-Fi betyder manglende frisk scanning; det beviser ikke, at dyret er udenfor. Rapporteret 100 % under opladning beviser ikke, at batteriet er fuldt.

## Bygning og kontrol

```sh
npm ci
npm test
npm run build
```

Appbygning kræver Node mindst 20; testmiljøets Node skal også understøtte `node:sqlite`. Python-testene kræver tidszonedata; på Windows kan `python -m pip install tzdata` være nødvendigt. `MAPTILER_API_KEY` skal findes i buildmiljøet. Byg og udgiv web og API sammen. Secrets ligger i runtime, ikke i en offentlig dokumentationsfil.

Seneste lokale kodekontrol: **449 tests bestod for 0.8.91**. Det er ikke en fysisk tracker-/iPhone-test og ikke en kvittering for installation i produktion.

## Drift og data

Cloudflare Worker `pejlo` bruger D1-bindingen `DB`. Firebase Authentication bruges til login; aktuelle profiler og registreringer ligger i D1. Firestore bevares til engangsoverførsel af gamle konti. Traccar modtager JT808 og gemmer GPS-historikken; appen læser via HTTPS. Aktiveret Traccar-servervalg i Systemadmin har forrang for runtime-fallback.

GitHub er ikke en backup af D1, Traccar-databasen eller runtime-secrets. Se [driftsvejledningen](docs/teknisk-drift.md).

## Mapper og ældre dokumenter

`apps/web` er PWA'en, `apps/api` er API og baggrundsarbejde, `packages/shared` indeholder fælles regler, og `tests` indeholder lokale kontroller. Gældende vejledninger ligger i `docs`; historiske versionsnoter beskriver den enkelte gamle udgave. [Den tidligere README](docs/arkiv/README-til-0.8.83.md) er bevaret i arkivet.

Ved en ny funktionsændring opdateres README, de berørte vejledninger og versionsoversigten i samme ændringspakke. En ren dokumentationspakke ændrer ikke appens versionsnummer.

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

Upload pakken over 0.8.102 som normalt, med web og API sammen. Bevar MapTiler-nøglen og eksisterende serveropsætning. Se [versionsnoten](docs/OPDATERING-0.8.103.md).

## Fuldskærmskort og kompas i 0.8.104

Tryk på udvid-ikonet nederst til venstre på kortet for at åbne fuldskærm. Kortet fylder hele visningsfladen, og profilpanelet ligger oven på kortet. Kontoheader og hovednavigation er gemt bag visningen. Luk med krydset øverst til højre eller Escape for at vende tilbage. På iPhone fylder visningen appens/browserens tilgængelige område; Safari kan fortsat vise sin egen adresselinje. Åbning fra hjemmeskærmen giver mere plads.

Kortmenuen er øverst til venstre. Ny position og centrering ligger langs højre kant. Nederst findes den valgte profil, statusikoner, Find og hvileknappen. De samme knapper og oplysninger genbruges, så adgangsrettigheder, ventetid på positionsforespørgsler og aktiv hvile følger med. Tryk på navnet for at vælge profil, på et statusikon for forklaring og på Flere oplysninger for genveje til hjemmeområde og ture. Kortmenuen indeholder fortsat kortlag, rute, visningsvalg og hvileindstillinger. Hjemmeområder, kortmarkører og usikkerhedscirkler bevares.

Kompasset nederst er en nordvendt skive med gradstreger. Tryk for at aktivere telefonens kompas og giv tilladelse, hvis telefonen spørger. En frisk retning viser en drejelig nål, grader og verdenshjørne. Kortet roteres ikke; nord er stadig op. Uden tilladelse, uden sensor eller efter ti sekunder uden frisk retning vises Nord op. Telefonens kompas fortæller ikke, hvor Loui bevæger sig. Retningsindsamling stopper ved lukning eller når appen skjules; kompas skal aktiveres igen efter skjulning. Funktionen starter ikke telefonens GPS, og sensortilladelse bliver først anmodet om ved et tryk.

Ændringen bygger på 0.8.103 og bevarer tidligere hvile-, Wi-Fi- og positionsrettelser. Der er ingen nye serverkommandoer, hemmelige nøgler eller databaseændringer. Upload ændringspakken over 0.8.103 som normalt, med web og API fra den eksisterende installation og build. Bevar MapTiler-nøglen.

[Versionsnote 0.8.104](docs/OPDATERING-0.8.104.md).

## Rutespor og heatmap i 0.8.105

Åbn kortmenuen og vælg Visning på kortet. Vis rutespor og Vis heatmap kan slås til hver for sig eller samtidig, også i fuldskærm. Tidsrummet er seneste 10 minutter, 30 minutter (standard), én time, tre timer eller I dag. Oversigtskortet bruger den tilgængelige historik fra den aktuelle danske kalenderdag; et tidsrum går derfor ikke tilbage over midnat. Ved visning af rutesporet alene viser kortets status, hvis der mangler GPS-punkter. Når heatmap er slået til, vises farverne uden tekstbanner på oversigtskortet. Vis valgt rutespor tilpasser kortet til de tilgængelige punkter i tidsrummet. Sporfarven kan være orange, grøn, blå, lilla eller rød. Farve og tidsrum huskes på denne browser; valg af viste lag nulstilles ved profilskift som de eksisterende kortvalg. Andre brugeres indstillinger ændres ikke.

Heatmap viser **anslåede GPS-ophold** med bløde farver: grønt er kortere og rødt længere relativt til de andre områder i det valgte datasæt. Visningen samler punkter i omtrent 20 meters felter. Tiden tælles kun mellem GPS-punkter højst 30 meter fra hinanden, uden rapporteret hastighed over 2 km/t, med højst 10 minutters mellemrum. Hvert interval bidrager med højst fem minutter. En enkelt position giver ingen opholdstid. Gentagne kopier af samme tidsstempel giver ikke ekstra tid. Opladning, eksplicit manglende GPS, ugyldige positioner, Wi-Fi-/mobilestimater og afbrudte ruter bruges ikke til at udfylde ophold. Datamangler tælles ikke som ophold. Farverne er ikke målte varmegrader, sikker placering eller bevis på søvn. GPS-udsving kan stadig påvirke billedet; sammenlign perioder med omtanke, da farverne skaleres relativt.

For ældre datoer: gå til **Ture → Rutehistorik**, hent dato eller periode, og slå **Vis heatmap for den valgte periode** til. Det gælder hele den hentede periode, også mens et historisk punkt afspilles. Den eksisterende grænse på 31 dage og eventuel serverbegrænsning til 10.000 punkter gælder stadig. Opladningspunkter bidrager ikke til heatmap, selv hvis de er med i rutens kontrolvisning. Heatmap og spor nulstilles, når profilen skifter eller historikken ryddes.

Kortet tegnes lokalt med Canvas og den eksisterende Leaflet-installation. Ingen nye eksterne heatmap-tjenester eller trackerkommandoer bruges. Mens spor/heatmap er aktiveret, hentes dagens rute med den eksisterende ét-minutsrytme; skjulte faner fortsætter med at være sat på pause. Skift af farve og tidsrum bearbejder de allerede hentede punkter. Wi-Fi-hjemmevisning, hvile, geofence og rå historik ændres ikke.

[Versionsnote 0.8.105](docs/OPDATERING-0.8.105.md).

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

## Foldbare indstillinger og aktiv server – 0.8.113

Profil, Område, Beskeder og Tracker er opdelt i foldbare menuer. Under Tracker vises den effektive Traccar-server og opsætningskilden. Kort i fuldskærm starter med info minimeret. [Opdatering og kontrol](docs/OPDATERING-0.8.113.md).
