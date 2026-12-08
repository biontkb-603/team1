/* demo/record.js — 엔빵이 시연 영상 자동 녹화
 *
 * 실행: npm run demo:record   (처음 한 번 npm install)
 * 결과: demo/out/enppangi-demo.mp4  (1920×1080, 가운데 폰 화면 + 좌우 단계 자막)
 *
 * Playwright 기본 녹화(recordVideo)는 비트레이트가 낮아 글자가 뭉개지므로,
 * Chrome 화면 캡처(CDP screencast)로 프레임을 받아 ffmpeg로 직접 인코딩한다.
 *
 * 효과음: 녹화 중 탭·키 입력·토스트·알림 배너·타이틀 시각을 기록하고(demo/out/events.json),
 * demo/sfx.js가 합성한 효과음을 그 시각에 얹어 오디오 트랙으로 합친다. 소리 없이 만들려면 SFX=0.
 *
 * - site/ 코드는 건드리지 않는다. 커서·탭 효과·자막은 녹화할 때만 페이지에 주입한다.
 * - 매번 localStorage를 비우고 시드 데이터에서 시작하므로 같은 영상이 나온다.
 * - 시나리오를 바꾸려면 아래 SCENARIO 부분만 고치면 된다.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');
const ffmpeg = require('ffmpeg-static');
const { renderTrack } = require('./sfx');

/* 효과음 이벤트: 실제 시각(초)으로 기록했다가 영상 첫 프레임 기준으로 바꾼다 */
const EVENTS = [];
const ev = kind => EVENTS.push({ wall: Date.now() / 1000, kind });
const toastKind = (cls, text) => /banner/.test(cls) ? 'notify'
  : /콕 찔렀/.test(text) ? 'nudge' : /입금을 확인|정산을 만들었/.test(text) ? 'success' : 'toast';

const ROOT = path.join(__dirname, '..', 'site');
const OUT = path.join(__dirname, 'out');
const W = 1920, H = 1080;
const SPEED = Number(process.env.SPEED || 1);   // 1보다 크면 대기 시간이 길어진다(느리게)

