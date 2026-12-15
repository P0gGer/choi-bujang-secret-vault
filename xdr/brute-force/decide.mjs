const PATTERNS = [
  {
    "name": "T1110.001 Password Guessing",
    "condition": "인증 실패 집계 30건 이상과 높은 Wazuh 수준(10 이상), T1110 태그 및 반복 대입 신호",
    "evidence": "MITRE T1110.001: 반복적인 비밀번호 추측은 다수 인증 실패를 일으킬 수 있다. https://attack.mitre.org/techniques/T1110/001/",
    "minCount": 30,
    "minLevel": 10
  },
  {
    "name": "T1110.003 Password Spraying",
    "condition": "여러 계정에 같은 비밀번호를 시도하거나 15개 이상 계정에 규칙적인 실패가 발생하며 높은 Wazuh 수준(10 이상)과 T1110 태그가 함께 존재",
    "evidence": "MITRE T1110.003: 하나 또는 소수의 비밀번호를 여러 계정에 대입한다. https://attack.mitre.org/techniques/T1110/003/",
    "minAccounts": 5,
    "minRegularAccounts": 15,
    "minLevel": 10
  }
];

export function decide(alert) {
  const [guess, spray] = PATTERNS;
  const rule = alert?.rule ?? {};
  const data = alert?.data ?? {};
  const description = typeof rule.description === 'string' ? rule.description : '';
  const level = Number(rule.level);
  const tags = Array.isArray(rule.mitre) ? rule.mitre : rule.mitre?.id;
  const tagged = Array.isArray(tags) && tags.some(tag => /^T1110(?:\.00[1-4])?$/.test(tag));
  const count = /^\d+$/.test(String(data.count ?? '')) ? Number(data.count) : 0;
  const accounts = typeof data.accounts === 'string' ? new Set(data.accounts.split(',').map(s => s.trim()).filter(Boolean)).size : 0;
  const multi = /여러 계정|서로 다른 계정|계정\s*\d+\s*개|두 계정|multiple accounts|different accounts/i.test(description) || accounts > 1;
  const samePassword = /같은 비밀번호|동일한 비밀번호|same password/i.test(description);
  const regular = /같은 간격|일정한 간격|regular intervals/i.test(description);
  const failure = /실패|failed|failure/i.test(description);
  const success = /성공했습니다|성공하였습니다|로그인 성공|login succeeded|successful login/i.test(description);
  const change = /비밀번호 변경|password change/i.test(description);
  const accountCount = Math.max(accounts, multi ? count : 0);
  const ip = typeof data.srcip === 'string' && /^(?:\d{1,3}\.){3}\d{1,3}$/.test(data.srcip) && data.srcip.split('.').every(n => Number(n) <= 255);
  const finish = (confidence, reason) => ({ action: confidence >= 0.85 ? 'block' : confidence >= 0.5 ? 'alert' : 'record', confidence, reason });
  if (!tagged || !Number.isFinite(level) || level < 5) return finish(0.1, 'T1110 신호 부족');
  if (!success && !change && ip && level >= spray.minLevel && multi && (failure || samePassword)) {
    if (samePassword && accountCount >= spray.minAccounts) return finish(0.97, spray.name);
    if (regular && accountCount >= spray.minRegularAccounts) return finish(0.9, spray.name);
  }
  if (!success && !change && ip && level >= guess.minLevel && failure && count >= guess.minCount) return finish(0.93, guess.name);
  if ((failure || samePassword) && (count >= 3 || accounts > 1)) return finish(0.6, multi ? spray.name : guess.name);
  return finish(0.2, 'T1110 반복 신호 부족');
}
