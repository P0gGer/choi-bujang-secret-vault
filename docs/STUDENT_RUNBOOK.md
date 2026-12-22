# 복어 — 학생용 README 및 실행 설명서 (방어전 21단계)

- 작성 기준: 2026-12-22, 13~20단계 학생 코드와 현재 제공 실행 도구
- 대상: Windows에서 케셰브(ZTNA & XDR 보안 Agent)를 실행할 학습자
- 목적: 본인의 계정·기기·세션, 업무 앱 접근 판정, 보안 기록, AI 사건 설명, 조치 상태, 설치 패키지의 알려진 취약점 조회 결과를 근거와 함께 확인한다.
- 이 문서는 학생 작성 문서이다. 기존 README, 제공 서버, 정책·인증 설정, 실행 도구는 변경하지 않는다.

## 1. 지원 환경과 확인한 버전

| 항목 | 제공 기준 / 실제 확인 |
|---|---|
| OS | Windows 11 Pro 64비트 (빌드 26200)에서 확인 |
| PowerShell | Windows PowerShell 5.1.26100.10248 |
| Node.js | 수업 기준 24.19.0, 제공 실행 도구 허용 범위 22~24; 실제 확인 v24.23.0 |
| npm | 실제 npm.cmd 11.21.3. npm.ps1은 실행 정책에 의해 차단되어 npm.cmd 사용 |
| Git | 실제 2.56.1.windows.2 |
| 브라우저 | Chrome에서 학생 화면 확인 (정확한 버전 미확인) |
| 로컬 앱 | on-client/package.json의 alekov-client-starter 0.2.21 |

Git은 원문·버전 관리용이며 Node.js로 로컬 앱 서버를 실행한다. 이 앱은 on-client/package.json에 별도 npm 의존성이 선언되어 있지 않으므로 앱 실행만을 위해 루트에서 npm install/npm ci를 할 필요가 없다. 루트 package.json은 앞 단계 프로젝트이며, 루트 package-lock.json과 현재 앱의 실행 위치를 혼동하지 않는다. 루트 lockfileVersion은 3이고 확인 당시 루트 node_modules는 설치되지 않은 상태였다. 이번에는 루트 패키지를 추가·삭제·변경하지 않았다.

다른 OS, 다른 PowerShell/Node 버전, 외부 PC에서의 접속, 운영 배포는 미확인이다. 지원 기준 외 환경에서 동작한다고 단정하지 않는다.

## 2. 작업 위치와 파일 구성

저장소: https://github.com/P0gGer/choi-bujang-secret-vault

학생 PC에서 확인한 Git 최상위 폴더: `C:\Users\Administrator\Documents\ALEPH\choi-bujang-secret-vault`
다른 PC에서는 본인이 복제한 실제 폴더로 바꾼다. 실제 앱 실행 위치는 그 안의 `on-client`이다.

~~~text
choi-bujang-secret-vault/              Git 최상위 (커밋과 원문 준비 위치)
  README.md                           제공 문서
  package.json / package-lock.json     앞 단계 프로젝트의 패키지 정의와 lock 파일
  docs/
    STUDENT_RUNBOOK.md                 이 학생 실행 설명서
  on-client/
    README.md                         제공 앱 설명
    package.json                      앱 실행·검사 스크립트
    .env.example                      제공 설정 견본 (실제 비밀값 아님)
    docs/
      STUDENT_LAUNCH_GUIDE.md           제공 실행 안내
      IMPLEMENTATION_CONTRACT.md       학생 함수 입력 계약
      CONNECTION_TROUBLESHOOT.md       연결 장애 안내
      AI_SETUP_GUIDE.md                AI 연결 안내
      SDP_HOST_CONNECTION.md           기존 접근 제어 시스템 연결 안내
    tools/
      start-alekov.ps1                 Windows 실행 도구
      prepare-native-host.ps1          제공 계정 연결 준비 도구
    public/
      index.html                       제공 화면
      app.js                           API 호출·상태 갱신·학생 함수 호출
      ai-connect.mjs                   제공 AI 연결 UI
      vulnerabilities-view.mjs        제공 패키지 조회 UI
      style.css                        제공 공통 스타일
    student/
      extension.mjs                    학생 작성 표시 함수 (13~20단계)
      engine-adapter.mjs                제공 연동 계약
    src/
      server.mjs                       로컬 HTTP 앱 서버
      engine.mjs                       보안 시스템 연동 계층
      engine/                          SDP 호스트·학생 어댑터 실행 경계
      connection/                      계정 연결·승인 처리
      ai/                              AI 연결·권한·설명 및 응답 검증
      actions/                         조치 준비·처리·원천 결과 관리
      vulnerabilities/                 설치 버전 검증 및 OSV 조회
