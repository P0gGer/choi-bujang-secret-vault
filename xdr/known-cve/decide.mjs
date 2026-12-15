const PATTERNS = [
  {
    "name": "CVE-2021-44228 JNDI lookup",
    "condition": "요청 머리글 또는 URL 인자에서 완전한 JNDI 원격 조회 구문과 높은 T1190 경보가 함께 확인됨",
    "evidence": "NVD CVE-2021-44228: 공격자 제어 입력의 JNDI 조회가 취약한 Log4j에서 원격 코드 실행으로 이어질 수 있다.",
    "reference": "https://nvd.nist.gov/vuln/detail/CVE-2021-44228"
  },
  {
    "name": "T1190 vulnerability probe",
    "condition": "취약점 점검 도구 흔적, 취약점 이름 또는 불완전한 조회 신호가 존재하지만 악용 근거가 부족함",
    "evidence": "MITRE T1190: 공개 애플리케이션의 알려진 취약점 악용을 탐지하는 데 요청 및 관련 경보를 함께 확인한다. 점검 도구 이름만으로 악용 성공을 단정할 수 없다.",
    "reference": "https://attack.mitre.org/techniques/T1190/"
  }
];

export function decide(alert) {
  const rule=alert?.rule??{}, data=alert?.data??{};
  const level=Number(rule.level);
  const tags=Array.isArray(rule.mitre)?rule.mitre:rule.mitre?.id;
  const tagged=Array.isArray(tags)&&tags.includes('T1190');
  const desc=typeof rule.description==='string'?rule.description.slice(0,4096):'';
  // Inspect bounded text only; do not evaluate, transform, or send lookup strings.
  const headerValues=data.headers && typeof data.headers==='object' ? Object.values(data.headers).slice(0,64) : [];
  const fields=[data.url,data.useragent,data.query,data.request,...headerValues].filter(v=>typeof v==='string').map(v=>v.slice(0,8192));
  const complete=fields.some(v=>/\$\{\s*jndi\s*:\s*(?:ldap|ldaps|rmi|dns)\s*:\/\/[^\s{}]+\}/i.test(v));
  const hint=fields.some(v=>/CVE-2021-44228|jndi|log4j|lookup-fragment|cve-list|class-check/i.test(v));
  const finish=(confidence,reason)=>({action:confidence>=0.85?'block':confidence>=0.5?'alert':'record',confidence,reason});
  if(complete && tagged && level>=10 && !/구문은 없습니다|완전한 구문은 아닙니다|악용 구문은 없습니다/.test(desc)) return finish(0.97,PATTERNS[0].name);
  if(complete || (tagged && level>=5) || hint) return finish(0.6,PATTERNS[1].name);
  return finish(0.1,'T1190 악용 신호 없음');
}
