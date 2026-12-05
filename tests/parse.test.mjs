import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseStation, latest, windDirLabel, isStale } from '../parse.js';

const xml = readFileSync(new URL('./fixture.xml', import.meta.url), 'utf8');

test('parses fixture', () => {
  const s = parseStation(xml);
  assert.ok(s.temp.length > 100);
  assert.equal(s.temp[0].t.getTime(), new Date(2026, 11, 4, 0, 0).getTime());
  assert.equal(s.temp[0].y, 1.4);
  assert.equal(s.tmin, -1.3);
  assert.equal(s.tmax, 7.7);
  assert.equal(s.rainToday, 0);
  assert.ok(s.rain.length > 100 && s.rh.length > 100 && s.rad.length > 100);
  assert.deepEqual(Object.keys(s.wind[0]).sort(), ['d', 't', 'v', 'vmax']);
  assert.equal(s.wind[0].v, 1.7);
  assert.equal(s.wind[0].d, 46);
});

test('empty values become null and latest skips them', () => {
  const x = `<datiOggi><tmin></tmin><temperature>
    <temperatura_aria UM="°C"><data>2026-12-04T00:00:00</data><temperatura>2.5</temperatura></temperatura_aria>
    <temperatura_aria UM="°C"><data>2026-12-04T00:15:00</data><temperatura></temperatura></temperatura_aria>
  </temperature></datiOggi>`;
  const s = parseStation(x);
  assert.equal(s.tmin, null);
  assert.equal(s.tmax, null);
  assert.equal(s.temp[1].y, null);
  assert.equal(latest(s.temp).y, 2.5);
  assert.deepEqual(s.wind, []);
  assert.equal(latest([]), null);
});

test('windDirLabel', () => {
  assert.equal(windDirLabel(0), 'N');
  assert.equal(windDirLabel(360), 'N');
  assert.equal(windDirLabel(46), 'NE');
  assert.equal(windDirLabel(180), 'S');
  assert.equal(windDirLabel(349), 'N');
  assert.equal(windDirLabel(null), '—');
});

test('isStale', () => {
  const now = new Date(2026, 11, 5, 12, 0);
  assert.equal(isStale(new Date(2026, 11, 5, 11, 14), now), true);
  assert.equal(isStale(new Date(2026, 11, 5, 11, 30), now), false);
});
