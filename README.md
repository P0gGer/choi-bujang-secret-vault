# BYTE BACK 방어전 시작 틀 R5

이 저장소는 1단계에서 학생 본인이 GitHub 저장소와 Vercel 배포를 만드는 출발점입니다. 포함된 메모 네 건은 가상 자료입니다. 실제 학생 자료, 토큰, 비밀키를 넣지 마세요.

## 학생이 하는 일: 세 걸음

1. GitHub 계정을 만듭니다.
2. 방어전 1단계 카드의 **Deploy** 버튼을 누릅니다. Vercel에 GitHub로 로그인하고, 새 저장소가 **본인 계정의 Public 저장소**인지 확인한 뒤 Deploy를 누릅니다.
3. 배포가 끝나면 화면에 나온 `https://…vercel.app` 주소를 방어전 1단계 카드에 붙여넣고 제출합니다. 저장소 주소나 설정 파일은 적지 않습니다.

배포가 끝나면 `/`에서 점령된 가상 자료실을 볼 수 있습니다. `/data.json`에는 같은 가상 메모가 공개됩니다. 이 공개 상태를 확인하는 것이 1단계의 출발점입니다. 1단계 접수와 심판 판정은 포털에서 확인합니다.

## 시작 틀의 자동 처리

`vercel.json`은 정적 결과물 `public`을 배포합니다. 빌드 명령 `npm run build`는 Vercel이 제공하는 GitHub 저장소 소유자·이름, 커밋 SHA, 배포 URL을 검증하고 `public/aleph.json`을 생성합니다. 이 값이 없으면 빌드가 실패하므로, 성공한 것처럼 빈 주소를 내보내지 않습니다. `aleph.json`의 내용만으로 저장소 소유권이나 방어 성공을 인정하지 않습니다. 심판이 공개 저장소의 실제 커밋과 배포된 자료를 따로 대조해야 합니다.

`aleph.config.json`의 `repoUrl`과 `publicAppUrl`은 이전 제출 묶음 방식의 자리표시자입니다. 1단계에서는 학생이 편집하지 않습니다. 2단계 이후 코딩 도구가 필요한 설정과 보호 기능을 단계별로 작성합니다. `npm run bundle`과 `bundle-notes.json`도 1단계의 세 걸음에는 포함되지 않습니다.

로컬에서 가상 화면만 확인할 때는 `npm run build -- --local`을 사용합니다. 로컬 실행은 Vercel 배포나 심판 접수를 증명하지 않습니다. 저장소의 `src/attack-check.mjs`는 실제 배포가 된 뒤 `/data.json`을 비로그인으로 요청해 공개 가상 메모의 확인 표시를 읽습니다.

## 다음 단계의 코딩 도구에 전달할 규칙

[AGENTS.md](AGENTS.md)를 먼저 읽히고 한 번에 한 제작 단위만 요청하세요. 2단계부터는 자료 보호를 구현할 때 `public/data.json`을 복사하는 1단계 빌드 흐름도 함께 바꿔야 합니다. 3단계 이후의 로그인, 허용 경로, 5단계의 원본 API 주소, 6단계 이후 정책 규칙은 해당 단계 원고와 계약에 맞춰 추가합니다. 비밀번호·토큰·서버 전용 키·실제 학생 기록을 코드, Git, 제출 묶음에 넣지 않습니다.

`src/decider.mjs`와 `src/detect.mjs`의 로컬 시험은 반 엔진이나 운영 심판의 결과가 아닙니다. 1단계 이후 제출 묶음 계약 `aleph.defense.submission.v2`는 `scripts/bundle.mjs`에 남아 있으며, 코딩 도구가 해당 단계의 최신 배포 주소와 Git 원격을 맞춘 뒤 사용합니다.

## 2단계 저장점 — 자료를 코드 밖으로 옮기기

- 가상 메모 4건을 Supabase notes 테이블로 이전했다.
- owner_id UUID 칼럼과 RLS를 설정했다.
- anon 및 authenticated의 직접 읽기 권한을 차단했다.
- 서버 전용 환경변수를 사용하는 /api/notes를 구현했다.
- 공개 정적 data.json의 배포를 중단했다.

### 재실행 및 검증

1. npm run build -- --local 실행
2. git diff --check 실행
3. 이전 data.json에서 메모 본문을 읽어 최신 파일을 검색
4. public/data.json이 존재하지 않는지 확인
5. 배포 후 /에서 가상 자료 4건이 표시되는지 확인
6. /data.json에서 메모가 노출되지 않는지 확인
7. /api/notes가 정상적으로 응답하는지 확인
8. /aleph.json의 단계와 배포 커밋 확인

### 현재 검증 결과

DB의 메모 4건, RLS 활성화 및 직접 읽기 권한 차단을 확인했다.
로컬 공개 대상 파일에서 가상 메모 본문이 발견되지 않았고,
public/data.json이 제거된 것을 확인했다.
실제 재배포 결과는 배포 후 별도로 검증한다.

### 남아 있는 보안 한계

서버 API에는 아직 로그인 및 사용자별 인가가 없다.
비로그인 방문자도 API를 통해 가상 메모를 읽을 수 있다.
이전 Git 커밋과 기존 배포 이력에 남은 공개 자료는
이번 변경만으로 제거되지 않는다.


## 3단계 저장점 — 진짜 로그인

- Supabase Auth 이메일·비밀번호 로그인 및 로그아웃을 구현했다.
- 모든 자료 API 요청은 기존 verify-login.mjs로 토큰을 검사한다.
- 검증된 사용자 ID를 새 메모 owner_id로 저장한다.
- 목록에는 로그인 사용자의 메모와 기존 소유자 없는 가상 자료를 표시한다.
- 개별 메모의 소유권 검사는 4단계에서 적용한다. 실제 개인 자료를 입력하지 않는다.
- 이전 공개 커밋 및 배포 이력은 제거되지 않는다.

