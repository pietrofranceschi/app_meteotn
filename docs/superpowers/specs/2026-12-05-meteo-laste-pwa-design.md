# Meteo Laste PWA — design (approvato 2026-12-05)

## Intento
Web app per cellulare (installabile su Android/iOS) che mostra in tempo reale i dati
della stazione Meteotrentino di Trento Laste (codice T0129).

## Fonte dati
`https://dati.meteotrentino.it/service.asmx/ultimiDatiStazione?codice=T0129`
XML, CORS aperto (`Access-Control-Allow-Origin: *`), passo 15 min, ~42 h di storico,
timestamp in ora locale. Contiene: tmin/tmax/rain del giorno, temperatura, precipitazioni,
umidità relativa, radiazione (rsg), vento (v, vmax in m/s; d in gradi N).

## Approcci
- **PWA statica su GitHub Pages (scelto)**: zero server, gratis, installabile.
- App nativa: store, molto più codice — scartata.
- Backend proxy: inutile grazie al CORS — scartato.

## Design
- Tab "Ora": temperatura grande, min/max, pioggia oggi, umidità, vento con freccia direzione
  e raffica, radiazione; ora ultima misura + "x min fa".
- Tab "Grafici": serie ~42 h di temperatura, pioggia (barre), umidità, vento (v + vmax), radiazione;
  tocco per leggere i valori. Libreria uPlot vendorizzata.
- Refresh automatico ogni 5 min, al ritorno in primo piano, pulsante manuale.
  Offline: ultimi dati salvati in localStorage + avviso.
- HTML/CSS/JS senza build. manifest + service worker + icone.
- Repo pubblico `pietrofranceschi/app_meteotn`, Pages su `main`.

## Scelte mie (correggibili)
Interfaccia in italiano; tema chiaro/scuro automatico; solo Laste.

## Non-obiettivi
Altre stazioni, previsioni, notifiche push.
