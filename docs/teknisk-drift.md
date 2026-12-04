# Teknisk drift – Pejlo 0.8.112

Opdateret 3. december 2026. Beskriver kode og senest dokumenterede opsætning; aktive IP-adresser, secrets, fysisk firmware og udgivelse skal kontrolleres i driften. Ansvarlig: Stefan Brun Bjerg. [Tidligere driftsvejledning og privat registerskabelon](arkiv/teknisk-drift-til-0.8.62.md) er historik, ikke aktuelle tidszoneinstruktioner.

## Tjenester og data

| Tjeneste | Funktion |
| --- | --- |
| GitHub `driftportal-platform/Pejlo` | Kildekode, test og vejledninger |
| Cloudflare Worker `pejlo` | PWA, API og baggrundsarbejde |
| D1 `DB` | Profiler, billeder, rettigheder, hvileperioder, dagstal, politiktabeller, alarmer og driftsmetadata |
| Firebase Authentication | Verificeret personligt login |
| Firestore | Gamle kontis profildata til engangsoverførsel; ikke aktuelt profillager efter overførsel |
| Traccar | JT808-modtagelse, dekodning og GPS-historik |
| Caddy / DuckDNS | Offentlig HTTPS og servernavn |
| Leaflet / MapTiler | Kortvisning og fliser |
| Google Geolocation | Valgfri omtrentlig mobil-/Wi-Fi-position i Traccar; separat fra hjemmepunktsvisningen |
| Resend / VAPID | Invitationer og tilmeldt Web Push |
| Stripe og forbrugsmåling | Tilgængeligt i kode; aktivering og betalingsmiljø kontrolleres særskilt |

Registrerede adresser: app `https://pejlo.driftportal-platform.workers.dev`, admin `/admin/`, Traccar `https://pejlo.duckdns.org`. Serveren læser Traccar via HTTPS; trackeren sender JT808 til TCP 5015. Traccar-tokenet sendes ikke til browseren.

## Cloudflare og udgivelse

Byg web og API sammen med `npm run build`. Kør relevante tests før kodeudgivelse. `MAPTILER_API_KEY` skal findes under Builds og indbygges i den offentlige webkonfiguration. De øvrige værdier er runtime-indstillinger. `keep_vars` i projektet er ikke en backup af secrets.

| Indstilling | Placering og formål |
| --- | --- |
| `DB` | D1-binding; behold eksisterende database |
| `TRACCAR_URL`, `TRACCAR_TOKEN` | Runtime fallback-adresse og secret |
| `TRACCAR_CONFIG_SECRET` | Secret til at åbne det krypterede servervalg i D1; bevar ved gendannelse |
| `TRACCAR_ADMIN_UID` | Runtime-adminens Firebase UID |
| `GCP_FIREBASE_AUTH_SERVICE_ACCOUNT` | Runtime-secret til kundeadministration; korrekt projekt og IAM |
| `PEJLO_BATTERY_DEVICES` | Kommaadskilt liste over afprøvede tracker-ID'er; Loui `080608317309` |
| `PEJLO_STATUS_KEYS` | Secret til den særskilte rapport-/statusbro |
| `RESEND_API_KEY`, `MAIL_FROM` | Invitationsmailens nøgle og afsender |
| `VAPID_PRIVATE_KEY`, `VAPID_PUBLIC_KEY`, `VAPID_SUBJECT` | Push-konfiguration |
| `APP_URL` | Valgfri offentlig adresse til links |
| Øvrige betalings-/målenøgler | Bevar de eksisterende aktiverede indstillinger; se admin og den private nøgleoversigt |

Aktivt servervalg under Systemadmin → Traccar-forbindelse har forrang for fallback i Cloudflare. Demo-adressen i `wrangler.jsonc` dokumenterer ikke den aktive server. Test og aktivér et nyt servervalg efter den eksisterende procedure; flytning af data og trackerens serveradresse sker ikke automatisk.

