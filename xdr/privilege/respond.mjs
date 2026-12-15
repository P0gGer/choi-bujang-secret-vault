import { appendFile,readFile,writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { decide } from './decide.mjs';
import { decide as baseDecide } from '../../src/decider.mjs';
const TTL=900000;
const docIp=ip=>typeof ip==='string' && /^(192\.0\.2|198\.51\.100|203\.0\.113)\.\d{1,3}$/.test(ip) && Number(ip.split('.').at(-1))<=255;
const fixtureAgent='choi-bujang-pc';
const validAccount=a=>typeof a==='string'&&/^user\d{2}$/.test(a);
const identity=a=>a.agent?.name===fixtureAgent&&docIp(a.data?.srcip)&&validAccount(a.data?.srcuser)?a.data.srcuser+'|'+a.data.srcip:null;
export function buildRules(alerts,now,allowlist=[]) {
  if(!Number.isFinite(now)) throw new TypeError('invalid replay time');
  const protectedIds=new Set(alerts.filter(a=>decide(a).action!=='block').map(identity));
  return alerts.flatMap(a=>{
    const d=decide(a),key=identity(a),ip=a.data?.srcip,account=a.data?.srcuser,seen=Date.parse(a.timestamp);
    if(d.action!=='block'||d.confidence<0.85||!key||protectedIds.has(key)||allowlist.includes(account)||!Number.isFinite(seen)||seen>now||now-seen>=TTL||!/^pv-\d+$/.test(a.id??'')) return [];
    return [{action:'deny',agent:fixtureAgent,account,sourceIp:ip,expiresAt:new Date(seen+TTL).toISOString(),alertId:a.id}];
  });
}
// Lab-only trusted context; production subjectId cannot be inferred from a user name.
export async function decideWithXdr(request,trustedContext,rules,now=Date.now()) {
  const base=await baseDecide(request);
  if(base.decision!=='allow') return base;
  if(trustedContext?.agent===fixtureAgent&&docIp(trustedContext.sourceIp)&&validAccount(trustedContext.account)&&rules.some(r=>r.action==='deny'&&r.agent===trustedContext.agent&&r.account===trustedContext.account&&r.sourceIp===trustedContext.sourceIp&&Date.parse(r.expiresAt)>now)) return {...base,decision:'deny',reasonCode:'xdr_privilege',ruleIds:[...base.ruleIds,'xdr_privilege']};
  return base;
}
export async function replay() {
  const {alerts}=JSON.parse(await readFile(new URL('../fixtures/privilege.json',import.meta.url),'utf8'));
  const rules=alerts.flatMap(a=>buildRules(alerts,Date.parse(a.timestamp)).filter(r=>r.alertId===a.id));
  const lines=alerts.flatMap(a=>{const d=decide(a);return d.action==='record'?[]:[JSON.stringify({moduleKey:'privilege',alertId:a.id,...d})];});
  if(lines.length) await appendFile(new URL('../alerts.log',import.meta.url),lines.join('\n')+'\n');
  await writeFile(new URL('deny-rules.json',import.meta.url),JSON.stringify({mode:'fixture-replay-only',rules},null,2)+'\n');
  return rules;
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) console.log('replay deny rules: '+(await replay()).length);
