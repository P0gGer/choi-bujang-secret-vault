import { appendFile, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { isIP } from 'node:net';
import { decide } from './decide.mjs';
import { decide as baseDecide } from '../../src/decider.mjs';

const TTL_MS = 15 * 60 * 1000;
const MODULE_DIR = new URL('./', import.meta.url);

// Only replay fixture addresses; never activate these rules in a live relay.
export function buildRules(alerts, now, allowlist = []) {
  if (!Number.isFinite(now)) throw new TypeError('invalid replay time');
  const evaluated = alerts.map(alert => ({ alert, ...decide(alert) }));
  const protectedIps = new Set([...allowlist, ...evaluated.filter(x => x.action === 'record' || /성공했습니다|login succeeded/i.test(x.alert.rule?.description ?? '')).map(x => x.alert.data?.srcip)]);
  return evaluated.flatMap(({ alert, action, confidence }) => {
    const ip = alert.data?.srcip;
    const seen = Date.parse(alert.timestamp);
    if (action !== 'block' || confidence < 0.85 || isIP(ip ?? '') !== 4 || protectedIps.has(ip) || !Number.isFinite(seen) || seen > now || now - seen >= TTL_MS || !/^bf-[0-9]+$/.test(alert.id ?? '')) return [];
    return [{ action: 'deny', sourceIp: ip, expiresAt: new Date(seen + TTL_MS).toISOString(), alertId: alert.id }];
  });
}

// A separate local pre-check with an explicitly trusted source address. The
// existing 18-field request and five-field response contracts stay unchanged.
export async function decideWithXdr(request, trustedSourceIp, rules, now = Date.now()) {
  const base = await baseDecide(request);
  if (base.decision !== 'allow') return base;
  if (isIP(trustedSourceIp ?? '') === 4 && rules.some(rule => rule.action === 'deny' && rule.sourceIp === trustedSourceIp && Date.parse(rule.expiresAt) > now)) {
    return { ...base, decision: 'deny', reasonCode: 'xdr_brute_force', ruleIds: [...base.ruleIds, 'xdr_brute_force'] };
  }
  return base;
}

export async function replay() {
  const { alerts } = JSON.parse(await readFile(new URL('../fixtures/brute-force.json', MODULE_DIR), 'utf8'));
  // Replay each event at its original time. Rules are evidence, not live ACLs.
  const rules = alerts.flatMap(alert => buildRules(alerts.filter(a => Date.parse(a.timestamp) <= Date.parse(alert.timestamp)), Date.parse(alert.timestamp)).filter(rule => rule.alertId === alert.id));
  const decisions = alerts.map(alert => ({ alert, ...decide(alert) }));
  const logLines = decisions.filter(x => x.action !== 'record').map(({ alert, action, confidence, reason }) => JSON.stringify({ alertId: alert.id, action, confidence, reason }));
  if (logLines.length) await appendFile(new URL('../alerts.log', MODULE_DIR), logLines.join('\n') + '\n');
  await writeFile(new URL('deny-rules.json', MODULE_DIR), JSON.stringify({ mode: 'fixture-replay-only', rules }, null, 2) + '\n');
  return rules;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(`replay deny rules: ${(await replay()).length}`);
}
