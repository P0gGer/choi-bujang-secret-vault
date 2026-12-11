// 9단계 로컬 탐지 계약: 운영 엔진이 확인한 사건만 입력받는다.
// 권한 회수를 실행하지 않고 제안만 반환한다.
export function detect(events) {
  if (!Array.isArray(events)) throw new TypeError('invalid_detection_events');

  const reads = [];
  for (const event of events) {
    const method = event?.method;
    const at = event?.at;
    const sub = event?.identity?.sub;
    if (method !== 'GET' || typeof sub !== 'string' || !sub.trim()
        || typeof at !== 'string') continue;
    const time = Date.parse(at);
    if (!Number.isFinite(time)) continue;
    reads.push({ time, sub });
  }
  // 입력 순서와 무관하게 시각순으로 검사한다.
  reads.sort((a, b) => a.time - b.time);
  const windows = new Map();
  for (const { time, sub } of reads) {
    if (!windows.has(sub)) windows.set(sub, { times: [], left: 0 });
    const window = windows.get(sub);
    window.times.push(time);
    while (time - window.times[window.left] > 600_000) window.left++;
    if (window.times.length - window.left > 120) {
      return { action: 'propose_revocation', reasonCode: 'burst_read', subject: sub };
    }
  }
  return { action: 'observe' };
}
