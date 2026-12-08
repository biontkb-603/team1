# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 프로젝트 개요

**엔빵이** — 모임 정산(1/n) 앱의 팀 프로젝트(팀플) 저장소. 모임에서 쓴 돈을 나누고, 송금 상태 추적·독촉(돈죠)·AI 지출 분석까지 제공한다. 현재는 **빌드 도구·의존성이 없는 바닐라 HTML/CSS/JS 프로토타입**(`site/`)이며, 이후 Firebase(Auth/Firestore/Functions/FCM)로 확장하는 것이 목표다.

- `기획안.md`: 서비스 기획(기능, 비즈니스 규칙, 11장 미결 사항). v2 화면 36장 기준.
- `개발계획.md`: Firebase 기반 목표 아키텍처, Firestore 데이터 모델, 보안 규칙, 일정.
- `엔빵이 v2.pdf`: 화면 설계 원본(구현 기준).
- `site/`: 실제 코드. 상세 사용법은 `site/README.md`.

문서와 UI 문구는 모두 한국어다. 새 문구·주석도 기존처럼 한국어로 작성한다.

## 실행 / 검증

빌드, 린트, 테스트 설정이 없다. 루트 `package.json`은 시연 영상 녹화 도구(`playwright`, `ffmpeg-static`)용이며 `site/`와는 관계없다.

- 실행: `site/app.html`을 브라우저로 열거나 `npx serve site`. 라우팅은 해시(`#/home`)라 별도 서버 설정이 필요 없다.
- `site/index.html`은 앱이 아니라 **소개 페이지**(사이트 소개, 시연 영상 `media/demo.mp4`, 앱으로 가는 버튼)다. 스타일은 `css/landing.css`. 예전 주소(`index.html#/...`)로 들어오면 `app.html`로 넘긴다.
- 배포: `main`에 `site/` 변경이 병합되면 GitHub Actions(`.github/workflows/pages.yml`)가 https://biontkb-603.github.io/team1/ 로 배포한다.
- 시연 영상 재녹화: `npm install` 후 `npm run demo:record` → `demo/out/enppangi-demo.mp4`. 소개 페이지에 반영하려면 `site/media/demo.mp4`로 복사해 커밋한다. 효과음은 `demo/sfx.js`가 합성하며 녹화 중 기록한 탭·토스트·배너 시각에 맞춰 들어간다. 배경음악은 `demo/bgm.mp3`(라이선스상 커밋 금지, `.gitignore`). 소리만 바꿀 때는 `npm run demo:mix`(재녹화 불필요).
- 테스트 계정: `soyeon_0312` / `1234` (`minsu_99`, `jieun_21`, `jiho_07`, `hana_77`도 비밀번호 `1234`).
- 데이터를 초기 시드로 되돌리려면 브라우저 localStorage의 `enppang_db_v1` 키를 삭제하거나 콘솔에서 `Data.resetAll()`.
- 두 계정 시연: 로그인 세션은 `sessionStorage`(탭별), DB는 `localStorage`(탭 공유)라서 탭 두 개에 서로 다른 계정으로 로그인하면 `storage` 이벤트로 알림 배너가 실시간 반영된다.
- `lib.js`와 `store.js` 끝에 `module.exports`가 있어 Node 테스트를 염두에 둔 구조지만, `lib.js`가 `window.ENPPANG_CONFIG`와 DOM 전역을 참조하므로 그대로 `require`되지는 않는다. 분할 로직(`split`) 등을 테스트하려면 이 점을 먼저 처리해야 한다.

## 아키텍처

스크립트는 ES Module이 아니라 `app.html`에서 **순서대로 로드되는 전역 스크립트**다. 로드 순서가 곧 의존 순서다: `config → lib → store → ui → screens-a/b/c → app`. 새 파일을 추가하면 `app.html`의 `<script>` 순서에 직접 등록해야 한다.

### 계층 구조
- **`store.js` — 데이터 계층(`Data.*`)**: 현재 localStorage 구현이며, **Firebase로 교체할 단일 지점**이다. 화면 코드는 DB 객체를 직접 건드리지 않고 `Data.*`만 호출하도록 분리한 설계이므로 이 경계를 유지한다. (예외: `ui.js`의 `notifIcon`이 `DB.users`를 직접 읽는다.) 비즈니스 규칙(상태 전이, 돈죠 한도, 알림 생성, 점수 산식)이 모두 여기에 있다.
- **`lib.js` — 순수 유틸**: 분할 계산 `split`, 토스 딥링크 `tossUrl`, 은행/카테고리 표, 날짜·포맷, 아이콘/아바타 SVG.
- **`ui.js` — 프레임워크 역할**: 해시 라우터(`ROUTES`/`TAB_OF`), 시트(`openSheet`), 토스트/배너, 이벤트 위임.
- **`screens-a/b/c.js` — 화면**: a = 로그인·가입·홈·모임·알림, b = 정산·영수증·캘린더·AI 분석, c = 프로필·친구·설정.

