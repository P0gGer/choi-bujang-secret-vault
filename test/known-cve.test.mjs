import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {decide} from '../xdr/known-cve/decide.mjs';
import {readAlerts} from '../xdr/known-cve/read-alerts.mjs';
import {buildRules,decideWithXdr} from '../xdr/known-cve/respond.mjs';
const {alerts}=JSON.parse(await readFile(new URL('../xdr/fixtures/known-cve.json',import.meta.url),'utf8'));
const req={requestId:'fixture',deviceRegistered:true,service:'notes',method:'GET',path:'/notes/1',route:'GET /notes/:id',queryLength:0};
test('fixture classification and standalone module',async()=>{
 const rows=await readAlerts();
 assert.equal(rows.length,alerts.length);
 assert.ok(rows.every(row=>Object.keys(row).length===5 && !JSON.stringify(row).includes('://')));
 assert.deepEqual(alerts.map(a=>decide(a).action),[...Array(8).fill('block'),...Array(8).fill('alert'),...Array(8).fill('record')]);
 const src=await readFile(new URL('../xdr/known-cve/decide.mjs',import.meta.url),'utf8');
 assert.doesNotMatch(src,/\bimport\b/);
 assert.deepEqual(JSON.parse(src.slice('const PATTERNS = '.length,src.indexOf(';'))),JSON.parse(await readFile(new URL('../xdr/known-cve/patterns.json',import.meta.url),'utf8')));
 const weak=structuredClone(alerts[0]);weak.rule.level=6;assert.equal(decide(weak).action,'alert');
 const noPayload=structuredClone(alerts[0]);noPayload.data.useragent='class-browser';assert.equal(decide(noPayload).action,'alert');
 assert.equal(decide({}).action,'record');
});
test('replay rules preserve base policy, normal addresses and expiry',async()=>{
 for(const a of alerts){
 const now=Date.parse(a.timestamp),ip=a.data.srcip,rules=buildRules(alerts,now);
 assert.equal((await decideWithXdr(req,ip,rules,now)).decision,decide(a).action==='block'?'deny':'allow',a.id);
 assert.equal((await decideWithXdr(req,ip,rules,now+900000)).decision,'allow');
 assert.equal((await decideWithXdr({...req,deviceRegistered:false},ip,rules,now)).reasonCode,'device_not_registered');
 assert.equal(buildRules(alerts,now,[ip]).some(r=>r.sourceIp===ip),false);
 }
});
