# Pejlo 0.8.103 – indendørs hvile uden GPS

Bygger på 0.8.102. 2. december 2026.

## Indendørs hvile i 0.8.103

Efter 15 minutters sammenhængende hjemme-Wi-Fi kan automatisk hvile nu starte, selv om ignitionOn gentages, når GPS udtrykkeligt mangler. Mindst ét gemt hjemmenetværk skal måles ved mindst −75 dBm; et kalibreret udemønster accepteres ikke. Wi-Fi-scanning, GPS-status og kendt batteridrift skal hver være højst seks minutter gamle. Trackeren skal være påsat og online med løbende kontakt. Heartbeats fornyer ikke målingerne. Der kræves nye observationer efter aktivering; tidligere hvile efterregistreres ikke.

Perioden mærkes **Estimeret indendørs ro (Wi-Fi uden GPS)**. IgnitionOn alene nulstiller eller stopper ikke denne vurdering; den kan derfor omfatte vågen aktivitet i hjemmets Wi-Fi-område og er ikke målt søvn. Gråt playikon forklarer det rå On-signal, mens månen kan vise mulig hvile. Gamle, uændrede koordinater bruges ikke som GPS-bevis på ro.

Godkendt GPS-bevægelse, opladning, afmontering, offline, manglende aktuelle data eller en frisk scanning uden passende hjemmenetværk afslutter det automatiske estimat. Når den særlige Wi-Fi-vurdering ikke er understøttet, gælder de almindelige ignitionOn/GPS-stopregler igen. Den eksisterende Wi-Fi + eksplicit Off-vej er bevaret med sin 60-minutters statusgrænse. Manuel hvile kan stadig startes under opladning og stoppes med **Stop hvile**. Ugeplanen kan også benytte det friske Wi-Fi-alternativ ved sit starttidspunkt, uden at vente 15 minutter; dens øvrige stopbetingelser gælder stadig.

Upload pakken over 0.8.102 som normalt, med web og API sammen. Bevar MapTiler-nøglen og eksisterende serveropsætning.

Rettelsen er baseret på serverloggen fra 2. december: sat=0, hjemme-Wi-Fi og gentagne ignitionOn/Off. Samtidige query-On/Off-konflikter tolereres kun med dette friske, understøttede indendørs alternativ; opladningskonflikter blokerer fortsat. Rå observationer bevares. Ingen ændring af trackerens rapporteringsinterval eller kommandoer.

Validering: build og alle 457 lokale tests bestået. Herunder tests af automatisk og planlagt start, gentaget On, samtidige On/Off, svagt/fremmed Wi-Fi, GPS-status, opladning, datatab, manuel stop og ikoner. Fysisk adfærd skal kontrolleres efter upload.
