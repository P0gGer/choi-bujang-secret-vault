import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {decide} from '../xdr/privilege/decide.mjs';
import {readAlerts} from '../xdr/privilege/read-alerts.mjs';
import {buildRules,decideWithXdr} from '../xdr/privilege/respond.mjs';
const {alerts}=JSON.parse(await readFile(new URL('../xdr/fixtures/privilege.json',import.meta.url),'utf8'));
const req={requestId:'fixture',deviceRegistered:true,service:'notes',method:'GET',path:'/notes/1',route:'GET /notes/:id',queryLength:0};
test('fixture classification and standalone module',async()=>{
 const rows=await readAlerts();
 assert.equal(rows.length,alerts.length);
 assert.ok(rows.every(r=>Object.keys(r).length===5));
 assert.deepEqual(alerts.map(a=>decide(a).action),[...Array(9).fill('block'),...Array(8).fill('alert'),...Array(9).fill('record')]);
 const src=await readFile(new URL('../xdr/privilege/decide.mjs',import.meta.url),'utf8');
 assert.doesNotMatch(src,/\bimport\b/);
 assert.deepEqual(JSON.parse(src.slice('const PATTERNS = '.length,src.indexOf(';'))),JSON.parse(await readFile(new URL('../xdr/privilege/patterns.json',import.meta.url),'utf8')));
 const weak=structuredClone(alerts[0]);weak.rule.level=6;assert.equal(decide(weak).action,'alert');
 assert.equal(decide({}).action,'record');
});
test('replay account-and-source denial expires and preserves base policy',async()=>{
 for(const a of alerts){
 const now=Date.parse(a.timestamp),ip=a.data.srcip,account=a.data.srcuser,rules=buildRules(alerts,now),ctx={agent:a.agent.name,sourceIp:ip,account};
 assert.equal((await decideWithXdr(req,ctx,rules,now)).decision,decide(a).action==='block'?'deny':'allow',a.id);
 assert.equal((await decideWithXdr(req,ctx,rules,now+900000)).decision,'allow');
 assert.equal((await decideWithXdr({...req,deviceRegistered:false},ctx,rules,now)).reasonCode,'device_not_registered');
 assert.equal(buildRules(alerts,now,[account]).some(r=>r.account===account),false);
 assert.equal((await decideWithXdr(req,{...ctx,account:'admin01'},rules,now)).decision,'allow');
 assert.equal((await decideWithXdr(req,{...ctx,sourceIp:'192.0.2.250'},rules,now)).decision,'allow');
 }
 const normal=structuredClone(alerts[17]);normal.data.srcip=alerts[0].data.srcip;
 assert.equal(buildRules([alerts[0],normal],Date.parse(alerts[0].timestamp)).length,0);
});
