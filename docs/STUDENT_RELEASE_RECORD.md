# 복어 — 22단계 재현 및 릴리스 기록

## 1. 릴리스 기준과 원문 식별

- 제품: 복어 (케셰브 ZTNA & XDR 보안 Agent 학생 구현)
- 앱 버전: `alekov-client-starter 0.2.21` (실제 `on-client/package.json` 기준)
- 릴리스 상태: **검증 중 / 실환경 일부 미확인(UNV)**. 운영 인증·v1.0 아님.
- 기록 일자: 2026-12-22, 한국 시각(UTC+09:00).
- 저장소: https://github.com/P0gGer/choi-bujang-secret-vault
- 브랜치: `main`
- 새 환경에서 검증한 원문 기준 커밋: `60804c06a1aeb545ec38fa0637a6b1fa18b1ddbd` (21단계 학생 실행 설명서 포함).
- 원문 지문(Git blob, SHA-1):
  - `on-client/student/extension.mjs`: `ba64180918679abd4f8866c082cdf92623340e1a`
  - `on-client/package.json`: `7f82123e477238c63d2a906d21da0355bf9263d5`
  - `package-lock.json`: `92791113c9680fb69cb531de7847b84ecb3f4553`
  - `docs/STUDENT_RUNBOOK.md`: `b5a4a30fb0e6bfae01cb27d8fb5872a4d94b46f0`

이 문서는 기준 커밋을 별도로 복제해 실행한 실제 검증 결과를 기록한다. 문서를 추가한 최종 제출 커밋의 SHA는 Git이 커밋한 뒤에 정해지는 값이므로 문서에 자기 자신의 SHA를 미리 쓰지 않는다. 학생은 최종 제출 시 `git rev-parse HEAD`와 원격 브랜치의 40자리 SHA를 확인하고 해당 정확한 커밋을 과제 화면에 입력한다. 최종 커밋에 이 문서만 추가되고 학생·제공 코드, 실행 진입점, 설정 견본, lock 파일이 동일한지 Git diff와 blob 지문으로 대조하고, 그 최종 커밋을 새 폴더에 받아 재현하는 것이 마지막 확인 절차다. 다른 소스 버전에서 얻은 결과를 새 소스의 실환경 성공으로 합산하지 않는다.

기존 [학생 실행 설명서](STUDENT_RUNBOOK.md)와 제공 README, `on-client/docs/IMPLEMENTATION_CONTRACT.md`, `on-client/docs/FINAL_PRODUCT_GUIDE.md`의 실행·연동 계약을 유지한다. 22단계에서는 기존 UI·함수·판정·서버·인증 설정·의존성에 변경을 하지 않고 재현/버전 기록만 추가한다.

## 2. 원래 작업 폴더와 새 복제본

| 구분 | 확인한 경로 또는 값 |
|---|---|
| 원본 Git 최상위 | `C:\Users\Administrator\Documents\ALEPH\choi-bujang-secret-vault` |
| 22단계 새 복제본 | `C:\Users\Administrator\Documents\ALEPH\choi-bujang-secret-vault-repro-22-60804c0` |
| 로컬 증빙·코드 백업 | `C:\Users\Administrator\Documents\ALEPH\stage22-repro-evidence-60804c0` (저장소 밖) |
| 앱 실행 위치 | 복제본의 `on-client` |
| 기존 실행 | 5190 및 학생의 기존 demo 5191, 유지 |
| 새 복제본 실행 | `http://127.0.0.1:5192/`, demo 모드 (실제 연동 성공 아님) |

경로는 이번 학생 PC의 관찰 결과이며 코드의 고정 배치 요구 사항이 아니다. 다른 PC는 본인 홈 폴더 또는 원하는 새 빈 폴더를 사용하고, Git 최상위에서 on-client로 이동한다. 2026-12-22 16:12:10에 GitHub main에서 복제했고 커밋 SHA가 위 기준과 일치했다. 복제 전후 원본의 커밋, 작업 트리 상태를 확인했다. 16:17:24에 원본과 복제본 모두 같은 기준 SHA이고 작업 트리 변경 건수 0, 기존 5190·5191 프로세스 보존을 확인했다. 기록 작성 이후 원본에 추가되는 학생 문서는 의도한 변경이다.

## 3. 실제 환경·의존성·설정 이동

