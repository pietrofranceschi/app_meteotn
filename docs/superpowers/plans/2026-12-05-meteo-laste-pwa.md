# Meteo Laste PWA Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** PWA statica che mostra i dati live della stazione Meteotrentino T0129 (Trento Laste) in due tab.

**Architecture:** Pagina singola senza build. `parse.js` (puro, testabile in Node) converte l'XML in oggetto dati; `app.js` fa fetch, cache in localStorage, render delle tab; uPlot vendorizzato per i grafici; service worker per l'installabilità e la cache della shell.

**Tech Stack:** HTML/CSS/JS ES modules, uPlot 1.6.x (vendor), `node --test` per i test.

**Spec:** `docs/superpowers/specs/2026-12-05-meteo-laste-pwa-design.md`

## Global Constraints
- URL dati: `https://dati.meteotrentino.it/service.asmx/ultimiDatiStazione?codice=T0129`
- Refresh ogni 5 min + `visibilitychange` + pulsante.
- Interfaccia in italiano; tema via `prefers-color-scheme`.
- Tutti i path relativi (sito servito sotto `/app_meteotn/`).
- Nessuna dipendenza runtime da CDN.

## Review Focus
- Campi mancanti / valori vuoti nell'XML (stazione in manutenzione) → mostra "—", nessun crash. Test in Task 1.
- Timestamp senza fuso (ora locale) → parsati come ora locale, non UTC. Test in Task 1.
- Fetch fallito/offline → mostra dati in cache + avviso "dati non aggiornati". Verifica manuale Task 2.
- Dati vecchi (>45 min) → badge di avviso sull'ora. Test (`isStale`) in Task 1.
- Direzione vento 0/360 e vento calmo → freccia corretta, nessun NaN. Test (`windDirLabel`) in Task 1.

---

### Task 1: Parser e utility

**Files:** Create `parse.js`, `tests/parse.test.mjs`, `tests/fixture.xml` (copia di una risposta reale)

**Interfaces — Produces:**
- `parseStation(xmlText: string) -> { date, tmin, tmax, rainToday, temp: Series, rain: Series, rh: Series, rad: Series, wind: Array<{t:Date, v, vmax, d}> }` dove `Series = Array<{t: Date, y: number|null}>`, ordinate per tempo.
- `latest(series) -> {t, y} | null` (ultimo punto con y non null)
- `windDirLabel(deg: number|null) -> string` (16 settori: N, NNE, … ; null → "—")
- `isStale(t: Date, now: Date, minutes = 45) -> boolean`

- [ ] Test: fixture → `temp.length > 100`, primo `t` = `new Date(2026,11,4,0,0)` (locale), `tmin === -1.3`, `tmax === 7.7`; XML con `<temperatura></temperatura>` → `y === null`; `windDirLabel(0)==='N'`, `(360)==='N'`, `(46)==='NE'`, `(null)==='—'`; `isStale` true a 46 min, false a 30.
- [ ] Run `node --test tests/` → FAIL
- [ ] Implementa con regex sui blocchi `<temperatura_aria>`, `<precipitazione>`, `<umidita_relativa>` figli (`<rh>`), `<radiazioneglobale>` (`<rsg>`), `<vento_al_suolo>`; data `YYYY-MM-DDTHH:MM:SS` → `new Date(y,m-1,d,h,mi)`.
- [ ] Run `node --test tests/` → PASS; commit.

### Task 2: UI, grafici, PWA

**Files:** Create `index.html`, `styles.css`, `app.js`, `vendor/uPlot.iife.min.js`, `vendor/uPlot.min.css`, `manifest.webmanifest`, `sw.js`, `icons/icon-192.png`, `icons/icon-512.png`, `icons/apple-touch-icon.png`, `README.md`

**Interfaces — Consumes:** tutto Task 1.

- [ ] Tab "Ora": card temperatura grande; griglia min/max, pioggia oggi, UR %, vento km/h (m/s×3.6) con freccia ruotata `d+180` e raffica, radiazione W/m²; "Aggiornato HH:MM (x min fa)" + badge se `isStale`.
- [ ] Tab "Grafici": 5 grafici uPlot (temp, pioggia barre, UR, vento v+vmax, radiazione), larghezza = contenitore, resize su `resize`.
- [ ] Fetch con timeout 15 s; su successo salva XML in localStorage `laste_xml`; su errore usa cache + banner "Offline: dati non aggiornati".
- [ ] manifest (`start_url: "./"`, `display: standalone`, icone), sw.js cache-first per la shell, network-only per i dati.
- [ ] Verifica: `python3 -m http.server` + browser a 390px: entrambe le tab popolate, nessun errore console; con URL dati rotto compare il banner.
- [ ] Commit.

### Task 3: Pubblicazione

- [ ] `gh repo create app_meteotn --public --source . --push`; abilita Pages da `main` / root via `gh api`.
- [ ] Verifica `https://pietrofranceschi.github.io/app_meteotn/` risponde 200 e carica i dati.