~~~

제공 상세 안내는 [학생 실행 안내](../on-client/docs/STUDENT_LAUNCH_GUIDE.md), [입력 계약](../on-client/docs/IMPLEMENTATION_CONTRACT.md), [연결 장애 안내](../on-client/docs/CONNECTION_TROUBLESHOOT.md), [AI 연결 안내](../on-client/docs/AI_SETUP_GUIDE.md)를 참조한다. 실제 설정이나 인증 자료는 문서·화면 캡처·커밋에 포함하지 않는다.

## 3. Windows PowerShell 실행 절차

### 3.1 새 PowerShell 창에서 작업 위치와 버전 확인

~~~powershell
Set-Location "C:\Users\Administrator\Documents\ALEPH\choi-bujang-secret-vault"
git rev-parse --show-toplevel
git status --short
Set-Location .\on-client
node --version
npm.cmd --version
git --version
$PSVersionTable.PSVersion
npm.cmd run check
~~~

첫 명령의 경로는 본인의 저장소 경로로 바꾼다. Git 최상위와 기존 수정 파일을 확인하고, 기존 작업을 지우거나 덮어쓰지 않는다. `npm.cmd run check`는 `node --check student/extension.mjs`를 실행한다. 문법 확인이며 실제 연동이나 과제 통과를 보장하지 않는다. 2026-12-22 학생 파일 문법 검사를 실제 실행해 오류 없이 완료했다.

### 3.2 로컬 앱 시작 (정상 연결을 시도하는 모드)

실행 위치: `on-client`. 먼저 포트가 이미 사용 중인지 확인한다.

~~~powershell
Get-NetTCPConnection -LocalPort 5190 -State Listen -ErrorAction SilentlyContinue
~~~

기존 앱이 해당 포트에서 실행 중이라면 새 프로세스를 시작하지 말고 기존 화면을 이용한다. 다른 프로그램이 사용하는 포트를 임의로 종료하지 않는다. 새로 실행하는 경우 아래 명령을 사용한다.

~~~powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\tools\start-alekov.ps1 -Port 5190 -Background
~~~

제공 실행 도구의 기본 포트는 5189이며, 현재 학생 환경에서 실제 사용한 포트는 5190이다. 위 명령의 실행 정책 옵션은 해당 PowerShell 프로세스에 적용되며, 시스템 보안 정책을 변경하는 명령이 아니다. 기존 제공 도구의 계정 연결 준비 절차를 따른다.

브라우저 주소: `http://127.0.0.1:5190/` (검색 추적용 쿼리 문자열을 붙이지 않는다).
정상 시작 신호: 실행 도구가 케셰브가 켜졌다는 문구와 브라우저 주소, 백그라운드 프로세스 번호를 출력한다. 서버 응답은 로컬 앱 시작의 확인일 뿐 AI 이용 권한, 실제 SDP·XDR 연결, 사건 설명 또는 보안 조치 효과 확인과 다르다.

정상 모드는 운영자가 제공한 등록 정보, 연동 시스템 및 계정 권한이 있어야 실제 자료를 조회한다. 계정 연결과 AI 앱 승인은 별개이다. AI 연결이 확인되어도 보안 원천 연결은 실패할 수 있다. `-SdpHostConfig`는 운영자가 실제 연결 설정을 제공한 경우에만 공식 안내에 따라 사용하며 임의 값을 채우지 않는다.

### 3.3 기존 작업을 보존한 별도 예제 실행

