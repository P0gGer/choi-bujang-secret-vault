const PATTERNS = [
  {
    "name": "T1041 Exfiltration Over C2 Channel",
    "condition": "높은 T1041 경보와 대량 전송 및 반복 또는 낯선 목적지 신호",
    "evidence": "MITRE T1041: 기존 명령 제어 통로를 통해 데이터를 반출할 수 있으며 비정상적인 전송량은 조사할 신호이다.",
    "reference": "https://attack.mitre.org/techniques/T1041/"
  },
  {
    "name": "T1048 Exfiltration Over Alternative Protocol",
    "condition": "높은 T1048 경보와 대량 전송 및 낯선 목적지, 비정상 포트 또는 업무 시간 외 활동",
    "evidence": "MITRE T1048: 기존 명령 제어 통로와 다른 프로토콜을 통한 반출이며 비정상 목적지와 전송 활동을 함께 평가한다.",
    "reference": "https://attack.mitre.org/techniques/T1048/"
  }
];

export function decide(alert) {
  const rule=alert?.rule??{},data=alert?.data??{};
  const level=Number(rule.level),tags=Array.isArray(rule.mitre)?rule.mitre:rule.mitre?.id;
  const has=t=>Array.isArray(tags)&&tags.some(v=>typeof v==='string'&&(v===t||v.startsWith(t+'.')));
  const channel=has('T1041'),alternative=has('T1048');
  const desc=typeof rule.description==='string'?rule.description.slice(0,4096):'';
  const number=v=>/^\d+$/.test(String(v??''))&&Number.isSafeInteger(Number(v))?Number(v):0;
  const bytes=number(data.bytes),files=number(data.files),count=number(data.count);
  const destination=typeof data.dstip==='string'&&/^(?:\d{1,3}\.){3}\d{1,3}$/.test(data.dstip)&&data.dstip.split('.').every(v=>Number(v)<=255);
  const unusual=/처음 보|평소에 쓰지 않|평소와 다른|낯선|시간 밖|외부 주소|unusual|unknown|off.hours/i.test(desc);
  const bulk=/대용량|큰 파일|자료실 전체|메모 묶음|압축 파일|large transfer|archive/i.test(desc);
  const repeated=count>=5||/반복|연속 전송/.test(desc);
  const benign=/외부 전송은 아직 없습니다|파일 전송은 없습니다|전송이 실패|목적지는 수업 자료 주소|평소 목적지|작은 동기화/.test(desc);
  const finish=(confidence,reason)=>({action:confidence>=0.85?'block':confidence>=0.5?'alert':'record',confidence,reason});
  const pattern=channel?PATTERNS[0]:PATTERNS[1];
  if((channel||alternative)&&level>=10&&destination&&!benign&&bytes>=50000000&&(unusual||repeated||files>=100)&&(bulk||bytes>=100000000||files>=100||repeated)) return finish(0.95,pattern.name);
  if((channel||alternative)&&level>=5) return finish(0.6,pattern.name);
  return finish(0.1,'Exfiltration signal absent');
}
