# 엔빵이 — 사이트 (프론트엔드)

v2 화면 36장 기준 구현. 빌드 도구 없이 `app.html`을 브라우저로 열면 동작합니다. `index.html`은 소개 페이지(사이트 소개 · 시연 영상 · 직접 시연해보기)입니다. (모바일 크기 화면 권장)

## 실행
- `app.html` 더블클릭, 또는 `npx serve site` / VS Code Live Server
- 테스트 계정: `soyeon_0312` / `1234` (그 외 `minsu_99`, `jieun_21`, `jiho_07`, `hana_77` 모두 비밀번호 `1234`)
- 친구 추가 테스트: `taeyang_01`, `mina_22` 검색

## 두 계정 실시간 시연
브라우저 탭 2개를 열어 각각 다른 계정으로 로그인하세요. 한 탭에서 돈죠·송금했어요·정산 등록을 하면
다른 탭에 알림 배너와 화면 갱신이 바로 반영됩니다. (같은 브라우저의 localStorage 공유)

## 구조
| 파일 | 역할 |
|---|---|
| `js/config.js` | 설정 (AI 엔드포인트, 돈죠/AI 일 한도, 시연 모드) |
| `js/lib.js` | 분할 계산, 토스 딥링크, 은행, 포맷, 아바타 |
| `js/store.js` | **데이터 계층(Data.*)** — 현재 localStorage. Firebase로 교체할 지점 |
| `js/ui.js` | 라우터, 시트, 토스트, 이벤트 위임 |
| `js/screens-a/b/c.js` | 화면 (계정·홈·모임·알림 / 정산·영수증·캘린더·AI / 프로필·친구·설정) |

## 이미지 (`img/`)
`엔빵이 v2.pdf`의 화면에서 잘라 배경을 투명 처리한 PNG입니다. 원본이 저해상도 래스터라 크게 확대하면 흐릿합니다.
| 파일 | 출처(PDF 쪽) | 사용처 |
|---|---|---|
| `logo.png`, `tagline.png`, `hero.png` | 1쪽 로그인 | 로그인 화면 |
| `wordmark.png` | 5쪽 홈 | 홈 상단 '엔빵이' 글자 |
| `char.png` | 25쪽 프로필 아바타 | 기본 아바타, 알림·AI 말풍선 아이콘 (`lib.js`의 `charImg`) |
| `icon-*.png` | `char.png`로 생성 | 파비콘, PWA 아이콘 |

## 아직 가짜인 부분 (Firebase 연동 시 교체 — 개발계획.md 참고)
- 로그인/데이터가 브라우저 localStorage → Firebase Auth/Firestore
- 돈죠·AI 일 한도가 클라이언트에서만 검사 → Cloud Functions에서 강제
- AI 코멘트가 브라우저 안의 말투 템플릿 → `config.js`의 `AI_ENDPOINT`에 Functions URL 지정하면 호출 (API 키는 서버에만)
- 푸시 알림 → 현재는 같은 브라우저 탭 간 인앱 배너만. FCM 연동 필요
- 비밀번호가 평문 저장 → Firebase Auth 사용 시 해결

## 토스 결제
`supertoss://send?bank=&accountNo=&amount=` (비공식). 은행명 매핑(`lib.js`의 BANKS[].toss)은 실기기 검증 필요.
토스 앱이 없으면 열리지 않으므로 '계좌 복사'를 항상 함께 제공합니다.

## 배포 (GitHub Pages)
`main`에 `site/` 변경이 푸시되면 `.github/workflows/pages.yml`이 `site/` 폴더를 그대로 배포합니다.
최초 1회 저장소 **Settings → Pages → Source: GitHub Actions**로 설정해야 합니다.
주소: https://biontkb-603.github.io/team1/

## 시연 영상 녹화
저장소 루트에서 `npm install` 후 `npm run demo:record` → `demo/out/enppangi-demo.mp4` (1920×1080, 약 1분 40초).
소개 페이지의 영상을 바꾸려면 결과 파일을 `site/media/demo.mp4`로 복사해 커밋하세요.
시나리오는 `demo/record.js`의 `scenario()`에 있습니다. 화면 문구나 선택자를 바꾸면 이 파일도 함께 고쳐 주세요.
매번 시드 데이터에서 시작하므로 같은 영상이 나옵니다.
효과음(탭·키 입력·알림·완료음)은 `demo/sfx.js`가 코드로 합성해 녹화 중 기록한 이벤트 시각(`demo/out/events.json`)에 맞춰 넣습니다. 효과음만 들어 보려면 `node demo/sfx.js demo/out/sfx-preview.wav`.

배경음악은 `demo/bgm.mp3`에 두면 들어갑니다. 라이선스상 원본 음원은 재배포할 수 없어 **저장소에 올리지 않습니다**(`.gitignore`의 `*.mp3`). 현재 영상의 곡은 Pixabay의 tatamusic "Cute Cute Music"(590376)이며, 다시 녹화하는 사람은 직접 내려받아 `demo/bgm.mp3`로 저장하세요.
곡이 영상보다 짧으면 끝의 조용한 꼬리를 잘라 내고 처음과 3초 크로스페이드로 이어 붙입니다.

소리만 바꿀 때는 다시 녹화하지 말고 `npm run demo:mix`(마지막 녹화의 `video-only.mp4`와 `events.json` 사용).
- `BGM_VOL=0.3 npm run demo:mix` 배경음악 볼륨(기본 0.22), `BGM=0` 배경음악 없이, `BGM=경로` 다른 곡, `SFX=0` 효과음 없이 느리게 찍으려면 `SPEED=1.3 npm run demo:record`.
