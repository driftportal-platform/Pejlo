# IP- og serverskift – Pejlo 0.8.109

Opdateret 3. december 2026. Aktuel dokumenteret Traccar-vært er Ubuntu. Gamle Windows-opgaver og tidligere registrerede IP-adresser er [historik](arkiv/ip-og-serverskift-tidligere.md). De er ikke gældende driftskrav.

## Ny offentlig IP, samme server og domæne

- Lad den eksisterende DuckDNS-opdatering pege domænet på den nye offentlige IP. Kontrollér navneopslag og HTTPS fra en telefon på mobilnettet.
- Kontrollér router/WAN/CGNAT, firewall og portmål. TCP 5015 er trackerdata; 443 er offentlig HTTPS. Traccars interne 8082 skal ikke blot åbnes direkte mod internettet.
- Hvis Google Geolocation-nøglen er IP-begrænset, tillades Traccar-serverens nye udgående IP. Gamle værdier i driftsarkivet er ikke automatisk aktuelle.
- Behold trackerens servernavn, når domæne og port bevares. Skift ikke firmwareopsætning eller tidszone alene på grund af ny IP.
- Pejlos servervalg, Firebase-login, push og mailnøgler ændres ikke alene på grund af ny IP, hvis adresse og legitimationsoplysninger stadig virker.

## Ny LAN-IP

Ret routerens portmål til den korrekte lokale serveradresse. Behold offentlig DNS, når den offentlige IP er uændret. Kontrollér både lokal adgang og HTTPS udefra. Brug den faktisk installerede Ubuntu-/routeropsætning; genskab ikke de gamle Windows-opgaver.

## Ny Traccar-server eller gendannelse

1. Tag en konsistent Traccar-backup og bevar konfiguration, version, medier og nødvendige nøgler. Stop en filbaseret database før filkopi, eller brug dens egnede backupmetode.
2. Installer og gendan efter den konkrete servers dokumentation. Gendan proxy, DNS, certifikater og relevante portregler. Behold tracker-ID inklusive første nul.
3. Kontrollér trackerens faktiske destinationsnavn/port og nyt API-token på den nye server. Et token fra en anden Traccar-installation er ikke automatisk gyldigt.
4. Test forbindelsen under Systemadmin → Traccar-forbindelse og aktivér det testede valg. Et aktivt D1-servervalg har forrang for Cloudflare-fallback.
5. Kontrollér pakkens rå tid, afkodet fixTime, serverTime, satellitter og gyldighed. Q8_H har skiftet mellem rå UTC og rå UTC+8 i de observerede logs. UTC fungerede efter rettelsen 1. december. Den 4. december sendte trackeren igen rå UTC+8; samme morgen blev trackerens egen F142 ændret fra 08 til 00, mens Traccar blev på UTC. Kvittering, aflæsning og nye positioner bekræftede rettelsen kl. 08.01–08.04. Denne kombination skal bevares ved gendannelse, men er endnu ikke afprøvet efter fysisk genstart/opladning. Se [tidszonegennemgangen](TIDSZONE-GENNEMGANG-2026-12-04.md), og vælg ikke tidszone alene ud fra en gammel vejledning.
6. Afprøv app, historik, Wi-Fi, push, Find-udløb og hvilekontrol. Bevar minut-cron og godkendte tracker-ID'er. Nogle lagrede politikker og filtre er kildeopdelt; kontroller dem efter aktivering.

## Det flyttes ikke af en adresseændring

D1-profiler, rettigheder, hvileperioder, dagstal, betalingsopsætning, Firebase-konti, gamle Firestore-data og runtime-secrets er særskilte data. GitHub og en ny Traccar-adresse gendanner dem ikke. Bevar TRACCAR_CONFIG_SECRET sammen med D1 og gendannelsesplanen.

Et serverskift må ikke skjules ved at slå Future-filter fra. Omtrentlig Google-placering og Pejlos Wi-Fi-hjemmevisning er forskellige funktioner; samme husmarkør beviser ikke, at alle serverdele virker.

Se [teknisk drift](teknisk-drift.md) og [Start her](../START_HER.md) for aktuelle indstillinger og logkontrol.

Version 0.8.103 ændrer hvilevurderingen i app/server; den ændrer ikke trackerens tidszone, firmware, IP eller kommandoer.

0.8.104 tilføjer fuldskærmskort og kompas i webappen. Den bruger de eksisterende positions- og hvilefunktioner og ændrer ikke trackerkommandoer, intervaller, Wi-Fi- eller hvilebetingelser.

0.8.105 tilføjer lokal visning af rutespor og GPS-ophold. Den bruger den eksisterende historik og ændrer ikke trackerkommandoer, rapporteringsinterval, hvile eller serveropsætning.

0.8.107 tilføjer minimering af infopanelet i fuldskærm oven på 0.8.106. Opdateringsrytme og serverfunktioner er uændrede.

0.8.108 retter visning af satellitdata og opladningsstatus. Der ændres ikke trackerkommandoer eller serveropsætning. Se OPDATERING-0.8.108.md.

0.8.109 giver API og web adgang til statuslæserens eksplicitte opladningsflag med original måletid. Korte rapporter fornyer ikke alderen. Ingen nye trackerkommandoer.