| 항목 | 확인 결과 |
|---|---|
| Windows | Windows 11 Pro 64비트, 빌드 26200 (21단계 환경과 동일 PC) |
| PowerShell | 5.1.26100.10248 |
| Node.js | v24.23.0 (제공 기준 24.19.0, 실행 도구 허용 22~24) |
| npm | npm.cmd 11.21.3 (npm.ps1 대신 사용) |
| Git | 2.56.1.windows.2 |
| 브라우저 | Chrome, 분리된 테스트용 프로필의 headless 브라우저 자동화; 일반 브라우저 직접 학생 확인은 별도 기록 |
| 앱 메타데이터 | on-client/package.json version 0.2.21; dependencies/devDependencies 미선언 |
| lock/설치 | 루트 package-lock.json 존재, on-client 자체 lock 없음, 새 복제본에 root/on-client node_modules 없음. 앱 자체에는 별도 설치할 npm 의존성이 없어 신규 설치 작업을 생략했다. 루트 앞 단계의 패키지 설치 및 전체 테스트는 이번 검증 범위가 아니다. |
| 설정 | 제공 `on-client/.env.example` 및 문서 유지. 새 복제본에 실제 `on-client/.env` 없음. 인증·등록·운영 설정을 원본에서 복사하지 않음. |

실제 정상 연결은 제공 도구 및 운영자가 안내한 계정 연결, AI 앱 권한, SDP 원천 설정이 필요하다. 앱의 `-NativeHostConfig`, `-SdpHostConfig`는 정식 구성 안내 후에만 사용한다. 레지스트리와 인증 vault는 제공 `src/connection/native-context.mjs`, `src/ai/credential-vault.mjs`의 경계 및 정책대로 프로젝트 밖에서 관리한다. 이 과정에서 실제 키, 토큰, 비밀번호를 이동하거나 출력하지 않는다. demo는 이에 따라 외부 설정 없이 화면을 재현할 수 있으나 실제 시스템 연결을 대체하지 않는다.

## 4. 실행·종료·재실행 실제 검증

### 4.1 새 폴더와 정확한 원문 준비

다음은 실제로 실행한 절차를 다른 학생도 적용할 수 있도록 상대 경로와 새 폴더로 정리한 명령이다. 이미 만들어진 폴더를 지우거나 덮어쓰지 않는다. 최종 제출본에는 `$commit` 값을 해당 실제 40자리 값으로 교체한다.

~~~powershell
$base = Join-Path $HOME "Documents\ALEPH"
$commit = "60804c06a1aeb545ec38fa0637a6b1fa18b1ddbd"
$dest = Join-Path $base ("choi-bujang-secret-vault-repro-22-" + $commit.Substring(0,7))
if (Test-Path $dest) { throw "이미 존재하는 폴더입니다. 새 빈 폴더명을 사용하세요." }
git clone --branch main https://github.com/P0gGer/choi-bujang-secret-vault.git $dest
if ($LASTEXITCODE -ne 0) { throw "clone 실패" }
Set-Location $dest
git checkout --detach $commit
if ($LASTEXITCODE -ne 0) { throw "요청한 커밋을 받지 못했습니다." }
git rev-parse HEAD
git status --short
git rev-parse HEAD:on-client/student/extension.mjs
Set-Location .\on-client
node --version
npm.cmd --version
git --version
$PSVersionTable.PSVersion
npm.cmd run check
~~~

실제 시험 복제본은 main이 기준 SHA와 이미 같았으므로 main 브랜치 그대로 검증했다. 위 detach 절차는 나중에 main이 바뀌어도 제출 SHA를 정확히 고정하기 위한 안내이며 이번 기준 복제본에서 별도로 실행하지 않았다. Node 검사 `node --check student/extension.mjs` 종료 코드 0을 실제 확인했다.

### 4.2 앱 실행

실행 위치: 새 복제본의 `on-client`.

~~~powershell
Get-NetTCPConnection -LocalPort 5192 -State Listen -ErrorAction SilentlyContinue
# 사용 중이라면 기존 프로세스를 종료하지 말고 다른 빈 포트를 선택한다.
powershell -NoProfile -ExecutionPolicy Bypass -File .\tools\start-alekov.ps1 -Port 5192 -Demo -Background
~~~

브라우저 주소: `http://127.0.0.1:5192/`. 정상 시작 신호는 케셰브 시작, 브라우저 주소, 백그라운드 PID 안내와 HTTP 응답이다. 계정 연결 또는 실제 AI 설명 성공을 뜻하지 않는다. 주소에 추적용 쿼리 문자열을 붙이지 않는다.

