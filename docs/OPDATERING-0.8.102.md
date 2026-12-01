# Pejlo 0.8.102 – positionsknap på kortet

Bygger på 0.8.101. 1. december 2026.

En ny firkantet knap med cirkelpile sidder ved centrer-knappen, før kortmenuen. Den beder om en ny position gennem den eksisterende positionsforespørgsel. Find Loui og hvileknappen bevares til venstre. Layoutet tager højde for de tre firkantede knapper, også på smalle skærme.

Afsendelse og ventetid vises med et roterende ikon og aria-busy. Bevægelsen udelades ved systemets indstilling for reduceret animation. Knapperne er låst under afsendelse og ventetid (op til 90 sekunder efter forespørgslen), så der ikke sendes nye forsøg ved gentagne tryk. Status findes også i knappens forklaring. Korte beskeder viser sendt, i kø, fejl eller modtaget GPS-position. En sendt kommando tæller ikke som bekræftet ny position.

Den eksisterende knap i kortmenuen er bevaret. Alle knapper følger samme valgte tracker, adgangsrettigheder og forespørgselstilstand. Serverens begrænsning af kommandoer ændres ikke. Det er en positionsforespørgsel, ikke en bekræftet kommando til Wi-Fi-scanning.

Upload over 0.8.101 som normalt. Bevar MapTiler-nøglen. Build og de eksisterende 449 lokale tests er bestået. Ingen ændring af hvile eller trackerens faste rapporteringsinterval. Mobilvisningen er ikke fysisk afprøvet på iPhone herfra.
