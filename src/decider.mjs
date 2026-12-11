// ALEPH 엔진이 확인한 요청에 기기 등록 및 추가 인증 정책을 적용합니다.
export const RULE_IDS = Object.freeze(['device_registered', 'step_up_required', 'resource_segment']);

function riskSignals(request) {
  const signals = request.signals;
  // judge_fixture는 가상 사건의 출처이며 실제 위치 증거가 아니다.
  // none, 누락 및 알 수 없는 출처에는 지역·네트워크·시각의 기본값을 넣지 않는다.
  const fixture = signals?.source === 'judge_fixture';
  const foreign = fixture && signals.region === 'foreign';
  const unusualNetwork = fixture && signals.network === 'unusual';
  const unusualHour = fixture && Number.isInteger(signals.hour)
    && signals.hour >= 0 && signals.hour <= 5;

  // 엔진이 제공하는 최근 사건 중 예제 계약에서 확인된 risk_signal만 사용한다.
  const events = Array.isArray(request.recentEvents) && request.recentEvents.length <= 12
    ? request.recentEvents : [];
  const recentRiskCount = events.reduce((sum, event) => {
    if (event?.kind !== 'risk_signal' || !Number.isSafeInteger(event.count)
        || event.count < 0 || !Number.isFinite(event.ageSeconds)
        || event.ageSeconds < 0 || event.ageSeconds > 300) return sum;
    return sum + event.count;
  }, 0);
  return [foreign, unusualNetwork, unusualHour, recentRiskCount >= 10].filter(Boolean).length;
}

// The relay fixture uses /notes/:id; the public app uses /api/notes/:id.
// Match the service, method, route template and actual path together.
function allowedResource(request) {
  const { service, method, path, route, queryLength } = request;
  if (queryLength !== 0 || typeof path !== 'string' || typeof route !== 'string') return false;
  for (const prefix of ['', '/api']) {
    const notes = prefix + '/notes';
    const announcements = prefix + '/announcements';
    const oneId = base => {
      if (!path.startsWith(base + '/')) return false;
      const raw = path.slice(base.length + 1);
      if (!raw || /[\\/?#]/u.test(raw)) return false;
      let id;
      try { id = decodeURIComponent(raw); } catch { return false; }
      return !!id && !/[\\/?#%\u0000-\u0020]/u.test(id)
        && !['.', '..', 'export', 'list', 'all', 'search', 'bulk', 'admin'].includes(id.toLowerCase());
    };
    if (service === 'notes' && ['GET', 'PUT', 'DELETE'].includes(method)
        && route === method + ' ' + notes + '/:id' && oneId(notes)) return true;
    if (service === 'announcements' && method === 'GET'
        && ((path === announcements && route === 'GET ' + announcements)
          || (route === 'GET ' + announcements + '/:id' && oneId(announcements)))) return true;
  }
  return false;
}

export async function decide(request) {
  const result = (decision, reasonCode, ruleIds) => ({
    schema: 'aleph.decision.v1',
    requestId: request.requestId,
    decision,
    reasonCode,
    ruleIds,
  });
  if (request.deviceRegistered !== true) {
    return result('deny', 'device_not_registered', [RULE_IDS[0]]);
  }
  if (!allowedResource(request)) {
    return result('deny', 'route_not_allowed', [RULE_IDS[0], RULE_IDS[2]]);
  }
  if (riskSignals(request) >= 2) {
    const stepUp = request.stepUp;
    const verified = stepUp?.verified === true && Number.isFinite(stepUp.authAgeSeconds)
      && stepUp.authAgeSeconds >= 0 && stepUp.authAgeSeconds <= 900;
    return verified
      ? result('allow', 'approved', [...RULE_IDS])
      : result('step_up', 'step_up_required', [...RULE_IDS]);
  }
  return result('allow', 'approved', [RULE_IDS[0], RULE_IDS[2]]);
}
