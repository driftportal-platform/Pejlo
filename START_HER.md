# Start her med Pejlo 0.8.103

Opdateret 2. december 2026. Denne vejledning beskriver gældende kode. Gamle versionsnoter er historik, ikke en liste over alle trin, som skal udføres igen.

## Opdater en eksisterende installation

1. Udpak den valgte ændringspakke, og læg filerne i roden af `driftportal-platform/Pejlo` med samme mapper. Kontrollér pakkens forudsatte grundversion. Pakken 0.8.103 forudsætter 0.8.102 og opdaterer web og API sammen.
2. Behold Worker `pejlo`, D1-binding `DB`, minut-cron, eksisterende runtime-variabler og secrets samt buildnøglen `MAPTILER_API_KEY`. Undlad at erstatte private konfigurationsfiler med tomme lokale byggeeksempler.
3. Lad det eksisterende GitHub/Cloudflare-build udgive web og API sammen. Luk og åbn appen og kontrollér den viste version. En gammel åben fane kan stadig køre gammel kode.
4. Kontroller kontakt og GPS-tider, korrekt profil, gemt hjemmepunkt og gemte Wi-Fi-adresser. Wi-Fi-hjemmeestimat kræver et bekræftet punkt på kortet, ikke en skrevet postadresse.
5. Afprøv de ændrede funktioner med trackeren: kortplacering, Wi-Fi-tekst, automatisk hvilestop og eventuelt Find-udløb. Lokale tests erstatter ikke den kontrol.

En dokumentationspakke med kun Markdown-filer kan uploades oven på kodeversion 0.8.91 uden at ændre funktioner eller appens versionsnummer.

## Funktioner med særskilt opsætning

| Funktion | Forudsætning |
| --- | --- |
| Indendørs hvile | Gem hjemmets Wi-Fi-adresser under Profil. Automatisk start, påsat tracker og eksplicit ignitionOff/batteridrift kræves; intet GPS-krav. |
| Wi-Fi-hjemmevisning | Bekræftet hjemmepunkt, gemte Wi-Fi-adresser og en passende rapport fra trackeren. Bruger ikke routerens adgangskode eller Google Geolocation. |
| Indlært inde/ude og batteriautomatik | Tre gemte scanninger inde og tre ude; ejeren aktiverer automatik særskilt. |
| Intervalkommandoer og automatisk positionsforespørgsel | En konkret afprøvet tracker i `PEJLO_BATTERY_DEVICES`; eksisterende Traccar-adgang og minut-cron. |
| Dvalerapporter | Den eksisterende statuslæser og `PEJLO_STATUS_KEYS`, se [installationen fra 0.8.66](docs/version-0.8.66.md). Appupload alene giver ikke rå logadgang. |
| Omtrentlig Google-mobilplacering | Traccars geolokationsopsætning samt adgang for den aktuelle Pejlo-bruger. Dette er adskilt fra Wi-Fi-estimat ved et selvvalgt hjemmepunkt. |
| Push | VAPID-opsætning og tilmelding på telefonen. På iPhone benyttes hjemmeskærmsappen. |

0.8.93 kræver ikke nye secrets eller en manuel databasemigration oven på 0.8.92. Nye felter og kandidattilstand til automatisk hvile oprettes ved brug. Automatisk hvilestart er som standard slået til for dyreprofiler med påsat tracker og kan slås fra på kortsiden. Der indsamles først nye målinger efter aktivering; gamle perioder oprettes ikke bagudrettet. Tabeller til tidligere funktioner oprettes ved relevant brug. Intervalautomatik bliver ikke aktiveret af upload.

## Ny installation eller gendannelse

Følg [teknisk drift](docs/teknisk-drift.md). GitHub-koden gendanner ikke kundedata: D1, Traccars database og runtime-secrets skal gendannes særskilt. Bevar Firestore til konti, som endnu ikke er overført. Opret starttabeller fra `apps/api/migrations` ved en helt ny database; behandl ikke en eksisterende database som tom.

Bevar `TRACCAR_CONFIG_SECRET` sammen med D1-backup. Et aktiveret servervalg kan ellers ikke åbnes. Ved ny IP eller server følges [flyttevejledningen](docs/ip-og-serverskift.md); gamle registrerede IP-adresser er ikke automatisk aktuelle.

## Dokumentation ved næste ændring

- Ret versionsnummer og funktionsoversigt i README.
- Ret de berørte afsnit i bruger-, drifts- og batterivejledning.
- Tilføj en versionsnote og opdater [versionsoversigten](docs/versionsoversigt.md).
- Skeln mellem lokalt testet kode, udgivelse og fysisk afprøvning.
- Bevar historiske oplysninger i arkivet frem for at lade dem stå som gældende instruktioner.

0.8.100 tilføjer ugeplan under Kortmenu → Hvile. Den er slået fra, indtil du vælger dage og tider og gemmer. Brug dansk tid. Ingen ændring af trackerens SMS-opsætning er nødvendig.

## Indendørs hvile i 0.8.103

Efter 15 minutters sammenhængende hjemme-Wi-Fi kan automatisk hvile nu starte, selv om ignitionOn gentages, når GPS udtrykkeligt mangler. Mindst ét gemt hjemmenetværk skal måles ved mindst −75 dBm; et kalibreret udemønster accepteres ikke. Wi-Fi-scanning, GPS-status og kendt batteridrift skal hver være højst seks minutter gamle. Trackeren skal være påsat og online med løbende kontakt. Heartbeats fornyer ikke målingerne. Der kræves nye observationer efter aktivering; tidligere hvile efterregistreres ikke.

Perioden mærkes **Estimeret indendørs ro (Wi-Fi uden GPS)**. IgnitionOn alene nulstiller eller stopper ikke denne vurdering; den kan derfor omfatte vågen aktivitet i hjemmets Wi-Fi-område og er ikke målt søvn. Gråt playikon forklarer det rå On-signal, mens månen kan vise mulig hvile. Gamle, uændrede koordinater bruges ikke som GPS-bevis på ro.

Godkendt GPS-bevægelse, opladning, afmontering, offline, manglende aktuelle data eller en frisk scanning uden passende hjemmenetværk afslutter det automatiske estimat. Når den særlige Wi-Fi-vurdering ikke er understøttet, gælder de almindelige ignitionOn/GPS-stopregler igen. Den eksisterende Wi-Fi + eksplicit Off-vej er bevaret med sin 60-minutters statusgrænse. Manuel hvile kan stadig startes under opladning og stoppes med **Stop hvile**. Ugeplanen kan også benytte det friske Wi-Fi-alternativ ved sit starttidspunkt, uden at vente 15 minutter; dens øvrige stopbetingelser gælder stadig.

Upload pakken over 0.8.102 som normalt, med web og API sammen. Bevar MapTiler-nøglen og eksisterende serveropsætning. Se [versionsnoten](docs/OPDATERING-0.8.103.md).
