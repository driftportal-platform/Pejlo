# Pejlo 0.8.110 – kompas i hjørnet

3. december 2026.

## Kompas i hjørnet – 0.8.110

Når infopanelet er minimeret i fuldskærm, ligger kompasset nu nederst til højre ved siden af Vis info. Skiven fylder 82 px. Zoomknapperne ligger over kompasset i høj visning og ved siden af det på lave skærme, og kortkrediteringen ligger over infobjælken. Placeringen tager højde for telefonens sikre skærmkanter. Når panelet åbnes igen, bruges den eksisterende placering, så panelet ikke dækker kompasset. Kompasfunktionen og sensortilladelsen ændres ikke.

Ændringspakke over 0.8.109. Upload som normalt og genindlæs appen. Bevar kortnøglen og eksisterende serveropsætning.

Kontrol: build bestået. Browserkontrolleret med lokale eksempeldata i 390 × 844, 320 × 640, 844 × 390 og 390 × 480. Kompas, Vis info, zoom og centrerknap overlapper ikke, og der er ingen vandret overflydning. Ingen ændring af JavaScript, kompassensor eller trackerdata; den hidtidige testsuite er ikke kørt igen for denne CSS-ændring.
