# Pejlo 0.8.108 – signal- og opladningsvisning

3. december 2026. Ændringspakke over 0.8.107.

## Satellit- og opladningsstatus i 0.8.108

GPS-ikonet bliver ikke længere grønt alene på grund af en nylig gemt GPS-position. Grønt kræver også et gyldigt, frisk satellitantal på mindst fire og en godkendt position. Mangler satellitantal i den seneste rapport, vises ikonet ukendt ligesom målekortet. Nul satellitter er stadig noget andet end ukendt. En gemt position på kortet slettes ikke, blot fordi en ny rapport mangler satellitantal.

Trackeroplysninger viser nu opladningsstatus direkte i det øverste statusafsnit: Oplader, Oplader ikke eller Opladningsstatus ukendt. De første to kræver en eksplicit opladningsværdi i friske trackerdata. En nylig serverkontakt, høj batteriprocent eller dvalerapport beviser ikke, at opladningsstatus er kendt. Dvale vises ikke længere som hovedstatus, når opladningsstatus er ukendt eller for gammel; en frisk, bekræftet opladning har fortsat forrang.

Dette er en visningsrettelse. Appen kan ikke udlede, at den fysiske lader er tilsluttet, hvis trackeren/serveren ikke har leveret opladningsflaget. Ved afvigelse kræves rå JT808-log omkring tilslutningen for at kontrollere signalet. Ingen ændring af trackerkommandoer, hvilebetingelser, GPS-filter eller rå data.

Upload filerne over 0.8.107 som normalt, bevar kortnøglen og genindlæs appen. Kontrollér 0.8.108.

Build og alle 471 lokale tests er bestået, herunder nylig GPS-position uden satellitantal samt dvalerapport med manglende, gammel, bekræftet eller afkræftet opladningsstatus. Aktuel fysisk opladning af Loui-trackeren er ikke verificeret herfra; serverlog afventes.
