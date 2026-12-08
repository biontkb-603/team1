# 작업 기록

## 2026-11-17

### 1. CLAUDE.md 작성 (`43ec836`)
- 저장소 구조와 `site/` 프로토타입 아키텍처를 분석해 `CLAUDE.md`를 한국어로 작성했다.
- 주요 내용: 전역 스크립트 로드 순서, `Data.*` 데이터 계층(Firebase 교체 지점), `SCREENS`/`ENTER`/`AFTER`/`A`/`F` 화면 패턴, 도메인 규칙(분할·상태 전이·돈죠·AI 한도), 알려진 가짜 구현, 토스·AI 연동 지점.

### 2. 개발계획 검토 (문서 변경 없음)
- `개발계획.md`로 `기획안.md`를 구현할 수 있는지 검토했다. 큰 틀은 가능하다고 판단했다.
- 발견한 문제:
  - 계획의 ES Modules·폴더 구조가 실제 코드(전역 스크립트)와 다르다.
  - `Data.*`가 동기 함수라 Firebase(비동기) 전환 설계가 필요하다.
  - Firebase Auth는 6자 이상 비밀번호를 요구해 테스트 계정 `1234`를 쓸 수 없다.
  - 다른 사용자 알림·친구 수락을 처리할 Functions 트리거가 빠져 있다.
  - 계좌번호 "같은 모임 멤버" 보안 규칙은 규칙만으로 만들 수 없다.
  - 계정 탈퇴, 1:1 문의, 월간 AI 분석 정책이 계획에 없다.
- 결정: 지금은 1차 MVP 범위라 Firebase 연동은 보류하고 현재 localStorage 구조를 그대로 MVP로 쓴다.

### 3. PDF 대비 MVP 검증
- `엔빵이 v2.pdf` 36화면과 `site/` 구현을 대조했다. 화면 구성은 모두 대응된다.
- Node에서 `lib.js`, `store.js` 로직을 테스트해 25개 항목이 통과했다.
  - 홈 낼 금액 23,000원 / 받을 금액 22,500원, 우리집 8,000원, 잔돈 결제자 부담, 상태 전이, 돈죠 3회 제한, 친구 검색·수락, 점수 88/42, 토스 URL.
- 헤드리스 브라우저로 전체 라우트를 순회하는 검증은 권한 거부로 실행하지 못했다.

### 4. PDF 이미지 적용 (`6b0ca8a`)
- PDF가 벡터 형식이라 내장 이미지가 없어서, 페이지를 300dpi로 렌더링한 뒤 영역을 잘라 배경을 투명 처리했다.
- `site/img/`에 추가:

  | 파일 | 출처(PDF 쪽) | 사용처 |
  |---|---|---|
  | `logo.png`, `tagline.png`, `hero.png` | 1쪽 | 로그인 화면 |
  | `wordmark.png` | 5쪽 | 홈 상단 글자 로고 |
  | `char.png` | 25쪽 | 아바타, 알림·AI 아이콘 |
  | `icon-64/192/512.png` | `char.png`로 생성 | 파비콘, PWA 아이콘 |

- 코드 변경:
  - `lib.js`의 `charSvg`를 `charImg`로 교체(`ui.js`, `screens-a.js` 호출 포함).
  - 로그인과 홈 마크업, `app.css`, `index.html`, `manifest.json` 수정.
  - `site/README.md`에 이미지 출처 표 추가.
- 검증: JS 문법 검사 통과, 이미지 경로 확인, 헤드리스 Chrome 스크린샷으로 로그인·홈 화면 확인.
- 모임·정산·영수증·친구 등 나머지 화면은 열어 보지 않았다.

### 5. 커밋·푸시
- 커밋 2개(`43ec836` docs, `6b0ca8a` feat)를 `origin/main`에 푸시했다.
- `.DS_Store`는 커밋하지 않았다.

## 2026-12-08

### 1. 시연 영상·배포 방향 정리
- 시연 영상은 **제출용 mp4 파일** 하나만 있으면 된다. 공개 랜딩 페이지, OG 태그 같은 보강은 하지 않기로 했다.
- 배포는 Vercel 대신 **GitHub Pages**로 정했다. 빌드 없는 정적 사이트에 해시 라우팅이고 저장소가 공개라서 충분하다. 포기한 것은 Vercel의 PR별 미리보기 URL뿐이다.

