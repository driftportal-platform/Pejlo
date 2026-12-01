# Pejlo 0.8.100 – ugeplan for hvile

Bygger på 0.8.99. 1. december 2026.

Den lange forklaring under kortet er fjernet. Tryk på Wi-Fi-ikonet for Wi-Fi/hjemmecirklen og på GPS-ikonet for en omtrentlig mobilplacerings forklaring.

Kortmenu → Hvile har nu en ugeplan med én valgfri start pr. ugedag, hver med eget klokkeslæt i dansk tid. Planen er slået fra som udgangspunkt og skal gemmes. Den kan bruges uafhængigt af automatisk 15-minutters start.

På tidspunktet prøver serveren at starte planlagt hvile, også med appen lukket. Påsat tracker, onlinekontakt inden for seks minutter, kendt batteridrift og ignitionOff inden for en time kræves. Aktivitet, opladning, ukendt/gammel status, afmontering eller manglende kontakt springer starten over. Troværdig GPS-bevægelse forhindrer også start. Første kontrol må højst være ti minutter forsinket. Ingen indhentning af gamle starter og ingen ny planstart straks efter en manuel afbrydelse samme dag.

Planlagt hvile har normale stop ved aktivitet, GPS-bevægelse, opladning, afmontering og datamangler. Der er intet fast sluttidspunkt. Stop hvile fungerer fortsat. Loggen markerer Planlagt hvile, og varigheden tælles kun gennem bekræftet kontakt. Planen kan slås fra uden at afslutte en igangværende hvileperiode. Gemning af planen bruger eksisterende redigeringsrettigheder og konfliktkontrol.

Dansk sommer-/vintertid håndteres med lokale ugedage. Den gentagne efterårstime udføres kun én gang; en manglende forårstime springes over. Et allerede passeret tidspunkt ved ny gemning starter først næste valgte dag.

Upload de ændrede filer over 0.8.99 som normalt. Databasefelter oprettes automatisk; ingen manuel SQL eller SMS-kommando er nødvendig. Bevar MapTiler-nøglen. Build og 446 lokale tests er bestået, inklusive tidszone, rettigheder, samtidige kald, stop, datatab og redigering under polling. Ikke udgivet eller fysisk testet herfra.
