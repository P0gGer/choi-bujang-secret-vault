const PATTERNS = [
  {
    "name": "T1543.003 Windows Service",
    "condition": "서비스 등록 또는 실행 파일 변경 경보와 서명 부재, 임시 경로 또는 반복 등록 신호",
    "evidence": "MITRE T1543.003: 새 서비스 또는 변경된 서비스와 비정상 바이너리 경로를 지속성 신호로 평가한다.",
    "reference": "https://attack.mitre.org/techniques/T1543/003/"
  },
  {
    "name": "T1053.005 Scheduled Task",
    "condition": "낯선 예약 작업과 임시 실행 파일, 비정상 실행 시각 또는 복수 시작 방식",
    "evidence": "MITRE T1053: 예약 작업을 통해 시스템 시작 또는 특정 시점에 프로그램을 실행하여 지속성을 확보할 수 있다.",
    "reference": "https://attack.mitre.org/techniques/T1053/005/"
  },
  {
    "name": "T1547.001 Startup Folder",
    "condition": "평소 목록에 없는 시작 폴더 실행 파일 추가 또는 시작 항목의 의심스러운 변경",
    "evidence": "MITRE T1547.001: 시작 폴더에 추가된 프로그램은 로그인 시 자동 실행되어 지속성을 확보할 수 있다.",
    "reference": "https://attack.mitre.org/techniques/T1547/001/"
  }
];

export function decide(alert) {
  const rule=alert?.rule??{}, data=alert?.data??{};
  const level=Number(rule.level), tags=Array.isArray(rule.mitre)?rule.mitre:rule.mitre?.id;
  const has=t=>Array.isArray(tags)&&tags.some(v=>typeof v==='string'&&(v===t||v.startsWith(t+'.')));
  const desc=typeof rule.description==='string'?rule.description.slice(0,4096):'';
  const path=typeof data.path==='string'?data.path.slice(0,8192):'';
  const count=/^\d+$/.test(String(data.count??''))?Number(data.count):0;
  const temp=/(?:^|[\\/])(?:temp|tmp)[\\/]/i.test(path)&&/\.(?:exe|dll|cmd|bat|ps1)$/i.test(path);
  const startup=/[\\/]startup[\\/]/i.test(path)&&/\.(?:exe|dll|cmd|bat|ps1|lnk)$/i.test(path);
  const unsigned=/서명 없는|서명이 없습니다|unsigned/i.test(desc)||data.signed===false;
  const novel=/처음 보는|평소 목록에 없는|임의 문자열|unknown|unexpected/i.test(desc);
  const service=/서비스|service/i.test(desc)&&has('T1543');
  const task=/예약 작업|scheduled task/i.test(desc)&&has('T1053');
  const start=/시작 폴더|시작 프로그램|시작 항목|startup/i.test(desc)&&(has('T1543')||has('T1547'));
  const finish=(confidence,reason)=>({action:confidence>=0.85?'block':confidence>=0.5?'alert':'record',confidence,reason});
  if(level>=10) {
    if(service&&((unsigned&&(temp||count>=3))||(novel&&temp))) return finish(0.96,PATTERNS[0].name);
    if(task&&temp&&(novel||start||/수업 시간 밖|임의 문자열/.test(desc))) return finish(0.95,PATTERNS[1].name);
    if(start&&startup&&novel) return finish(0.94,PATTERNS[2].name);
  }
  if(level>=5&&(has('T1543')||has('T1053')||has('T1547')||temp||startup)) return finish(0.6,start?PATTERNS[2].name:task?PATTERNS[1].name:PATTERNS[0].name);
  return finish(0.1,'Persistence 신호 없음');
}