/* ---------- site/ 정적 서버 ---------- */
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.json': 'application/json' };
function serve() {
  const srv = http.createServer((req, res) => {
    const p = decodeURIComponent(req.url.split('?')[0]);
    const f = path.join(ROOT, p === '/' ? 'index.html' : p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise(r => srv.listen(0, '127.0.0.1', () => r(srv)));
}

/* ---------- 녹화용 오버레이 (커서, 탭 물결, 단계 자막) ---------- */
const STEPS = ['로그인', '모임 정산 현황', '정산 만들기', '돈죠 보내기', '송금했어요', '입금 확인', '캘린더', 'AI 지출 분석'];
const OVERLAY = `(() => {
  const STEPS = ${JSON.stringify(STEPS)};
  const css = \`
    .site-nav{display:none!important} #app{margin-top:0!important;height:min(900px,96dvh)!important}
    #demo-cursor{position:fixed;left:0;top:0;width:26px;height:26px;margin:-13px 0 0 -13px;border-radius:50%;background:rgba(90,69,40,.35);border:2px solid rgba(255,255,255,.9);box-shadow:0 2px 8px rgba(0,0,0,.25);pointer-events:none;z-index:99999;transition:transform .12s}
    #demo-cursor.down{transform:scale(.75)}
    .demo-ripple{position:fixed;width:20px;height:20px;margin:-10px 0 0 -10px;border-radius:50%;border:3px solid #F2C94C;pointer-events:none;z-index:99998;animation:demo-rip .6s ease-out forwards}
    @keyframes demo-rip{to{transform:scale(3.4);opacity:0}}
    #demo-cap{position:fixed;left:150px;top:50%;transform:translateY(-50%);width:520px;pointer-events:none;z-index:99997;font-family:'Noto Sans KR',sans-serif;color:#5A4528}
    #demo-cap .n{display:inline-block;background:#5A4528;color:#FFF6D9;font-weight:900;font-size:22px;border-radius:999px;padding:6px 18px;margin-bottom:22px}
    #demo-cap h1{font-family:'Jua','Noto Sans KR',sans-serif;font-weight:400;font-size:64px;line-height:1.15;margin:0 0 20px;white-space:pre-line;word-break:keep-all}
    #demo-cap p{font-size:26px;line-height:1.6;margin:0;color:#7a6440;white-space:pre-line}
    #demo-cap.fade{animation:demo-in .5s ease-out}
    @keyframes demo-in{from{opacity:0;transform:translate(-20px,-50%)}to{opacity:1;transform:translate(0,-50%)}}
    #demo-steps{position:fixed;right:150px;top:50%;transform:translateY(-50%);pointer-events:none;z-index:99997;font-family:'Noto Sans KR',sans-serif;list-style:none;margin:0;padding:0}
    #demo-steps li{display:flex;align-items:center;gap:16px;font-size:24px;color:#B5A57A;margin:14px 0;font-weight:500;transition:all .3s}
    #demo-steps li i{width:34px;height:34px;border-radius:50%;border:2px solid #D8C992;display:grid;place-items:center;font-style:normal;font-size:16px;font-weight:900}
    #demo-steps li.done{color:#8A7650} #demo-steps li.done i{background:#D8C992;color:#fff;border-color:#D8C992}
    #demo-steps li.on{color:#5A4528;font-weight:900;font-size:28px} #demo-steps li.on i{background:#F2C94C;border-color:#F2C94C;color:#5A4528}
    #demo-title{position:fixed;inset:0;z-index:100000;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#FFF6D9;font-family:'Jua','Noto Sans KR',sans-serif;color:#5A4528;transition:opacity .8s}
    #demo-title img{width:200px;margin-bottom:26px} #demo-title .w{width:440px;margin-bottom:22px}
    #demo-title p{font-family:'Noto Sans KR',sans-serif;font-size:30px;color:#7a6440;margin:0}
    #demo-title.hide{opacity:0}\`;
  addEventListener('DOMContentLoaded', () => {
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    const c = document.createElement('div'); c.id = 'demo-cursor'; c.style.display = 'none'; document.body.appendChild(c);
    addEventListener('mousemove', e => { c.style.display = ''; c.style.left = e.clientX + 'px'; c.style.top = e.clientY + 'px'; }, true);
    addEventListener('mousedown', e => {
      c.classList.add('down');
      const r = document.createElement('div'); r.className = 'demo-ripple'; r.style.left = e.clientX + 'px'; r.style.top = e.clientY + 'px';
      document.body.appendChild(r); setTimeout(() => r.remove(), 700);
    }, true);
    addEventListener('mouseup', () => c.classList.remove('down'), true);
    // 토스트·알림 배너가 뜨는 순간을 녹화 스크립트에 알려 효과음을 붙인다
    const tr = document.getElementById('toast-root');
    if (tr && window.__sfx) new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => n.className && window.__sfx(n.className, n.textContent)))).observe(tr, { childList: true });
  });
  window.__demo = {
    caption(i, title, desc) {
      let cap = document.getElementById('demo-cap');
      if (!cap) { cap = document.createElement('div'); cap.id = 'demo-cap'; document.body.appendChild(cap); }
      cap.innerHTML = '<span class="n">STEP ' + (i + 1) + '</span><h1>' + title + '</h1><p>' + desc + '</p>';
      cap.classList.remove('fade'); void cap.offsetWidth; cap.classList.add('fade');
      let ul = document.getElementById('demo-steps');
      if (!ul) { ul = document.createElement('ul'); ul.id = 'demo-steps'; document.body.appendChild(ul); }
      ul.innerHTML = STEPS.map((s, k) => '<li class="' + (k < i ? 'done' : k === i ? 'on' : '') + '"><i>' + (k < i ? '✓' : k + 1) + '</i>' + s + '</li>').join('');
    },
    title(sub) {
      const t = document.createElement('div'); t.id = 'demo-title';
      t.innerHTML = '<img src="img/char.png" alt=""><img class="w" src="img/wordmark.png" alt=""><p>' + sub + '</p>';
      document.body.appendChild(t); return true;
    },
    hideTitle() { const t = document.getElementById('demo-title'); if (t) { t.classList.add('hide'); setTimeout(() => t.remove(), 900); } },
    clearCaption() { ['demo-cap', 'demo-steps'].forEach(id => { const e = document.getElementById(id); if (e) e.remove(); }); }
  };
})();`;

/* ---------- 조작 도우미 ---------- */
function helpers(page) {
  const wait = ms => page.waitForTimeout(ms * SPEED);
  let cur = { x: W / 2, y: H / 2 };
  async function moveTo(x, y) {
    const d = Math.hypot(x - cur.x, y - cur.y);
    await page.mouse.move(x, y, { steps: Math.max(12, Math.min(45, Math.round(d / 12))) });
    cur = { x, y };
  }
  /* 화면 안으로 부드럽게 스크롤한 뒤 커서를 옮겨 클릭 */
  async function tap(sel, { pause = 700 } = {}) {
    const loc = page.locator(sel).first();
    await loc.waitFor({ state: 'visible' });
    const moved = await loc.evaluate(el => {
      const r = el.getBoundingClientRect(), s = document.getElementById('screen');
      const box = s.getBoundingClientRect(), bottom = box.bottom - 90;   // 탭바 높이만큼 여유
      if (s.contains(el) && (r.top < box.top + 20 || r.bottom > bottom)) {
        s.scrollTo({ top: s.scrollTop + r.top - box.top - box.height / 2 + r.height / 2, behavior: 'smooth' }); return true;
      }
      return false;
    });
    if (moved) await page.waitForTimeout(700);
    const b = await loc.boundingBox();
    await moveTo(b.x + b.width / 2, b.y + b.height / 2);
    await page.waitForTimeout(220);
    ev('tap'); await page.mouse.down(); await page.waitForTimeout(90); await page.mouse.up();
    await wait(pause);
  }
  async function type(sel, text, { pause = 500 } = {}) {
    await tap(sel, { pause: 250 });
    for (const ch of text) { ev('key'); await page.keyboard.type(ch); await page.waitForTimeout(110); }
    await wait(pause);
  }
  async function scroll(to, ms = 1200) {
    await page.evaluate(t => { const s = document.getElementById('screen'); s.scrollTo({ top: t === 'end' ? s.scrollHeight : t, behavior: 'smooth' }); }, to);
    await wait(ms);
  }
  const caption = async (i, title, desc) => { await page.evaluate(a => window.__demo.caption(...a), [i, title, desc]); await wait(900); };
  return { wait, tap, type, scroll, caption, moveTo };
}

/* ---------- 시나리오 ---------- */
async function scenario(page) {
  const { wait, tap, type, scroll, caption, moveTo } = helpers(page);

  // 오프닝
  ev('intro'); await page.evaluate(() => window.__demo.title('모임 정산, 1/n로 깔끔하게'));
  await wait(2600);
  await page.evaluate(() => window.__demo.hideTitle());
  await wait(900);

  // 1. 로그인
  await caption(0, '로그인', '아이디와 비밀번호로 시작해요.\n테스트 계정: soyeon_0312');
  await type('#lg-id', 'soyeon_0312');
  await type('#lg-pw', '1234');
  await tap('[data-a="login"]', { pause: 600 });

  // 2. 홈 → 모임
  await caption(1, '한눈에 보는\n정산 현황', '내가 낼 돈과 받을 돈,\n미정산 건수를 바로 확인해요.\n친구가 보낸 돈죠는 알림으로 와요.');
  await wait(3200);
  await tap('[data-h="#/group/g1"]', { pause: 600 });
  await caption(1, '모임별\n송금 매트릭스', '항목마다 누가 냈는지\n✓ 완료 · ••• 확인 중 · ✕ 미납으로\n한눈에 보여요.');
  await wait(3000);

  // 3. 정산 만들기
  await tap('[data-h="#/pay-new/g1"]', { pause: 500 });
  await caption(2, '정산 만들기', '이름·카테고리·금액만 넣으면\n1/n이 자동으로 계산돼요.');
  await tap('[data-a="sn-cat"][data-n="배달·외식"]', { pause: 400 });
  await type('[data-in="snew.title"]', '곱창 먹방');
  await type('[data-in="snew.total"]', '47000', { pause: 900 });
  await caption(2, '참여자 선택', '안 먹은 사람은 빼고 나눠요.\n나누어떨어지지 않는 잔돈은\n결제한 사람이 부담해요.');
  await tap('[data-a="sn-part"][data-id="jiho_07"]', { pause: 2200 });
  await tap('[data-a="sn-submit"]', { pause: 1200 });

  // 4. 돈죠
  await scroll(0, 400);
  await caption(3, '돈죠 보내기', '아직 안 보낸 친구를 콕 찔러요.\n같은 정산에 하루 3번까지만\n보낼 수 있어요.');
  await wait(1200);
  await tap('[data-a="rc-nudge"][data-u="minsu_99"]', { pause: 2400 });

  // 5. 민수 계정: 알림 받고 송금했어요
  await caption(4, '친구 화면에서는', '민수 계정으로 바꿔 볼게요.\n돈죠 알림을 누르면\n바로 영수증으로 이동해요.');
  await tap('#tabbar a[data-tab="me"]', { pause: 500 });
  await tap('[data-h="#/settings"]', { pause: 500 });
  await tap('[data-a="demo-switch"][data-id="minsu_99"]', { pause: 1400 });
  await tap('.banner', { pause: 900 });
  await caption(4, '송금했어요', '계좌 복사·토스로 송금한 뒤\n‘송금했어요’를 누르면\n결제자에게 알림이 가요.');
  await wait(1200);
  await tap('[data-a="rc-paid"]', { pause: 900 });
  await tap('[data-a="rc-paid-ok"]', { pause: 2200 });

  // 6. 소연 계정: 입금 확인
  await caption(5, '입금 확인', '결제자는 통장을 확인한 뒤\n‘입금 확인’을 눌러 마무리해요.');
  await tap('#tabbar a[data-tab="me"]', { pause: 400 });
  await tap('[data-h="#/settings"]', { pause: 400 });
  await tap('[data-a="demo-switch"][data-id="soyeon_0312"]', { pause: 1200 });
  // 홈 진입 시 뜨는 예전 돈죠 배너가 종 아이콘을 가리므로 닫고 진행
  await page.evaluate(() => document.querySelectorAll('.banner').forEach(b => b.remove()));
  await wait(300);
  await tap('[data-h="#/notifications"]', { pause: 1400 });
  await tap('.nitem.unread', { pause: 900 });
  await tap('[data-a="rc-confirm"][data-u="minsu_99"]', { pause: 2200 });

  // 7. 캘린더
  await caption(6, '캘린더', '날짜별로 어떤 정산이 있었는지\n색깔 점으로 모아 봐요.');
  await tap('#tabbar a[data-tab="cal"]', { pause: 1200 });
  await tap('[data-d="2026-10-12"]', { pause: 1600 });
  await tap('[data-d="2026-10-16"]', { pause: 1400 });
  await scroll('end', 2000);

  // 8. AI 분석
  await caption(7, 'AI 지출 분석', '이번 달 내 몫을 카테고리별로\n분석하고 소비 점수를 매겨요.');
  await tap('#tabbar a[data-tab="home"]', { pause: 500 });
  await tap('[data-h="#/group/g1"]', { pause: 500 });
  await tap('[data-h="#/analysis/g1"]', { pause: 2000 });
  await scroll(420, 1800);
  await scroll('end', 2200);
  await caption(7, 'AI 말투 설정', '다정하게, 팩폭으로, 귀엽게…\n원하는 말투로 코멘트를 받아요.');
  await tap('[data-a="tone-open"]', { pause: 900 });
  await tap('[data-a="tone-pick"][data-k="blunt"]', { pause: 700 });
  await tap('[data-a="tone-save"]', { pause: 900 });
  await scroll('end', 3200);

  // 엔딩
  await moveTo(W - 60, H - 60);
  ev('outro'); await page.evaluate(() => { window.__demo.clearCaption(); window.__demo.title('함께 쓰고, 깔끔하게 나눠요'); });
  await wait(3200);
}

/* ---------- 실행 ---------- */
(async () => {
  const frames = path.join(OUT, 'frames');
  fs.rmSync(frames, { recursive: true, force: true });
  fs.mkdirSync(frames, { recursive: true });
  const srv = await serve(), url = `http://127.0.0.1:${srv.address().port}/`;

  let browser;
  try { browser = await chromium.launch(); }
  catch (e) { console.log('Playwright 크로미움이 없어 설치된 Chrome으로 녹화합니다'); browser = await chromium.launch({ channel: 'chrome' }); }

  const ctx = await browser.newContext({ viewport: { width: W, height: H }, locale: 'ko-KR', timezoneId: 'Asia/Seoul' });
  await ctx.exposeBinding('__sfx', (src, cls, text) => ev(toastKind(cls, text)));
  await ctx.addInitScript(OVERLAY);
  // 첫 로드에서만 localStorage를 비워 항상 시드 데이터로 시작
  await ctx.addInitScript(() => { if (!sessionStorage.getItem('__demo_init')) { localStorage.clear(); sessionStorage.setItem('__demo_init', '1'); } });
  const page = await ctx.newPage();
  await page.goto(url + 'app.html#/login');
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);

  // 화면이 바뀔 때만 프레임이 오므로 타임스탬프를 같이 저장해 두었다가 길이를 맞춘다
  const cdp = await ctx.newCDPSession(page), list = [];
  cdp.on('Page.screencastFrame', async f => {
    const file = path.join(frames, String(list.length).padStart(6, '0') + '.jpg');
    list.push({ file, t: f.metadata.timestamp });
    fs.writeFileSync(file, Buffer.from(f.data, 'base64'));
    cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => { });
  });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 95, maxWidth: W, maxHeight: H, everyNthFrame: 1 });

  const t0 = Date.now();
  try { await scenario(page); }
  catch (e) { console.error('시나리오 실패:', e.message); await page.screenshot({ path: path.join(OUT, 'error.png') }); process.exitCode = 1; }
  await cdp.send('Page.stopScreencast');
  const tEnd = list.length ? list[list.length - 1].t + 0.5 : 0;
  await ctx.close(); await browser.close(); srv.close();

  console.log(`녹화 ${(Date.now() - t0) / 1000 | 0}초, 프레임 ${list.length}장 → mp4 변환 중…`);
  const concat = list.map((f, i) => `file '${f.file}'\nduration ${Math.max(0.001, (i + 1 < list.length ? list[i + 1].t : tEnd) - f.t).toFixed(4)}`).join('\n')
    + `\nfile '${list[list.length - 1].file}'\n`;
  const listFile = path.join(frames, 'list.txt');
  fs.writeFileSync(listFile, concat);
  const mp4 = path.join(OUT, 'enppangi-demo.mp4'), silent = path.join(OUT, 'video-only.mp4');
  // 제출용으로 어디서나 재생되는 H.264/yuv420p, 30fps 고정
  execFileSync(ffmpeg, ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', listFile,
    '-vf', 'fps=30,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-tune', 'stillimage', '-movflags', '+faststart', '-an', silent]);
  fs.rmSync(frames, { recursive: true, force: true });

  // 효과음 트랙: 이벤트 시각을 영상 첫 프레임 기준으로 바꿔 합성한 뒤 영상과 합친다
  const start = list[0].t, duration = tEnd - start;
  // 첫 프레임보다 살짝 먼저 기록된 이벤트(오프닝)는 0초로 당긴다
  const events = EVENTS.map(e => ({ t: +Math.max(0, e.wall - start).toFixed(3), kind: e.kind, raw: e.wall - start }))
    .filter(e => e.raw > -1 && e.t < duration).map(({ t, kind }) => ({ t, kind }));
  fs.writeFileSync(path.join(OUT, 'events.json'), JSON.stringify(events, null, 1));
  if (process.env.SFX === '0') fs.renameSync(silent, mp4);
  else {
    const wav = path.join(OUT, 'sfx.wav');
    fs.writeFileSync(wav, renderTrack(events, duration));
    execFileSync(ffmpeg, ['-y', '-loglevel', 'error', '-i', silent, '-i', wav, '-map', '0:v', '-map', '1:a',
      '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', mp4]);
    fs.rmSync(silent); fs.rmSync(wav);
  }
  const count = events.reduce((a, e) => (a[e.kind] = (a[e.kind] || 0) + 1, a), {});
  console.log('효과음:', JSON.stringify(count));
  console.log('완료:', mp4);
})();
