# Pejlo 0.8.90 – Wi-Fi-estimat ved hjemmet

Ved frisk, stærk registrering af et gemt Wi-Fi-punkt vises profilens markør ved det bekræftede hjemmepunkt med en stiplet cirkel på 20 meter. Kortet viser tydeligt Wi-Fi-estimat. De 20 meter er et valgt visningsområde, ikke dokumenteret målenøjagtighed. Der vælges ingen tilfældig position inden for cirklen.

Krav: online tracker, match mellem tracker og profil, bekræftet gyldigt hjemmepunkt, gemt Wi-Fi-adresse, signal mindst -75 dBm og en faktisk scanning højst to minutter gammel. Et kalibreret udemønster bruger ikke hjemmepunktet, selv ved stærk modtagelse. En nyere scanning uden hjemmets punkter ophæver estimatet. Gamle målinger fornyes ikke af GPS-rapporter, heartbeats eller batterirapporter.

Wi-Fi-estimat kan prioriteres over frisk GPS i kortvisningen. GPS-positioner, rutehistorik, afstandsstatistik, geofencebeskeder og automatisk hvilestop ændres ikke. Estimatet er separat og gemmes ikke som et GPS-fix. Find-visningen viser Ved hjemmet uden en præcis kompasretning til et anslået punkt. Ved udløb eller offline bruges igen den tilgængelige GPS/mobilvisning, med dens eksisterende aldersmarkering.

Lokale test dækker blandt andet GPS-springet i den sendte log, friskhed, styrke, profiladskillelse, nyere fremmede scanninger, kalibreret udemønster og uændrede originale GPS-data. Der er ikke kørt fysisk tracker- eller iPhone-test. Upload oven på 0.8.89.