Behold minut-cron `* * * * *`. Baggrundsjobbet kører alarmbehandling før batteriautomatik, positionsforespørgsler og hvilekontrol. Jobfejl registreres uden automatisk at springe alle senere jobs over. Afgrænsede hold på op til otte trackere roteres efter seneste kontrol. Find-udløb kræver denne kørsel og fungerende Traccar-adgang.

## Klientopdatering og måletid

Normal trackerhentning sker cirka 15 sekunder efter forrige svar; aktiv Find-handling kan bruge 10 sekunder. En skjult fane pauser hentning og genoptager ved synlighed. Højst ét opslag ad gangen og fejl-backoff begrænser gentagelser. Rutehentning sker normalt cirka hvert minut på de relevante sider og sjældnere på det rene kort. Klientopslag er ikke nye målinger fra trackeren.

Batteripolitikkens status læses cirka hvert 15. sekund, mens feltet er synligt; det sender ikke i sig selv kommandoer. Indstillinger og ugemte valg må ikke nulstilles af disse opslag.

Hold `serverTime`, `deviceTime`, `fixTime` og sidste Wi-Fi-scanning adskilt. En ny batterirapport eller heartbeat kan gentage tidligere koordinater. Nul satellitter og genbrugte koordinater er ikke et nyt sikkert GPS-fix. GPS-filteret afviser bl.a. ugyldige/umulige forløb og kan nu acceptere plausibel fortsat gang i stedet for at vente på et stationært punkt.

## Wi-Fi-visning kontra positioner til beregning

`homeWifiPosition` i `packages/shared/location-display.js` ændrer visningen på klienten, ikke de gemte GPS-data. Hjemmepunktet skal være bekræftet. Et gemt punkt på mindst −75 dBm og en online tracker kan give et 20 m hjemmevisningsområde. Højst to minutter gamle scanninger kaldes friske.

Efter to minutter kan sidste sted beholdes i højst 60 minutter som historisk og usikkert. Tidsstemplet fornyes ikke. Ny modstridende scanning, offline, kalibreret ude, afkortet rutehistorik eller et kvalificeret GPS-bevægelsesforløb kan ophæve visningen. GPS-bevægelseskravet og de konkrete afstande står i [0.8.91-noten](OPDATERING-0.8.91.md).

Wi-Fi-ikon og batteriautomatik bruger fortsat friskhedsgrænsen på to minutter. Historisk hjemmevisning er ikke en frisk signalmåling. Den er heller ikke Google Geolocation og kræver ikke Googles positionstilladelse. Ruter, geofencebeskeder og hvilestop bruger deres egne data; kortmarkøren må ikke føres tilbage som et GPS-fix.

## Automatisk, manuel hvile og dvale

`auto-rest-session.js` bruger GPS-observationer efter aktivering til at starte estimerede perioder efter 15 minutters kvalificeret ro (25 m, hastighed ≤1 km/t, mindst 6 satellitter, batteridrift). Fra 0.8.93 findes en separat Wi-Fi/ignition-vej uden GPS-krav: `packages/shared/indoor-rest.js` sammenholder gemt hjemmenetværk ≥-85 dBm, ignitionOff, batteridrift og online kontakt. Wi-Fi, ignition og opladningsstatus har en maksimal alder på 60 minutter, kontakt 6 minutter. Disse tider er estimatregler, ikke en dokumenteret intern scanningsfrekvens. Separate `radio_samples` bevarer oprindelig deviceTime og kontakttid; en heartbeat fornyer ikke et scans eller ignition-flags tid. `rest_basis=wifi_ignition` mærker indendørs perioder. De deler log, manuel stop og optælling med GPS-perioder. Uden det friske Wi-Fi-alternativ i 0.8.103 kan ignitionOn stoppe uden GPS; manuel hvile bruger en off→on-overgang uden opladning som supplerende stopbevis. Kandidater gemmes kilde-/ejer-/profilopdelt i `pejlo_rest_auto_state`. `pejlo_rest_session_settings.auto_enabled` er slået til som standard; ændringer kontrolleres med revision. Sessionsfeltet `origin` er `manual` eller `auto`, og `confirmed_until` begrænser den automatiske optælling til bekræftet ro.

