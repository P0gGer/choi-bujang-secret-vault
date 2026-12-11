import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {signedHeaders} from '../public/device-proof.mjs';
import {verifyProof,requireDevice,normalizePublicKey} from '../src/device-guard.mjs';

function requireEqual(actual, expected, label) {
  if (!Object.is(actual, expected)) throw new Error(label || 'device fixture equality failed');
}

export async function checkDevices(){
  const keys=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},false,['sign','verify']);
  requireEqual(keys.privateKey.extractable,false);
  const now=Date.now(), id=crypto.randomUUID(), owner=crypto.randomUUID(), path='/api/notes/'+crypto.randomUUID();
  const device={id,owner_id:owner,public_jwk:normalizePublicKey(await crypto.subtle.exportKey('jwk',keys.publicKey)),status:'approved',approved_at:new Date(now).toISOString(),expires_at:new Date(now+600000).toISOString()};
  const authorization='local-fixture-authorization', body={title:'fixture',body:'original'};
  const headers={authorization,...await signedHeaders({deviceId:id,method:'PUT',path,authorization,body,key:keys.privateKey,timestamp:String(now)})};
  const req={method:'PUT',headers,body};
  const verify=(r=req,p=path,d=device)=>verifyProof({req:r,path:p,device:d,now});
  const used=new Set();
  const db={from(table){
    if(table==='stage11_devices'){
      const filters={};const chain={select(){return chain},eq(k,v){filters[k]=v;return chain},async maybeSingle(){return {data:filters.id===id&&filters.owner_id===owner?device:null,error:null}}};return chain;
    }
    requireEqual(table,'stage11_request_nonces');
    return {async insert(row){const k=row.device_id+':'+row.nonce;if(used.has(k))return {error:{code:'23505'}};used.add(k);return {error:null}}};
  }};
  const results=[];
  const check=(id,expected,actual)=>{requireEqual(actual,expected,id);results.push({attackId:id,expected:expected?'로컬 서명 검증 허용':'로컬 서명 검증 거부',observed:actual?'허용':'거부'});};
  check('signed_request',true,verify());
  check('unsigned_request',false,verify({...req,headers:{authorization}}));
  check('path_tampering',false,verify(req,path+'-changed'));
  check('body_tampering',false,verify({...req,body:{...body,body:'changed'}}));
  check('method_or_token_tampering',false,verify({...req,method:'POST'})||verify({...req,headers:{...headers,authorization:'other-fixture'}}));
  check('pending_or_revoked_device',false,verify(req,path,{...device,status:'pending'})||verify(req,path,{...device,status:'revoked'}));
  check('expired_device_or_stale_request',false,verify(req,path,{...device,expires_at:new Date(now-1).toISOString()})||verifyProof({req,path,device,now:now+61000}));
  check('wrong_device_owner',false,await requireDevice(db,{userId:crypto.randomUUID()},req,path));
  requireEqual(await requireDevice(db,{userId:owner},req,path),true);
  check('replayed_request',false,await requireDevice(db,{userId:owner},req,path));
  return results;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  try{for(const r of await checkDevices())console.log('통과 · '+r.attackId+' · '+r.observed);console.log('가상 기기 및 메모리 DB 시험; 운영 엔진 및 실제 HTTP 결과 아님');}
  catch(error){console.error('기기 시험 첫 오류: '+error.message);process.exitCode=1;}
}