실제 연동이 준비되지 않은 경우, 데이터 형태와 로컬 화면 실행만 확인할 수 있는 demo 모드를 이용한다. 예제와 실제 연결을 구분한다. 5190의 기존 서버는 유지하고 새 PowerShell 창에서 5191이 비어 있는지 확인한다.

~~~powershell
Set-Location "C:\Users\Administrator\Documents\ALEPH\choi-bujang-secret-vault\on-client"
Get-NetTCPConnection -LocalPort 5191 -State Listen -ErrorAction SilentlyContinue
powershell -NoProfile -ExecutionPolicy Bypass -File .\tools\start-alekov.ps1 -Port 5191 -Demo -Background
~~~

브라우저 주소: `http://127.0.0.1:5191/`. 예제 데이터(demo)·실제 연결 아님이라는 표시가 있어야 한다. 이 절차를 2026-12-22 별도 포트에서 실제 실행했다. `/`, `/student/extension.mjs`, `/api/diagnostics` 모두 HTTP 200, 진단 engine.mode는 demo, engine.code는 DEMO_ONLY였다. 이 HTTP 확인은 브라우저에서 모든 버튼을 다시 시험한 결과가 아니다. 검증 뒤 예제 서버 프로세스만 종료하여 5191이 닫혔고 기존 5190 서버가 유지됨을 확인했다.

### 3.4 종료 및 재실행

- 백그라운드 실행: 시작 당시 출력된 프로세스 번호를 Windows 작업 관리자에서 확인하고, 그 서버에 해당하는 node 프로세스만 종료한다. 다른 Node.js 프로세스 또는 기존 5190 서버를 함께 종료하지 않는다.
- 전경 실행: 제공 실행 명령에서 -Background를 빼면 전경 실행이며 서버를 시작한 PowerShell에서 Ctrl+C로 종료한다. 21단계에서는 백그라운드 경로를 실제 검증했고 전경 종료는 제공 절차로만 확인했다.
- 종료 후 해당 포트의 Listen 상태가 없어졌는지 확인하고 같은 실행 위치에서 같은 모드의 명령을 다시 실행한다. 브라우저에서 해당 포트 주소를 연다. 오래된 결과를 현재 결과로 보지 말고 「다시 불러오기」로 갱신한다.
- npm 스크립트 정의: `npm.cmd start`는 `node src/server.mjs`, `npm.cmd run demo`는 `node src/server.mjs --demo`이다. 계정 연결 준비가 필요한 정상 Windows 실행은 위 제공 PowerShell 도구를 사용한다. npm 직접 실행 경로는 21단계에 별도로 실행하지 않았다.

## 4. 시스템 구성도 및 데이터 흐름

~~~mermaid
flowchart TD
    U["사용자 / 로컬 브라우저 :5190"]
    P["제공 public/index.html · app.js"]
    S["학생 student/extension.mjs<br/>입력 상태를 DOM으로 표시"]
    L["로컬 src/server.mjs"]
    E["src/engine.mjs · engine/ · student/engine-adapter.mjs"]
    SDP["접근 제어(SDP / ZTNA) 및 저장된 XDR 기록"]
    C["src/connection/ · src/ai/ 연결 및 권한"]
    G["ALEPH 계정 승인 / 수업용 AI 게이트웨이"]
    A["src/actions/ 조치 준비·사람 확인·원천 결과"]
    V["src/vulnerabilities/ 프로젝트·설치 버전 검증"]
    O["OSV 공개 취약점 DB"]
    U --> P
    P -->|"로컬 API 요청"| L
    L -->|"검증된 응답 / 상태"| P
    P -->|"현재 상태 객체"| S
    S -->|"표시용 DOM"| P
    L --> E
    E --> SDP
    L --> C
    C --> G
    L --> A
    A --> SDP
    L --> V
    V -->|"승인된 공개 패키지의 정확한 버전"| O
~~~

그림의 연결선은 제공 코드가 정의한 책임과 흐름을 나타내며, 현재 모든 외부 연결이 실제 동작한다는 뜻은 아니다.

