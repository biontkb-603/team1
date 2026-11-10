/* 설정 — Firebase / AI 연동 시 여기만 채우면 됩니다.
 * AI_ENDPOINT: Cloud Function(analyze) URL. 비어 있으면 브라우저 안의 말투 템플릿으로 코멘트를 만듭니다.
 *              (API 키는 절대 이 파일에 넣지 마세요. 서버(Functions)에만 보관)
 * AI_DAILY_LIMIT: 사용자당 하루 AI 감정 횟수 (실서비스에서는 서버에서 강제)
 * NUDGE_DAILY_LIMIT: 돈죠 하루 횟수 (정산 건 × 대상자별)
 */
window.ENPPANG_CONFIG = {
  AI_ENDPOINT: '',
  AI_DAILY_LIMIT: 5,
  NUDGE_DAILY_LIMIT: 3,
  DEMO_MODE: true,          // 로그인 화면의 테스트 계정, 설정의 계정 전환 노출
  TODAY: '2026-10-16'       // 시연용 '오늘'(설계 화면 기준). 실서비스에서는 실제 날짜 사용
};
