import { appendFile,readFile,writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { decide } from './decide.mjs';
import { decide as baseDecide } from '../../src/decider.mjs';
const TTL=900000;
const docIp=ip=>typeof ip==='string' && /^(192\.0\.2|198\.51\.100|203\.0\.113)\.\d{1,3}$/.test(ip) && Number(ip.split('.').at(-1))<=255;
export function buildRules(alerts,now,allowlist=[]) {
  if(!Number.isFinite(now)) throw new TypeError('invalid replay time');
  const protectedIps=new Set([...allowlist,...alerts.filter(a=>decide(a).action==='record').map(a=>a.data?.srcip)]);
  return alerts.flatMap(a=>{
    const d=decide(a),ip=a.data?.srcip,seen=Date.parse(a.timestamp);
    if(d.action!=='block'||d.confidence<0.85||!docIp(ip)||protectedIps.has(ip)||!Number.isFinite(seen)||seen>now||now-seen>=TTL||!/^wi-\d+$/.test(a.id??'')) return [];
    return [{action:'deny',sourceIp:ip,expiresAt:new Date(seen+TTL).toISOString(),alertId:a.id}];
  });
}
export async function decideWithXdr(request,trustedSourceIp,rules,now=Date.now()) {
  const base=await baseDecide(request);
  if(base.decision!=='allow') return base;
  if(docIp(trustedSourceIp)&&rules.some(r=>r.action==='deny'&&r.sourceIp===trustedSourceIp&&Date.parse(r.expiresAt)>now)) return {...base,decision:'deny',reasonCode:'xdr_web_injection',ruleIds:[...base.ruleIds,'xdr_web_injection']};
  return base;
}
export async function replay() {
  const {alerts}=JSON.parse(await readFile(new URL('../fixtures/web-injection.json',import.meta.url),'utf8'));
  const rules=alerts.flatMap(a=>buildRules(alerts,Date.parse(a.timestamp)).filter(r=>r.alertId===a.id));
  const lines=alerts.flatMap(a=>{const d=decide(a);return d.action==='record'?[]:[JSON.stringify({moduleKey:'web-injection',alertId:a.id,...d})];});
  if(lines.length) await appendFile(new URL('../alerts.log',import.meta.url),lines.join('\n')+'\n');
  await writeFile(new URL('deny-rules.json',import.meta.url),JSON.stringify({mode:'fixture-replay-only',rules},null,2)+'\n');
  return rules;
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) console.log('replay deny rules: '+(await replay()).length);
