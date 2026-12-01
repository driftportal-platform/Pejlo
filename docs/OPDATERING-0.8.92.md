# Pejlo 0.8.92 – automatisk start af estimeret hvile

1. december 2026. Ændringspakken forudsætter kodeversion 0.8.91. Upload web, API, delte filer og dokumentation sammen med samme mappestruktur. Bevar MAPTILER_API_KEY og eksisterende privat kortopsætning. Der er ikke udgivet noget fra denne session.

## Adfærd

- Automatisk start er slået til som standard for dyreprofiler med påsat tracker og kan slås fra på kortsiden under Automatisk start og stop af hvile.
- Starter efter mindst 15 minutters nye, kvalificerede GPS-målinger: lav hastighed ≤1 km/t, højst 25 m samlet positionsspredning, mindst 6 satellitter, batteridrift, brugbare koordinater, højst 5 minutter mellem målinger. Eventuelt oplyst nøjagtighed skal være ≤25 m. En heartbeat, gammel GPS eller Wi-Fi-hjemmemarkør er ikke bevis.
- Perioden gemmes i samme log som manuel hvile og mærkes estimeret hvile. Tiden regnes fra den første måling i det bekræftede forløb, men forlænges kun frem til sidste kvalificerede måling.
- Bekræftet bevægelse bruger den valgte stopafstand og eksisterende kvalitetsregler. Opladning, taget-af og mere end 5 minutter uden bekræftet ro afslutter automatisk registrering uden at tælle ukendt tid.
- Stop hvile virker også på automatiske perioder. Efter manuelt stop skal der være 15 nye minutters GPS-ro, før der startes igen. Slås automatisk start fra, er manuel start/stop stadig tilgængelig.
- Manuel hvile bevarer automatisk bevægelsesstop, mulighed for manuelt stop og tidligere opladningsadfærd: en manuelt startet periode bliver ikke afsluttet alene af opladning. Ny manuel start blokeres ved frisk opladningsstatus.
- Dagsoverblikket samler bekræftede estimater uden dobbelttælling og holder manuelt registrerede minutter særskilt. Dagsrettelser bevarer deres forrang.

## Drift og begrænsninger

Minutjobbet læser Traccars eksisterende data for op til 8 profiler pr. kørsel. Funktionen ændrer ikke trackerinterval, Wi-Fi-scanning eller enhedens dvale og sender ingen trackerkommandoer. Kontrollen fortsætter med lukket app, når eksisterende cron og Traccar-adgang fungerer. Nye D1-felter og kandidattilstand oprettes automatisk ved brug; tidligere perioder forbliver manuelle. Kandidater er opdelt efter ejer, profil, tracker og serverkilde og indgår i kontosletning.

GPS kan ikke måle søvn eller sikkert skelne vågen stilstand fra hvile. Indendørs udsving, manglende opladningsstatus eller sjældne GPS-rapporter kan forhindre start. Der oprettes ikke gamle perioder bagudrettet. Manuel start er fortsat mulig ved utilstrækkelig automatisk evidens.

## Kontrol

412 lokale tests består (`npm test`), inklusive 10 nye for automatisk start, afvisning af gamle/frosne/ukendte/oplader-/offline-data, GPS-spring, bevægelsesstop, manuel stop/genstart, rettigheder, dagstotaler, kontosletning, brugerflade og serverkontrol med lukket app. De eksisterende manuelle hviletests består. Ingen fysisk tracker- eller iPhone-afprøvning er foretaget på den nye version.

Efter upload: kontrollér version 0.8.92, påsat-markeringen og automatisk start under kortsidens hvileindstillinger. Lad trackeren ligge stille på batteri med brugbar GPS i mindst 15–20 minutter. Kontrollér estimeret mærkat, log og dagsoverblik; afprøv derefter manuel stop, bevægelse og opladning. Behold kendt fungerende version til tilbagerulning.
