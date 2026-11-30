# Pejlo 0.8.91 – behold seneste Wi-Fi-sted mellem scanninger

To-minuttersgrænsen fra 0.8.90 var for kort til trackerens sparsomme Wi-Fi-scanninger. Efter to minutter beholdes hjemmevisningen nu som SIDST SET PÅ HJEMMETS WI-FI med faktisk alder og teksten aktuel placering usikker. Den gamle scanning bliver ikke kaldt frisk, og GPS-, aktivitets-, hvile- og alarmdata bliver ikke omskrevet.

Sidste stærke matchende scanning kan støtte hjemmevisningen i højst 60 minutter, mens trackeren er online. Ingen senere GPS-, batteri- eller heartbeatrapport fornyer tidspunktet. De første to minutter kaldes placeringen fortsat Wi-Fi-estimat. Der vises fortsat et valgt område på 20 meter, ikke en dokumenteret målenøjagtighed.

En nyere scanning uden hjemmets punkter, svagt signal, kalibreret udemønster eller offline ophæver hjemmevisningen. Det samme gør troværdig GPS-bevægelse efter scanningen: to gyldige målinger med mindst seks satellitter, kendt batteridrift, mindst 2 km/t ved begge målinger, mindst 20 meters indbyrdes forskydning, 20 sekunder til fem minutter mellem dem og slutpunkt mindst 40 meter fra hjemmet. En enkelt GPS-afviger eller nul satellitter er ikke tilstrækkeligt. Gemte rutedata bruges også, så et tidligere påvist fravær ikke glemmes, blot fordi målingerne ældes. Ved afkortet rutehistorik beholdes et gammelt Wi-Fi-estimat ikke.

Testene dækker scanningens rigtige alder, 43 minutter gammelt Wi-Fi sammen med nul-satellit-GPS, troværdig afgang og afvisning af enkelte spring. Der kræves stadig efterprøvning på den installerede app og tracker.

Den uploadede Pejlo-main(3).zip er identisk med Pejlo-main(2).zip og indeholder 0.8.89. Pakken indeholder derfor både 0.8.90 og denne rettelse og kan uploades oven på 0.8.89 eller 0.8.90.
