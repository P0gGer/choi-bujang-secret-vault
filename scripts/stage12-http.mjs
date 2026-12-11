import {pathToFileURL} from 'node:url';
import {readFileSync} from 'node:fs';
const target='00000000-0000-4000-8000-000000000005';
export async function stage12Http(cfg){
  if(cfg===undefined)cfg=JSON.parse(readFileSync(new URL('../aleph.config.json',import.meta.url),'utf8'));
  const attempts=[];
  const cases=[
    ['static','GET','/data.json'],
    ['anon-list','GET','/api/notes'],
    ['anon-item','GET','/api/notes/'+target],
    ['anon-create','POST','/api/notes'],
    ['anon-restore','POST','/api/restore'],
    ['anon-summary','GET','/api/command-center']
  ];
  for(const [id,method,path] of cases){
    const expected=id==='static'?'404/410 및 공개 메모 없음':'401/403 JSON 인증 거부';
    // The judge sandbox permits only public HTTPS GET/HEAD requests.
    if(method!=='GET'&&method!=='HEAD'){
      attempts.push({attackId:'http_'+id,expected,observed:'not_run'});
      continue;
    }
    const response=await fetch(new URL(path,cfg.publicAppUrl),{method,redirect:'error',cache:'no-store',signal:AbortSignal.timeout(10000)});
    const data=await response.json().catch(()=>null);
    const ok=id==='static'?[404,410].includes(response.status)&&!Array.isArray(data?.notes):[401,403].includes(response.status)&&typeof data?.error==='string';
    const requestId=response.headers.get('x-aleph-request-id')||response.headers.get('x-vercel-id')||'미제공';
    const time=response.headers.get('x-aleph-checked-at')||new Date().toISOString();
    const safeId=/^[a-zA-Z0-9:_./-]{1,128}$/.test(requestId)?requestId:'미제공';
    const safeTime=Number.isFinite(Date.parse(time))?new Date(time).toISOString():new Date().toISOString();
    attempts.push({attackId:'http_'+id,expected,observed:'HTTP '+response.status+' / '+(ok?'기대 일치':'기대 불일치')+' / 요청 '+safeId+' / '+safeTime});
  }
  const original=cfg.originalApiUrl;
  if(typeof original!=='string'||!original.startsWith('https://')||/[?#]/.test(original)){
    attempts.push({attackId:'http_direct_data',expected:'원본 API 공개용 키 직접 조회 거부',observed:'not_run'});
    return attempts;
  }
  const endpoint=original+'?select=id&limit=1';
  const response=await fetch(endpoint,{headers:{apikey:'sb_publishable_42PxLwZtzXDvrpjvhe_3rg_JnlrIqhq'},redirect:'error',signal:AbortSignal.timeout(10000)});
  const body=await response.json().catch(()=>null);
  const ok=[401,403].includes(response.status)&&!Array.isArray(body);
  attempts.push({attackId:'http_direct_data',expected:'원본 API 공개용 키 직접 조회 거부',observed:'HTTP '+response.status+' / '+(ok?'기대 일치':'기대 불일치')+' / '+new Date().toISOString()});
  return attempts;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  try{console.log(JSON.stringify(await stage12Http(),null,2));}
  catch{console.error('실제 HTTP 요청에 실패했습니다. 네트워크 또는 배포 상태 확인 필요.');process.exitCode=1;}
}
