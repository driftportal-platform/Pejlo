# Tidszonegennemgang – Pejlo 0.8.111

4. december 2026. Gennemgang af den lokale projektkopi, projektets arkiv, de indsendte rålogs og Traccars offentlige dekoderkode. Serverens konfiguration, runtime-secrets og trackerens firmware kan ikke læses herfra. Den indsendte opstartslog bekræfter Traccar 6.17.0; den offentlige v6.17.0-dekoder er efterfølgende kontrolleret for UTC-tidssvar og sessionsgemt tidszone.

## Konklusion

Der er ikke fundet kode i Pejlo, som automatisk skifter Loui-enhedens `decoder.timezone` eller sender tidssynkroniseringen `0x8109`. Før rettelsen 4. december indeholdt råpakkerne UTC+8-tid, mens Traccar stod på UTC. Kl. 08.01 blev trackerens egen F142 ændret fra 08 til 00 med accepteret kvittering, verificeret aflæsning og korrekte nye positionstider. Traccar blev på UTC. Appen blev bekræftet fungerende kl. 08.04. Den aktuelle afprøvede kombination er UTC i Traccar og F142=00 i trackeren; holdbarhed efter fysisk genstart/opladning er endnu ikke afprøvet.

Den bagvedliggende årsag til skiftet er ikke bevist. Firmware, netværkstid og håndtering af Traccars tidssvar er mulige undersøgelsesspor, ikke fastslåede fejl. Ingen automatisk tidszoneændring, SMS-kode, ekstra otte timers korrektion eller ændring af Future-filteret er indført i Pejlo. Den efterfølgende manuelle trackerkommando fremgår af kontrolnotatet nedenfor.

## Hvad projektgennemgangen viser

| Del | Fund |
| --- | --- |
| Hele den aktuelle kildekopi | Søgning i 316 projektfiler, heraf 204 kode-/test-/scriptfiler; afhængigheder og genereret dist er fravalgt. Tids-, kommando- og statusveje er efterfølgende læst målrettet. |
| `apps/api/worker.js` | Læser enheden fra Traccar. Den viste oprettelsesvej sender navn og uniqueId; ingen ændring af tidszone på eksisterende enheder. |
| `apps/api/position-request.js` | Sender `positionSingle`. Tidszone og trackerur ændres ikke af Pejlo-koden. |
| `apps/api/battery-controls.js` | Genererer `0x8103` med parameter `0xF115` for rapporteringsinterval 30/60/120 sekunder. Serienummeret bruger tid, men kommandoen indeholder ingen kalender-/tidszoneværdi. |
| `apps/api/tracker-actions.js` | Kan videresende konfigurerede hexkommandoer til Find/lyd. De faktiske `PEJLO_TRACKER_ACTIONS` på Cloudflare er ikke tilgængelige lokalt. Derfor kan eksternt konfigurerede kommandoer ikke frikendes ud fra kildekoden alene. Del ikke secrets ved kontrol. |
| `scripts/traccar-status/bridge.py` | Læser kun trackerloggen og sender signerede statusoplysninger til Pejlo. Europe/Copenhagen bruges til loggens modtagelsestid. Den fortolkning må ikke ændres til Shanghai sammen med Traccars dekoderindstilling. Broen sender ikke kommandoer til trackeren. |
| GPS, telemetri og hvile | Bruger Traccars fixTime/deviceTime/serverTime; udfører ikke en skjult otte timers korrektion. Fremtidige positioner og gamle målinger har kvalitets-/alderskontrol. |
| Web, ugeplan og historik | Europe/Copenhagen bruges til dansk visning, ugedage og døgn. Det er separat fra tidszonen i trackerens råpakker. |
| Udgaven 0.8.111 | Ændrer databaseindekser og versionsvisning, ikke trackerens ur, tidszone eller tidssynkronisering. |
| Traccar på serveren | Den installerede Java-dekoder og traccar.xml følger ikke med dette repository. De kan derfor ikke rettes eller versionsbekræftes med denne lokale gennemgang. |

## Kontrol af den nye log

| Serverens logtid, dansk vintertid | Meddelelse | Afkodning |
| --- | --- | --- |
| 4/12 07.36.08 | Udgående `0x8109`, data `07ea0c0406240800` | År 2026, måned 12, dag 4, kl. 06.36.08 og resultat 0. Felterne er binære tal, ikke BCD. Tiden svarer til korrekt UTC ved afsendelsen. |
| 4/12 07.37.50 | Indgående `0x0200`, tidsfelt `261204143749` | BCD-tid 2026-12-04 14.37.49 uden indkodet tidszone. Den passer til UTC+8, cirka ét sekund før modtagelsen. |
| 4/12 07.37.53 | Future filters | Rapporten afvises. Den forudgående genstart med UTC uændret løste ikke fejlen. |

