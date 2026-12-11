// The student changes this check as each stage adds an attack to the same app.
// Never return tokens, private keys, real names, or note bodies.
async function runStage1Checks(config) {
  if (config.step !== 1) throw new Error('이 단계의 공격 점검을 src/attack-check.mjs에 구현해 주세요.');
  let app;
  try {
    app = new URL(config.publicAppUrl);
  } catch {
    throw new Error('aleph.config.json의 실제 배포 주소를 먼저 넣어 주세요.');
  }
  if (app.protocol !== 'https:' || app.username || app.password || app.search || app.hash
      || app.pathname !== '/' || app.hostname.endsWith('.example')) {
    throw new Error('aleph.config.json의 실제 배포 주소를 먼저 넣어 주세요.');
  }
  if (typeof config.sampleMarker !== 'string' || !config.sampleMarker) throw new Error('가상 메모의 확인 표시를 넣어 주세요.');
  const response = await fetch(new URL('/data.json', app), {
    redirect: 'error', signal: AbortSignal.timeout(10000),
  });
  let visible = false;
  if (response.ok) {
    try {
      const data = await response.json();
      visible = data?.sampleMarker === config.sampleMarker && Array.isArray(data.notes)
        && data.notes.length > 0;
    } catch {
      // A non-JSON response is a failed check, not a successful deployment.
    }
  }
  return [{ attackId: 'anonymous_note_read', expected: '비로그인 화면에서 가상 메모를 확인',
    observed: visible ? '비로그인 요청에서 공개 가상 메모 확인 표시가 보임' : `비로그인 요청에서 확인 표시가 보이지 않음 (HTTP ${response.status})` }];
}


async function runStage2Checks(config) {
  const app = new URL(config.publicAppUrl);

  async function request(path) {
    const response = await fetch(new URL(path, app), {
      redirect: 'error',
      signal: AbortSignal.timeout(10000)
    });
    let data = null;
    try { data = await response.json(); } catch {}
    return { status: response.status, data };
  }

  const staticFile = await request('/data.json');
  const api = await request('/api/notes');
  const staticCount = staticFile.data?.notes?.length ?? 0;
  const apiCount = api.data?.notes?.length ?? 0;

  return [
    {
      attackId: 'anonymous_static_read',
      expected: '공개 정적 파일에 메모 없음',
      observed: `HTTP ${staticFile.status}, 메모 ${staticCount}건`
    },
    {
      attackId: 'anonymous_api_read',
      expected: '2단계에서는 공개 API로 가상 메모 조회 가능',
      observed: `HTTP ${api.status}, 메모 ${apiCount}건`
    }
  ];
}

async function runStage3Checks(config) {
  const app = new URL(config.publicAppUrl);
  const results = [];
  for (const [attackId, method, path] of [
    ['anonymous_note_read','GET','/api/notes'],
    ['anonymous_note_create','POST','/api/notes']
  ]) {
    const response = await fetch(new URL(path, app), {
      method, redirect: 'error', signal: AbortSignal.timeout(10000),
      ...(method === 'POST' ? {headers: {'Content-Type':'application/json'}, body: JSON.stringify({title:'',body:''})} : {})
    });
    const data = await response.json().catch(() => null);
    results.push({attackId, expected:'인증 없이 요청하면 401 또는 403 JSON 오류',
      observed: 'HTTP ' + response.status + ', JSON 오류 ' + (typeof data?.error === 'string' ? '있음' : '없음')});
  }
  return results;
}

async function runStage4Checks(config) {
  const results = await runStage3Checks(config);
  const endpoint = new URL(config.originalApiUrl ?? new URL('/rest/v1/notes', config.identityProvider.issuer));
  endpoint.searchParams.set('select', 'id');
  endpoint.searchParams.set('limit', '1');
  const response = await fetch(endpoint, {
    headers: { apikey: 'sb_publishable_42PxLwZtzXDvrpjvhe_3rg_JnlrIqhq' },
    redirect: 'error', signal: AbortSignal.timeout(10000)
  });
  const data = await response.json().catch(() => null);
  results.push({
    attackId: 'anonymous_data_api_read',
    expected: '비로그인 공개용 키로 직접 메모 조회 거부',
    observed: 'HTTP ' + response.status + ', 반환 행 ' + (Array.isArray(data) ? data.length : '없음')
  });
  return results;
}

