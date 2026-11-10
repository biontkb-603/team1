/* ui.js — 라우터, 시트, 토스트, 공통 컴포넌트, 이벤트 위임 */
const A = {};            // data-a 액션 핸들러
const SCREENS = {};      // 화면: (…params) => html
const ENTER = {};        // 화면 진입 시 1회 초기화
const AFTER = {};        // 렌더 직후 훅
const F = {};            // 화면 임시 상태(폼 등)

const ROUTES = [
  ['login', /^\/login$/], ['signup', /^\/signup$/], ['home', /^\/home$/], ['group', /^\/group\/([^/]+)$/], ['group-new', /^\/group-new$/],
  ['pay', /^\/pay$/], ['pay-new', /^\/pay-new(?:\/([^/]+))?$/], ['receipt', /^\/receipt\/([^/]+)$/], ['calendar', /^\/calendar$/],
  ['analysis', /^\/analysis\/([^/]+)$/], ['me', /^\/me$/], ['me-info', /^\/me\/info$/], ['friends', /^\/friends$/],
  ['friend-add', /^\/friends\/add$/], ['friend', /^\/friend\/([^/]+)$/], ['settings', /^\/settings$/],
  ['settings-noti', /^\/settings\/noti$/], ['notifications', /^\/notifications$/]
];
const TAB_OF = {
  home: 'home', group: 'home', 'group-new': 'home', notifications: 'home', analysis: 'home',
  pay: 'pay', 'pay-new': 'pay', receipt: 'pay', calendar: 'cal',
  me: 'me', 'me-info': 'me', friends: 'me', 'friend-add': 'me', friend: 'me', settings: 'me', 'settings-noti': 'me'
};
const FORM_ROUTES = ['signup', 'pay-new', 'group-new', 'me-info', 'friend-add', 'login'];
let CUR = { name: 'login', params: [] };

function parseRoute() {
  const path = (location.hash || '#/').slice(1) || '/';
  for (const [name, re] of ROUTES) { const m = path.match(re); if (m) return { name, params: m.slice(1).map(decodeURIComponent) }; }
  return null;
}
function go(h) { if (location.hash === h) onRoute(); else location.hash = h; }
function onRoute() {
  let r = parseRoute(); const me = Data.me();
  if (!r) r = { name: me ? 'home' : 'login', params: [] };
  if (!me && !['login', 'signup'].includes(r.name)) r = { name: 'login', params: [] };
  if (me && ['login', 'signup'].includes(r.name)) r = { name: 'home', params: [] };
  CUR = r;
  if (ENTER[r.name]) ENTER[r.name](...r.params);
  render(true);
}
function render(resetScroll) {
  const el = $('#screen'), top = el.scrollTop;
  el.innerHTML = SCREENS[CUR.name](...CUR.params);
  el.scrollTop = resetScroll ? 0 : top;
  const tab = $('#tabbar'), t = TAB_OF[CUR.name];
  tab.hidden = !t;
  $$('#tabbar a', tab).forEach(a => a.classList.toggle('on', a.dataset.tab === t));
  if (AFTER[CUR.name]) AFTER[CUR.name](...CUR.params);
}

/* ---------- 토스트 / 배너 ---------- */
function toastMsg(text) {
  const d = document.createElement('div'); d.className = 'toast'; d.textContent = text;
  $('#toast-root').appendChild(d); setTimeout(() => d.remove(), 2300);
}
function notifIcon(n, size = 48) {
  const i = n.icon || {};
  if (i.u && DB.users[i.u]) return avatarHtml(DB.users[i.u], size);
  if (i.e) return `<span class="av" style="width:${size}px;height:${size}px;background:${i.bg || iconBg(i.e)};font-size:${size * .46}px">${esc(i.e)}</span>`;
  return `<span class="av" style="width:${size}px;height:${size}px;background:#FDEDBF">${charSvg(Math.round(size * .78))}</span>`;
}
function banner(n) {
  const d = document.createElement('div'); d.className = 'banner';
  d.innerHTML = `${notifIcon(n, 48)}<div><b>${esc(n.title)}</b><p>${esc(n.body)}</p></div>`;
  d.onclick = () => { d.remove(); openNotif(n); };
  $('#toast-root').appendChild(d); setTimeout(() => d.remove(), 4300);
  if (navigator.vibrate && Data.me() && Data.me().settings.vibrate) navigator.vibrate(60);
}
function openNotif(n) {
  const me = Data.me(); Data.readNotif(me.id, n.id); const r = n.ref || {};
  if (r.sid) go('#/receipt/' + r.sid);
  else if (r.tab === 'req') { F.friendTab = 'req'; go('#/friends'); }
  else if (r.gid) go('#/analysis/' + r.gid);
  else render();
}
/* 새 알림이 오면(다른 탭에서 발생) 푸시처럼 배너로 알림 */
function announceNew(beforeIds) {
  const me = Data.me(); if (!me) return;
  const s = me.settings;
  Data.notifications(me.id).filter(n => !n.read && !beforeIds.has(n.id)).reverse().forEach(n => {
    const k = Data.settingKey(n.type);
    if (s.push && (!k || s[k])) banner(n);
  });
}

