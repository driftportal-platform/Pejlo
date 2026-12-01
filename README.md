# Pejlo 0.8.99

PWA til GPS-trackere med personligt login, profiler, kort, Find, historik, familiedeling, områdebeskeder og registreret hvile. Dokumentation opdateret **1. december 2026** til kodeversion **0.8.93**. Versionsnummeret i den udgivne app afgør, hvilken kode der faktisk kører.

## Start her

- [Upload og gendannelse](START_HER.md)
- [Brugervejledning](docs/brugervejledning.md)
- [Teknisk drift og indstillinger](docs/teknisk-drift.md)
- [Batteri, Find og trackerkommandoer](docs/batteri-og-kommandoer.md)
- [Versionsoversigt og vedligeholdelse af dokumentation](docs/versionsoversigt.md)
- [API-oversigt](apps/api/README.md)
- [IP- og serverskift](docs/ip-og-serverskift.md)

## Aktuel funktion

| Område | Adfærd i 0.8.93 |
| --- | --- |
| Kort | Find-knap på selve kortet; Kort, Hjemmeområde og Oplysninger er direkte tilgængelige. Andre handlinger ligger i kortmenuen. |
| Wi-Fi ved hjemmet | Et gemt Wi-Fi-punkt på mindst −75 dBm kan give et separat hjemmeestimat. Hjemmepunktet skal være bekræftet. Den stiplede 20 m-cirkel er et visningsområde, ikke dokumenteret præcision. |
| Gamle Wi-Fi-data | Efter to minutter er scanningen gammel. Sidst set på hjemmets Wi-Fi kan vises med alder og usikkerhed i højst 60 minutter, mens trackeren er online. Ny modstridende scanning eller troværdig GPS-bevægelse kan ophæve estimatet. |
| GPS og historik | Oprindelige GPS-data bevares. Wi-Fi-hjemmevisningen bliver ikke gemt som GPS og ændrer ikke ruter, GPS-kilometer, områdealarmer eller hvilestop. |
| Automatisk hvile | Starter efter 15 minutters GPS-ro eller hjemmets gemte Wi-Fi sammen med ignitionOff, uden GPS-krav. Indendørs kilden mærkes særskilt; ignitionOn stopper estimatet. Mærkes estimeret hvile, tæller kun til sidste bekræftede måling og afsluttes ved bevægelse, opladning eller manglende data. Kan slås fra. |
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

Seneste lokale kodekontrol: **433 tests bestod for 0.8.91**. Det er ikke en fysisk tracker-/iPhone-test og ikke en kvittering for installation i produktion.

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

IgnitionOn har nu forrang over GPS-ro og dvalerapporter. Aktivitet vises i playikonet og statusfeltet, mens månen ikke viser hvile. Et nyt On uden opladning afslutter både manuel og automatisk hvile uden krav om en tidligere Off-måling. Automatikken afventer derefter eksplicit ignitionOff og mindst 15 minutters ny ro. Det seneste aktivitetsforløb bevares ved stop, så stille GPS alene ikke kan genstarte perioden. Manuel hvile under opladning bevares. Uden ignition-data bruges fortsat GPS-reglen.
