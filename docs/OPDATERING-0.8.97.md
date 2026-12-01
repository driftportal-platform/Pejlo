# Pejlo 0.8.97 – hvile tæt på kortet

Bygger på 0.8.96. 1. december 2026.

Centrer-knappen har et nyt SVG-sigtekorn, placeret midt i firkanten. Start/stop hvile er flyttet til kortets øverste venstre hjørne direkte under Find-knappen. Hvilestatus, indstillinger og log er flyttet fra boksen under kortet ind i kortmenuen.

De eksisterende knapper og indstillingsfelter genbruges med deres aktuelle data og adgangsrettigheder. Hvileknappen skjules for profiler uden relevant tilknyttet dyretracker. Ved en fejl under gemning vises en besked, også når kortmenuen er lukket. Aktiv hvile vises fortsat med grøn Stop hvile-knap. Regler for automatisk hvile, opladning og trackerkommandoer ændres ikke.

Upload over 0.8.96 med samme mappestruktur og bevar MapTiler-nøglen. Build og 426 lokale tests bestået, inklusive flytning af hvileknappen uden at miste dens handling eller låsning. Ingen udgivelse eller fysisk iPhone-test foretaget herfra.
