# Pejlo 0.8.101 – GPS slipper for gammel hjemmefastholdelse

Bygger på 0.8.100. 1. december 2026.

## Problem og rettelse

Kortet kunne vise hjemmepunktet fra en op til en time gammel Wi-Fi-måling, selv når der kom nye GPS-positioner og trackeren rapporterede aktivitet. Den tidligere regel for at slippe krævede to GPS-målinger med bevægelse og mindst 40 meters afstand fra hjemmet. Små positionsændringer nær hjemmet kunne derfor blive skjult.

Når Wi-Fi-målingen er dateret, giver visningen nu forrang til en nyere, godkendt GPS-position sammen med ignitionOn. GPS og On skal begge være nyere end Wi-Fi-målingen og højst fem minutter gamle. Der kræves mindst seks satellitter, kendt batteridrift, en gyldig ikke-omtrentlig position og højst 25 meters angivet nøjagtighed, når den findes. GPS-filteret må ikke markere usikkerhed, foreløbig position, tidsfejl eller opslagsfejl.

GPS behøver ikke vise ganghastighed eller være 40 meter fra hjemmet. Det er en ændring af kortets prioritet, ikke bevis på en tur væk. IgnitionOn alene, gammel GPS, nul satellitter, opladning eller en mobilberegnet position udløser ikke reglen. En frisk Wi-Fi-scanning følger fortsat den eksisterende hjemmevisning. Den tidligere regel for bekræftet udgang er bevaret.

Hvile, geofencealarmer og trackerens rapporteringsinterval ændres ikke. Ingen forespørgsler eller kommandoer sendes til trackeren. Positionernes oprindelige data og tidsstempler ændres ikke.

Upload over 0.8.100 som normalt. Bevar MapTiler-nøglen. Build og 449 lokale tests bestået, inklusive et forløb med en 18 minutter gammel Wi-Fi-måling og små nyere GPS-ændringer nær hjemmet. Ikke udgivet eller fysisk testet med Loui herfra.