| 흐름 | 실제 모듈 및 데이터 |
|---|---|
| 사용자 → 브라우저 → 로컬 서버 | public/app.js의 제공 요청 및 상태 처리 → src/server.mjs. 예: GET /api/me, /api/apps, /api/events, /api/devices, /api/sessions, /api/diagnostics. 접근 요청 POST /api/access의 판정은 서버 측 연동에서 반환한다. |
| 로컬 서버 → 접근 제어·XDR | src/engine.mjs, src/engine/ 및 student/engine-adapter.mjs의 제공 연동 경계. 본인 등록 자료와 서버에 저장된 보안 기록만 전달한다. demo는 예제, disconnected는 연결 확인 불가이다. |
| 제공 UI → 학생 함수 | public/app.js가 상태와 검증된 자료를 createStudentView를 통해 student/extension.mjs에 전달한다. 학생 함수는 createElement/textContent 및 필요한 필터·상세·복사 UI를 사용한다. 인증 정보와 서버 판정은 학생 함수가 만들지 않는다. |
| 계정·앱 승인 → AI 게이트웨이 | src/connection/ 및 src/ai/가 계정 연결과 AI 앱 권한을 별도로 처리한다. /api/ai/connect/start, finish, status, cancel은 제공 경로이다. POST /api/ai/check는 모델 응답 점검이고, POST /api/ai/explain은 선택한 기록 ID에 대한 설명 요청이다. 실제 근거와 규칙은 서버 검증을 거친다. 브라우저에서 직접 AI 회사 열쇠를 입력하거나 요청하지 않는다. |
| 조치 → 보안 원천 | 제공 src/actions/가 준비, 사람 확인, 요청 전달, 결과 재조회 경로를 담당한다. 학생은 받은 상태만 표시한다. ACK는 실제 효과가 아니며 succeeded와 effectApplied=true의 관측을 구분한다. 현재 실제 학생 계정의 처리 경로는 미연결(UNV). |
| 패키지 → OSV | src/vulnerabilities/project-scan.mjs와 osv.mjs가 담당한다. 제공 서버의 /api/vulnerabilities를 통해 결과를 받는다. 지정 프로젝트의 package-lock.json과 설치된 node_modules 메타데이터를 대조한 후 담당자가 허용한 공개 이름·정확 버전만 https://api.osv.dev/v1/querybatch에 조회하는 구조이다. 미조회·실패·일부 실패는 취약점 없음이 아니다. |

AI 설명은 참고용 해석이며 접근 허용은 실제 접속 성공을 보장하지 않는다. challenge는 앱이 추가 인증을 대신 진행한다는 의미가 아니다. 보안 기록은 본인의 최근 40건까지이며 전 직원 전체 로그나 실시간 전체 탐지가 아니다. 세션은 현재 검증된 연결 한 개에 대한 정보이다. 제공 코드가 새 응답, 취소, 늦은 응답의 세대 관리를 담당하며 학생 함수는 현재 입력의 표시를 새로 만든다.

## 5. 제공 코드와 학생 작성 범위

| 단계 / 구현 함수 (on-client/student/extension.mjs) | 입력 및 학생 표시 책임 |
|---|---|
| 13 renderIdentity | me, devices, sessions: 현재 사용자·기기·세션, 원래 상태와 한국어 설명. |
| 14 renderDecision | status, mode, data, error, appId: idle/loading/ok/error, allow/deny/challenge/unknown, 사유·시각. 요청 실패는 거부 판정과 구분. |
| 15 renderEvents | status, mode, data, error: 원본을 변경하지 않고 at 최신순 정렬, 종류·앱·접속 상태 필터, 사건 상세 근거·규칙·세 상태, data-student-event-id 및 data-student-event-detail. |
| 16 renderStatus 및 renderEvents 상세 | devices, sessions, notifications, diagnostics, mode: 조회 중·빈 목록·실패·알림 구분, 사용자 수동 재시도. 도움정보 복사는 requestId, component, version, checkedAt, engine.mode, engine.code만 사용자 클릭 시 복사. 미지원 조치는 상세의 비활성 안내만 표시. |
| 17 renderAiConnection | status, mode, data, error, checkedAt, explanationAccepted: 점검 전·중·실패, test/verified, 모델 수·점검 시각, 안전한 오류 안내. 사건 설명 실행과 구분. |
| 17~18 renderExplanation | event, explanation, checkedAt: 현재 사건의 근거 ID 대조, 규칙 및 unknown 상태, 참고용 요약, 미실행 제안. 성공한 설명만 data-student-explanation-event. 오류·근거 불일치는 성공 표시하지 않음. |
| 19 renderAction | status, event, actionId, target, receipt, observation, message, confirmationExpiresAt, error: 준비/전송/접수/효과 확인/결과 불명 및 현재 사건·대상·요청 식별자 표시. 실제 요청 생성·집행 버튼 없음. |
| 20 renderVulnerabilities | status, mode, data, error: 전체 complete/partial/not_checked/not_configured/unverifiable, 패키지 exact version·상태·출처·시각, 취약점 ID·수정 시각, data-student-package-name 및 data-student-package-version. 일부 실패에도 받은 ID 보존. |

