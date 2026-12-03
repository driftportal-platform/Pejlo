# Pejlo 0.8.107 – minimerbart infopanel

3. december 2026. Ændringspakke over 0.8.106.

## Minimér infopanelet i fuldskærm – 0.8.107

Tryk **Minimér info** øverst i infopanelet i kortets fuldskærmsvisning. Panelet bliver til en lille **Vis info**-bjælke nederst. Tryk på den for at få profil, statusikoner, Find og hvileknappen frem igen. Flere oplysninger lukkes ved minimering. Når fuldskærm åbnes på ny, starter panelet åbent.

Minimering ændrer kun visningen. Trackeropdateringer og aktiv hvile fortsætter som før, og de samme knapper og oplysninger genbruges. Kortet bevarer sin visning og zoom; kompas og kortknapper får plads efter panelets nye størrelse. Tastatur og skærmlæser kan betjene den samme åbne/lukke-knap, og skjulte kontroller er ikke i tab-rækkefølgen.

Bygger på **0.8.106**. Kortet fylder stadig hele visningsfladen bag panelet, og heatmap-teksten er fortsat fjernet fra kortet. Der er ingen ændringer i trackerkommandoer, hvilebetingelser, data eller serveropsætning.

Upload filerne over 0.8.106 som normalt. Bevar MapTiler-nøglen og eksisterende bindings, cron og secrets. Genindlæs appen og kontrollér 0.8.107. En allerede åben fane indlæser ikke automatisk ny JavaScript-kode; trackerdata opdateres fortsat løbende, mens appen er synlig.

Kontrol: build og alle 469 lokale tests bestået. Browserkontrol i Edge med 390 × 844 og liggende 844 × 390 viste et 54 px højt minimeret panel, synligt kompas, korrekt udvidet/skjult tilstand og bevarede Find-, hvile- og opdateringsknapper. Fuldskærm fylder stadig 844 px i den høje kontrolvisning. Genåbning starter udvidet; lukning gendanner de oprindelige kontroller. Kontrollen brugte lokale eksempeldata. Afprøv på telefonen efter upload.