### 화면 작성 패턴 (ui.js의 전역 레지스트리)
렌더링은 문자열 템플릿 → `innerHTML` 전체 교체 방식이다. 화면은 다음 레지스트리에 등록한다.
- `SCREENS[name] = (...routeParams) => html` — 화면 HTML 반환. 라우트 이름은 `ui.js`의 `ROUTES`에 정규식으로 등록하고, 탭바 하이라이트는 `TAB_OF`에 추가한다.
- `ENTER[name]` — 진입 시 1회 초기화(폼 상태 등), `AFTER[name]` — 렌더 직후 훅.
- `A['액션명'] = (element, event) => …` — 마크업의 `data-a="액션명"` 클릭을 전역 위임으로 처리한다. 입력은 `data-in="obj.key"`로 `F[obj][key]`에 자동 바인딩(`data-num`이면 천 단위 콤마), `data-enter`/`data-change`로 Enter·change 액션을 연결한다.
- `F` — 화면 임시 상태(폼 값, 선택 탭 등). 영속 데이터가 아니다.
- 사용자 입력값을 템플릿에 넣을 때는 반드시 `esc()`로 이스케이프한다(`innerHTML` 방식이라 XSS 위험).
- 폼이 있는 라우트는 `FORM_ROUTES`에 넣어야 한다. 그래야 다른 탭에서 `storage` 이벤트가 와도 입력 중인 폼이 재렌더로 날아가지 않는다.

### 핵심 도메인 규칙 (store.js에 구현됨)
- 분할: `base = floor(total / n)`, 나머지는 **결제자 부담**. 결제자 본인의 share는 생성 시 자동 `paid`.
- 상태 전이: `unpaid → pending`(참여자 `markPaid`) → `paid`(**결제자만** `confirm`). 정산 건은 모든 share가 `paid`면 완료(`isDone`).
- 돈죠: 정산 건 × 대상자별 하루 `NUDGE_DAILY_LIMIT`회, `unpaid` 상태에만 가능. AI 감정: 사용자당 하루 `AI_DAILY_LIMIT`회.
- 모든 금액 표시는 **내 몫** 기준. 모임 초대는 친구만.
- 소비 점수 산식(`Data.score`)은 임시 값이다(기획안 11장 #3 미정).

### 알려진 "가짜" 구현 (Firebase 연동 시 교체 대상)
`site/README.md`의 목록이 기준이다. 요약: localStorage 인증/데이터, 클라이언트에서만 검사하는 돈죠·AI 한도, 평문 비밀번호, 탭 간 인앱 배너로 대체된 푸시. 서버 강제가 필요한 규칙을 클라이언트 코드에 새로 추가할 때는 이 한계를 염두에 둔다.

### 외부 연동 지점
- **AI**: `config.js`의 `AI_ENDPOINT`가 비어 있으면 브라우저 안의 말투 템플릿(`screens-b.js`의 `AI.comment`)으로 코멘트를 만든다. 값이 있으면 `{summary, tone, custom}`을 POST하며, 응답 형식은 `AI.comment` 구현을 확인할 것. **API 키는 절대 클라이언트 코드에 넣지 않는다**(서버/Functions 전용).
- **토스 송금**: `lib.js`의 `tossUrl` 한 곳에서만 `supertoss://send?...` 스킴을 만든다(비공식 스킴). 은행명 매핑은 `BANKS[].toss`이며 실기기 검증이 필요하다. 토스 버튼에는 항상 '계좌 복사'를 병행한다.
- **시연 모드**: `config.js`의 `DEMO_MODE`(테스트 계정·계정 전환 노출), `TODAY`(시연용 '오늘' = `2026-10-16`). 돈죠·AI 한도는 `TODAY`가 아니라 실제 날짜(`realToday()`)를 쓰므로 둘을 혼동하지 않는다.

## 협업 규칙 (개발계획.md 11장)

브랜치 `main`(배포)/`develop`/`feature/*`, PR 리뷰 후 병합. 커밋 접두사는 `feat:` `fix:` `refactor:` `docs:` `test:`.