Traccars offentlige master-kode sender `0x8109` i UTC og gemmer dekoderens tidszone på forbindelsens DeviceSession. Den bruger GMT+8 som JT808-standard, hvis der ikke vælges en anden tidszone. Loggens konkrete tidssvar stemmer med den beskrevne UTC-adfærd. Det beviser ikke, at master er samme version som den installerede server, eller at tidssvaret udløser firmwareændringen. UTC+8-pakker forekom allerede før den seneste genstart.

## Rettelse af optællingen

Min tidligere optælling af ét skift dækkede kun den seneste del af samtalen. Projektets dokumentation rækker længere tilbage:

| Dato | Omtalt indstilling/rettelse | Evidensniveau |
| --- | --- | --- |
| 23/11 | UTC-egenskaben fjernet; JT808-standard GMT+8 anvendt | Arkivet beskriver ændring, genstart og efterfølgende opdateringer. |
| 24/11 | Tidszone sat til UTC omkring kl. 08.40 | Arkivet beskriver nye forbindelser kl. 08.42/08.44 og cirka fire sekunders tidsforskel. |
| 25/11 | Asia/Shanghai omtales som anvendt efter rå UTC+8 og Future-filtrering | Den aktuelle driftsvejledning omtaler det, men den konkrete gemmehandling fremgår ikke af de senest indsendte logs. |
| 1/12 | UTC efter otte timer for gamle afkodede positioner | Trådens efterfølgende logs viser korrekt tid, og skærmbilledet 4/12 viser UTC. |
| 4/12 | Shanghai anbefalet igen; genstart med UTC gennemført | Ingen bekræftet ny gemmehandling til Shanghai i det materiale, der er modtaget ved gennemgangen. |

Der er altså fire historiske datoer med omtalte tidszonerettelser før den nye anbefaling. Materialet er ikke en komplet ændringslog; derfor kan alle fire ikke betegnes som individuelt bekræftede klik på Gem. Gentagne anbefalinger er ikke gennemførte ændringer.

## Dokumentationsfejl rettet

`ip-og-serverskift.md` pegede på Shanghai som senest fungerende valg, mens `teknisk-drift.md` og `batteri-og-kommandoer.md` pegede på UTC. Vejledningerne skelner nu mellem daterede afprøvninger og en varig indstilling og henviser til denne gennemgang. Der er ikke udgivet en ny runtime-version for en dokumentationsrettelse.

## Næste kontrol på serveren

Før en varig ændring skal den installerede Traccar-version og det tidligste tidspunkt for skiftet mellem rå UTC og rå UTC+8 findes i eksisterende og roterede logs. Sammenhold de nærmeste forbindelser og `0x0109`/`0x8109` før og efter skiftet. Kontrollér også de aktiverede Find-/lydkommandoer uden at dele tokens eller nøgler.

En ny rapport før og efter genforbindelse skal have korrekt afkodet fixTime, og det samme skal efterprøves efter fysisk genstart/opladning, hvis de hændelser allerede indgår i normal brug. En enkelt korrekt rapport er ikke dokumentation for en permanent løsning. Serverens eller telefonens tidszone skal ikke flyttes for at få fejlbehæftede pakker til at se rigtige ud.

En senere dekoderrettelse skal ske i Traccar-laget med kendt serverversion og reproducerbare råpakker. Automatisk at trække otte timer fra enhver fremtidig rapport i Pejlo kan skjule rigtige urfejl og forvanske historik og hvile.

## Lokal kontrol

47 målrettede app-tests for telemetri, tracker-API, hvileobservation og ugeplan bestået. Statusbroens 13 Python-tests bestået. Ingen ændring af runtime-kode, serverindstillinger eller trackerens ur ved denne gennemgang. En lokal test kan ikke bekræfte en firmwareårsag eller en permanent løsning på den fysiske tracker.

## Kilder

- Projektarkiv: `docs/arkiv/batteri-og-kommandoer-til-0.8.58.md`, afsnittet om 23.–24. november; aktuelle driftsvejledninger og samtalens rålogs.
- Traccars offentlige JT808-dekoder (master, ikke versionsbekræftet på serveren): https://github.com/traccar/traccar/blob/master/src/main/java/org/traccar/protocol/Jt808ProtocolDecoder.java
- Traccars konfiguration, `decoder.timezone` og `filter.future`: https://www.traccar.org/configuration-file/
- Protokolbeskrivelse af `0x0109`/`0x8109`, side 17–18: https://api.zbiot.cc/public/pdf/JT808%E5%8D%8F%E8%AE%AEV1.12.pdf
