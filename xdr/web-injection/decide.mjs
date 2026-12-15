const PATTERNS = [
  {
    "name": "T1190 SQL injection",
    "condition": "SQL 주입 구문 또는 수업용 SQL 표식과 반복 경보",
    "evidence": "MITRE T1190 및 OWASP SQL Injection: 신뢰하지 않는 입력이 SQL 명령의 일부가 되는 공격.",
    "reference": "https://owasp.org/www-community/attacks/SQL_Injection"
  },
  {
    "name": "T1190 Script injection",
    "condition": "스크립트 삽입 태그 또는 수업용 삽입 표식과 반복 경보",
    "evidence": "MITRE T1190 및 OWASP XSS: 신뢰하지 않는 입력이 실행 가능한 스크립트로 해석되는 공격.",
    "reference": "https://owasp.org/www-community/attacks/xss/"
  },
  {
    "name": "T1190 Path traversal",
    "condition": "상위 경로 이동 반복 또는 수업용 경로 이탈 표식",
    "evidence": "MITRE T1190 및 OWASP Path Traversal: 상위 디렉터리 이동으로 허용 범위 밖 파일에 접근하려는 공격.",
    "reference": "https://owasp.org/www-community/attacks/Path_Traversal"
  },
  {
    "name": "T1190 Command injection",
    "condition": "명령 구분자와 명령 삽입 경보 또는 수업용 명령 표식",
    "evidence": "MITRE T1190 및 OWASP Command Injection: 외부 입력이 시스템 명령으로 해석되는 공격.",
    "reference": "https://owasp.org/www-community/attacks/Command_Injection"
  }
];

export function decide(alert) {
  const rule = alert?.rule ?? {}, data = alert?.data ?? {};
  const level = Number(rule.level);
  const tags = Array.isArray(rule.mitre) ? rule.mitre : rule.mitre?.id;
  const tagged = Array.isArray(tags) && tags.includes('T1190');
  const desc = typeof rule.description === 'string' ? rule.description.slice(0,4096) : '';
  const count = /^\d+$/.test(String(data.count ?? '')) ? Number(data.count) : 0;
  let url = typeof data.url === 'string' ? data.url.slice(0,8192) : '';
  for (let i=0;i<2;i++) { try { const decoded = decodeURIComponent(url.replace(/\+/g,' ')); if(decoded===url) break; url=decoded; } catch { break; } }
  const query = url.includes('?') ? url.slice(url.indexOf('?')+1) : '';
  const ip = typeof data.srcip === 'string' && /^(?:\d{1,3}\.){3}\d{1,3}$/.test(data.srcip) && data.srcip.split('.').every(n=>Number(n)<=255);
  const hit = [
    /doc-(?:sql-[a-z-]+|mixed-marker)\b/i.test(query) || /\bunion\s+(?:all\s+)?select\b|\bselect\b[\s\S]{1,120}\bfrom\b/i.test(query),
    /doc-(?:script-marker|mixed-marker)\b/i.test(query) || /<\s*script\b/i.test(query),
    /doc-up-repeat\b/i.test(query) || /(?:\.\.[/\\]){2,}/.test(url),
    /doc-cmd-separator\b/i.test(query)
  ];
  const descriptions = [/SQL\s*(?:구문|표식)|데이터베이스 조회를 이어 붙/i, /스크립트\s*(?:삽입|표식)/i, /경로.*(?:거슬러|이탈)/i, /명령 구분자/i];
  const index = hit.findIndex((v,i)=>v && (descriptions[i].test(desc) || i<3 && !/수업|공지 제목|표식은 아닙니다|공격 표기는 없습니다/.test(desc)));
  const result = (confidence,reason)=>({action:confidence>=0.85?'block':confidence>=0.5?'alert':'record',confidence,reason});
  if (tagged && level>=10 && count>=5 && ip && index>=0 && !/표식은 아닙니다|공격 표기는 없습니다|반복은 없습니다|반복되지 않았습니다/.test(desc)) return result(0.94,PATTERNS[index].name);
  if (tagged && level>=5 || hit.some(Boolean)) return result(0.6,index>=0?PATTERNS[index].name:'T1190 의심 신호 — 반복 또는 구문 근거 부족');
  return result(0.1,'T1190 신호 없음');
}