Eksisterende perioder migreres som manuelle. Én aktiv periode sikres af det eksisterende unikke indeks. Manuel stop kræver nye kandidatmålinger før automatisk genstart. Opladning og mere end 5 minutters manglende rodata afslutter automatiske perioder ved sidste evidens; manuel opladningsadfærd bevares. Minutjobbet kontrollerer op til 8 profiler pr. kørsel via almindelige GET-læsninger uden nye trackerkommandoer. Automatisk start genopbygger ikke gamle hvileperioder fra historik.

`/api/rest-session` lagrer perioder og stopafstand i D1, afgrænset efter tracker, ejer, profil og serverkilde. Stopafstande er 10/20/30/40/50 m, standard 40. Ændringer på en aktiv periode nulstiller bevægelsesgrundlaget fra ændringstidspunktet. Kontrol kan bruge gemt historik, så bevægelse under en lukket browser kan opdages.

Opladning stopper ikke længere en eksisterende manuel periode, men opladningspunkter bruges ikke som bevægelsesbevis, og kontrol forbindes ikke hen over opladning. Eksplicit taget-af og manuelt stop kan stadig afslutte. En ny periode blokeres ved frisk opladningsstatus. GPS-hvile, Wi-Fi/ignition-estimat, manuelt registreret hvile og enhedens dvale er forskellige oplysninger.

Statusbroen installeres efter [0.8.66-vejledningen](version-0.8.66.md). Dens autentificerede rapporter er særskilte fra Traccars almindelige GPS-API. Friske dvalerapporter kan indgå efter de aktuelle kvalitetsregler; gamle rapporter, online og manglende GPS beviser ikke aktuel dvale. Der sendes ingen automatisk GPS-dvalekommando i disse udgaver.

## Traccar på Ubuntu og tidszone

Senest dokumenterede vært er `pejlo-server`, SSH-bruger `stefan`. Traccar ligger i `/opt/traccar`, konfiguration i `/opt/traccar/conf/traccar.xml`, log i `/opt/traccar/logs/tracker-server.log`. Offentlig trackerport er TCP 5015. Lokale LAN-/Tailscale-adresser i arkivet skal genbekræftes før brug. Brug `sudo systemctl status traccar` til kontrol; genstart ikke blot for at undersøge en log.

Trackeren er Q8_H, firmware rapporteret som `Q88GX_V1.26_26/06/05 14:22`, JT808-ID `080608317309` inklusive første nul. Den 25. november blev `Asia/Shanghai` anvendt efter rå tider på UTC+8 og Future-filtrering. Loggen den 30. november viser igen rå tider syv timer foran dansk vintertid. Det er ikke samme ting som, at serveruret er forkert. Om morgenen 1. december sendte trackeren i stedet rå UTC-tider; Shanghai gav positioner 8 timer for gamle. Efter UTC-valg og ny forbindelse viste loggen kl. 10.10–10.15 kun 4–9 sekunders forskel. UTC var derfor det afprøvede valg efter rettelsen 1. december. Den 4. december viste rålogs igen UTC+8, mens enheden stod på UTC og nye rapporter blev afvist af Future-filteret. Genstart med UTC uændret hjalp ikke. Kl. 08.01 blev trackerens egen F142 ændret fra 08 til 00 med positiv kvittering og verificeret konfigurationsaflæsning. Traccar blev på UTC; nye positioner havde derefter cirka fire sekunders forsinkelse. Brugeren bekræftede fungerende app kl. 08.04. Den aktuelle afprøvede kombination er UTC i Traccar og F142=00 i trackeren; bevarelse efter fysisk genstart/opladning er endnu ikke afprøvet. Årsagen til det tidligere skift er ikke bevist. Se [gennemgangen af tidszone, kommandoer og historik](TIDSZONE-GENNEMGANG-2026-12-04.md). Ved nye tidsændringer skal rå pakker stadig kontrolleres; gamle UTC-/Shanghai-valg er historiske observationer, ikke permanente enhedsegenskaber.

