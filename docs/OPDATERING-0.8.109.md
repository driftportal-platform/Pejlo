# Pejlo 0.8.109 – bevaret opladningsstatus

3. december 2026. Samlet ændringspakke over 0.8.107 eller 0.8.108; indeholder rettelsen af satellitikonet fra 0.8.108.

## Opladning fra statuslæseren – 0.8.109

Den rå rapport fra 3. december kl. 20.05.40 indeholder E4 02 00 64: tilsluttet ekstern strøm/opladning og rapporteret batteri 100 %. Feltet 31 01 04 angiver fire satellitter, og 30 01 10 er mobilsignal 16. De efterfølgende korte 0210-rapporter indeholder batteri og tidspunkt, men ingen ny opladningsværdi. Deres genbrugte GPS-fixTime er ikke en ny GPS-måling.

Statuslæseren afkoder allerede E4 og sender opladningsflaget i signerede position-/forespørgselsrapporter. Feltet gemmes i Pejlos statustabel, men blev ikke tidligere sendt videre til webappen. API'et medtager nu seneste eksplicitte opladningsværdi og dens oprindelige modtagelsestid. Korte batterirapporter/heartbeats overskriver ikke denne tid. Både sand og falsk er gyldige værdier; en nyere eksplicit afkoblingsmelding får forrang. Konflikt mellem samtidige signerede værdier giver ukendt.

Visning, batteriets opladningsanimation og aktivitetsstatus bruger chargingMeasuredAt for den signerede værdi i stedet for den seneste batterirapports tid. Frisk opladning har forrang over dvale og mulig hvile. En værdi ældre end fem minutter behandles ikke som aktuel opladning; den kan i op til en time vises som Sidst rapporteret med alder og afventer ny status. Kontakten gør den ikke frisk igen. En nyere eksplicit Traccar-værdi kan erstatte den; der tillades ti sekunders forskel for databasens modtagelsesforsinkelse. Andre felter, satellitter og GPS-tider opdateres ikke kunstigt.

Rettelsen bruger den allerede installerede signerede statuslæser. Mangler læseren, eller sender den ingen opladningsfelter, forbliver status ukendt; appen gætter ikke ud fra batteriprocenten. Ingen ny databasetabel, trackerkommando eller ændring af rapporteringsinterval. Den fysiske lader kan ikke kontrolleres herfra, men den fremsendte pakke bekræfter ekstern strøm på måletidspunktet.

Upload som normalt over 0.8.107/0.8.108, bevar kortnøglen og genindlæs appen. Kontrollér 0.8.109. Statuslæserens dekoder er uændret; den præcise modtagne pakke er tilføjet som regressionstest.

Protokolreference: https://api.zbiot.cc/public/pdf/JT808%E5%8D%8F%E8%AE%AEV1.12.pdf (E4 strømstatus og 31 satellitantal).

Validering: build og alle 477 lokale apptests bestået samt 13 Python-tests af statuslæseren, inklusive den præcise pakke fra 20.05.40. API-integrationen er kontrolleret fra signeret metadata til trackerens JSON-svar. Efter upload: tryk om nødvendigt på kortets opdateringsknap for at bede om en frisk fuld rapport. En ældre flagmåling bliver ikke ny, bare fordi koden udgives. Produktionsudgivelse og fysisk afprøvning er ikke udført herfra.
