# Pejlo API – 0.8.112

Opdateret 3. december 2026. Cloudflare Worker ESM med D1-binding `DB`, native fetch, Web Crypto og den anvendte Web Push-afhængighed. Firebase bruges til tokenvalidering, ikke som det aktuelle profillager efter D1-overførsel. Denne oversigt erstatter den tidligere beskrivelse med kun ejeradgang, UTC-dag og uden deling/kommandoer.

## Adgang og hovedruter

| Rute | Formål og hovedadgang |
| --- | --- |
| `/api/account/state` GET/POST | Verificeret brugers D1-profiler og profilvalg med revisioner |
| `/api/trackers` GET | Tilgængelige trackere og relevante ejerskabs-/rolleoplysninger |
| `/api/trackers/claim` POST | ID og parringskode med atomisk ejerregistrering |
| `/api/tracker` GET | Autoriseret trackeradgang: GPS, telemetri, Wi-Fi, status og historik |
| `/api/tracker/position` POST | Autoriseret positionsforespørgsel med online-/begrænsningskontrol |
| `/api/tracker/action` POST | Aktiverede handlinger med rettigheds- og modelkontrol |
| `/api/rest-session` GET/POST | Manuel/automatisk hvile, log, stopgrænse og revisionskontrolleret `auto-settings`; læseret/ejerskab/redaktør kontrolleres |
| `/api/activity`, `/api/activity/gps` | Autoriserede dagstal, registreringer og GPS-estimater |
| `/api/battery` GET/POST | Læsning med trackeradgang; intervalstyring kræver ejerskab og godkendt ID |
| `/api/battery/history`, `/api/position-refresh` | Historik og automatisk positionsforespørgsel med egne adgangskrav |
| `/api/family`, `/api/alerts`, `/api/fence` | Deling, beskeder og GPS-områder med relevante skriverettigheder |
| `/api/alarms`, `/api/handoff`, `/api/snooze` | Alarmarkiv, fælles håndtering og personlige pauser |
| `/api/push/*` | Tilmelding og test af brugerens push |
| `/api/admin/*` | Kun serverens godkendte administrator; tracker-, konto-, adgangs- og serverdrift |
| `/api/subscription`, `/api/billing` | Egen abonnementsstatus og aktiveret betalingsflow |
| `/api/tracker/report-state` POST | Separat autentificeret statusbro; ikke en almindelig anonym klientrute |

Den præcise validering i handleren og de tilhørende moduler er autoritativ. Klientens profilvalg er aldrig en tilladelse. Ejer-/medlemsadgang og læse-/skriveroller kontrolleres på serveren. Traccar-token, private fejl og andre enheders data returneres ikke til klienten. Klientsvar bruger `no-store`; redirects til andre origins afvises ved upstream-kald.

## Trackerdata og visning

`position` er filtreret GPS; `route` er historiske GPS-punkter. `telemetry` adskiller modtagelsestid, batteri, opladning, satellitter og Wi-Fi-tid/punkter. `lastWifi` og `wifiScans` kan indeholde ældre scanninger med deres oprindelige tid. Nye GPS-/batteripakker fornyer ikke automatisk Wi-Fi-måletid.

Historikken bruger danske datoer og er begrænset til højst 31 dage pr. periode. Der er grænser på returnerede/beregnede poster; tracker-ruten markeres som afkortet ved den anvendte grænse på 10.000. `live=1` undgår genhentning af hele ruten. Det er ikke en fysisk scanning eller en trackerkommando.

Hjemmets Wi-Fi-estimat beregnes særskilt i `packages/shared/location-display.js` på klienten med profilens bekræftede hjemmepunkt. Det omskriver ikke `position`, `route`, serverens geofencebeskeder eller hvilestop. Google-mobilestimat er en separat mulighed med brugeradgang. Se [drift](../../docs/teknisk-drift.md).

## Baggrundsarbejde og sporbarhed

Minutjobbet kører alarmbehandling og derefter intervalautomatik, positionsforespørgsler og hvilekontrol med fejlregistrering. D1-politikker/perioder er afgrænset efter de relevante serverkilder, ejere, profiler og trackere. Udløbet Find skal gendanne tidligere interval eller automatik; en sendt kommando er ikke en læst enhedskvittering.

