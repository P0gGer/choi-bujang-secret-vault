import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
export async function readAlerts() {
  const {alerts}=JSON.parse(await readFile(new URL('../fixtures/privilege.json',import.meta.url),'utf8'));
  return alerts.map(a=>({
    timestamp: /^\d{4}-\d{2}-\d{2}T[\d:+.Z-]+$/.test(a.timestamp)?a.timestamp:null,
    srcip: /^(192\.0\.2|198\.51\.100|203\.0\.113)\.\d{1,3}$/.test(a.data?.srcip)?a.data.srcip:null,
    account: /^(?:user\d{2}|admin\d{2}|svc-lab)$/.test(a.data?.srcuser)?a.data.srcuser:null,
    level: Number.isInteger(a.rule?.level)?a.rule.level:null,
    description: typeof a.rule?.description==='string' && /^[가-힣0-9 ,.!?·()\-]+$/u.test(a.rule.description.replace(/\b(?:user\d{2}|admin\d{2}|svc-lab)\b/g,''))?a.rule.description:'[redacted]'
  }));
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) for(const row of await readAlerts()) console.log(JSON.stringify(row));
