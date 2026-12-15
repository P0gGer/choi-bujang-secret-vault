import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

export async function readAlerts() {
  const fixture = JSON.parse(await readFile(new URL('../fixtures/brute-force.json', import.meta.url), 'utf8'));
  return fixture.alerts.map(a => ({
    timestamp: /^\d{4}-\d{2}-\d{2}T[\d:+.Z-]+$/.test(a.timestamp) ? a.timestamp : null,
    srcip: /^(?:\d{1,3}\.){3}\d{1,3}$/.test(a.data?.srcip) ? a.data.srcip : null,
    account: /^user\d{2}$/.test(a.data?.srcuser) ? a.data.srcuser : '[redacted]',
    level: Number.isInteger(a.rule?.level) ? a.rule.level : null,
    description: typeof a.rule?.description === 'string' && /^[가-힣0-9 ,.!?·()\-]+$/u.test(a.rule.description) && !/(?:비밀번호|토큰|키|암호)\s*[:=]/u.test(a.rule.description) ? a.rule.description : '[redacted]',
  }));
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  for (const row of await readAlerts()) console.log(JSON.stringify(row));
}
