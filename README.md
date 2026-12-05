# Meteo Trento Laste

Web app (PWA) che mostra in tempo reale i dati della stazione Meteotrentino
di **Trento Laste** (T0129): valori attuali e grafici delle ultime ~42 ore.

**App:** https://pietrofranceschi.github.io/app_meteotn/

## Installazione sul telefono
- **Android (Chrome):** apri il link → menu ⋮ → *Installa app* / *Aggiungi a schermata Home*.
- **iPhone (Safari):** apri il link → pulsante Condividi → *Aggiungi alla schermata Home*.

## Dati
Servizio open data Meteotrentino:
`https://dati.meteotrentino.it/service.asmx/ultimiDatiStazione?codice=T0129`
(passo 15 min). Aggiornamento automatico ogni 5 minuti e alla riapertura.

## Sviluppo
Nessuna build: file statici. Test del parser: `npm test`.
Per cambiare stazione basta modificare il codice in `app.js` (`URL_DATI`).