| 한국 시각 | 실제 실행 관찰 |
|---|---|
| 16:13:08 | 별도 복제본에서 문법 검사 성공, 첫 5192 demo 실행 시작 |
| 16:14:07 이후 | 첫 서버가 응답함. GET /, /student/extension.mjs, /api/me, /api/devices, /api/sessions, /api/apps, /api/events, /api/diagnostics 8개 모두 HTTP 200. JSON 자료의 mode=demo, ok=true; diagnostics engine.mode=demo, engine.code=DEMO_ONLY |
| 첫 실행 종료 | 자동화에서 실행 도구 출력을 변수로 받던 래퍼가 대기했으나 새 demo 서버 응답은 정상. PID와 demo 서버임을 확인한 새 테스트 프로세스와 해당 대기 래퍼만 종료했다. 5192 Listen 해제 확인. 기존 5190·5191은 유지. 제공 실행 파일 수정 없음 |
| 16:14:25~26 | 같은 폴더·같은 SHA·같은 포트에 제공 실행 명령을 직접 다시 실행. 정상 시작 신호 및 새 테스트 PID(4328) 확인 |
| 16:16:51~53 | 같은 재실행 서버에 별도 프로필 Chrome 브라우저 자동화 접속. 실제 DOM 예제 동작 9개, 모의 입력 DOM 검사 11개, 총 20개 PASS, 0개 FAIL. AI·실제 조치·OSV 전송 금지 조건 적용, 비허용 요청 0회. |
| 16:17:24 | 원본과 복제본 기준 SHA/깨끗한 작업 트리, 5190·5191 유지, 새 demo 5192 학생 확인용 실행 유지. 코드 이력 bundle 무결성 검증 성공 |

종료: -Background 실행 시 시작 문구의 PID를 Windows 작업 관리자에서 사용자 자신이 시작한 해당 node 서버인지 확인한 뒤 종료한다. 기존 앱이나 다른 Node.js 프로세스를 종료하지 않는다. 전경 실행이면 현재 서버 PowerShell의 Ctrl+C를 사용한다. 종료 후 해당 포트 Listen 상태가 사라졌는지 확인하고 같은 위치의 위 실행 명령으로 재실행한다. 첫 테스트의 종료 및 두 번째 실행은 실제 확인했다. 두 번째 서버의 최종 종료 여부는 직접 학생 확인 뒤 기록한다.

## 5. 13~21단계 검증 매트릭스

아래의 신규 검사는 모두 기준 SHA에서 재현했다. 예제 모드 실제 브라우저와 모의 자료를 DOM 함수에 전달한 시험을 구분한다. 자동화는 원문과 안전한 시험 자료에 대한 단위/연동 스모크 테스트로서 공식 채점 항목 전체 검사는 아니다.

