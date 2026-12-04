# Pejlo 0.8.111 – færre databaselæsninger

3. december 2026.

Ændringspakke over 0.8.110. Upload som normalt til samme GitHub-repository og lad det eksisterende build udgive web og API sammen. Bevar kortnøgle, D1-binding, cron og secrets. Kontrollér version 0.8.111 efter genindlæsning. Alle hidtidige funktioner til og med 0.8.110 er bevaret.

## Færre D1-læsninger – 0.8.111

Oprydningen efter hver signeret trackerstatus søger nu i et indeks på tracker, ejer og tidspunkt. Det tidligere primærindeks havde kilde før ejer/tid og gennemgik derfor trackerens bevarede historik for hver oprydning. Der er også tilføjet datoindekser til alarmarkivets og overdragelsernes oprydning samt ordnede profilindekser til hvilehistorik, seneste ugeplan og påsat/afmonteret-log.

Indekserne oprettes automatisk med CREATE INDEX IF NOT EXISTS i de eksisterende skemafunktioner, når de relevante funktioner bruges. Ingen manuel SQL eller ny database er nødvendig. Eksisterende data, 90-dages opbevaring, ejer-/kildeafgrænsning, hvilebetingelser, alarmer og opdateringsintervaller bevares. Indekser kræver lidt ekstra lager og indeksopdateringer ved skrivning.

Kontrol: 480 tests bestået, herunder opgradering af en eksisterende tabel med 20.000 rapporter, udløbsgrænser og adskillelse mellem ejere/trackere. EXPLAIN QUERY PLAN bekræfter datosøgning ved oprydning og ordnede opslag uden ekstra sortering for hvile/ugeplan/påsat-log. En lokal SQLite-måling af en oprydning uden udløbne rækker faldt fra 140.020 til 28 VM-instruktioner. VM-instruktioner er ikke Cloudflares rows_read; den faktiske reduktion i D1 kan først måles efter udgivelse. Dagens allerede optalte forbrug forsvinder ikke ved opdateringen.

Efter udgivelse: åbn appen og hvilemenuen, og lad minut-job og statuslæser køre. Følg tilvæksten i D1 rows read i et sammenligneligt tidsrum med samme brug. Det samlede dagsforbrug er ikke et før/efter-mål. Denne pakke er testet lokalt; den er ikke udgivet eller målt på produktionsdatabasen.
