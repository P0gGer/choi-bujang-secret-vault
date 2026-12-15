import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { decide } from '../xdr/brute-force/decide.mjs';
import { buildRules, decideWithXdr } from '../xdr/brute-force/respond.mjs';
import { readAlerts } from '../xdr/brute-force/read-alerts.mjs';

const { alerts } = JSON.parse(await readFile(new URL('../xdr/fixtures/brute-force.json', import.meta.url), 'utf8'));
const request = { requestId: 'fixture', deviceRegistered: true, service: 'notes', method: 'GET', path: '/notes/1', route: 'GET /notes/:id', queryLength: 0 };

test('28 fixture events, independent classification and thresholds', async () => {
  assert.equal((await readAlerts()).length, alerts.length);
  const actions = alerts.map(a => decide(a).action);
  assert.deepEqual(actions, [...Array(10).fill('block'), ...Array(9).fill('alert'), ...Array(9).fill('record')]);
  const source = await readFile(new URL('../xdr/brute-force/decide.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /\bimport\b/);
  const patterns = JSON.parse(await readFile(new URL('../xdr/brute-force/patterns.json', import.meta.url), 'utf8'));
  assert.deepEqual(JSON.parse(source.slice('const PATTERNS = '.length, source.indexOf(';'))), patterns);
});

test('existing policy, temporary deny, normal addresses, expiry, allowlist', async () => {
  for (const alert of alerts) {
    const now = Date.parse(alert.timestamp);
    const past = alerts.filter(a => Date.parse(a.timestamp) <= now);
    const rules = buildRules(past, now);
    const ip = alert.data.srcip;
    const result = await decideWithXdr(request, ip, rules, now);
    assert.equal(result.decision, decide(alert).action === 'block' ? 'deny' : 'allow', alert.id);
    assert.equal((await decideWithXdr(request, ip, rules, now + 900000)).decision, 'allow');
    assert.equal((await decideWithXdr({...request, deviceRegistered: false}, ip, rules, now)).reasonCode, 'device_not_registered');
    assert.equal(buildRules(past, now, [ip]).some(r => r.sourceIp === ip), false);
  }
});