| 단계 / 학생 구현 | 동일 기준 커밋 신규 결과 (2026-12-22 한국 시각) | 근거 / 시험 범위 | 미확인 사항 및 이유 |
|---|---|---|---|
| 13 renderIdentity | 16:16:51~53 예제 브라우저 확인 | practice-user, unknown 기기, active 세션 표시 | 실계정·실기기·실세션 상태. 원천 미연결 |
| 14 renderDecision | 16:16:51~53 예제 브라우저 확인 | library allow, repository deny, approval challenge의 원래 코드·앱 ID·reason·checkedAt. 예제 접근 요청만 실행 | 실제 계정 정책 판정 및 실제 접속, 실환경 오류·unknown, 키보드 전체 확인 미확인 |
| 15 renderEvents | 16:16:51~53 예제 브라우저 확인 | 행 ID와 상세 일치, 근거·규칙·접속/세션/기기 표시, 필터 select 3개 존재, 새로고침으로 옛 상세 제거 | 실제 다건 목록 정렬·필터 건수, 실제 빈 목록/실패 상태, 실서비스 XDR 경보 |
| 16 renderStatus / renderEvents 상세 | 16:16:51~53 예제 및 모의 입력 확인 | 예제 기기/세션; 모의 기기 실패·세션 빈 배열·안전 진단 필드·도움정보 복사 버튼, 비허용 예제 값 미표시 | 실제 클립보드 복사 결과, 실환경 미지원 조치 버튼과 네트워크 회복은 미확인 |
| 17 renderAiConnection | 16:16:51~53 모의 입력 확인 | test 연결과 사건 설명 미실행 구분, WB_CLCO_TIMEOUT 수동 재점검, idle로 오류 제거 | 이 새 환경의 실제 계정/앱 승인·모델 호출·취소 및 재연결은 하지 않음 |
| 18 renderExplanation | 16:16:51~53 모의 입력 확인 | mock-event/e1 근거·r1 규칙·세 unknown, 없는 근거 ID 거부 및 성공 표식 없음 | 실제 유료 설명·실제 서로 다른 기록 설명 및 늦은 응답은 미실행/미확인 |
| 19 renderAction | 16:16:51~53 예제 및 모의 입력 확인 | 화면 idle 미실행, 모의 pending ACK 구분, effectApplied=false → unknown, effectApplied=true 및 receipt 있는 경우만 succeeded | **실제 대상·권한·집행·결과 재조회·원천 효과 관측 UNV**. 연결 미준비이며 실제 조치 실행 금지 |
| 20 renderVulnerabilities | 16:16:51~53 모의 입력 확인 | partial/unverifiable에서 정확 버전 1.2.3 및 모의 ID 보존, error 시 이전 ID 제거 | 운영 프로젝트와 승인 패키지 없음/미확인, 실제 lock/설치 비교 및 OSV 호출 미실행 |
| 21 실행 설명서·구성도 | 16:12~17 실제 CLI와 예제 브라우저 재현 | 복제 후 작업 위치·런타임·앱 패키지·lock·제공 실행 도구 일치, 별도 포트 시작·종료·재실행, 문서의 구조/역할 대조 | 다른 물리 PC/OS, 실제 연동 전 과정, 종료 이후 신규 사용자 재현은 미확인 |

새 복제본의 제공 UI/API 경계: `public/index.html`, `public/app.js`가 API 요청과 상태 갱신을 담당하며 `student/extension.mjs`의 `createStudentView`에서 위 학생 표시 함수 8개를 호출한다. `src/server.mjs`와 관련 엔진/AI/조치/취약점 모듈은 제공 원문이다. 자동화의 예제 브라우저는 새 Chrome 프로필에서 localhost:5192만 허용하고, AI·조치·OSV 경로를 차단했다. 17~20 일부 값은 임의 모의 입력이며 실제 권한·모델·OSV·원천 접수 결과로 표시하지 않는다. 예제 접근 요청은 demo 서버에 한정했다. 위험한 실제 집행은 수행하지 않았다.

### 과거 학생 실화면 진술 (현재 원문과 별개로 구분)

21단계 문서 `docs/STUDENT_RUNBOOK.md`에는 이전 커밋에서 학생이 확인한 예제 접근 판정/기록, 실제 AI 앱 승인·모델 목록 점검(2026-12-22 14:02:58경 KST, verified·모델 1개), 보안 원천 연결 실패, 조치 미실행, OSV 프로젝트 미설정 등이 기록되어 있다. 이 이력은 지원 범위 이해를 위한 과거 관찰이며 이번 22단계 새 복제본의 실제 연결 성공으로 합산하지 않는다.

- 21단계 학생 직접 캡처: PowerShell에서 npm.cmd run check, 5191 demo 실행 및 Chrome 보호 현황 학생 화면을 확인함.
- 22단계 학생 직접 캡처: 2026-12-22 16:29:19~31 KST, 학생이 5192 재현 서버를 Chrome에서 직접 열어 보호 현황, 예제 데이터(demo)·실제 연결 아님 표시, 학생 로그인·기기·세션 표시(practice-user, practice-pc unknown, practice-session active), 제공 내 PC 상태 읽기 결과 표시를 확인한 화면을 전달했다. 제공 PC 상태는 학생 구현 성취나 실제 보안 원천 연결과 별개이다. 직접 확인하지 않은 업무 앱·기록 탭 및 실제 연동은 이 캡처에서 미확인이다.

## 6. 증거와 재현 기록의 한계

증빙은 저장소 밖의 새 폴더에 남겼다. 아래는 파일명과 역할이며 로그인 정보, 실제 데이터 원문, 브라우저 프로필, 원문 제출용 비공개 JSON은 Git에 넣지 않는다.

