# Pejlo 0.8.99 – samlet prioritet for aktivitet og hvile

Bygger på 0.8.98. 1. december 2026.

## Rettelsen

GPS-ro kunne tidligere starte en hvileperiode, selv om trackeren rapporterede ignitionOn. Nogle stop krævede en Off→On-overgang, og månen/statusfeltet brugte separat GPS- eller dvalevurdering. Derfor kunne aktivt playtegn og hvile vises samtidig.

Frisk ignitionOn uden opladning har nu forrang i statusfelt og hvilevisning. Statusfeltet viser Aktiv, playikonet viser aktivitet, og månen viser ikke hvile. GPS-pulsen bliver ikke grøn alene af ignitionOn; det er stadig særskilt GPS-bekræftelse.

Et nyt ignitionOn uden opladning afslutter både manuel og automatisk hvile, også når en tidligere Off-måling mangler. Automatikken kan ikke starte ud fra GPS-ro, mens seneste ignition-status er On. Efter On skal der komme eksplicit Off og mindst 15 minutters nye rolige målinger eller det eksisterende Wi-Fi/Off-forløb. Tidligere GPS-ro og dvalerapporter genbruges ikke over aktivitetens grænse.

Ignition-data fra den afsluttede periode bevares i opstartsvurderingen. Manuel hvile under opladning afsluttes ikke af ignitionOn under opladningen. Efter opladning kan et nyt On uden opladning afslutte den. Profiler uden ignition-data bruger fortsat den eksisterende GPS-regel.

Originale tidsstempler og grænser for gamle data bevares. Et dateret On bliver ikke til bevis for hvile, når playikonet mister sin friske grønne farve. Historikken er begrænset til de eksisterende to timer; der opfindes ikke nye målinger.

## Levering

Upload over 0.8.98 og udgiv web og API sammen. Bevar MapTiler-nøglen. Ingen nye trackerkommandoer eller ændring af rapporteringsinterval. Build og 433 lokale tests er bestået, inklusive den modstridende visning, manglende Off, genstart over periodegrænser og opladning. Ikke udgivet eller fysisk testet med Loui herfra.
