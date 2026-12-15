import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {decide} from '../xdr/exfiltration/decide.mjs';
import {readAlerts} from '../xdr/exfiltration/read-alerts.mjs';
import {buildRules,decideWithXdr} from '../xdr/exfiltration/respond.mjs';
const {alerts}=JSON.parse(await readFile(new URL('../xdr/fixtures/exfiltration.json',import.meta.url),'utf8'));
const req={requestId:'fixture',deviceRegistered:true,service:'notes',method:'GET',path:'/notes/1',route:'GET /notes/:id',queryLength:0};
test('fixture classification and standalone module',async()=>{
 const rows=await readAlerts();
 assert.equal(rows.length,alerts.length);
 assert.ok(rows.every(r=>Object.keys(r).length===5));
 assert.deepEqual(alerts.map(a=>decide(a).action),[...Array(10).fill('block'),...Array(10).fill('alert'),...Array(10).fill('record')]);
 const src=await readFile(new URL('../xdr/exfiltration/decide.mjs',import.meta.url),'utf8');
 assert.doesNotMatch(src,/\bimport\b/);
 assert.deepEqual(JSON.parse(src.slice('const PATTERNS = '.length,src.indexOf(';'))),JSON.parse(await readFile(new URL('../xdr/exfiltration/patterns.json',import.meta.url),'utf8')));
 const weak=structuredClone(alerts[0]);weak.data.bytes='100';assert.equal(decide(weak).action,'alert');
 const missing=structuredClone(alerts[0]);delete missing.data.dstip;assert.equal(decide(missing).action,'alert');
 assert.equal(decide({}).action,'record');
});
test('replay destination denial expires and preserves base policy',async()=>{
 for(const a of alerts){
 const now=Date.parse(a.timestamp),ip=a.data.dstip,rules=buildRules(alerts,now);
 assert.equal((await decideWithXdr(req,ip,rules,now)).decision,decide(a).action==='block'?'deny':'allow',a.id);
 assert.equal((await decideWithXdr(req,ip,rules,now+900000)).decision,'allow');
 assert.equal((await decideWithXdr({...req,deviceRegistered:false},ip,rules,now)).reasonCode,'device_not_registered');
 assert.equal(buildRules(alerts,now,[ip]).some(r=>r.destinationIp===ip),false);
 assert.equal((await decideWithXdr(req,'192.0.2.10',rules,now)).decision,'allow');
 }
 const normal=structuredClone(alerts[20]);normal.data.dstip=alerts[0].data.dstip;
 assert.equal(buildRules([alerts[0],normal],Date.parse(alerts[0].timestamp)).length,0);
});
