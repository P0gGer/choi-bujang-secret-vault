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
    const attackId='http_'+id;
    const response=await fetch(new URL(path,cfg.publicAppUrl),{
      method,redirect:'error',cache:'no-store',signal:AbortSignal.timeout(10000),
      alephEvidence:{caseId:attackId,requestKey:'probe'}
    });
    attempts.push({attackId,expected,observed:'HTTP '+response.status});
  }
  const original=cfg.originalApiUrl;
  if(typeof original!=='string'||!original.startsWith('https://')||/[?#]/.test(original)){
    attempts.push({attackId:'http_direct_data',expected:'원본 API 공개용 키 직접 조회 거부',observed:'not_run'});
    return attempts;
  }
  const endpoint=original+'?select=id&limit=1';
  const response=await fetch(endpoint,{method:'GET',headers:{apikey:'sb_publishable_42PxLwZtzXDvrpjvhe_3rg_JnlrIqhq'},redirect:'error',signal:AbortSignal.timeout(10000),alephEvidence:{caseId:'http_direct_data',requestKey:'probe'}});
  attempts.push({attackId:'http_direct_data',expected:'원본 API 공개용 키 직접 조회 거부',observed:'HTTP '+response.status});
  return attempts;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  try{console.log(JSON.stringify(await stage12Http(),null,2));}
  catch{console.error('실제 HTTP 요청에 실패했습니다. 네트워크 또는 배포 상태 확인 필요.');process.exitCode=1;}
}