### 2. 시연 영상 자동 녹화 (`1f7ce2e`)
- `demo/record.js`: Playwright로 시나리오를 실행해 `demo/out/enppangi-demo.mp4`(1920×1080, 약 1분 39초, H.264)를 만든다.
  - 실행: 루트에서 `npm install` 후 `npm run demo:record`. 느리게 찍으려면 `SPEED=1.3`.
  - 시나리오: 로그인 → 홈 → 모임별 송금 현황 → 정산 만들기(지호 제외, 47,000원 ÷ 3, 잔돈 결제자 부담) → 돈죠 → 민수 계정에서 '송금했어요' → 소연 계정에서 입금 확인 → 캘린더 → AI 분석·말투 변경.
  - 커서, 탭 효과, 단계 자막, 오프닝·엔딩 타이틀은 녹화할 때만 페이지에 주입한다. `site/` 코드는 바꾸지 않았다.
  - 매번 localStorage를 비우고 시드 데이터에서 시작하므로 같은 영상이 나온다.
- 문제와 해결:
  - Playwright 기본 녹화(`recordVideo`)는 비트레이트가 약 1Mbps로 고정되어 글자가 뭉개졌다. 그래서 Chrome 화면 캡처(CDP screencast) JPEG 프레임을 ffmpeg(`ffmpeg-static`)로 직접 인코딩하도록 바꿨다.
  - 소연 계정으로 돌아오면 홈에 예전 돈죠 배너가 떠서 종 아이콘을 가렸다. 배너를 닫고 종을 누르도록 고쳤다.
  - 자막 제목의 줄바꿈이 적용되지 않던 문제를 CSS `white-space: pre-line`으로 고쳤다.
- 검증: 스크립트가 끝까지 실행되는 것을 확인했다. 5초 간격 프레임으로 장면과 글자 선명도를 확인했다. 영상 전체를 재생해 보지는 않았다.
- `package.json`(개발 도구 `playwright`, `ffmpeg-static`)과 `.gitignore`(`node_modules/`, `demo/out/`, `.DS_Store`)를 추가했다. 영상 파일은 커밋하지 않는다.

### 3. GitHub Pages 배포
- `.github/workflows/pages.yml`: `main`에 `site/**` 변경이 푸시되면 `site/` 폴더를 그대로 배포한다.
- `site/README.md`에 배포 방법과 녹화 방법을 추가했다.
- 배포 주소: https://biontkb-603.github.io/team1/
- 병합 직후 첫 실행은 Pages가 꺼져 있어 실패했다. API로 Pages를 켜고(소스: GitHub Actions) 다시 실행해 성공했다.
- 검증: 배포된 사이트를 헤드리스 Chrome으로 열어 `soyeon_0312` 로그인, 홈 화면, 이미지 로드를 확인했다. 스크립트 오류는 없었다.

### 4. 커밋·PR·병합
- `feature/demo-video` 브랜치에서 커밋하고 PR #1을 만들어 `main`에 병합했다(병합 커밋 `8960095`). 원격에 `develop` 브랜치가 없어서 대상은 `main`이다.
- 푸시 인증 문제:
  - 키체인에 저장된 HTTPS 인증 정보가 만료되어 있었다.
  - `manizu2424` 계정은 이 저장소에 읽기 권한만 있다.
  - 사용자가 `gh auth login`으로 `biontkb-603` 계정에 로그인하고 `gh auth refresh -s workflow`로 워크플로 권한을 추가한 뒤 푸시했다.
  - 푸시할 때 쓴 명령: `git -c credential.helper= -c 'credential.helper=!gh auth git-credential' push ...`. 전역 git 설정은 바꾸지 않았다.

## 남은 일 / 참고
- 브라우저에서 전체 화면을 직접 훑어보며 PDF와 비교하기.
- 원본 이미지가 저해상도라 크게 확대하면 흐릿하다. 고해상도 원본이 생기면 `img/`를 교체한다.
- Firebase 연동은 MVP 이후로 미뤘다. 착수 전 `개발계획.md`를 위의 문제점을 반영해 개정한다.
- 시연 영상을 제출 전에 처음부터 끝까지 재생해 확인하기. 화면이 바뀌면 `npm run demo:record`로 다시 녹화한다(시나리오의 선택자도 함께 수정).
- Pages 워크플로 실행 시 Node.js 20 지원 종료 경고가 나온다. 지금은 동작에 문제가 없고, actions 버전을 올리면 사라진다.
