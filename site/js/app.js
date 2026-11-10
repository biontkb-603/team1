/* app.js — 시작점 */
dbLoad();
if (!location.hash) location.hash = Data.me() ? '#/home' : '#/login';
onRoute();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) { /* FCM 웹 푸시용 서비스 워커는 Firebase 연동 단계에서 등록 */ }