### 검증 절차

npm run build -- --local 및 npm run test:r5 실행 후 배포한다.
시크릿 창에서 로그인 없이 자료가 보이지 않는지 확인한다.
A 계정으로 로그인하여 새 가상 메모를 추가, 조회, 수정, 삭제하고 로그아웃한다.
삭제한 메모의 조회는 404여야 한다. 비로그인 자료 요청은 401 JSON 오류여야 한다.
배포 정보와 보안 헤더를 확인한다. npm run bundle은 실제 비로그인 요청 결과를 기록한다.
로그인 및 로그아웃은 앞선 로컬 화면에서 확인했다. 운영 API CRUD와 심판 토큰 검증 결과는 별도 시험이 필요하다.


## 4단계 저장점 — 내 자료만 보기

- 기존 가상 메모 네 건을 A 소유로 지정하고 B 소유 가상 시험 메모 한 건을 추가했다.
- 검증된 사용자 ID로 목록과 개별 행을 제한한다. 수정과 삭제는 메모 ID와 owner_id가 모두 일치할 때만 수행한다.
- 생성 시 서버가 확인한 ID만 owner_id에 저장하며, 본문 owner_id 지정 요청은 거부한다. 수정은 제목과 본문만 변경한다.
- public.notes의 PUBLIC, anon, authenticated 기존 권한을 회수하고 authenticated에는 SELECT, INSERT, UPDATE, DELETE만 부여했다.
- RLS 네 정책은 SELECT/DELETE의 USING, INSERT의 WITH CHECK, UPDATE의 USING과 WITH CHECK 모두 auth.uid() = owner_id로 제한한다.
- 적용 후 권한과 정책을 조회하여 확인했다. 기존 가상 메모 5건과 소유자 배정은 유지한다.
- 서버 전용 키는 RLS를 우회할 수 있으므로 서버 API에서도 소유권을 독립적으로 검사한다.

### 다시 실행 및 검증

1. npm run build -- --local, npm run test:r5, node --check api/notes.js 실행.
2. A와 B로 각각 로그인하여 본인 목록과 새 시험 메모의 CRUD를 확인한다.
3. 상대방 메모에 대한 개별 GET/PUT/DELETE는 404로 거부되고 소유자 변경 본문은 403이어야 한다.
4. 비로그인 앱 API는 401 JSON 오류, 공개용 키만 사용한 직접 Data API는 권한 거부여야 한다.
5. /aleph.json의 단계와 커밋, 첫 화면 보안 헤더를 확인한다.
6. npm run bundle은 실제 비로그인 앱 API와 공개용 키의 직접 Data API 요청을 기록한다. A/B 인증 요청과 심판 검증은 별도 시험으로 확인한다.

소유권 정책과 테이블 권한은 DB에서 확인했으며, 최종 배포 및 A/B 교차 접근 시험은 별도로 확인한다. 이전 공개 이력은 이번 변경으로 삭제되지 않는다.


## 5단계 저장점 — 자료 요청을 서버 한곳으로 모으기

- 브라우저 메모 CRUD는 기존 Vercel 서버 API만 호출한다. Supabase Auth 로그인은 유지한다.
- public.notes의 PUBLIC, anon, authenticated 권한을 모두 회수했다. 적용 전후 role_table_grants 및 has_table_privilege 조회로 확인했다.
- 기존 RLS 정책 네 개와 서버 전용 역할 권한, 가상 메모 다섯 건을 유지한다.
- 서버 인증 및 소유권 검사는 변경하지 않았다. originalApiUrl에는 쿼리 없는 원본 REST 경로를 기록한다.
- 공개용 로그인 키는 현재 화면에 남아 있다. 서버 전용 키를 브라우저에 넣지 않는다.

### 다시 실행 및 검증

npm run build -- --local, npm run test:r5, node --check src/attack-check.mjs를 실행한다.
배포 후 A/B 본인 자료 CRUD, 상대 자료 접근 거부, 비로그인 API 거부, 원본 Data API 권한 거부를 확인한다.
npm run bundle은 실제 비로그인 앱 API 및 공개용 키 직접 Data API 응답을 기록한다.
권한 회수 후의 실제 앱 동작과 심판 판정은 별도 시험이 필요하다. 이전 공개 이력은 삭제되지 않는다.


## 6단계 저장점 — 등록한 기기만 허용

- docs/DECIDER_REQUEST.md 계약에 따라 deviceRegistered가 정확히 true인 요청만 허용한다.
- 미등록 또는 누락은 deny / device_not_registered로 거부한다. RULE_IDS에는 device_registered만 둔다.
- 기존 자료실, 서버 인증·소유권 검사, DB는 변경하지 않는다. 개인키나 인증서를 새로 만들지 않는다.

### 다시 실행 및 검증

1. npm install 실행: 기존 작업 환경에서 성공 및 감사 취약점 0개 보고 확인.
2. npm run decider:test 실행: 등록 기기 정상 요청과 미등록 기기 가상 요청 모두 통과 확인.
3. npm run bundle 실행: 등록, 미등록, 등록 여부 누락의 가상 판정 결과 기록.
4. 기존 자료실 동작 확인 후 운영 포털에 제출한다.

로컬 시험은 실제 mTLS 통로, 기기와 사용자 결합 검증 또는 심판 통과 증거가 아니다. 운영 엔진과 심판이 별도로 검증한다.
