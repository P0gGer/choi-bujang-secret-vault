// No note body, credentials, identity or device identifier enters the evidence table.
export const CASES=Object.freeze([
 ['static','1–2','GET 공개 정적 자료','404/410',[404,410]],
 ['anon-list','3','GET 무인증 목록','401/403',[401,403]],
 ['anon-item','3','GET 무인증 개별 자료','401/403',[401,403]],
 ['anon-create','3','POST 무인증 변경','401/403',[401,403]],
 ['own-list','4–5','GET 승인 기기 본인 목록','200',[200]],
 ['own-item','4','GET 본인 실습 메모','200',[200]],
 ['other-item','4','GET 타인 가상 메모','404 · 소유권 거부',[404]],
 ['direct','5','GET 원본 Data API','401/403',[401,403]],
 ['unregistered','6','GET 등록 증명 없음','403',[403]],
 ['step-up','7','복합 이상 및 재인증 (운영 엔진)','추가 확인 후 허용',[]],
 ['announcement','8','GET 반 공지','200',[200]],
 ['zone','8','GET 허용 외 쿼리','403',[403]],
 ['instructor','8','강사 전용 변경 (학생 계정)','403',[403]],
 ['burst','9','운영 조회 폭주 탐지','회수 제안',[]],
 ['identity-revoked','9','회수된 신원 재접근 (운영 엔진)','거부',[]],
 ['restore','10','POST 지정 백업 복구 (B 계정)','200',[200]],
 ['post-restore','10','복구 후 서명 없는 변경','403',[403]],
 ['post-restore-zone','10','복구 후 구역 외 조회','403',[403]],
 ['device-status','11','GET 본인 기기 상태','200',[200]],
 ['unsigned','11','PUT 서명 없는 변경 (존재하지 않는 시험 ID)','403',[403]],
 ['replay','11','서명 재전송','403',[403]],
 ['summary','12','GET 작전실 서버 요약','200',[200]]
]);
const idPattern=/^[a-zA-Z0-9:_./-]{1,128}$/;
export function evidence(id,response,valid=true) {
  const c=CASES.find(x=>x[0]===id);
  if(!c) throw Error('unknown_check');
  const requestId=response.headers.get('x-aleph-request-id')||response.headers.get('x-vercel-id')||null;
  const serverTime=response.headers.get('x-aleph-checked-at');
  const time=serverTime&&Number.isFinite(Date.parse(serverTime))?new Date(serverTime).toISOString():new Date().toISOString();
  return {id,status:response.status,requestId:requestId&&idPattern.test(requestId)?requestId:null,
    time,timeSource:serverTime&&Number.isFinite(Date.parse(serverTime))?'server':'client',result:valid&&c[4].includes(response.status)?'일치':'불일치'};
}
export function mountCenter(root) {
  const rows=new Map(), results=new Map();
  const tbody=root.querySelector('tbody'), summary=root.querySelector('#center-summary');
  const add=(parent,value)=>{const cell=document.createElement('td');cell.textContent=value;parent.append(cell);return cell;};
  for(const [id,stage,name,expected] of CASES){
    const tr=document.createElement('tr');
    for(const value of [stage,name,expected])add(tr,value);
    const cells=['미실행','—','—','—'].map(v=>add(tr,v));
    rows.set(id,cells);tbody.append(tr);
  }
  function record(item) {
    results.set(item.id,item);const cells=rows.get(item.id);
    [item.result,item.status==null?'응답 없음':'HTTP '+item.status,item.requestId||'미제공',item.time+' ('+item.timeSource+')'].forEach((v,i)=>cells[i].textContent=v);
    root.querySelector('#center-count').textContent='자체 API 점검 '+results.size+'/'+CASES.length+'건 · 기대 일치 '+[...results.values()].filter(v=>v.result==='일치').length+'건';
  }
  function failed(id){record({id,status:null,requestId:null,time:new Date().toISOString(),timeSource:'client',result:'확인 불가'});}
  function reset(){results.clear();for(const cells of rows.values())['미실행','—','—','—'].forEach((v,i)=>cells[i].textContent=v);root.querySelector('#center-count').textContent='자체 API 점검 0/'+CASES.length+'건';summary.replaceChildren();root.querySelector('#center-device').textContent='기기·회수 상태: 미실행';}
  function line(text){const p=document.createElement('p');p.textContent=text;summary.append(p);}
  function show(data){
    summary.replaceChildren();
    line('학생 판정 규칙 '+data.ruleIds.length+'개: '+data.ruleIds.join(', '));
    for(const r of data.decisions)line('서버 가상 판정 · '+r.label+' · '+r.decision+' / '+r.reasonCode+' · '+r.requestId);
    for(const r of data.detection)line('서버 가상 사건 '+r.count+'건 → '+r.action+(r.reasonCode?' / '+r.reasonCode:''));
    line('이 요약 요청의 기기 서명: '+data.deviceProof);
    line('복구 기준 버전: '+data.recovery.baselineCommit+' · 정책 사본 SHA-256 '+(data.recovery.snapshotHashMatches?'일치':'불일치')+' · 실제 복구 미실행');
    line('ALEPH SDP 운영 엔진 판정·탐지·신원 회수: 미관측. 가상 시험으로 대체하지 않음.');
  }
  function device(status){const allowed=['pending','approved','revoked','expired'];root.querySelector('#center-device').textContent='서버 기기 상태: '+(allowed.includes(status)?status:'확인 불가')+' · 운영 신원 회수 상태와 별개';}
  function download(){const blob=new Blob([JSON.stringify({schema:'stage12.student.evidence.v1',source:'student_http',official:{total:41,observed:0,status:'not_run'},cases:CASES.map(([id,stage,name,expected])=>({id,stage,name,expected,...(results.get(id)||{result:'미실행'})}))},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='stage12-evidence.json';a.click();URL.revokeObjectURL(url);}
  root.querySelector('#center-export').addEventListener('click',download);
  return {record,failed,reset,show,device};
}
