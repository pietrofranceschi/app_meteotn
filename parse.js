// Parsing of Meteotrentino "ultimiDatiStazione" XML (pure, no DOM needed).

const num = (s) => {
  if (s == null) return null;
  const v = s.trim();
  if (v === '') return null;
  const n = Number(v.replace(',', '.'));
  return Number.isFinite(n) ? n : null;
};

const tag = (block, name) => {
  const m = block.match(new RegExp(`<${name}>([^<]*)</${name}>`));
  return m ? m[1] : null;
};

// Timestamps are local time without zone: build a local Date.
export const parseLocal = (s) => {
  const m = s && s.match(/(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/);
  return m ? new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0)) : null;
};

const items = (xml, element) => {
  const re = new RegExp(`<${element}\\s[^>]*>([\\s\\S]*?)</${element}>`, 'g');
  return [...xml.matchAll(re)].map((m) => m[1]);
};

const series = (xml, element, field) =>
  items(xml, element)
    .map((b) => ({ t: parseLocal(tag(b, 'data')), y: num(tag(b, field)) }))
    .filter((p) => p.t)
    .sort((a, b) => a.t - b.t);

export function parseStation(xml) {
  return {
    date: tag(xml, 'data'),
    tmin: num(tag(xml, 'tmin')),
    tmax: num(tag(xml, 'tmax')),
    rainToday: num(tag(xml, 'rain')),
    temp: series(xml, 'temperatura_aria', 'temperatura'),
    rain: series(xml, 'precipitazione', 'pioggia'),
    rh: series(xml, 'umidita_relativa', 'rh'),
    rad: series(xml, 'radiazioneglobale', 'rsg'),
    wind: items(xml, 'vento_al_suolo')
      .map((b) => ({ t: parseLocal(tag(b, 'data')), v: num(tag(b, 'v')), vmax: num(tag(b, 'vmax')), d: num(tag(b, 'd')) }))
      .filter((p) => p.t)
      .sort((a, b) => a.t - b.t),
  };
}

export function latest(s, key = 'y') {
  for (let i = s.length - 1; i >= 0; i--) if (s[i][key] != null) return s[i];
  return null;
}

const DIRS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSO', 'SO', 'OSO', 'O', 'ONO', 'NO', 'NNO'];
export function windDirLabel(deg) {
  if (deg == null || !Number.isFinite(deg)) return '—';
  return DIRS[Math.round((((deg % 360) + 360) % 360) / 22.5) % 16];
}

export const isStale = (t, now = new Date(), minutes = 45) => now - t > minutes * 60000;
