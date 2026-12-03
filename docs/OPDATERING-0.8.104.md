# Pejlo 0.8.104 – fuldskærmskort og kompas

3. december 2026. Ændringspakke over 0.8.103.

## Fuldskærmskort og kompas i 0.8.104

Tryk på udvid-ikonet nederst til venstre på kortet for at åbne fuldskærm. Kortet fylder den synlige browserflade. Kontoheader og hovednavigation er gemt bag visningen. Luk med krydset øverst til højre eller Escape for at vende tilbage. På iPhone fylder visningen appens/browserens tilgængelige område; Safari kan fortsat vise sin egen adresselinje. Åbning fra hjemmeskærmen giver mere plads.

Kortmenuen er øverst til venstre. Ny position og centrering ligger langs højre kant. Nederst findes den valgte profil, statusikoner, Find og hvileknappen. De samme knapper og oplysninger genbruges, så adgangsrettigheder, ventetid på positionsforespørgsler og aktiv hvile følger med. Tryk på navnet for at vælge profil, på et statusikon for forklaring og på Flere oplysninger for genveje til hjemmeområde og ture. Kortmenuen indeholder fortsat kortlag, rute, visningsvalg og hvileindstillinger. Hjemmeområder, kortmarkører og usikkerhedscirkler bevares.

Kompasset nederst er en nordvendt skive med gradstreger. Tryk for at aktivere telefonens kompas og giv tilladelse, hvis telefonen spørger. En frisk retning viser en drejelig nål, grader og verdenshjørne. Kortet roteres ikke; nord er stadig op. Uden tilladelse, uden sensor eller efter ti sekunder uden frisk retning vises Nord op. Telefonens kompas fortæller ikke, hvor Loui bevæger sig. Retningsindsamling stopper ved lukning eller når appen skjules; kompas skal aktiveres igen efter skjulning. Funktionen starter ikke telefonens GPS, og sensortilladelse bliver først anmodet om ved et tryk.

Ændringen bygger på 0.8.103 og bevarer tidligere hvile-, Wi-Fi- og positionsrettelser. Der er ingen nye serverkommandoer, hemmelige nøgler eller databaseændringer. Upload ændringspakken over 0.8.103 som normalt, med web og API fra den eksisterende installation og build. Bevar MapTiler-nøglen.

## Kontrol

Build og alle 462 lokale tests er bestået.

Browserkontrol i Edge med 390 × 844, 320 × 640 og liggende 844 × 390: åbning/lukning, tilbageført profilpanel og knapper, bevaret Find/hvile/positionsforespørgsel, kortmenu, Escape og lukning ved logout. Visningen følger den synlige viewport og genberegner Leaflet-størrelsen. Der er tastaturfokus og fokusretur; baggrunden er inert, mens de eksisterende native dialoger stadig kan åbnes. Sensorens tilladelse, udløb, afvisning og oprydning kontrolleres med lokale tests.

Det geografiske produktionskort og telefonens fysiske kompassensor skal afprøves efter upload. Browserkontrollen bruger lokale eksempeldata og det skematiske kort, uden forbindelse til trackeren. Den ændrer ingen trackerdata.