공통 화면·API 호출·접근 정책·인증·AI 호출·응답 검증·조치 집행 경계·OSV 조회는 제공 코드의 책임이다. 학생 코드는 서버를 직접 변경하거나 임의의 추가 POST·자동 재시도·인증 티켓 저장을 하지 않는다. 21단계는 이 문서만 추가하며 UI와 기존 함수는 그대로 둔다.

## 6. 실제 화면 확인 및 검사 이력

| 단계 | 실제 화면 또는 실행에서 확인한 내용 | 미확인 / 제한 |
|---|---|---|
| 13 | 2026-12-21 demo에서 사용자·기기·세션 표시. 내 PC 상태 조회는 당시 확인 불가. | 실제 연동 사용자·기기·세션 전체 상태 |
| 14 | demo 학습 자료실 allow, 개발 저장소 deny, 확인할 업무 앱 challenge와 사유·시각 표시. | 실제 계정 정책, unknown/error 및 키보드 조작 실화면 |
| 15 | demo event-01 목록·필터 선택·상세, 근거·규칙, denied/active/unknown 표시. | 실제 원천 다건·빈 목록·새로고침 상세 초기화 실화면 |
| 16 | 진단 제공 결과의 demo 모드와 DEMO_ONLY, 도움정보 제공 JSON을 사용자가 확인. 모의 입력 검사 13/13. | 학생 버튼의 실제 클립보드 내용 및 미지원 조치 실화면 |
| 17 | 2026-12-22 실제 계정 연결 및 앱 승인, verified 모델 응답 1개(2026-12-22T05:02:58.584Z). 학생 칸에 점검만 했고 설명은 실행하지 않았다고 표시. 모의 입력 33/33. | 실제 사건 설명 호출, 실제 취소·계정 전환 경쟁 응답 |
| 18 | 실제 화면에서 보안 원천 연결 없음 및 기록 선택 안내. 모의 입력 29/29. | 실제 사건 설명·서로 다른 기록의 근거 대조, 유료 호출 미실행 |
| 19 | 실제 화면의 idle 미실행 및 제공 조치 버튼 비활성. 모의 입력 26/26. | 실제 집행·원천 효과 관측·중복 방지의 실환경 확인 UNV. 실제 조치 미실행 |
| 20 | 2026-12-22 제공 PROJECT_NOT_CONFIGURED 및 학생 not_configured, 동일 조회 시각(2026-12-22T06:03:48.666Z). 모의 입력 25/25. | 실제 설치 버전·OSV ID 대조 및 실환경 취소/재조회 |
| 21 | on-client 문법 검사 성공, 분리된 demo 5191에서 화면·학생 모듈·진단 HTTP 200, 테스트 종료와 기존 5190 유지 확인. 2026-12-22 학생이 새 Windows PowerShell 창에서 문서 경로·npm.cmd run check·5191 demo 시작을 직접 실행하고 Chrome 보호 현황 화면의 예제 사용자·기기·세션 및 학생 상태 표시를 확인함(제공한 화면 캡처 기준). | 학생 직접 확인 시 업무 앱·보안 기록 탭 및 예제 서버 종료 여부는 미확인. 다른 학습자·다른 PC의 재현과 신규 실제 연동도 미확인. |