API'et logger ikke automatisk hvert historisk svar, som en bestemt telefon modtog. Rå Traccar-log og dagens API-svar kan derfor ikke dokumentere alle tidligere telefonvisninger. En egentlig klientmodtagelseslog kræver særskilt implementering.

Automatisk hvilestart i 0.8.92 er slået til som standard for påsatte dyreprofiler. Den gemmes som `origin=auto` med `confirmed_until`; manuelle perioder bevarer tidligere adfærd. Kun bekræftet tid medregnes i automatisk hvile, og den medregnes ikke i særskilt manuelt registrerede minutter. Ingen enhedskommandoer sendes af hvilestart.

Fra 0.8.93 kan `rest_basis=wifi_ignition` starte automatisk hvile uden GPS. `radio_samples` gemmer original tid for ignition-/opladningsstatus og Wi-Fi separat fra GPS-fixTime. Online status og device.lastUpdate kan understøtte et etableret indendørs estimat, men ændrer ikke alderen på Wi-Fi/ignition. Indendørs TTL er 60 minutter for status/scanning og 6 minutter for kontakt; opstart kræver 15 minutter. Uden det friske Wi-Fi-alternativ i 0.8.103 stopper ignitionOn uden GPS, og manuel hvile kan stoppes ved en off→on-overgang uden opladning.

Uden det friske hjemme-Wi-Fi-alternativ beskrevet nedenfor har ignitionOn forrang over GPS-ro og dvalerapporter. Aktivitet vises i playikonet og statusfeltet, mens månen ikke viser hvile. Et nyt On uden opladning afslutter både manuel og automatisk hvile uden krav om en tidligere Off-måling. Automatikken afventer derefter eksplicit ignitionOff og mindst 15 minutters ny ro. Det seneste aktivitetsforløb bevares ved stop, så stille GPS alene ikke kan genstarte perioden. Manuel hvile under opladning bevares. Uden ignition-data bruges fortsat GPS-reglen.

Ugeplan 0.8.100: `pejlo_rest_session_settings.schedule_json` og `schedule_since` oprettes automatisk. `schedule-settings` bruger den eksisterende rolle- og revisionskontrol og er afgrænset til ejer, profil, tracker og serverkilde. `pejlo_rest_schedule_runs` hævder atomisk en lokal dato/starttid, så samtidige kald og efterårets gentagne time ikke starter dobbelt. Planen aktiveres ikke bagud fra gemningen; den har højst ti minutters forsinkelsesvindue. Afviste starter logges som sprunget over og gentages ikke. Konto-sletning rydder også planens kørsler.

`origin=scheduled` og `rest_basis=schedule` adskiller ugeplan fra manuel og bevægelsesbaseret automatisk registrering. Varigheden tælles kun til bekræftet serverkontakt og kategoriseres som estimeret, ikke manuelt rettet hvile. Normale stop gælder fortsat; scheduled-perioder stoppes også ved opladning og datamangler. Automatisk 15-minutters start og ugeplan kan slås til/fra uafhængigt. Ingen trackerkommandoer sendes. Serverens eksisterende minutjob og op til otte profiler pr. kontrol genbruges; ved mange profiler eller driftsstop kan startvinduet overskrides og dagen springes over.

## Indendørs hvile i 0.8.103

Efter 15 minutters sammenhængende hjemme-Wi-Fi kan automatisk hvile nu starte, selv om ignitionOn gentages, når GPS udtrykkeligt mangler. Mindst ét gemt hjemmenetværk skal måles ved mindst −75 dBm; et kalibreret udemønster accepteres ikke. Wi-Fi-scanning, GPS-status og kendt batteridrift skal hver være højst seks minutter gamle. Trackeren skal være påsat og online med løbende kontakt. Heartbeats fornyer ikke målingerne. Der kræves nye observationer efter aktivering; tidligere hvile efterregistreres ikke.

Perioden mærkes **Estimeret indendørs ro (Wi-Fi uden GPS)**. IgnitionOn alene nulstiller eller stopper ikke denne vurdering; den kan derfor omfatte vågen aktivitet i hjemmets Wi-Fi-område og er ikke målt søvn. Gråt playikon forklarer det rå On-signal, mens månen kan vise mulig hvile. Gamle, uændrede koordinater bruges ikke som GPS-bevis på ro.