Kontrollér rå pakkers tid og afkodet fixTime før et nyt tidszonevalg. Fjern ikke Future-filteret for at skjule fejlen. Den konkrete aktuelle Traccar-konfiguration og installerede version kan ikke udledes alene af denne vejledning.

## Fejlsøgning: tracker, server og telefon

```bash
date -Is
sudo grep 'id: 080608317309' /opt/traccar/logs/tracker-server.log | tail -n 15
sudo grep 'Future filters from device: 080608317309' /opt/traccar/logs/tracker-server.log | tail -n 10
```

For de sidste 20 minutters modtagelse, inklusive delte JT808-pakker:

```bash
fra=$(date -d '20 minutes ago' '+%F %T')
sudo awk -v fra="$fra" '$1" "$2 >= fra && /jt808 <|id: 080608317309|filtered/ {print}' /opt/traccar/logs/tracker-server.log
```

Wi-Fi-kontrol: kopiér [wifi_signal.py](../scripts/wifi_signal.py) til serverens `~/traccar-status/` og kør:

```bash
sudo python3 ~/traccar-status/wifi_signal.py
```

Scriptet læser kun loggen. Det håndterer delte/sammenkædede gamle JT808-rammer, escaping, checksum og Wi-Fi-felt EC. Det viser serverens modtagelsestid, MAC og dBm; det tvinger ingen ny scanning og sender ingen kommando. Heartbeats uden Wi-Fi kan ikke give et aktuelt signal. Det søger kun den valgte logfil, ikke alle roterede logs.

Traccar-loggen dokumenterer tracker → server. Gemte Traccar-positioner viser, hvad dekoderen lagrede. Pejlos aktuelle svar viser serverens aktuelle datasæt. Uden en særskilt log over tidligere app-svar kan præcis telefonmodtagelse sidste time ikke genskabes. Undlad at udlede den af Online eller rålog alene.

## Backup, flytning og nøgler

Tag konsistent Traccar-backup efter den installerede databases metode; en filkopi af en åben H2-database er ikke en konsistent backup. Bevar konfiguration, relevante medier, version, Caddy/DuckDNS-opsætning og routerregler. D1-backup, gamle Firestore-data og runtime-secrets opbevares særskilt. Bevar `TRACCAR_CONFIG_SECRET` sammen med gendannelsesplanen. Kildekode alene gendanner ikke brugere eller historik.

Ved ny offentlig IP kontrolleres DNS, router/CGNAT, firewall og Googles eventuelle IP-begrænsning. Ved ny LAN-IP rettes routerens portmål. Se [IP- og serverskift](ip-og-serverskift.md); adresser og kvoter fra gamle driftsnoter er ikke automatisk gældende. Hold nøgle- og loginregisteret privat.

## Validering og vedligeholdelse

0.8.93 bestod 449 lokale apptests, herunder automatisk start, manuel stop og bevaret manuel opladningsadfærd. Signaldiagnostikken er desuden kontrolleret mod en modtaget pakke med −70 dBm, delte/sammenkædede rammer, forkert ID og forkert checksum. Dette beviser ikke en fysisk scanning, en udgivelse eller en iPhone-test. Ved næste ændring opdateres [versionsoversigten](versionsoversigt.md), README og berørte vejledninger sammen med koden.

Ugeplan 0.8.100: `pejlo_rest_session_settings.schedule_json` og `schedule_since` oprettes automatisk. `schedule-settings` bruger den eksisterende rolle- og revisionskontrol og er afgrænset til ejer, profil, tracker og serverkilde. `pejlo_rest_schedule_runs` hævder atomisk en lokal dato/starttid, så samtidige kald og efterårets gentagne time ikke starter dobbelt. Planen aktiveres ikke bagud fra gemningen; den har højst ti minutters forsinkelsesvindue. Afviste starter logges som sprunget over og gentages ikke. Konto-sletning rydder også planens kørsler.