위 모의 입력 검사는 학생 함수에 시험 자료를 전달한 이전 단계의 검사이며 실서비스·공식 과제 판정은 아니다. 17단계 연결 성공은 계정 및 모델 목록 점검에 한정된다. 다른 단계의 화면 검사와 공식 채점 결과도 구분한다. 연결되지 않은 실제 보안 원천·실제 조치·OSV 프로젝트 설정은 임의로 대체하지 않았다.

## 7. 장애 확인 및 복구 순서

오류가 발생하면 위쪽 제공 결과와 아래 학생 표시가 같은 현재 상태를 나타내는지 먼저 읽는다. 제공된 안전한 오류 코드·메시지를 확인하고, 비밀값이 없는 도움정보만 담당자에게 전달한다.

| 상황 | 확인 및 수동 복구 |
|---|---|
| ERR_CONNECTION_REFUSED | PowerShell에서 해당 포트의 Listen 여부와 실행 도구의 종료 여부를 확인한다. 중단되었다면 실제 on-client 경로에서 동일 모드로 재실행한다. 다른 프로세스를 강제 종료하지 않는다. |
| QUERY_REJECTED | 127.0.0.1 주소 뒤에 추가된 utm_source 등 지원하지 않는 쿼리를 제거하고 정확한 루트 주소를 연다. |
| npm.ps1 실행 제한 | npm.cmd를 사용하고, Windows 전체 보안 정책을 낮추지 않는다. Node.js 버전과 실제 실행 폴더를 확인한다. |
| NATIVE_HOST_DISABLED | demo와 정상 모드를 구분한다. 제공 정상 실행 도구의 준비 안내를 확인한다. 계정 연결에 demo를 사용하지 않는다. |
| NATIVE_LOGIN_SERVER_UNKNOWN | 보호 현황의 「현재 로그인 확인」을 직접 눌러 승인 상태를 재확인한다. 계속 실패하면 계정 연결 도움정보를 보고 담당자에게 문의한다. 12월 21일 실제 발생했으며 22일 재시도 뒤 계정 연결을 확인했다. |
| ENGINE_NOT_CONNECTED / 연결 없음 | 「다시 불러오기」로 현재 상태를 확인한다. 기존 서버·에이전트 연결 어댑터 및 운영 측 등록이 준비되어야 한다. AI 모델 연결 점검 성공과 별개이다. demo로 화면만 확인할 수 있으며 실제 연결을 대체하지 않는다. |
| AI 권한 준비 중·인증·접근 제한 | 계정 연결과 AI 앱 승인이 모두 필요한지 확인. 제공 버튼 순서는 「계정 연결 시작」 → 확인 페이지에서 같은 계정/번호 확인 → 「로그인 확인 완료」, 그 후 「AI 연결 시작」 → 「승인 페이지 열기」 → 승인 → 「승인했으며 연결 확인」 → 「현재 API 연결 점검」. 제공 화면에서 안전한 오류와 담당자 안내를 따른다. |
| AI 한도·이용 시간·모델 없음 | 안전한 code/message를 읽고 권한·허용 모델·반 사용량·이용 시간은 담당자에게 확인한다. 임의 모델이나 다른 API 키로 우회하지 않는다. |
| AI 시간 초과·네트워크·취소 | 오류나 취소 상태에서 이전 점검·설명을 현재 성공으로 보지 않는다. 잠시 뒤 필요 시 한 번 직접 점검한다. 사건 설명 호출은 별개이며 확인 목적의 유료 요청 반복 금지. |
| 기기·세션·기록 실패 / 빈 결과 | 빈 목록과 실패 안내를 분리해 읽고 「다시 불러오기」를 직접 누른다. 학생 상태 영역의 「도움정보 복사」를 누르면 허용된 진단 값만 복사한다. 제공 화면의 도움정보 불러오기·복사 기능과 구분한다. |
| 조치 pending / unknown / expired | pending은 ACK 접수이며 효과 아님. unknown은 원천 결과만 재조회하고 성공·효과 없음으로 단정하지 않는다. 확인 기한이 지난 경우 제공 화면 기준으로 다시 준비해야 하며 임의 실제 집행은 금지한다. 「조치 화면 취소」는 이미 전달된 조치의 효과를 되돌리지 않는다. |
| PROJECT_NOT_CONFIGURED / not_checked / unverifiable | 프로젝트 설정·승인 공개 패키지·lock 파일 및 설치 메타데이터 일치 여부를 각각 운영 측 안내로 확인한다. 「설치 패키지 조회」를 직접 누르고 미조회와 알려진 항목 없음을 구분한다. 의존성을 낮추거나 임의 경로를 등록하지 않는다. |
| partial / OSV 요청 오류 | 일부 확인된 ID는 유지하고 실패 범위를 구분한다. 제공 조회 버튼을 이용해 사용자가 필요할 때만 재조회한다. 알려진 항목 없음은 앱 전체의 안전을 보장하지 않는다. |

