# Pejlo 0.8.113 – overskuelige indstillinger

4. december 2026. Ændringspakke over 0.8.112.

## Ændringer

- Profil: foldbare menuer for trackerens brug, foto, navn og type, trackerforbindelse og hjemmets Wi-Fi.
- Område: foldbare menuer for gemte områder/navn, form/overvågning, koordinater og radius/margen.
- Beskeder: foldbare menuer for enhedens pushbeskeder, områdevalg, standardbeskeder, batteri, manglende GPS, stilleperiode og pause.
- Tracker: foldbare menuer for parring, interval, positionskontrol, batterihistorik, automatik/Find, dvalehjælp, mobilplacering og forbindelseshjælp.
- Serveradressen står øverst under Tracker. Den kommer fra den samme effektive serveropsætning, som API'et bruger. Administratorens gemte server har forrang over Cloudflare-variablen. Der vises ingen tokens.
- Servervisningen genbruger den eksisterende kontrol hvert 30. sekund uden nye API-kald eller databaseopslag. Ved fejl i kontakten til Traccar vises stadig den valgte adresse; ved fejl i selve Pejlo-kaldet markeres oplysningerne som ikke opdaterede. Serveroplysninger ryddes ved logout.
- Kortets fuldskærmsvisning starter med info minimeret ved hver åbning. Tryk Vis info for at åbne den. Almindelig kortvisning gendannes ved lukning.

Menuerne starter lukkede og kan åbnes uafhængigt. At lukke en menu gemmer eller ændrer ingen indstillinger. Gem-knapper til profil, område og fælles alarmindstillinger er synlige uden for de foldbare menuer. Genveje til Wi-Fi, parring, nyt område og pause fra notifikationer åbner den relevante menu.

## Udgivelse

1. Upload filerne fra ZIP'en til de samme mapper i projektet som normalt.
2. Byg og udgiv web og API sammen med den eksisterende opsætning.
3. Behold Cloudflare-variabler og secrets, D1-binding, minut-cron og MAPTILER_API_KEY. Denne opdatering kræver ingen nye variabler eller databaseændringer.
4. Åbn Indstillinger → Tracker, og kontrollér adressen under Aktiv Traccar-server. Dette er stedet at afgøre, hvilken server Pejlo bruger. Det er ikke nødvendigt at fjerne TRACCAR_URL på baggrund af et skærmbillede af Cloudflare.

UTC-vedligeholdelsen fra 0.8.112 og Traccars decoder.timezone=UTC bevares. Opdateringen ændrer ingen indstillinger på den fysiske tracker.

## Kontrol

API-tests kontrollerer servervalg med og uden administratoropsætning, offline-svar og at legitimationsoplysninger ikke returneres. Klienttest kontrollerer offlinevisning, logout og forsinkede svar. Den samlede testpakke og mobilkontrol er beskrevet i den medfølgende kontrolfil.