| 로컬 증빙 | 내용 |
|---|---|
| `01-clone-runtime.txt` | 복제 경로, 브랜치, 기준 SHA, 코드/lock 지문 및 런타임 |
| `02-first-run-and-stop.txt` | GET 8개 응답, demo 진단, 첫 종료 및 기존 서버 보존 |
| `03-browser-demo-and-mocks.txt` | 브라우저 실제 예제 동작 9개 + 모의 입력 검사 11개 결과와 시각 |
| `browser-smoke.mjs` | 별도 테스트 프로필로 로컬 UI 및 DOM을 검증한 임시 스크립트; 앱 실행에 필요한 파일은 아님 |
| `baseline-main.bundle` | 기준 커밋의 Git main 코드 이력 로컬 백업, git bundle verify 성공 |

사용자 화면의 직접 캡처는 본인이 확인한 범위의 진술로 남긴다. 증빙 로그는 현재 커밋의 실제 코드와 동작을 대조하기 위한 관찰 기록이며 서버 AI가 본 PC의 앱을 실행했다는 증명, 모든 보안 기능 동작, 공식 채점 통과 또는 운영 인증으로 해석하지 않는다.

## 7. 데이터 보존·백업·복원 계획

| 데이터 | 보존 및 백업 | 복원 절차와 제한 |
|---|---|---|
| Git에 추적된 학생 소스·문서·설정 견본·lock | 원본 폴더를 유지하고 기존 이력을 삭제/강제 푸시하지 않는다. 커밋 SHA와 브랜치를 기록하고 GitHub 및 별도 로컬 bundle로 코드 보존 | 새 폴더에 정확한 SHA를 clone/checkout, 원문 지문과 git status를 대조한 후 문법 검사 및 demo 재현. Git 백업은 커밋된 파일/이력만 포함 |
| 작업 중 미커밋 학생 파일·증빙·artifacts | git status로 미커밋 변경을 확인한다. 학생 파일은 명시 선택 커밋 또는 프로젝트 밖의 접근 제한된 백업 폴더에 필요한 자료만 개별 복사하고 목록·해시·시각을 기록. 제공 정책에 따라 artifacts/, node_modules/, .env*, public/aleph.json 등 제외 대상은 자동 커밋하지 않음 | 작업 중 파일은 비교해서 새 폴더에 필요한 비밀 없는 학생 자료만 복원. 덮어쓰기·기존 이력 삭제 금지. node_modules 재생성은 해당 프로젝트 lock과 공식 절차를 따름. 임의 재생성/복원은 이번에 실검증하지 않음 |
| 계정 등록·AI 앱 자격·vault·프로젝트/SDP 연결 설정 | 비밀값은 프로젝트·Git·일반 증빙 외의 제공 보호 저장 위치에 유지. 자격 파일을 복제하거나 실제 .env를 원문 묶음에 넣지 않는다. 보존 정책 · 백업 필요성은 담당자와 확인 | 새 프로젝트/PC에서 운영 측 공식 등록·승인·설정 절차로 다시 연결한다. 다른 계정의 등록·vault 복제 금지. 인증 백업/복원을 이번 22단계에서 실행하지 않음 |
| 접근 제어 정책·기기·세션·최근 보안 기록·XDR 경보·실제 조치 기록 | 원천 SDP/XDR 시스템이 관리하는 데이터는 로컬 UI가 원본 DB 전체를 보관하는 것이 아니다. 운영자에게 승인된 서버 데이터 백업/보존 범위 확인. 안전한 증빙만 한정 보관 | 운영자 권한으로 원천의 공식 복구 절차 및 동일 학생·프로젝트·대상 재검증이 필요. 학생 코드 clone/bundle로 원천 데이터를 복구할 수 없음. 실제 복구·실제 조치 UNV |
| 로컬 demo 데이터 | 제공 코드의 예제 데이터는 원문과 함께 재현된다. 새 복제본은 독립 포트 사용 | 원문 clone → demo 실행. demo 데이터는 실제 기록의 백업이 아님 |

코드 백업 실제 확인: 별도 증빙 폴더에 `baseline-main.bundle` 생성 후 `git bundle verify`가 전체 이력과 refs/heads/main의 기준 SHA를 확인했다. 원본 이력 및 작업 폴더에는 변경하지 않았다. 번들을 GitHub나 과제 화면에 업로드하지 않았다. 번들 복원 및 운영자 데이터 백업/복원은 아직 별도 실행하지 않았다.

다음은 문서 자체가 아닌 실제 최종 커밋을 백업할 때의 명령 예시이다. 원본 최상위에서 실행하고 기존 번들은 덮어쓰지 않는다. 저장 경로는 본인 PC에 맞게 바꾸며 저장소 밖, 접근 제한된 폴더를 사용한다.