도움 요청에는 안전한 진단 필드 및 오류 코드만 쓴다. 실제 열쇠·토큰·비밀번호·인증 티켓·개인 설정을 문서, 원문 묶음, Git에 포함하지 않는다. 비밀 설정은 제공 지침의 제외 대상 파일 또는 저장소 밖의 공식 저장 위치에 두며, 설정 견본의 구조만 참고한다.

## 8. 직접 확인 순서와 21·22단계 제출 준비

1. 기존 앱과 변경 파일을 보존하고 새 PowerShell에서 3.1의 위치·버전·문법 검사부터 확인한다.
2. 별도 포트에서 3.3의 예제 실행 절차를 따라 브라우저에서 보호 현황·업무 앱·보안 기록이 기본 화면으로 열리는지 확인한다. 실제 시스템 연결로 기록하지 않는다. 끝나면 해당 테스트 서버만 종료한다.
3. 기존 정상 5190 화면에서 현재 상태를 확인한다. 계정·AI 점검·보안 원천·OSV가 각각 별도임을 확인하고 의도적인 보안 조치나 유료 AI 설명을 요청하지 않는다. 확인하지 못한 결과는 미확인으로 남긴다.
4. Git 최상위에서 `git status --short`로 변경을 검토하고 학생 문서와 해당 단계 학생 코드만 선택해 커밋한다. 21단계는 문서만 변경되므로 기존 13~20단계 코드와 함께 그 커밋의 원문으로 존재해야 한다. 커밋 준비 중인 다른 작업은 보존한다. 실제 비밀값이 포함되지 않았는지 확인한다. 제공 문서나 서버를 덮어쓰지 않는다.
5. 커밋을 푸시하고 `git rev-parse HEAD`로 40자리 SHA를 확인한다. 제출 전에 저장소와 원격 브랜치의 해당 SHA가 일치하는지 확인한다. 21·22단계는 워크벤치 「포털 제출 준비」 지원 범위(13~20단계)가 아니므로 과제 화면에 저장소 주소와 실제 SHA를 직접 입력한다.
6. 비공개 저장소라면 공개로 바꾸지 않는다. 해당 과제 화면의 「비공개 저장소 원문 준비 방법」 → 「원문 전달 도구 받기」를 열고 ZIP을 프로젝트 밖에 해제하며, 출력 JSON 폴더도 프로젝트 밖에 만든다. Git 최상위 PowerShell에서 공식 화면에 표시된 student-source-cli.mjs 명령을 사용한다. 실제 도구·출력 경로와 --commit 뒤의 확정된 40자리 SHA를 맞춘다. 정확한 명령은 해당 화면의 공식 안내를 따르며 이 문서에서 추측하여 만들지 않는다.
7. 생성된 JSON은 해당 단계의 「비공개 저장소 원문 묶음」에서 직접 선택하고 저장소·SHA·단계를 확인한다. 도구는 커밋된 원문을 묶는 것이며 학생 코드를 실행하거나 자동 업로드하는 도구가 아니다. 제출은 사용자가 직접 한다. 원문 전달과 AI 판정 통과는 다르며, 원문만 실패하면 기존 접수를 유지하고 「원문만 다시 보내기」를 사용한다.

21단계 판정은 제출된 README·학생 문서·텍스트 구성도·실행 파일·설정 견본의 일치 여부를 읽는 것이며 서버가 문서 속 명령을 실제 실행해 검증하는 것은 아니다. 이 문서의 실제 확인 내역과 미확인 항목을 구분해 유지한다.