`origin=scheduled` og `rest_basis=schedule` adskiller ugeplan fra manuel og bevægelsesbaseret automatisk registrering. Varigheden tælles kun til bekræftet serverkontakt og kategoriseres som estimeret, ikke manuelt rettet hvile. Normale stop gælder fortsat; scheduled-perioder stoppes også ved opladning og datamangler. Automatisk 15-minutters start og ugeplan kan slås til/fra uafhængigt. Ingen trackerkommandoer sendes. Serverens eksisterende minutjob og op til otte profiler pr. kontrol genbruges; ved mange profiler eller driftsstop kan startvinduet overskrides og dagen springes over.

Ved aktivitet får nyere, brugbar GPS nu forrang over en dateret Wi-Fi-hjemmevisning. Både ignitionOn og den godkendte GPS-position skal være højst fem minutter gamle og nyere end Wi-Fi-målingen. GPS kræver mindst seks rapporterede satellitter, kendt batteridrift og højst 25 meters angivet nøjagtighed, hvis den findes. En position, der afventer bekræftelse eller er markeret usikker, bruges ikke til denne regel. Derfor kan også små positionsændringer ved hjemmet vises, uden at der først kræves 40 meters afstand og to målinger med ganghastighed. IgnitionOn alene er stadig ikke en position. En frisk Wi-Fi-scanning bevarer den eksisterende prioritet. Hvile, geofence, rapporteringsinterval og rå GPS-data ændres ikke.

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

## Færre D1-læsninger – 0.8.111

Oprydningen efter hver signeret trackerstatus søger nu i et indeks på tracker, ejer og tidspunkt. Det tidligere primærindeks havde kilde før ejer/tid og gennemgik derfor trackerens bevarede historik for hver oprydning. Der er også tilføjet datoindekser til alarmarkivets og overdragelsernes oprydning samt ordnede profilindekser til hvilehistorik, seneste ugeplan og påsat/afmonteret-log.

Indekserne oprettes automatisk med CREATE INDEX IF NOT EXISTS i de eksisterende skemafunktioner, når de relevante funktioner bruges. Ingen manuel SQL eller ny database er nødvendig. Eksisterende data, 90-dages opbevaring, ejer-/kildeafgrænsning, hvilebetingelser, alarmer og opdateringsintervaller bevares. Indekser kræver lidt ekstra lager og indeksopdateringer ved skrivning.

Kontrol: 480 tests bestået, herunder opgradering af en eksisterende tabel med 20.000 rapporter, udløbsgrænser og adskillelse mellem ejere/trackere. EXPLAIN QUERY PLAN bekræfter datosøgning ved oprydning og ordnede opslag uden ekstra sortering for hvile/ugeplan/påsat-log. En lokal SQLite-måling af en oprydning uden udløbne rækker faldt fra 140.020 til 28 VM-instruktioner. VM-instruktioner er ikke Cloudflares rows_read; den faktiske reduktion i D1 kan først måles efter udgivelse. Dagens allerede optalte forbrug forsvinder ikke ved opdateringen.

## Daglig UTC-kommando – 0.8.112

Den afprøvede F142=00-kommando kan sendes automatisk til Loui én gang dagligt via eksisterende minut-cron, tidligst kl. 04 dansk tid og med mindst 24 timer mellem automatiske forsøg. Funktionen aktiveres særskilt med Cloudflare-variablen `PEJLO_UTC_DEVICES=080608317309`; den kræver online tracker og UTC i Traccar. Afsendelse registreres, men er ikke det samme som en bekræftet hardwareændring. Se [opsætning og kontrol](OPDATERING-0.8.112.md).
