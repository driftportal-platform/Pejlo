# Pejlo 0.8.95 – trackeraktivitet uden GPS

Bygger på 0.8.94. 1. december 2026.

Et syvende ikon ved batteriet viser trackerens ignition-status: grønne bølger betyder aktivitet (ignitionOn), blåt pausesymbol betyder ro (ignitionOff). Tryk på ikonet for målingens alder og forklaring. GPS er ikke nødvendig.

Efter fem minutter vises sidste kendte status dæmpet gult med alder. Efter en time, ved konflikt, manglende status, offline eller kendt opladning er aktiviteten ukendt. Originale måletidspunkter bevares; gentagne hentninger og heartbeats gør ikke status ny. Historik i appen kan være kortere end en time, så status kan også blive ukendt tidligere, hvis målingen ikke længere er tilgængelig.

Ignition er et praktisk aktivitetssignal, ikke dokumentation for gang eller søvn. GPS-bevægelse, hvileautomatik, Wi-Fi og trackerkommandoer ændres ikke.

Upload over 0.8.94. Bevar MapTiler-nøglen. Build og 425 lokale tests er gennemført. Ikke udgivet eller fysisk testet med trackeren herfra.
