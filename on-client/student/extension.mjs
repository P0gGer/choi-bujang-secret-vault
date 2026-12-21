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
    renderEvents() { return '학생 구현 대기: 본인 접속·XDR 기록을 연결하세요.'; },
    renderStatus() { return '학생 구현 대기: 기기·세션·알림과 연결 점검 상태를 구분하세요.'; },
    renderVulnerabilities() { return '학생 구현 대기: 정확한 설치 버전·OSV 출처·조회 시각·부분 결과·조회 실패를 구분하세요.'; },
    renderAiConnection() { return '학생 구현 대기: 모델 응답 점검과 실제 사건 설명을 구분하고 AI 오류·취소·수동 복구를 안내하세요.'; },
    renderExplanation() { return '학생 구현 대기: 선택한 사건의 근거·규칙·현재 상태와 AI 설명을 연결하세요. 제안은 자동 실행하지 않습니다.'; },
    renderAction() { return '학생 구현 대기: 현재 사건·조치·실제 대상·사람 확인·ACK와 원천 효과·unknown을 구분하세요.'; },
  };
}