~~~powershell
# Git 최상위에서 최종 커밋과 작업 상태를 확인
git rev-parse HEAD
git status --short
$backupDir = Join-Path $HOME "Documents\ALEPH-backup"
New-Item -ItemType Directory -Path $backupDir -Force | Out-Null
$sha = (git rev-parse HEAD).Trim()
$bundle = Join-Path $backupDir ("fugu-main-" + $sha.Substring(0,12) + ".bundle")
if (Test-Path $bundle) { throw "백업 파일이 이미 있습니다." }
git bundle create $bundle main
git bundle verify $bundle
# 복원은 원래 폴더가 아닌 새 빈 위치
$restored = Join-Path $backupDir ("restore-" + $sha.Substring(0,12))
if (Test-Path $restored) { throw "복원 폴더가 이미 있습니다." }
git clone --branch main $bundle $restored
git -C $restored rev-parse HEAD
git -C $restored status --short
~~~

Git bundle은 별도 실제 사용자 기록이나 미커밋 자료, 비밀 설정을 포함하는 전체 운영 백업이 아니다. 복원 직후 위 실행 및 비교 절차를 반복하며, 검증이 끝났을 때만 현재 동작으로 기록한다.

## 8. 최종 제출 버전 확인 절차와 지원 범위

1. 원본에서 `git status --short`와 `git diff --cached --name-only`로 22단계 학생 문서만 추가 대상으로 확인한다. 다른 변경이 있으면 보존하고 별도로 확인한다.
2. 22단계 학생 문서를 커밋한 뒤 `git rev-parse HEAD`로 실제 최종 40자리 SHA를 확인한다. 기준 SHA에서 최종 SHA까지의 변경 목록과 지문을 대조한다. 학생 코드/실행 진입점/lock/설정 견본 변경이 없고 문서만 추가되었는지 확인한다. 코드 변경이 있으면 새 기준으로 검증을 다시 한다.
3. 최종 SHA가 확정된 다음 별도 빈 폴더에서 그 커밋을 clone/checkout한다. GitHub 푸시 전이면 원래 Git 저장소에서 로컬 clone도 가능하다. 다른 폴더에서 정확한 최종 커밋의 코드와 이 기록이 함께 존재하는지 확인하고 4절 실행·종료·재실행 및 예제/모의 동작을 반복한다. 최종 SHA와 확인 시간은 실제 명령 출력으로 별도 증거에 기록한다 (자기 자신의 SHA를 커밋 안에 미리 기입하지 않음).
4. 원격 main에 푸시 후 `git ls-remote origin refs/heads/main`과 로컬 SHA가 일치하는지 확인한다. 21·22단계 과제 화면에 저장소 주소와 40자리 SHA를 직접 입력한다. Workbench의 「포털 제출 준비」는 13~20단계까지 지원한다.
5. 비공개 저장소는 공개로 바꾸지 않는다. 필요한 경우 해당 단계 「비공개 저장소 원문 준비 방법」에서 「원문 전달 도구 받기」를 사용한다. 도구 ZIP 해제/JSON 출력 위치는 프로젝트 밖에 두고 Git 최상위 PowerShell에서 공식 화면의 student-source-cli.mjs 명령 중 --commit을 최종 SHA로 지정한다. 추측한 인수나 명령을 사용하지 않는다.
6. 생성된 JSON을 같은 단계 「비공개 저장소 원문 묶음」에서 학생이 직접 선택한다. 저장소·커밋·단계를 대조한 뒤 학생이 제출한다. 원문 전달과 AI 검토 통과는 별개이다. 원문 전달만 실패하면 기존 접수를 유지한 채 「원문만 다시 보내기」를 이용한다.

앱 버전 0.2.21은 제공 패키지 메타데이터이며 학생의 전체 운영 완성 버전이 아니다. 현재 예제 화면과 모의 입력의 일부 검사, 설치·실행·재실행 및 코드 보존을 확인했다. 실제 SDP 보안 원천, 실제 사건 설명, OSV 설치 버전 대조, 실제 조치 집행 및 같은 대상에 대한 실제 효과 확인은 미완료/미확인으로 남긴다. 지원 범위 외 OS·실서비스 운영 배포도 미확인이다. 22단계 수료의 원문 검토 기준과 실제 운영 제품 인증을 혼동하지 않는다. **이 버전은 검증 중이며 v1.0 운영 인증이 아니다.**
