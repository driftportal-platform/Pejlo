# Pejlo 0.8.112 – daglig UTC-kommando

4. december 2026. Ændringspakke over 0.8.111. Den manuelle rettelse og dens fysiske afprøvning fremgår af [UTC-kontrolnotatet](TIDSZONE-UTC-BEKRAEFTET-2026-12-04.md).

## Aktivering

1. Upload pakkens filer til samme mapper i GitHub som normalt. Udgiv web og API sammen med det eksisterende build. Bevar kortnøgle, D1-binding, tokens og minut-cron.
2. Behold Loui-enhedens Tidszone (`decoder.timezone`) i Traccar på **UTC**.
3. I Cloudflare Worker `pejlo` → Settings/Indstillinger → Variables and Secrets tilføjes en almindelig tekstvariabel:

   | Navn | Værdi |
   | --- | --- |
   | `PEJLO_UTC_DEVICES` | `080608317309` |

4. Gem/udgiv variabelændringen. En ny cron eller en åben app er ikke nødvendig. Den eksisterende minut-cron udfører kontrollen.

Funktionen er slået fra, når variablen er tom eller ikke findes. Fjern værdien og udgiv variabelændringen for at stoppe fremtidige automatiske forsøg. Pakken ændrer ikke variablerne på den udgivne Worker for dig.

## Tidspunkt og afsendelse

Der kan sendes én UTC-kommando pr. dansk kalenderdag, tidligst kl. **04.00 Europe/Copenhagen**, og med mindst **24 timer mellem automatiske forsøg**. Hvis trackeren er offline eller ikke klar, kontrolleres igen højst hvert 15. minut; ved senere online-status kan dagens kommando sendes. Sommer-/vintertid håndteres i dansk tid. Ved en 23-timers dag eller sen afsendelse kan næste forsøg derfor ligge senere end kl. 04.

Ved første aktivering kan kommandoen sendes ved næste minut-kørsel, hvis klokken allerede er efter 04. Den tidligere manuelle afsendelse indgår ikke i den nye automatiske tæller. Der udsendes højst ét automatisk forsøg den dag. Daglig afsendelse er en forebyggende gentagelse; den kontrollerer ikke først, om F142 allerede er korrekt.

Kun den fysisk afprøvede tracker `080608317309` understøttes. Andre ID'er i variablen aktiverer ikke kommandoer. Den skal have en aktuel ejer og tilhørende profil, være online, have eksplicit `decoder.timezone=UTC` i Traccar og tilbyde custom-kommandoer. Funktionen ændrer ikke Traccars tidszone.

Den afprøvede hardwarekommando er:

```text
7e810300070806083173090000010000f14201007b7e
```

Den sætter kun F142 til 00. Den sendes med `noQueue: true`. En eventuel uventet 202-kvittering fra Traccar registreres som køsat og ubekræftet, uden automatisk genforsøg samme dag.

## Registrering og fejlsøgning

D1-tabellen `pejlo_utc_maintenance` oprettes automatisk og holder én statusrække pr. Traccar-kilde/adresse og tracker. `attempted_day`, `attempted_at` og `result` registrerer seneste automatiske forsøg. Primærnøglen afgrænser opslagene, så denne funktion ikke gennemlæser positions- eller hvilehistorikken. En ny Traccar-kilde/adresse har sin egen tæller; det er ikke en global tæller på tværs af serverflytninger.

Hver afsendelse logges i Worker-loggen som `pejlo.utc-maintenance` med dag, tidspunkt og resultat. Der logges ingen tokens. `sent` betyder, at Traccar accepterede API-afsendelsen; det er ikke bekræftelse på, at trackeren har ændret eller bevaret F142. `uncertain`, `rejected` eller `queued_unconfirmed` bruger også dagens forsøg. Der er ikke indført automatisk genafsendelse efter timeout eller nedbrud, da kommandoen kan være nået frem.

`offline`, `missing`, `unsupported` og `decoder_not_utc` betyder, at der ikke er sendt en kommando ved den kontrol. Sådanne kontroller bruger ikke dagens forsøg. Der er ingen ny statusknap i appen; kontrollen ligger i Worker-loggen og D1.

Efter første automatiske afsendelse bør rålog og konfigurationsaflæsning på Traccar kontrolleres som ved den manuelle afprøvning. Automatikken er endnu ikke fysisk afprøvet. Den beviser ikke, at trackerens firmware beholder tidszonen efter genstart, og den kan ikke rette et nyt skift øjeblikkeligt mellem dagens afsendelser. Appens oprindelige GPS-tider og Future-filteret bevares.

## Validering

Målrettede tests dækker den præcise kommandopakke/kontrolsum, overlappende cron-kørsler, døgn/04.00/DST/24-timers afstand, offline-ventetid, UTC-kontrol, manglende ejer/profil, ejerskifte, kildeadskillelse, kontosletning og ingen gentagelse efter timeout, afvisning eller uventet køsætning.

Build og hele testsættet: **488 tests bestået**. De otte nye UTC-tests indgår. Ingen automatisk hardwareafsendelse er udført i udviklingsmiljøet eller på produktionsserveren ved denne leverance.
