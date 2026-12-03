# Pejlo 0.8.105 – rutespor og heatmap

3. december 2026. Samlet ændringspakke over 0.8.103. Indeholder også 0.8.104 med fuldskærm og kompas; kan lægges over både 0.8.103 og 0.8.104.

## Rutespor og heatmap i 0.8.105

Åbn kortmenuen og vælg Visning på kortet. Vis rutespor og Vis heatmap kan slås til hver for sig eller samtidig, også i fuldskærm. Tidsrummet er seneste 10 minutter, 30 minutter (standard), én time, tre timer eller I dag. Oversigtskortet bruger den tilgængelige historik fra den aktuelle danske kalenderdag; et tidsrum går derfor ikke tilbage over midnat. Ved manglende punkter vises det i kortets status. Vis valgt rutespor tilpasser kortet til de tilgængelige punkter i tidsrummet. Sporfarven kan være orange, grøn, blå, lilla eller rød. Farve og tidsrum huskes på denne browser; valg af viste lag nulstilles ved profilskift som de eksisterende kortvalg. Andre brugeres indstillinger ændres ikke.

Heatmap viser **anslåede GPS-ophold** med bløde farver: grønt er kortere og rødt længere relativt til de andre områder i det valgte datasæt. Visningen samler punkter i omtrent 20 meters felter. Tiden tælles kun mellem GPS-punkter højst 30 meter fra hinanden, uden rapporteret hastighed over 2 km/t, med højst 10 minutters mellemrum. Hvert interval bidrager med højst fem minutter. En enkelt position giver ingen opholdstid. Gentagne kopier af samme tidsstempel giver ikke ekstra tid. Opladning, eksplicit manglende GPS, ugyldige positioner, Wi-Fi-/mobilestimater og afbrudte ruter bruges ikke til at udfylde ophold. Datamangler tælles ikke som ophold. Farverne er ikke målte varmegrader, sikker placering eller bevis på søvn. GPS-udsving kan stadig påvirke billedet; sammenlign perioder med omtanke, da farverne skaleres relativt.

For ældre datoer: gå til **Ture → Rutehistorik**, hent dato eller periode, og slå **Vis heatmap for den valgte periode** til. Det gælder hele den hentede periode, også mens et historisk punkt afspilles. Den eksisterende grænse på 31 dage og eventuel serverbegrænsning til 10.000 punkter gælder stadig. Opladningspunkter bidrager ikke til heatmap, selv hvis de er med i rutens kontrolvisning. Heatmap og spor nulstilles, når profilen skifter eller historikken ryddes.

Kortet tegnes lokalt med Canvas og den eksisterende Leaflet-installation. Ingen nye eksterne heatmap-tjenester eller trackerkommandoer bruges. Mens spor/heatmap er aktiveret, hentes dagens rute med den eksisterende ét-minutsrytme; skjulte faner fortsætter med at være sat på pause. Skift af farve og tidsrum bearbejder de allerede hentede punkter. Wi-Fi-hjemmevisning, hvile, geofence og rå historik ændres ikke.

## Upload og kontrol

Build og alle 469 lokale tests er bestået. Rutehistorikkens heatmap er desuden kontrolleret i browseren: visning for hele perioden under afspilning samt rydning og nulstilling.

Upload filerne over 0.8.103 eller 0.8.104 som normalt og bevar MapTiler-nøglen, eksisterende bindings, cron og secrets. Der er ingen databaseændringer. Web og API bliver fortsat bygget sammen. Kontrollér 0.8.105 i appen efter genåbning.

Browserkontrol i Edge med lokale eksempeldata: heatmap tegnes, sporfarve skifter til lilla, tidsrum afgrænser punkterne, fuldskærm og kortmenu virker, og varmevisningen fjernes ved deaktivering og rydning af profilkortet. Kontrolleret i 390 × 844, 320 × 640 og liggende 844 × 390. Eksempelkontrollen erstatter ikke kontrol af de rigtige trackerdata efter upload.
