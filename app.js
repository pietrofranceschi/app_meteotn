import { parseStation, latest, windDirLabel, isStale } from './parse.js';

const URL_DATI = 'https://dati.meteotrentino.it/service.asmx/ultimiDatiStazione?codice=T0129';
const CACHE_KEY = 'laste_xml';
const REFRESH_MS = 5 * 60 * 1000;

const $ = (id) => document.getElementById(id);
const fmt = (v, d = 1) => (v == null ? '—' : v.toLocaleString('it-IT', { minimumFractionDigits: d, maximumFractionDigits: d }));
const kmh = (ms) => (ms == null ? null : ms * 3.6);
const hhmm = (t) => t.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });

let data = null;
let charts = [];

// ---------- data ----------
async function fetchXml() {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15000);
  try {
    const r = await fetch(URL_DATI, { signal: ctrl.signal, cache: 'no-store' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.text();
  } finally {
    clearTimeout(timer);
  }
}

async function load() {
  $('refresh').classList.add('spin');
  try {
    const xml = await fetchXml();
    const parsed = parseStation(xml);
    if (!parsed.temp.length) throw new Error('nessun dato');
    data = parsed;
    localStorage.setItem(CACHE_KEY, xml);
    showBanner(null);
  } catch (e) {
    console.warn('fetch fallito', e);
    if (!data) {
      const cached = localStorage.getItem(CACHE_KEY);
      if (cached) data = parseStation(cached);
    }
    showBanner(data ? 'Offline o servizio non raggiungibile: dati non aggiornati.' : 'Impossibile scaricare i dati. Riprova più tardi.');
  } finally {
    $('refresh').classList.remove('spin');
  }
  render();
}

function showBanner(msg) {
  $('banner').hidden = !msg;
  $('banner').textContent = msg || '';
}

// ---------- tab "Ora" ----------
function renderNow() {
  if (!data) return;
  const t = latest(data.temp);
  const rh = latest(data.rh);
  const rad = latest(data.rad);
  const w = latest(data.wind, 'v');

  $('temp').textContent = t ? `${fmt(t.y)}°` : '—';
  $('tmin').textContent = data.tmin == null ? '—' : `${fmt(data.tmin)}°`;
  $('tmax').textContent = data.tmax == null ? '—' : `${fmt(data.tmax)}°`;
  $('rain').textContent = fmt(data.rainToday);
  $('rh').textContent = rh ? fmt(rh.y, 0) : '—';
  $('rad').textContent = rad ? fmt(rad.y, 0) : '—';
  $('wind').textContent = w ? fmt(kmh(w.v)) : '—';
  $('gust').textContent = w ? fmt(kmh(w.vmax)) : '—';
  $('wdir').textContent = w ? windDirLabel(w.d) : '';
  // the arrow points where the wind is blowing TO
  $('arrow').style.transform = w && w.d != null ? `rotate(${w.d + 180}deg)` : '';
  $('arrow').style.visibility = w && w.d != null ? 'visible' : 'hidden';
  updateAge();
}

function updateAge() {
  if (!data) return;
  const t = latest(data.temp)?.t;
  if (!t) return;
  const mins = Math.max(0, Math.round((Date.now() - t) / 60000));
  const ago = mins < 60 ? `${mins} min fa` : `${Math.floor(mins / 60)} h ${mins % 60} min fa`;
  const el = $('updated');
  el.textContent = `Misura delle ${hhmm(t)} (${ago})`;
  el.classList.toggle('stale', isStale(t));
}

// ---------- tab "Grafici" ----------
const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
const secs = (s) => s.map((p) => p.t.getTime() / 1000);

function chartSpecs() {
  const w = data.wind;
  return [
    { id: 'c-temp', x: secs(data.temp), series: [{ label: 'Temp °C', stroke: '#ef4444', width: 2, ys: data.temp.map((p) => p.y) }] },
    { id: 'c-rain', x: secs(data.rain), bars: true, yRange: (u, min, max) => [0, Math.max(1, max)], series: [{ label: 'Pioggia mm', stroke: '#3b82f6', fill: '#3b82f6aa', ys: data.rain.map((p) => p.y) }] },
    { id: 'c-rh', x: secs(data.rh), series: [{ label: 'UR %', stroke: '#14b8a6', width: 2, ys: data.rh.map((p) => p.y) }] },
    { id: 'c-wind', x: secs(w), series: [
      { label: 'Vento', stroke: '#8b5cf6', width: 2, ys: w.map((p) => kmh(p.v)) },
      { label: 'Raffica', stroke: '#f59e0b', width: 1, dash: [4, 4], ys: w.map((p) => kmh(p.vmax)) },
    ] },
    { id: 'c-rad', x: secs(data.rad), series: [{ label: 'W/m²', stroke: '#eab308', fill: '#eab30833', width: 2, ys: data.rad.map((p) => p.y) }] },
  ];
}

function renderCharts() {
  charts.forEach((c) => c.destroy());
  charts = [];
  if (!data || !$('tab-charts').classList.contains('active')) return;
  const fg = css('--muted');
  const grid = { stroke: css('--grid'), width: 1 };
  const bars = uPlot.paths.bars({ size: [0.9, 6] });
  for (const spec of chartSpecs()) {
    const el = $(spec.id);
    el.innerHTML = '';
    const opts = {
      width: Math.floor(el.getBoundingClientRect().width) - 4,
      height: 180,
      cursor: { drag: { x: false, y: false } },
      scales: { x: { time: true }, ...(spec.yRange ? { y: { range: spec.yRange } } : {}) },
      axes: [
        { stroke: fg, grid, ticks: grid, values: (u, ts) => ts.map((t) => {
          const d = new Date(t * 1000);
          return d.getHours() === 0 && d.getMinutes() === 0 ? d.toLocaleDateString('it-IT', { day: 'numeric', month: 'short' }) : hhmm(d);
        }) },
        { stroke: fg, grid, ticks: grid, size: 42 },
      ],
      series: [
        { label: 'Ora', value: (u, t) => (t == null ? '' : new Date(t * 1000).toLocaleString('it-IT', { weekday: 'short', hour: '2-digit', minute: '2-digit' })) },
        ...spec.series.map((s) => ({
          label: s.label, stroke: s.stroke, fill: s.fill, width: s.width ?? 1, dash: s.dash,
          paths: spec.bars ? bars : undefined, points: { show: false },
          value: (u, v) => (v == null ? '—' : fmt(v)),
        })),
      ],
    };
    charts.push(new uPlot(opts, [spec.x, ...spec.series.map((s) => s.ys)], el));
  }
}

function render() {
  renderNow();
  renderCharts();
}

// ---------- UI wiring ----------
function showTab(id) {
  document.querySelectorAll('nav button').forEach((x) => x.classList.toggle('active', x.dataset.tab === id));
  document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('active', t.id === id));
  history.replaceState(null, '', id === 'tab-charts' ? '#grafici' : location.pathname);
  renderCharts();
}
document.querySelectorAll('nav button').forEach((b) => b.addEventListener('click', () => showTab(b.dataset.tab)));
if (location.hash === '#grafici') showTab('tab-charts');
$('refresh').addEventListener('click', load);
document.addEventListener('visibilitychange', () => { if (!document.hidden) load(); });
let resizeTimer;
window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(renderCharts, 200); });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', renderCharts);
setInterval(load, REFRESH_MS);
setInterval(updateAge, 30000);

// show cached data immediately, then refresh
const cached = localStorage.getItem(CACHE_KEY);
if (cached) { try { data = parseStation(cached); render(); } catch {} }
load();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
