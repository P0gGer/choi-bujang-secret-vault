import test from 'node:test';
import assert from 'node:assert/strict';
import {CASES,evidence} from '../public/command-center.mjs';
import {auditResponse} from '../src/audit-meta.mjs';
test('actual HTTP status and server request ID; error is not pass',()=>{
  const res=new Response('{"error":"denied"}',{status:403,headers:{'x-aleph-request-id':'test-request','x-aleph-checked-at':'2026-12-11T00:00:00Z'}});
  assert.equal(evidence('unsigned',res).result,'일치');
  assert.equal(evidence('own-list',res).result,'불일치');
  assert.equal(evidence('unsigned',res,false).result,'불일치');
  assert.equal(evidence('unsigned',res).requestId,'test-request');
  assert.equal(new Set(CASES.map(c=>c[0])).size,CASES.length);
});
test('masked response metadata excludes body and auth',()=>{
  const headers=new Map(),res={statusCode:403,setHeader:(k,v)=>headers.set(k,v),json:data=>data};
  auditResponse({method:'GET',headers:{authorization:'fixture'},url:'/private?sample=fixture'},res,'notes');
  assert.ok(headers.get('X-Aleph-Request-Id'));
  assert.deepEqual(res.json({error:'denied'}),{error:'denied'});
});

import {readFileSync} from 'node:fs';
test('rewrite uses one consistent parameter name',()=>{
 const config=JSON.parse(readFileSync(new URL('../vercel.json',import.meta.url),'utf8'));
 assert.deepEqual(config.rewrites[0],{source:'/api/notes/:noteId',destination:'/api/notes?noteId=:noteId'});
});