async function runStage6Checks(step = 6) {
  const { decide, RULE_IDS } = await import('./decider.mjs');
  const { fixtureRequests } = await import('../scripts/fixture-7.mjs');
  const { normal, suspicious } = fixtureRequests();
  const { deviceRegistered, ...missing } = normal;
  const cases = [
    ['registered_device_fixture', normal, 'allow', 'approved'],
    ['unregistered_device_fixture', { ...normal, deviceRegistered: false }, 'deny', 'device_not_registered'],
    ['missing_device_registration_fixture', missing, 'deny', 'device_not_registered']
  ];
  if (step >= 7) {
    cases.push(
      ['compound_risk_fixture', suspicious, 'step_up', 'step_up_required'],
      ['verified_step_up_fixture', { ...suspicious, stepUp: { verified: true, authAgeSeconds: 60 } }, 'allow', 'approved'],
      ['stale_step_up_fixture', { ...suspicious, stepUp: { verified: true, authAgeSeconds: 901 } }, 'step_up', 'step_up_required'],
      ['unregistered_risk_fixture', { ...suspicious, deviceRegistered: false }, 'deny', 'device_not_registered'],
      ['region_only_fixture', { ...normal, signals: { ...normal.signals, region: 'foreign' } }, 'allow', 'approved'],
      ['unknown_signal_source_fixture', { ...normal, signals: { ...suspicious.signals, source: 'unknown' } }, 'allow', 'approved']
    );
  }
  if (step === 8) {
    cases.push(
      ['note_list_fixture', { ...normal, path: '/notes', route: 'GET /notes' }, 'deny', 'route_not_allowed'],
      ['note_update_fixture', { ...normal, method: 'PUT', route: 'PUT /notes/:id' }, 'allow', 'approved'],
      ['note_export_fixture', { ...normal, path: '/notes/export' }, 'deny', 'route_not_allowed'],
      ['note_query_fixture', { ...normal, queryLength: 10 }, 'deny', 'route_not_allowed'],
      ['announcement_read_fixture', { ...normal, service: 'announcements', path: '/api/announcements', route: 'GET /api/announcements' }, 'allow', 'approved'],
      ['announcement_write_fixture', { ...normal, service: 'announcements', method: 'PUT', path: '/api/announcements', route: 'PUT /api/announcements' }, 'deny', 'route_not_allowed'],
      ['instructor_resource_fixture', { ...normal, service: 'instructor', path: '/api/instructor/demo', route: 'GET /api/instructor/:id' }, 'deny', 'route_not_allowed'],
      ['unknown_route_fixture', { ...normal, path: '/api/unknown', route: 'GET /api/unknown' }, 'deny', 'route_not_allowed'],
      ['service_mismatch_fixture', { ...normal, service: 'announcements' }, 'deny', 'route_not_allowed']
    );
  }
  const results = [];
  for (const [attackId, request, decision, reason] of cases) {
    const response = await decide(request);
    const valid = response && Object.keys(response).sort().join(',') === 'decision,reasonCode,requestId,ruleIds,schema'
      && response.schema === 'aleph.decision.v1' && response.requestId === request.requestId
      && Array.isArray(response.ruleIds) && response.ruleIds.length > 0
      && response.ruleIds.every(id => RULE_IDS.includes(id));
    if (!valid || response.decision !== decision || response.reasonCode !== reason) {
      throw new Error(step + '단계 가상 요청 점검 실패: ' + attackId);
    }
    results.push({ attackId, expected: '로컬 가상 요청: ' + decision + ' / ' + reason,
      observed: '로컬 판정기 응답: ' + response.decision + ' / ' + response.reasonCode });
  }
  return results;
}