/* ---------- 시트 ---------- */
function openSheet(html, cls = '') {
  const root = $('#sheet-root');
  root.innerHTML = `<div class="backdrop" data-a="sheet-close"></div><div class="sheet ${cls}" role="dialog">${html}</div>`;
  root.classList.add('on');
}
function closeSheet() { const r = $('#sheet-root'); r.classList.remove('on'); r.innerHTML = ''; }
const sheetHead = (title, sub) => `<div class="sheet-h"><div><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div><button class="ib" data-a="sheet-close" aria-label="닫기">${ic('close', 24)}</button></div>`;

/* ---------- 공통 컴포넌트 ---------- */
const hdr = (title, o = {}) => `<header class="hdr">${o.back === false ? '' : `<button class="ib" data-a="back" data-fb="${o.fb || '#/home'}" aria-label="뒤로">${ic('back', 24)}</button>`}<div class="hdr-t"><h1>${title}</h1>${o.sub ? `<p>${o.sub}</p>` : ''}</div>${o.right || ''}</header>`;
const empty = (emo, text) => `<div class="empty"><div>${emo}</div><p>${text}</p></div>`;
const badge = n => n > 0 ? `<span class="nb">${n}</span>` : '';
const toggle = (k, on, dis) => `<button class="tg ${on ? 'on' : ''}" data-a="tog" data-k="${k}" ${dis ? 'disabled' : ''} role="switch" aria-checked="${on}"><i></i></button>`;
const stateIcon = (st, size = 40, flat) => {
  if (st === 'none') return `<span class="cell none" style="width:${size}px;height:${size}px">–</span>`;
  if (st === 'paid') return `<span class="cell ok${flat ? ' flat' : ''}" style="width:${size}px;height:${size}px">${ic('check', size * .45)}</span>`;
  if (st === 'pending') return `<span class="cell wait" style="width:${size}px;height:${size}px">•••</span>`;
  return `<span class="cell no" style="width:${size}px;height:${size}px">${ic('close', size * .4)}</span>`;
};

/* ---------- 이벤트 위임 ---------- */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-a]');
  if (t && A[t.dataset.a]) { e.preventDefault(); A[t.dataset.a](t, e); }
});
document.addEventListener('input', e => {
  const p = e.target.dataset && e.target.dataset.in; if (!p) return;
  const [obj, key] = p.split('.');
  if (!key) F[obj] = e.target.value;
  else if (e.target.dataset.num) { const v = e.target.value.replace(/\D/g, ''); e.target.value = v ? Number(v).toLocaleString('ko-KR') : ''; (F[obj] = F[obj] || {})[key] = v; }
  else (F[obj] = F[obj] || {})[key] = e.target.value;
  if (A['in:' + p]) A['in:' + p](e.target);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeSheet();
  if (e.key === 'Enter' && e.target.dataset && e.target.dataset.enter && A[e.target.dataset.enter]) A[e.target.dataset.enter](e.target, e);
});
document.addEventListener('change', e => { if (e.target.dataset && e.target.dataset.change && A[e.target.dataset.change]) A[e.target.dataset.change](e.target, e); });

A.back = t => { if (history.length > 1) history.back(); else go(t.dataset.fb || '#/home'); };
A['sheet-close'] = () => closeSheet();
A.eye = t => { const i = t.parentElement.querySelector('input'); i.type = i.type === 'password' ? 'text' : 'password'; };
A.copy = t => {
  const v = t.dataset.v;
  (navigator.clipboard ? navigator.clipboard.writeText(v) : Promise.reject()).catch(() => {
    const x = document.createElement('textarea'); x.value = v; document.body.appendChild(x); x.select(); try { document.execCommand('copy'); } catch (e) { } x.remove();
  });
  toastMsg(t.dataset.msg || '복사했어요');
};
A.toss = t => {
  const b = bankOf(t.dataset.bank);
  toastMsg('토스를 여는 중이에요. 열리지 않으면 계좌 복사를 이용해 주세요');
  location.href = tossUrl(b, t.dataset.acct, Number(t.dataset.amt) || 0);
};
A.noop = () => { };

window.addEventListener('hashchange', onRoute);
window.addEventListener('storage', e => {
  if (e.key !== DB_KEY) return;
  const me0 = Data.me(), before = new Set(me0 ? Data.notifications(me0.id).map(n => n.id) : []);
  dbLoad();
  const me = Data.me();
  if (!me && CUR.name !== 'login' && CUR.name !== 'signup') { onRoute(); return; }
  if (me) announceNew(before);
  if (!FORM_ROUTES.includes(CUR.name) && !$('#sheet-root').classList.contains('on')) render();
  else if (CUR.name !== 'login') { const bell = $('#bell-dot'); if (bell) bell.hidden = !Data.unread(me.id); }
});