Godkendt GPS-bevægelse, opladning, afmontering, offline, manglende aktuelle data eller en frisk scanning uden passende hjemmenetværk afslutter det automatiske estimat. Når den særlige Wi-Fi-vurdering ikke er understøttet, gælder de almindelige ignitionOn/GPS-stopregler igen. Den eksisterende Wi-Fi + eksplicit Off-vej er bevaret med sin 60-minutters statusgrænse. Manuel hvile kan stadig startes under opladning og stoppes med **Stop hvile**. Ugeplanen kan også benytte det friske Wi-Fi-alternativ ved sit starttidspunkt, uden at vente 15 minutter; dens øvrige stopbetingelser gælder stadig.

Upload pakken over 0.8.102 som normalt, med web og API sammen. Bevar MapTiler-nøglen og eksisterende serveropsætning. Se [versionsnoten](../../docs/OPDATERING-0.8.103.md).

0.8.104 tilføjer fuldskærmskort og kompas i webappen. Den bruger de eksisterende positions- og hvilefunktioner og ændrer ikke trackerkommandoer, intervaller, Wi-Fi- eller hvilebetingelser.

0.8.105 tilføjer lokal visning af rutespor og GPS-ophold. Den bruger den eksisterende historik og ændrer ikke trackerkommandoer, rapporteringsinterval, hvile eller serveropsætning.

0.8.107 tilføjer minimering af infopanelet i fuldskærm oven på 0.8.106. Opdateringsrytme og serverfunktioner er uændrede.

0.8.108 retter visning af satellitdata og opladningsstatus. Der ændres ikke trackerkommandoer eller serveropsætning. Se OPDATERING-0.8.108.md.

0.8.109 giver API og web adgang til statuslæserens eksplicitte opladningsflag med original måletid. Korte rapporter fornyer ikke alderen. Ingen nye trackerkommandoer.

## Færre D1-læsninger – 0.8.111

Oprydningen efter hver signeret trackerstatus søger nu i et indeks på tracker, ejer og tidspunkt. Det tidligere primærindeks havde kilde før ejer/tid og gennemgik derfor trackerens bevarede historik for hver oprydning. Der er også tilføjet datoindekser til alarmarkivets og overdragelsernes oprydning samt ordnede profilindekser til hvilehistorik, seneste ugeplan og påsat/afmonteret-log.

Indekserne oprettes automatisk med CREATE INDEX IF NOT EXISTS i de eksisterende skemafunktioner, når de relevante funktioner bruges. Ingen manuel SQL eller ny database er nødvendig. Eksisterende data, 90-dages opbevaring, ejer-/kildeafgrænsning, hvilebetingelser, alarmer og opdateringsintervaller bevares. Indekser kræver lidt ekstra lager og indeksopdateringer ved skrivning.

Kontrol: 480 tests bestået, herunder opgradering af en eksisterende tabel med 20.000 rapporter, udløbsgrænser og adskillelse mellem ejere/trackere. EXPLAIN QUERY PLAN bekræfter datosøgning ved oprydning og ordnede opslag uden ekstra sortering for hvile/ugeplan/påsat-log. En lokal SQLite-måling af en oprydning uden udløbne rækker faldt fra 140.020 til 28 VM-instruktioner. VM-instruktioner er ikke Cloudflares rows_read; den faktiske reduktion i D1 kan først måles efter udgivelse. Dagens allerede optalte forbrug forsvinder ikke ved opdateringen.

## Daglig UTC-kommando – 0.8.112

Den afprøvede F142=00-kommando kan sendes automatisk til Loui én gang dagligt via eksisterende minut-cron, tidligst kl. 04 dansk tid og med mindst 24 timer mellem automatiske forsøg. Funktionen aktiveres særskilt med Cloudflare-variablen `PEJLO_UTC_DEVICES=080608317309`; den kræver online tracker og UTC i Traccar. Afsendelse registreres, men er ikke det samme som en bekræftet hardwareændring. Se [opsætning og kontrol](../../docs/OPDATERING-0.8.112.md).