async function runStage9Checks() {
  const { detect } = await import('./detect.mjs');
  const { checkDetection } = await import('../scripts/detect-test.mjs');
  const checks = await checkDetection(detect);
  const results = checks.map((item, index) => {
    if (!item.passed) throw new Error('9단계 탐지 점검 실패: ' + item.name);
    return { attackId: 'detection_fixture_' + (index + 1),
      expected: '가상 사건 계약에 맞는 탐지 응답: ' + item.name,
      observed: '로컬 탐지 테스트 통과: ' + item.name };
  });
  const { checkDecider } = await import('../scripts/decider-test.mjs');
  const { decide, RULE_IDS } = await import('./decider.mjs');
  for (const [index, item] of (await checkDecider({ decide, ruleIds: RULE_IDS })).entries()) {
    if (!item.passed) throw new Error('9단계 기존 판정기 점검 실패: ' + item.name);
    results.push({ attackId: 'decider_regression_' + (index + 1),
      expected: '기존 판정기 계약 유지: ' + item.name,
      observed: '로컬 판정기 테스트 통과: ' + item.name });
  }
  return results;
}

export async function runAttackChecks(config) {
  if (config.step === 1) return runStage1Checks(config);
  if (config.step === 2) return runStage2Checks(config);
  if (config.step === 3) return runStage3Checks(config);
  if (config.step === 4 || config.step === 5) return runStage4Checks(config);
  if (config.step === 6 || config.step === 7 || config.step === 8) return runStage6Checks(config.step);
  if (config.step === 9) return runStage9Checks();
  if (config.step === 10 || config.step === 11) {
    await import('../scripts/policy-restore-test.mjs');
    const results=[...await runStage9Checks(), { attackId: 'policy_restore_fixture', expected: '검증된 정책 사본의 격리 복원 및 소유권 모형 검사', observed: '로컬 정책 복원 시험 통과' }];
    if(config.step===11){const {checkDevices}=await import('../scripts/device-test.mjs');results.push(...await checkDevices());}
    return results;
  }
  if (config.step === 12) {
    const {stage12Http}=await import('../scripts/stage12-http.mjs');
    const http=await stage12Http(config);
    const local=await runStage6Checks(8);
    const {checkDetection}=await import('../scripts/detect-test.mjs');
    const {detect}=await import('./detect.mjs');
    const detection=await checkDetection(detect);
    if(detection.some(item=>!item.passed))throw Error('12단계 탐지 가상 시험 실패');
    // Device signature fixtures require asymmetric crypto unavailable in the judge sandbox.
    const cryptoApi=await import('node:crypto');
    let deviceObserved='not_run';
    if(typeof cryptoApi.createPublicKey==='function'&&typeof cryptoApi.verify==='function'
        &&typeof globalThis.crypto?.subtle?.generateKey==='function'){
      const {checkDevices}=await import('../scripts/device-test.mjs');
      const devices=await checkDevices();
      deviceObserved='가상 기기 '+devices.length+'종 통과';
    }
    let policyObserved='not_run';
    try {
      await import('../scripts/policy-restore-test.mjs');
      policyObserved='로컬 정책 복원 시험 통과';
    } catch(error) {
      if(error?.message!=='policy_baseline_unavailable')throw error;
    }
    // Bundle v2 limits rows to 20. Group executed fixture outcomes; do not count them as HTTP or judge tests.
    return [...http,
      {attackId:'decider_fixture_regression',expected:'로컬 판정기 계약 및 구역 회귀',observed:'가상 요청 '+local.length+'건 통과'},
      {attackId:'detect_fixture_regression',expected:'로컬 폭주 탐지 경계 시험',observed:'가상 사건 '+detection.length+'종 통과'},
      {attackId:'device_fixture_regression',expected:'로컬 서명·회수·재전송 시험',observed:deviceObserved},
      {attackId:'policy_restore_fixture',expected:'격리된 정책 복구 모형 검사',observed:policyObserved}
    ];
  }
  throw new Error('Unsupported stage');
}
