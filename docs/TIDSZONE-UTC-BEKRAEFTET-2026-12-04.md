# UTC i tracker og Traccar – bekræftet 4. december 2026

Dette kontrolnotat supplerer [tidszonegennemgangen](TIDSZONE-GENNEMGANG-2026-12-04.md). Alle klokkeslæt nedenfor er dansk vintertid. Pejlos appversion er fortsat 0.8.111; rettelsen er foretaget manuelt på den fysiske tracker via Traccar.

## Afprøvet opsætning

- Tracker: Q8_H, ID `080608317309`, firmware oplyst som Q88GX_V1.26.
- Traccar: 6.17.0, bekræftet med opstartsloggen.
- Loui-enhedens `decoder.timezone` i Traccar: UTC, bevaret gennem forsøget.
- Trackerens egen parameter `0xF142`: ændret fra `08` til `00`.
- Future-filteret er bevaret. Pejlos danske tidsvisning og ugeplan bruger fortsat Europe/Copenhagen.

## Logbevis

| Tid | Observation |
| --- | --- |
| 07.56.23 | Konfigurationssvaret indeholder `0000f1420108`: parameter F142, længde 1, værdi 08. Svarets kontrolsum og længde er gyldige, og alle 26 parametre kan læses uden restbytes. |
| 08.01.24 | Den brugerdefinerede kommando nedenfor afsendes til trackeren. |
| 08.01.25 | Trackerens `0x0001`-svar indeholder `0000810300`: svar på serienummer 0000 / kommando 8103, resultat 00 (accepteret). |
| 08.01.50 | Ny positionspakke indeholder BCD-tiden `261204070149`, altså 07.01.49 UTC / 08.01.49 dansk tid. |
| 08.01.52 | Ny konfigurationsaflæsning indeholder `0000f1420100`: F142 har nu værdien 00. |
| 08.01.53 og 08.01.55 | Traccar logger accepteret position med tidspunkt 08.01.49, cirka 4–6 sekunder før logtidspunktet. Disse rapporter afvises ikke af Future-filteret. |
| 08.04 | Brugeren bekræfter, at Pejlo virker igen; skærmbilledet viser position, GPS-, mobil- og batteriindikatorer. |

## Kommando og kontrol

Den faktisk afsendte kommando var:

```text
7e810300070806083173090000010000f14201007b7e
```

Den er specifik for ID 080608317309. Format: 8103, kropslængde 7, én parameter, F142, længde 1, værdi 00 og XOR-kontrolsum 7b. Den ændrer kun det angivne felt. Den skal ikke sendes igen, når opsætningen allerede virker. Tidszoneændringen i Traccar fra UTC til Shanghai blev ikke udført i dette vellykkede forsøg.

F142=08 i aflæsningen afviger fra UTC+8-kodningen i den fundne generelle protokolbeskrivelse. Derfor dokumenteres værdien som rå byte, og den oversættes ikke til et bestemt timetal alene ud fra beskrivelsen. Den observerede ændring 08 → 00 fjernede otte timers forskel i de efterfølgende positionspakker.

## Hvad der fortsat mangler

Afprøvningen viser, at kombinationen virker nu. Den beviser ikke, at F142 bevares efter fysisk genstart, strømafbrydelse eller et ladeforløb. Kontrollér næste normale forløb med en konfigurationsaflæsning og nye positioners råtid/fixTime/modtagelsestid. Ingen automatisk gentagelse af kommandoen eller rutinemæssigt skift mellem UTC og Shanghai er indført.

Den oprindelige årsag til, at trackeren tidligere skiftede mellem UTC og UTC+8-rapportering, er stadig uafklaret. En accepteret kvittering alene ville ikke have været nok; her understøttes den af både aflæsning, nye rapporter og appens visning.

Offentlig kode kontrolleret for netop 6.17.0: https://github.com/traccar/traccar/blob/v6.17.0/src/main/java/org/traccar/protocol/Jt808ProtocolDecoder.java
