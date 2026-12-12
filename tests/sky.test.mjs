import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { build } from 'esbuild';

const bundle = await build({ entryPoints: ['src/sky.ts'], bundle: true, platform: 'node', format: 'esm', write: false });
const { atTenPm, localDate, project, calculateSky } = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].contents).toString('base64')}`);

test('10pm is resolved in the selected timezone, including daylight saving and date boundaries', () => {
  assert.equal(atTenPm('2026-01-15', 'Europe/London').toISOString(), '2026-01-15T22:00:00.000Z');
  assert.equal(atTenPm('2026-07-15', 'Europe/London').toISOString(), '2026-07-15T21:00:00.000Z');
  assert.equal(atTenPm('2026-07-15', 'America/New_York').toISOString(), '2026-07-16T02:00:00.000Z');
  assert.equal(atTenPm('2026-01-15', 'Asia/Kathmandu').toISOString(), '2026-01-15T16:15:00.000Z');
  assert.equal(localDate('Pacific/Auckland', new Date('2026-01-01T12:00:00Z')), '2026-01-02');
});

test('overhead projection puts north up and east left', () => {
  assert.deepEqual(project(0, 0), { x: -0, y: -1 });
  assert.ok(Math.abs(project(90, 0).x + 1) < 1e-10);
  assert.equal(project(0, 90).y, -0);
});

test('sky only contains above-horizon objects strictly brighter than magnitude 4', () => {
  const london = { name: 'London', latitude: 51.50853, longitude: -0.12574, timezone: 'Europe/London' };
  const sky = calculateSky(london, '2026-01-15');
  assert.ok(sky.objects.length > 50);
  assert.ok(sky.objects.some(object => object.name === 'Sirius'));
  assert.ok(sky.objects.every(object => object.magnitude < 4 && object.altitude > 0));
  assert.ok(sky.objects.every(object => Math.hypot(object.x, object.y) <= 1));
  assert.ok(sky.lines.length > 0);
});
