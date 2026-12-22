// 이 파일은 학생이 같은 프로젝트에서 이어서 구현합니다.
// 제공 UI를 받은 것만으로 단계 완료를 인정하지 않습니다.
export function createStudentView() {
  return {
    renderIdentity({ me, devices, sessions }) {
      const root = document.createElement('section');
      const add = (line) => { const p = document.createElement('p'); p.textContent = line; root.appendChild(p); };
      const modeLabel = { demo: '예제 자료', disconnected: '연결 없음', unknown: '확인 불가', connected: '서버 연결됨' };
      const deviceLabel = { compliant: '보안 기준 충족', noncompliant: '보안 기준 미충족 · 점검 필요', unknown: '확인 불가' };
      const sessionLabel = { active: '활성', expired: '만료', revoked: '철회됨', unknown: '확인 불가' };
      const state = (labels, value) => Object.hasOwn(labels, value) ? labels[value] + ' (' + value + ')' : '확인 불가 (unknown)';
      for (const [name, resource] of [['현재 로그인', me], ['기기 목록', devices], ['세션 목록', sessions]]) {
        add(name + ' · ' + (modeLabel[resource.mode] ?? '확인 불가'));
        if (resource.status === 'loading') { add('불러오는 중'); continue; }
        if (resource.status === 'error') { add('연결 실패: ' + (resource.error?.message ?? '확인 불가')); continue; }
        if (resource.status !== 'ok') { add('확인 불가'); continue; }
        if (resource === me) {
          const { user, device, session } = resource.data;
          add('사용자: ' + user.label + ' (' + user.id + ')');
          add('현재 기기: ' + device.label + ' (' + device.id + ') — ' + state(deviceLabel, device.status));
          add('현재 세션: ' + session.id + ' — ' + state(sessionLabel, session.status));
        } else if (Array.isArray(resource.data)) {
          if (!resource.data.length) add(name + ': 표시할 항목이 없습니다.');
          for (const item of resource.data) add(resource === devices
            ? item.label + ' (' + item.id + ') — ' + state(deviceLabel, item.status)
            : item.id + ' — ' + state(sessionLabel, item.status));
        } else add('확인 불가');
      }
      return root;
    },
    renderDecision({ status, mode, data, error, appId }) {
      const root = document.createElement('section');
      const add = (value) => { const p = document.createElement('p'); p.textContent = value; root.appendChild(p); };
      add(({ demo: '예제 자료', disconnected: '연결 없음', connected: '서버 연결됨' })[mode] ?? '확인 불가');
      if (status === 'idle') add('앱을 골라 접속을 요청하세요.');
      else if (status === 'loading') add('판정 확인 중');
      else if (status === 'error') add('요청 실패: ' + (error?.message ?? '확인 불가') + ' · 거부 판정이 아니며 허용된 것도 아닙니다.');
      else if (status === 'ok' && data) {
        const labels = { allow: '접근 허용(allow) · 정책상 허용이며 실제 앱 접속 성공을 보장하지 않습니다.', deny: '접근 거부(deny)', challenge: '추가 인증 또는 확인 필요(challenge) · 앱이 확인을 대신하지 않습니다.', unknown: '판정 확인 불가(unknown)' };
        add('업무 앱: ' + (data.appId ?? appId ?? '확인 불가'));
        add(Object.hasOwn(labels, data.decision) ? labels[data.decision] : labels.unknown);
        add('사유: ' + (data.reason ?? '확인 불가'));
        add('판정 시각: ' + (data.checkedAt ?? '확인 불가'));
      } else add('확인 불가(unknown)');
      return root;
    },
    renderEvents({ status, mode, data, error }) {
      const root = document.createElement('section');
      const element = (tag, text, parent) => {
        const node = document.createElement(tag);
        if (text != null) node.textContent = text;
        parent?.appendChild(node);
        return node;
      };
      element('p', ({ demo: '예제 자료', disconnected: '연결 없음', connected: '서버 연결됨' })[mode] ?? '확인 불가', root);
      if (status === 'loading') { element('p', '기록 불러오는 중', root); return root; }
      if (status !== 'ok' || !Array.isArray(data)) {
        const failure = error?.code === 'CONTRACT_MISMATCH' ? '기록 형식 확인 불가(CONTRACT_MISMATCH) · ' : '';
        element('p', '기록을 불러오지 못했습니다: ' + failure + (error?.message ?? '확인 불가'), root); return root;
      }
      if (!data.length) { element('p', '표시할 기록이 없습니다.', root); return root; }
      const rows = [...data].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
      const filters = element('div', null, root);
      const count = element('p', null, root);
      const list = element('div', null, root);
      const detail = element('div', null, root);
      const kindNames = { access: '접속 기록', xdr: 'XDR 경보' };
      const names = {
        access: { allowed: '허용', denied: '거부', unknown: '확인 불가' },
        session: { active: '활성', expired: '만료', revoked: '철회됨', unknown: '확인 불가' },
        device: { compliant: '보안 기준 충족', noncompliant: '보안 기준 미충족', unknown: '확인 불가' }
      };
      const label = (type, value) => Object.hasOwn(names[type], value) ? names[type][value] + '(' + value + ')' : '확인 불가(unknown)';
      const chooser = (name, values, format) => {
        const wrapper = element('label', name + ' ', filters);
        const select = element('select', null, wrapper);
        select.setAttribute('aria-label', name);
        const all = element('option', '전체', select); all.value = 'all';
        for (const value of new Set(values.filter(v => typeof v === 'string' && v && v !== 'all'))) {
          const option = element('option', format(value), select); option.value = value;
        }
        select.addEventListener('change', draw);
        return select;
      };
      const kind = chooser('기록 종류', rows.map(e => e.kind), v => kindNames[v] ?? v);
      const app = chooser('업무 앱', rows.map(e => e.appId), v => v);
      const access = chooser('접속 상태', rows.map(e => e.state?.access), v => label('access', v));
      function show(event) {
        detail.replaceChildren();
        const section = element('section', null, detail);
        section.setAttribute('data-student-event-detail', event.id);
        element('h4', '사건 상세: ' + event.id, section);
        element('p', '업무 앱: ' + (event.appId || '앱 확인 불가'), section);
        element('p', '시각: ' + event.at, section);
        for (const [name, items] of [['근거', event.evidence], ['규칙', event.rules]]) {
          element('h5', name, section);
          if (!items?.length) element('p', '확인된 항목 없음', section);
          for (const item of items ?? []) element('p', item.id + ' — ' + item.text, section);
        }
        for (const [key, title] of [['access', '접속'], ['session', '세션'], ['device', '기기']])
          element('p', title + ': ' + label(key, event.state?.[key]), section);
        for (const action of event.supportedActions ?? []) {
          const button = element('button', action + ' 미지원', section);
          button.type = 'button'; button.disabled = true;
          element('p', '학생 화면에서는 아직 조치 실행을 지원하지 않습니다. 실행되지 않았습니다.', section);
        }
      }
      function draw() {
        list.replaceChildren(); detail.replaceChildren();
        const matching = rows.filter(e => (kind.value === 'all' || e.kind === kind.value)
          && (app.value === 'all' || e.appId === app.value)
          && (access.value === 'all' || e.state?.access === access.value));
        count.textContent = '표시 기록: ' + matching.length + '건 / 받은 기록 ' + rows.length + '건';
        if (!matching.length) element('p', '조건에 맞는 기록이 없습니다.', list);
        for (const event of matching) {
          const row = element('article', null, list);
          row.setAttribute('data-student-event-id', event.id);
          element('p', event.id + ' · ' + event.at + ' · ' + (kindNames[event.kind] ?? event.kind)
            + ' · ' + (event.appId || '앱 확인 불가') + ' · ' + event.summary, row);
          const button = element('button', event.id + ' 상세', row);
          button.type = 'button'; button.addEventListener('click', () => show(event));
        }
      }
      draw();
      return root;
    },
    renderStatus({ devices, sessions, notifications, diagnostics, mode }) {
      const root = document.createElement('section');
      const add = (tag, text) => { const p = document.createElement(tag); p.textContent = text; root.appendChild(p); return p; };
      const retry = '연결 상태를 확인하고 위쪽 다시 불러오기 버튼을 직접 누르세요.';
      const labels = { compliant: '보안 기준 충족', noncompliant: '보안 기준 미충족 · 점검 필요', active: '활성', expired: '만료 · 점검 필요', revoked: '철회됨', unknown: '확인 불가' };
      add('p', ({ demo: '예제 자료', disconnected: '연결 없음', connected: '서버 연결됨' })[mode] ?? '확인 불가');
      for (const [name, resource] of [['기기', devices], ['세션', sessions]]) {
        add('h4', name + ' 현황');
        if (name === '세션') add('p', '지금 검증된 연결 하나만 표시합니다. 지난 세션 목록이 아닙니다.');
        if (resource.status === 'loading') add('p', name + ' 불러오는 중');
        else if (resource.status !== 'ok' || !Array.isArray(resource.data)) {
          const timeout = /TIMEOUT/i.test(resource.error?.code ?? '') ? '시간 초과 · ' : '';
          add('p', name + ' 정보를 불러오지 못했습니다: ' + timeout + (resource.error?.message ?? '확인 불가'));
          add('p', retry);
        } else if (!resource.data.length) add('p', name === '기기' ? '등록된 기기가 없습니다.' : '현재 연결된 세션이 없습니다.');
        else for (const item of resource.data) add('p', (name === '기기' ? (item.label ?? item.id) : item.id) + ' · ' + (Object.hasOwn(labels, item.status) ? labels[item.status] + '(' + item.status + ')' : '확인 불가(unknown)'));
      }
      add('h4', '알림');
      if (!notifications?.length) add('p', '주의할 알림이 없습니다.');
      else for (const note of notifications) {
        add('p', note.resource + ' · ' + note.code + ' · ' + note.message);
        add('p', retry);
      }
      add('h4', '연결 진단');
      if (diagnostics.status === 'loading') add('p', '진단 정보 불러오는 중');
      else if (diagnostics.status !== 'ok' || !diagnostics.data || typeof diagnostics.data !== 'object' || Array.isArray(diagnostics.data)) {
        const timeout = /TIMEOUT/i.test(diagnostics.error?.code ?? '') ? '시간 초과 · ' : '';
        add('p', '진단 정보를 불러오지 못했습니다: ' + timeout + (diagnostics.error?.message ?? '확인 불가'));
        add('p', retry);
      }
      else {
        const d = diagnostics.data;
        const lines = [
          ['requestId', d.requestId], ['component', d.component], ['version', d.version],
          ['checkedAt', d.checkedAt], ['engine.mode', d.engine?.mode], ['engine.code', d.engine?.code]
        ].map(([key,value]) => key + ': ' + (typeof value === 'string' || typeof value === 'number' ? value : '확인 불가'));
        for (const line of lines) add('p', line);
        add('p', '도움 요청에 필요한 위 진단 정보만 복사합니다.');
        const button = add('button', '도움정보 복사'); button.type = 'button';
        const feedback = add('p', '');
        button.addEventListener('click', async () => {
          try { await navigator.clipboard.writeText(lines.join('\n')); feedback.textContent = '도움정보를 복사했습니다.'; }
          catch { feedback.textContent = '복사 실패: 표시된 도움정보를 직접 복사하세요.'; }
        });
      }
      return root;
    },
    renderVulnerabilities({ status, mode, data, error }) {
      const root = document.createElement('section');
      const add = (tag, value, parent = root) => {
        const node = document.createElement(tag);
        if (value != null) node.textContent = String(value);
        parent.appendChild(node);
        return node;
      };
      const field = (title, value) => {
        if (value != null && value !== '') add('p', title + ': ' + value);
      };
      if (status === 'idle') { add('p', '설치 패키지 조회 전(idle)'); return root; }
      if (status === 'loading') { add('p', '설치 패키지 조회 중(loading)'); return root; }
      if (status === 'error') {
        // 제공 화면이 정제한 오류 정보만 읽습니다.
        add('p', '패키지 조회 실패(error): ' + (error?.message ?? '조회 결과 확인 불가'));
        field('오류 코드', error?.code);
        add('p', '이전 조회 결과는 현재 결과가 아닙니다. 제공 화면의 설치 패키지 조회 버튼을 직접 눌러 다시 조회하세요.');
        return root;
      }
      const scanLabels = {
        complete: '모두 조회(complete)',
        partial: '일부 조회 실패(partial)',
        not_checked: '아직 조회 안 함(not_checked) · 승인된 공개 조회 대상이 없습니다.',
        not_configured: '조회 준비 미완료(not_configured) · 조회 대상 프로젝트 설정이 필요합니다.',
        unverifiable: 'lock 파일 확인 불가(unverifiable)'
      };
      if (status !== 'ok' || !data || !Object.hasOwn(scanLabels, data.status) || !Array.isArray(data.packages)) {
        add('p', '패키지 조회 결과 확인 불가. 이전 결과를 현재 결과로 보지 않습니다.');
        return root;
      }
      if (mode === 'demo') add('p', '예제 자료(demo) · 실제 조회 확인 아님');
      add('p', scanLabels[data.status]);
      if (data.lockfileVersion != null || data.lockfileHash != null)
        add('p', '설치 목록 원천: package-lock.json 및 설치된 node_modules 메타데이터 대조 결과');
      field('잠금 파일 버전(lockfileVersion)', data.lockfileVersion);
      field('잠금 파일 해시(lockfileHash)', data.lockfileHash);
      field('조회 시각(checkedAt)', data.checkedAt);
      add('p', 'OSV는 알려진 취약점 데이터베이스입니다. 조회 결과만으로 패키지나 앱 전체의 안전을 보장하지 않습니다.');
      if (!['complete', 'partial'].includes(data.status)) {
        add('p', '패키지 취약점 조회 결과가 확인되지 않았습니다. 미조회는 취약점 없음이 아닙니다.');
        return root;
      }
      if (!data.packages.length) {
        add('p', '표시할 패키지 조회 결과가 없습니다.');
        return root;
      }
      const exactVersion = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/;
      const packageLabels = {
        known_vulnerabilities: '알려진 항목 있음(known_vulnerabilities)',
        none_found: '조회 범위에서 알려진 항목 없음(none_found)',
        unverifiable: '조회 확인 불가(unverifiable)'
      };
      const table = add('table', null);
      const thead = add('thead', null, table);
      const heading = add('tr', null, thead);
      for (const title of ['패키지 이름', '설치 버전', '조회 상태', 'OSV 출처', '조회 시각', '취약점 ID 및 수정 시각']) {
        const th = add('th', title, heading);
        th.setAttribute('scope', 'col');
      }
      const tbody = add('tbody', null, table);
      for (const item of data.packages) {
        const row = add('tr', null, tbody);
        const validVersion = typeof item?.version === 'string' && exactVersion.test(item.version);
        const validName = typeof item?.name === 'string' && item.name.length > 0;
        if (!validName || !validVersion || !Object.hasOwn(packageLabels, item.status) || !Array.isArray(item.vulnerabilities)) {
          add('td', '패키지 설치 버전 또는 조회 정보 확인 불가', row).setAttribute('colspan', '6');
          continue;
        }
        row.setAttribute('data-student-package-name', item.name);
        row.setAttribute('data-student-package-version', item.version);
        add('td', item.name, row);
        add('td', item.version, row);
        add('td', item.status === 'unverifiable' && item.vulnerabilities.length > 0
          ? '일부 확인·전체 조회 확인 불가(unverifiable)' : packageLabels[item.status], row);
        add('td', item.source ?? '확인 불가', row);
        add('td', item.checkedAt ?? '확인 불가', row);
        const findings = add('td', null, row);
        for (const finding of item.vulnerabilities) {
          add('p', finding.id + ' · 수정 시각(modified): ' + finding.modified, findings);
        }
        if (!item.vulnerabilities.length) {
          add('p', item.status === 'none_found' ? '조회 범위에서 알려진 항목 없음' : '확인된 취약점 ID가 없음 · 전체 결과 확인 불가', findings);
        }
      }
      return root;
    },
    renderAiConnection({ status, mode, data, error, checkedAt, explanationAccepted }) {
      const root = document.createElement('section');
      const add = value => { const p = document.createElement('p'); p.textContent = value; root.appendChild(p); };
      if (status === 'idle') add('AI 연결 점검 전');
      else if (status === 'loading') add('AI 연결 점검 중');
      else if (status === 'ok' && data?.transportChecked === true && ['test', 'verified'].includes(data.audienceAuthorization)) {
        add(data.audienceAuthorization === 'test' ? '시험 연결 점검(test) · 실제 앱 권한 확인 아님' : '앱 권한 확인 후 점검(verified)');
        if (mode === 'demo') add('예제 응답(demo) · 실제 연결 확인 아님');
        add('모델 수: ' + data.modelCount);
        add('점검 시각: ' + (checkedAt ?? '확인 불가'));
        add('모델 목록 응답만 점검했습니다. 이 점검에서 사건 설명은 아직 실행하지 않았습니다.');
      } else if (status === 'error') {
        // 제공 화면이 검증한 안전한 code와 message만 사용합니다.
        const code = error?.code ?? 'AI_REQUEST_UNVERIFIED';
        add('AI 연결 점검 실패 또는 확인 불가: ' + code + ' · ' + (error?.message ?? '확인 불가'));
        const advice = {
          ON_AI_PROVISIONING_PENDING: '앱 권한 준비 중입니다. 학생의 잘못이 아닙니다. 담당자에게 계정 연결과 앱 권한 발급을 확인하세요.',
          ON_AI_AUTHORIZATION_CHANGED: '앱 권한이 변경되었습니다. 담당자에게 현재 앱 권한을 확인하세요.',
          SUBJECT_SCOPE_UNVERIFIED: '계정 연결 또는 이용 권한을 확인할 수 없습니다. 담당자에게 확인하세요.',
          WB_CLCO_AUTH_REQUIRED: '인증 실패: 계정 연결을 다시 확인하고 담당자에게 앱 인증 상태를 확인하세요.',
          WB_CLCO_ACCESS_BLOCKED: '접근 제한: 계정 연결과 앱 이용 권한을 담당자에게 확인하세요.',
          WB_CLCO_COHORT_BUDGET_EXHAUSTED: '반의 AI 사용량이 소진되었습니다. 담당자에게 확인하세요.',
          WB_CLCO_LIMIT_REACHED: 'AI 이용 한도에 도달했습니다. 담당자에게 확인하세요.',
          WB_CLCO_SESSION_CLOSED: '현재 AI 이용 시간이 아닙니다. 이용 가능 시간을 확인하세요.',
          WB_CLCO_RATE_LIMITED: '요청 제한: 잠시 뒤 직접 다시 점검하세요.',
          WB_CLCO_TIMEOUT: '응답 시간 초과: 잠시 뒤 직접 다시 점검하세요.',
          REQUEST_TIMEOUT: '응답 시간 초과: 잠시 뒤 직접 다시 점검하세요.',
          ENGINE_TIMEOUT: '응답 시간 초과: 잠시 뒤 직접 다시 점검하세요.',
          TIMEOUT: '응답 시간 초과: 잠시 뒤 직접 다시 점검하세요.',
          WB_CLCO_CANCELLED: '취소됨. 이전 응답은 현재 결과가 아닙니다.',
          CANCELLED: '취소됨. 이전 응답은 현재 결과가 아닙니다.',
          REQUEST_CANCELLED: '취소됨. 이전 응답은 현재 결과가 아닙니다.',
          MODEL_NOT_CONFIGURED: '사용 가능한 모델 설정을 담당자에게 확인하세요.',
          ON_AI_MODEL_LIST_EMPTY: '쓸 수 있는 모델이 없습니다. 담당자에게 모델 허용 설정을 확인하세요.',
          AI_REQUEST_UNVERIFIED: '연결 또는 응답을 확인할 수 없습니다. 네트워크 상태를 확인하고 잠시 뒤 직접 다시 점검하세요.'
        };
        add(Object.hasOwn(advice, code) ? advice[code] : '연결·권한 상태를 확인하고 필요하면 잠시 뒤 직접 다시 점검하세요.');
      } else add('AI 연결 결과 확인 불가');
      add('다시 점검하려면 위쪽 현재 API 연결 점검 버튼을 직접 누르세요.');
      return root;
    },
    renderExplanation({ event, explanation, checkedAt }) {
      const root = document.createElement('section');
      const add = (tag, value) => { const p = document.createElement(tag); p.textContent = value; root.appendChild(p); };
      const fail = message => {
        add('p', 'AI 설명 실패: ' + message);
        add('p', '이 설명은 사용할 수 없습니다. 기록은 그대로 유지됩니다. 설명 실패 자체는 과제 실패를 뜻하지 않습니다.');
        return root;
      };
      if (explanation?.status === 'error') {
        // 제공 화면에서 정제된 오류 정보만 표시합니다.
        return fail((explanation.error?.code ?? 'AI_REQUEST_UNVERIFIED') + ' · ' + (explanation.error?.message ?? '확인 불가'));
      }
      if (!event) { add('p', '보안 기록에서 기록을 먼저 선택하세요.'); return root; }
      if (explanation?.status === 'loading') { add('p', 'AI 설명 요청 중'); return root; }
      if (explanation?.status !== 'ok') { add('p', '아직 사건 설명을 요청하지 않았습니다.'); return root; }

      const d = explanation.data;
      const validRows = rows => Array.isArray(rows) && rows.length > 0
        && rows.every(row => row && typeof row.id === 'string' && row.id.trim() && typeof row.text === 'string' && row.text.trim())
        && new Set(rows.map(row => row.id)).size === rows.length;
      if (!validRows(event.evidence) || !validRows(event.rules)) return fail('사건 근거 또는 규칙 부족·확인 불가');
      if (!d || typeof d.summary !== 'string' || !d.summary.trim()) return fail('AI 설명 자료 확인 불가');
      if (d.executed === true) return fail('AI가 이미 실행했다고 답한 설명은 사용할 수 없습니다.');
      if (d.executed !== false || d.requiresHumanConfirmation !== true) return fail('조치 미실행 또는 사람 확인 조건을 확인할 수 없습니다.');
      const evidence = new Map(event.evidence.map(row => [row.id, row.text]));
      const validRefs = ids => Array.isArray(ids) && ids.length > 0
        && new Set(ids).size === ids.length && ids.every(id => evidence.has(id));
      if (typeof event.id !== 'string' || !event.id || (d.eventId != null && d.eventId !== event.id)
          || !validRefs(d.evidenceIds) || d.evidenceIds.length !== evidence.size)
        return fail('선택한 사건과 근거 ID가 맞지 않거나 일부 근거가 빠졌습니다.');
      if (!Array.isArray(event.supportedActions) || !Array.isArray(d.proposals)
          || d.proposals.some(p => !p || !event.supportedActions.includes(p.action)
            || !validRefs(p.evidenceIds) || typeof p.reason !== 'string' || !p.reason.trim()))
        return fail('제안의 지원 조치 또는 근거 ID가 맞지 않거나 이유를 확인할 수 없습니다.');

      // 모든 검증을 통과한 현재 설명에만 성공 표식을 붙입니다.
      root.setAttribute('data-student-explanation-event', event.id);
      add('h4', 'AI 설명(참고용) · 사건 ID: ' + event.id);
      if (explanation.mode === 'demo') add('p', '예제 설명(demo) · 실제 AI 응답 확인 아님');
      add('p', d.summary);
      if (checkedAt) add('p', '설명 시각: ' + checkedAt);
      add('h5', '인용 근거');
      for (const id of d.evidenceIds) add('p', id + ' — ' + evidence.get(id));
      add('h5', '규칙');
      for (const rule of event.rules) add('p', rule.id + ' — ' + rule.text);
      add('h5', '확인 불가 상태');
      const unknown = [['접속', 'access'], ['세션', 'session'], ['기기', 'device']]
        .filter(([, key]) => event.state?.[key] === 'unknown' || event.state?.[key] == null);
      if (!unknown.length) add('p', '없음');
      else for (const [title, key] of unknown) {
        add('p', title + (event.state?.[key] === 'unknown' ? ': 확인 불가(unknown)' : ': 상태 정보 확인 불가'));
      }
      add('h5', '조치 제안');
      if (!d.proposals.length) add('p', event.supportedActions.length
        ? 'AI가 제안한 조치가 없습니다.'
        : '연동 시스템이 지원하는 조치가 없어 제안이 없습니다(정상).');
      else for (const proposal of d.proposals) {
        add('p', proposal.action + ' · 이유: ' + proposal.reason + ' · 근거 ID: ' + proposal.evidenceIds.join(', '));
        add('p', '사람 확인이 필요하며 아직 실행되지 않았습니다.');
      }
      add('p', 'AI 설명과 제안은 참고 정보이며 보안 조치는 실행되지 않았습니다.');
      return root;
    },
    renderAction({ status, event, actionId, target, receipt, observation, message, confirmationExpiresAt, error }) {
      const root = document.createElement('section');
      const add = value => { const p = document.createElement('p'); p.textContent = value; root.appendChild(p); };
      const present = value => (typeof value === 'string' && value.length > 0) || typeof value === 'number';
      const field = (label, value) => { if (present(value)) add(label + ': ' + value); };
      const unknown = '결과 불명(unknown) · 성공 또는 효과 없음으로 판단하지 마세요. 제공 화면에서 원천 결과만 재조회하세요.';
      // 현재 사건·조치와 다른 접수 정보는 현재 결과로 표시하지 않습니다.
      const mismatch = receipt && ((receipt.eventId != null && receipt.eventId !== event?.id)
        || (receipt.actionId != null && receipt.actionId !== actionId));
      const observed = status === 'succeeded' && !mismatch && observation?.effectApplied === true
        && present(observation.observedAt) && present(receipt?.receiptId);
      const currentStatus = mismatch || (status === 'succeeded' && !observed) ? 'unknown' : status;
      const cancelled = status === 'idle' && typeof message === 'string' && message.includes('취소');
      switch (currentStatus) {
        case 'idle':
          add(cancelled ? '조치 화면 취소(idle) · 현재 새 조치는 아직 미실행' : '조치 제안은 아직 미실행(idle)');
          if (!event || !event.supportedActions?.length)
            add('연동 시스템에서 지원하는 조치가 없으면 조치 준비 버튼이 나오지 않는 것이 정상입니다.');
          if (cancelled) add('조치 화면 취소는 이미 전달된 조치의 효과를 되돌리지 않습니다.');
          break;
        case 'loading':
          add(receipt?.requestId ? '원천 결과 조회 중(loading) · 현재 결과 미확인' : '조치 준비 중(loading) · 미실행');
          break;
        case 'prepared':
          add('준비됨·미실행(prepared) · 실제 대상과 조치를 사람이 확인해야 합니다.');
          add('제공 화면에서 확인 기한과 대상을 확인하고, 사람이 집행 여부를 결정하세요.');
          break;
        case 'executing':
          add('서버에 전달 중(executing) · 결과가 아직 확인되지 않았습니다.');
          break;
        case 'pending':
          add('서버 접수·처리 중(pending) · 접수 응답(ACK)은 실제 효과 확인이 아닙니다. 결과는 아직 확인되지 않았습니다.');
          break;
        case 'succeeded':
          add('효과 확인(succeeded)');
          field('관측 시각', observation.observedAt);
          add('effectApplied: true');
          break;
        case 'denied':
          add('연동 시스템 거절(denied)');
          break;
        case 'failed':
          add('연동 시스템 실패(failed)');
          break;
        case 'unknown':
          add(unknown);
          if (mismatch) add('현재 사건 또는 조치의 접수 정보가 일치하지 않습니다.');
          else if (status === 'succeeded') add('원래 상태값 succeeded의 실제 효과·관측 정보를 확인할 수 없습니다.');
          break;
        case 'expired':
          add('확인 기한 지남(expired) · 이번 준비로는 집행할 수 없습니다. 제공 화면에서 다시 준비하세요.');
          break;
        case 'error':
          add('요청 처리 안 됨(error)');
          break;
        default:
          add(unknown);
      }
      // 제공 코드가 정제한 오류와 현재 상태에 해당하는 안내만 표시합니다.
      if (['denied', 'failed'].includes(currentStatus) && message) field('상태 안내', message);
      else if (!mismatch && status === currentStatus && ['unknown', 'error', 'expired'].includes(currentStatus) && !error && message
          && !/조치 준비 중|원천 결과 조회 중|사람 확인 후 원천에 전달 중/.test(message)) field('상태 안내', message);
      if (error && ['denied', 'failed', 'unknown', 'error', 'expired'].includes(currentStatus)) {
        field('오류 코드', error.code);
        field('오류 메시지', error.message);
      }
      if (present(event?.id)) {
        root.setAttribute('data-student-action-event', event.id);
        field('사건 ID', event.id);
        const ids = (event.evidence ?? []).filter(row => present(row?.id)).map(row => row.id);
        if (ids.length) add('근거 ID: ' + ids.join(', '));
      }
      field('조치 ID(actionId)', actionId);
      if (!mismatch) {
        field('실제 대상 ID(target.id)', target?.id);
        field('대상 세대(generation)', target?.generation);
        if (present(receipt?.requestId)) root.setAttribute('data-student-action-request', receipt.requestId);
        field('요청 ID(requestId)', receipt?.requestId);
        field('접수 ID(receiptId)', receipt?.receiptId);
        field('결과 버전(version)', receipt?.version);
        if (receipt?.replayed === true) add('기존 요청 결과(replayed: true) · 새로운 집행 요청이 아닙니다.');
        if (receipt?.superseded === true) add('이전 조회는 최신 결과를 대신하지 않습니다(superseded).');
        field('사람 확인 기한(confirmationExpiresAt)', confirmationExpiresAt);
      }
      return root;
    },
  };
}
