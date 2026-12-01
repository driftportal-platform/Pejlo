# Pejlo 0.8.93 – estimeret indendørs hvile

Grundlag: version 0.8.92. Udgivelsesdato: 1. december 2026.

## Automatisk start uden GPS

Hvile kan nu starte efter 15 minutters ro med et gemt hjemmenetværk og ignitionOff. Der kræves en kendt status uden opladning samt løbende serverkontakt. Et gemt adgangspunkt skal være målt med mindst −85 dBm og må ikke være vurderet som udendørs af kalibreringen. GPS er ikke nødvendig for denne regel. Den eksisterende GPS-regel er stadig tilgængelig.

Wi-Fi-, ignition- og opladningsstatus kan højst bruges i 60 minutter fra den oprindelige måling. Serverkontakt må højst være seks minutter gammel. Heartbeats kan dokumentere fortsat kontakt, men gør ikke en gammel Wi-Fi-måling ny. Det grønne Wi-Fi-ikon har fortsat sin egen grænse for en frisk måling; hvile kan derfor fortsætte med en dateret måling, selv om ikonet ikke er grønt.

## Stop og manuel betjening

IgnitionOn afslutter indendørs automatisk hvile uden at vente på GPS. Opladning, modstridende Wi-Fi, manglende kontakt eller udløbet måling afslutter også den automatiske periode ved senest bekræftede tidspunkt. Efter ny ignitionOff skal der igen være 15 minutters ro.

Manuel start og Stop hvile er bevaret. Manuel hvile kan fortsætte under opladning. En off→on-overgang uden opladning kan stoppe manuel hvile; de eksisterende GPS-betingelser er bevaret. Et manuelt stop bliver respekteret, så automatikken ikke straks starter samme periode igen.

Loggen skelner mellem GPS-baseret hvile og “Estimeret indendørs hvile (Wi-Fi + ignitionOff)”. Wi-Fi viser nærhed til hjemmenetværket, og ignition bruges som praktisk aktivitetssignal. Funktionen måler ikke søvn og kan også registrere andre rolige perioder.

## Installation og kontrol

Upload de ændrede filer oven på 0.8.92, og udgiv web og API sammen. De nye databasefelter oprettes automatisk af API'et. Gem hjemmets Wi-Fi-adgangspunkter og markér trackeren som påsat. Ingen nye trackerkommandoer eller ændringer af rapporteringsinterval er nødvendige. Opdateringen ændrer ikke Traccars tidszone; de senest kontrollerede data bruger UTC korrekt.

423 lokale tests er bestået, inklusive Wi-Fi uden GPS, heartbeats, gamle målinger, ignitionOn, opladning, manuel stop og cron-forløb. Build er gennemført. Funktionen er endnu ikke fysisk afprøvet med Loui eller udgivet på serveren som del af denne levering.
