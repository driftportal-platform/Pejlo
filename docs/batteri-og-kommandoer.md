# Batteri, Find og trackerkommandoer – 0.8.101

Opdateret 1. december 2026. Gælder den afprøvede Q8_H/JT808 med ID `080608317309`. Kommandoer er knyttet til enheden og må ikke kopieres uændret til andre ID'er. [Ældre målinger og kommandoeksempler](arkiv/batteri-og-kommandoer-til-0.8.58.md) er bevaret, men arkivets UTC-valg fra 24. november er ikke den senest dokumenterede rettelse.

## Intervalvalg

Ejeren kan under Indstillinger → Tracker vælge 30, 60 eller 120 sekunder. Der sendes først ved Anvend. Appen bruger F115 som raw JT808 Custom med beregnet checksum og Ingen kø. Kun konkrete tracker-ID'er i runtime-variablen `PEJLO_BATTERY_DEVICES` er godkendt. Online, model-/kommandoadgang og mindst 60 sekunder mellem afsendelser kontrolleres.

Intervallerne er tidligere afprøvet på Loui-trackeren, men batterigevinsten er ikke målt. Enheden kan sende ekstra rapporter eller alene heartbeats i perioder. En HTTP-kvittering fra Traccar betyder ikke, at appen har læst aktivt interval tilbage fra firmwaren. GPS-opvågning og en ny position hvert interval er ikke garanteret.

## Automatisk interval

Gem tre Wi-Fi-scanninger inde og tre ude under Profil. Aktivér derefter Tilpas intervallet automatisk hjemme og ude med Gem automatik. En upload aktiverer ikke funktionen.

| Situation | Ønsket interval |
| --- | --- |
| Tre forskellige friske hjemmemønstre over mindst to minutter | 120 sekunder |
| Udemønster, usikkerhed, gammel eller manglende scanning | 60 sekunder |
| Aktiv tidsbegrænset Find | 30 sekunder |

Målinger skal være højst to minutter gamle. En pause over tre minutter bryder serien af inde-målinger. Kortets historiske Sidst set på Wi-Fi er ikke en frisk scanning og må ikke holde den langsomme batteripolitik aktiv. Wi-Fi-mønstre dokumenterer ikke sikkert, at dyret er indendørs.

## Tidsbegrænset Find

Vælg 5, 10, 15 eller 30 minutter. Start Find giver en nedtælling. Afslut Find nu afslutter perioden tidligere. Der gendannes tidligere manuelt interval eller genoptages automatik. Genstart efter udløb bevarer det oprindelige returinterval. Gemning af automatik under aktiv Find afbryder ikke længere Find-perioden.

Serverens minut-cron håndterer udløb med lukket app. Offline udsætter tilbagevending. En uafklaret afsendelse gentages ikke blindt; aflæs kommandolog og faktisk rapportering før nyt manuelt forsøg. Efter en uafklaret Find-afsendelse kan udløbet stadig forsøge det normale interval. Status læses automatisk, mens feltet er synligt; opslagene sender ingen trackerkommandoer.

Et manuelt intervalvalg afbryder både automatik og Find. Find-visningen fra kortet er en separat søgevisning og starter ikke i sig selv denne F115-periode. Find ændrer ikke manuel hvile. Der er fortsat ingen automatisk GPS-dvalekommando.

## Aktivering og afhængigheder

Behold `DB`, fungerende Traccar-servervalg/token og minut-cron. Sæt runtime-variablen `PEJLO_BATTERY_DEVICES` til de afprøvede ID'er adskilt med komma; Loui er `080608317309`. Bevar alle eksisterende secrets og buildnøgler. Tabeller til styring, politik og hændelser oprettes ved relevant brug. Udgiv web og API sammen.

## Batteriprocent og opladning

Procenten er en værdi fra trackeren via Traccar, ikke en uafhængig måling i appen. Historikken kan vise gentagne værdier. Appens eksisterende springfilter kan acceptere et spring på 28 procentpoint; det reparerer ikke en forkert fysisk måling.

Loggen fra natten til 27. november viste senest 73 % i batteridrift kl. 23:53:53 den 26. og 100 % ved opladning kl. 00:05:55. Feltet E4 og de efterfølgende korte 0210-rapporter indeholdt selv 100 %. Det er ikke dokumentation for fuld opladning på få sekunder. En anden rapporttype er ikke automatisk en anden batterisensor.

Batteriikonet viser frisk opladningsstatus; det separate lyn er fjernet. En ny hvileperiode blokeres under frisk opladning, men opladning afslutter ikke en allerede manuelt startet periode. Se [brugervejledningen](brugervejledning.md).

F0-feltet under opladning er endnu ikke dokumenteret som batterispænding for denne firmware. Det må ikke vises som volt eller bruges til korrigeret procent uden verificering. Ingen udokumenterede SMS-koder er indført.

## Historik og strømforbrug

Batterigrafen kan hentes for 24 timer eller syv dage. Den viser rapporteret procent/oplading og antal gemte positionsrapporter pr. periode. Huller er ukendte og forbindes ikke. Heartbeats, filtrerede pakker, appopslag og interne GPS-søgninger er ikke talt som gemte positioner.

Appens intervalændringer har egen kommandolog. Manuelle SMS-/Traccar-kommandoer indgår ikke nødvendigvis. Et antal rapporter og en procentkurve alene er ikke en måling af mAh-forbrug. Sammenlign fysisk afkoblingstid, faktisk interval, signalforhold og senere procentfald, før batterigevinst konkluderes.

## Tid og fejlsøgning

Den 25. november blev enhedens `Asia/Shanghai` brugt efter rå UTC+8-tider og Future-filtrering. Den 30. novembers log har samme rå tidsforskel til dansk vintertid. Den 1. december ændrede det observerede tidsmønster sig til rå UTC. Efter valg af UTC og ny forbindelse var fixTime 4–9 sekunder fra modtagelse. UTC er det aktuelle afprøvede valg. Sammenlign altid pakkens tid, afkodet fixTime og serverTime ved nye fejl; dekoderens tidszone kan være gemt på den aktive forbindelse. Deaktivér ikke tidsfilteret for at skjule fejl.

En almindelig positionsforespørgsel kan give et svar med gamle koordinater, nul satellitter og nye Wi-Fi-oplysninger. Det er ikke i sig selv en ny GPS-position. Se [logkontrol og Wi-Fi-script](teknisk-drift.md#fejlsøgning-tracker-server-og-telefon).

## Vedligeholdelse

Bevar de gamle fysiske afprøvninger som historik i arkivet. Registrér nye test med tidspunkt, ønsket kommando, enhedskvittering/aflæsning hvis tilgængelig og efterfølgende rapporter. Opdater aldrig dokumentation til at hævde en fysisk test alene på baggrund af lokale softwaretests.

Indendørs hvile fra 0.8.93 kan bruge hjemmets Wi-Fi og ignitionOff uden GPS. Det ændrer ingen trackerkommandoer eller rapporteringsintervaller og aktiverer ikke en ny Wi-Fi-scanning. IgnitionOn bruges som praktisk bevægelsesindikator; ikke dokumentation for målt søvn.
