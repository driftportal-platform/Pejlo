# Start her med Pejlo 0.8.107

Opdateret 3. december 2026. Denne vejledning beskriver gældende kode. Gamle versionsnoter er historik, ikke en liste over alle trin, som skal udføres igen.

## Opdater en eksisterende installation

1. Udpak den valgte ændringspakke, og læg filerne i roden af `driftportal-platform/Pejlo` med samme mapper. Kontrollér pakkens forudsatte grundversion. Pakken 0.8.107 forudsætter 0.8.106 og opdaterer web og API sammen.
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

## Fuldskærmskort og kompas i 0.8.104

Tryk på udvid-ikonet nederst til venstre på kortet for at åbne fuldskærm. Kortet fylder den synlige browserflade. Kontoheader og hovednavigation er gemt bag visningen. Luk med krydset øverst til højre eller Escape for at vende tilbage. På iPhone fylder visningen appens/browserens tilgængelige område; Safari kan fortsat vise sin egen adresselinje. Åbning fra hjemmeskærmen giver mere plads.

Kortmenuen er øverst til venstre. Ny position og centrering ligger langs højre kant. Nederst findes den valgte profil, statusikoner, Find og hvileknappen. De samme knapper og oplysninger genbruges, så adgangsrettigheder, ventetid på positionsforespørgsler og aktiv hvile følger med. Tryk på navnet for at vælge profil, på et statusikon for forklaring og på Flere oplysninger for genveje til hjemmeområde og ture. Kortmenuen indeholder fortsat kortlag, rute, visningsvalg og hvileindstillinger. Hjemmeområder, kortmarkører og usikkerhedscirkler bevares.

Kompasset nederst er en nordvendt skive med gradstreger. Tryk for at aktivere telefonens kompas og giv tilladelse, hvis telefonen spørger. En frisk retning viser en drejelig nål, grader og verdenshjørne. Kortet roteres ikke; nord er stadig op. Uden tilladelse, uden sensor eller efter ti sekunder uden frisk retning vises Nord op. Telefonens kompas fortæller ikke, hvor Loui bevæger sig. Retningsindsamling stopper ved lukning eller når appen skjules; kompas skal aktiveres igen efter skjulning. Funktionen starter ikke telefonens GPS, og sensortilladelse bliver først anmodet om ved et tryk.

Ændringen bygger på 0.8.103 og bevarer tidligere hvile-, Wi-Fi- og positionsrettelser. Der er ingen nye serverkommandoer, hemmelige nøgler eller databaseændringer. Upload ændringspakken over 0.8.103 som normalt, med web og API fra den eksisterende installation og build. Bevar MapTiler-nøglen.

[Versionsnote 0.8.104](docs/OPDATERING-0.8.104.md).

## Rutespor og heatmap i 0.8.105

Åbn kortmenuen og vælg Visning på kortet. Vis rutespor og Vis heatmap kan slås til hver for sig eller samtidig, også i fuldskærm. Tidsrummet er seneste 10 minutter, 30 minutter (standard), én time, tre timer eller I dag. Oversigtskortet bruger den tilgængelige historik fra den aktuelle danske kalenderdag; et tidsrum går derfor ikke tilbage over midnat. Ved manglende punkter vises det i kortets status. Vis valgt rutespor tilpasser kortet til de tilgængelige punkter i tidsrummet. Sporfarven kan være orange, grøn, blå, lilla eller rød. Farve og tidsrum huskes på denne browser; valg af viste lag nulstilles ved profilskift som de eksisterende kortvalg. Andre brugeres indstillinger ændres ikke.

Heatmap viser **anslåede GPS-ophold** med bløde farver: grønt er kortere og rødt længere relativt til de andre områder i det valgte datasæt. Visningen samler punkter i omtrent 20 meters felter. Tiden tælles kun mellem GPS-punkter højst 30 meter fra hinanden, uden rapporteret hastighed over 2 km/t, med højst 10 minutters mellemrum. Hvert interval bidrager med højst fem minutter. En enkelt position giver ingen opholdstid. Gentagne kopier af samme tidsstempel giver ikke ekstra tid. Opladning, eksplicit manglende GPS, ugyldige positioner, Wi-Fi-/mobilestimater og afbrudte ruter bruges ikke til at udfylde ophold. Datamangler tælles ikke som ophold. Farverne er ikke målte varmegrader, sikker placering eller bevis på søvn. GPS-udsving kan stadig påvirke billedet; sammenlign perioder med omtanke, da farverne skaleres relativt.

For ældre datoer: gå til **Ture → Rutehistorik**, hent dato eller periode, og slå **Vis heatmap for den valgte periode** til. Det gælder hele den hentede periode, også mens et historisk punkt afspilles. Den eksisterende grænse på 31 dage og eventuel serverbegrænsning til 10.000 punkter gælder stadig. Opladningspunkter bidrager ikke til heatmap, selv hvis de er med i rutens kontrolvisning. Heatmap og spor nulstilles, når profilen skifter eller historikken ryddes.

Kortet tegnes lokalt med Canvas og den eksisterende Leaflet-installation. Ingen nye eksterne heatmap-tjenester eller trackerkommandoer bruges. Mens spor/heatmap er aktiveret, hentes dagens rute med den eksisterende ét-minutsrytme; skjulte faner fortsætter med at være sat på pause. Skift af farve og tidsrum bearbejder de allerede hentede punkter. Wi-Fi-hjemmevisning, hvile, geofence og rå historik ændres ikke.

[Versionsnote 0.8.105](docs/OPDATERING-0.8.105.md).

## Minimér infopanelet i fuldskærm – 0.8.107

Tryk **Minimér info** øverst i infopanelet i kortets fuldskærmsvisning. Panelet bliver til en lille **Vis info**-bjælke nederst. Tryk på den for at få profil, statusikoner, Find og hvileknappen frem igen. Flere oplysninger lukkes ved minimering. Når fuldskærm åbnes på ny, starter panelet åbent.

Minimering ændrer kun visningen. Trackeropdateringer og aktiv hvile fortsætter som før, og de samme knapper og oplysninger genbruges. Kortet bevarer sin visning og zoom; kompas og kortknapper får plads efter panelets nye størrelse. Tastatur og skærmlæser kan betjene den samme åbne/lukke-knap, og skjulte kontroller er ikke i tab-rækkefølgen.

Bygger på **0.8.106**. Kortet fylder stadig hele visningsfladen bag panelet, og heatmap-teksten er fortsat fjernet fra kortet. Der er ingen ændringer i trackerkommandoer, hvilebetingelser, data eller serveropsætning.
