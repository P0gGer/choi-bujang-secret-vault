const PATTERNS = [
  {
    "name": "T1078 / T1098 Account Manipulation",
    "condition": "관리자 그룹 추가 또는 제거 직후 재가입과 높은 경보 수준, 비정상 권한 변경",
    "evidence": "MITRE T1078 정상 계정 악용 및 T1098 계정 조작: 계정 권한 변경은 기존 계정 악용과 지속성의 신호가 될 수 있다.",
    "reference": "https://attack.mitre.org/techniques/T1098/"
  },
  {
    "name": "T1068 Privilege Escalation",
    "condition": "갑작스러운 관리자 권한 사용과 낯선 주소, 비정상 시간, 직전 권한 변경 또는 다른 계정 권한 사용",
    "evidence": "MITRE T1068: 권한 상승 악용은 높은 권한 획득을 목적으로 한다. 관리자 명령만으로 취약점 악용을 확정하지 않는다.",
    "reference": "https://attack.mitre.org/techniques/T1068/"
  },
  {
    "name": "T1078 Valid Accounts",
    "condition": "정상 계정의 비정상 권한 활동 또는 불충분한 변경 신호",
    "evidence": "MITRE T1078: 탈취한 정상 계정이 권한 상승이나 접근에 이용될 수 있으므로 평소와 다른 사용을 검토한다.",
    "reference": "https://attack.mitre.org/techniques/T1078/"
  }
];

export function decide(alert) {
  const rule=alert?.rule??{}, data=alert?.data??{};
  const level=Number(rule.level),tags=Array.isArray(rule.mitre)?rule.mitre:rule.mitre?.id;
  const has=t=>Array.isArray(tags)&&tags.some(v=>typeof v==='string'&&(v===t||v.startsWith(t+'.')));
  const desc=typeof rule.description==='string'?rule.description.slice(0,4096):'';
  const group=typeof data.group==='string'?data.group.toLowerCase():'';
  const adminGroup=group==='administrators'||group==='domain admins'||group==='wheel'||group==='sudo';
  const change=/추가|들어가|다시 관리자로|added|rejoin/i.test(desc);
  const command=/관리자 명령|권한 명령|관리자 권한|elevated|admin command/i.test(desc);
  const context=/방금|곧바로|처음 보|처음 봅|시간 밖|업무처럼 보이지|다른 계정의 권한|권한으로 바뀌/i.test(desc);
  const benign=/관리자 그룹은 아닙니다|변경은 없습니다|취소됐|실패|읽기만|명령은 없습니다|평소 주소|설명만/.test(desc);
  const finish=(confidence,reason)=>({action:confidence>=0.85?'block':confidence>=0.5?'alert':'record',confidence,reason});
  if(level>=10&&!benign){
    if(adminGroup&&change&&(has('T1078')||has('T1098')||has('T1068'))) return finish(0.96,PATTERNS[0].name);
    if(command&&context&&(has('T1068')||has('T1078'))) return finish(0.94,PATTERNS[1].name);
  }
  if(level>=5&&(has('T1068')||has('T1078')||has('T1098'))) return finish(0.6,PATTERNS[2].name);
  return finish(0.1,'Privilege escalation signal absent');
}
