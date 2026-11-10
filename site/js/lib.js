/* lib.js — 순수 유틸 (분할 계산, 토스 링크, 포맷, 아바타 등) */
const CFG = window.ENPPANG_CONFIG;
const TODAY = CFG.TODAY;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = n => Number(n).toLocaleString('ko-KR');
const won = n => num(n) + '원';
const pad = n => String(n).padStart(2, '0');
const DOW = ['일', '월', '화', '수', '목', '금', '토'];
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* ---------- 1/n 분할: 나머지(잔돈)는 결제자 부담 ---------- */
function split(total, n) {
  const base = Math.floor(total / n);
  return { base, rem: total - base * n };
}

/* ---------- 토스 송금 딥링크 (비공식 스킴) ----------
 * supertoss://send?bank=은행명&accountNo=계좌&amount=금액
 * 토스가 공식 제공하는 API가 아니므로 변경될 수 있음 → 이 함수 한 곳에서만 관리. 항상 '계좌 복사'를 병행.
 */
function tossUrl(bank, account, amount) {
  return `supertoss://send?bank=${encodeURIComponent(bank.toss)}&accountNo=${String(account).replace(/\D/g, '')}&amount=${amount}`;
}

/* ---------- 은행 (토스 은행명은 실기기 검증 필요) ---------- */
const BANKS = [
  ['KB국민', 'KB', '#FCE3A0', '국민은행'], ['NH농협', 'NH', '#C8EBD8', '농협은행'], ['IBK기업', 'IBK', '#C9DCF5', '기업은행'],
  ['새마을금고', 'MG', '#C8EBD8', '새마을금고'], ['부산', '부', '#FFD0C4', '부산은행'], ['경남', '경', '#FFC9C9', '경남은행'],
  ['광주', '광', '#C9DCF5', '광주은행'], ['전북', '전', '#C9D4F5', '전북은행'], ['신협', '신협', '#C9DCF5', '신협'],
  ['SC제일', 'SC', '#E8E4DC', 'SC제일은행'], ['산업', '산', '#C9DCF5', '산업은행'], ['iM뱅크', 'iM', '#C8EBD8', 'iM뱅크'],
  ['카카오뱅크', '카', '#FCE58A', '카카오뱅크'], ['토스뱅크', '토', '#C9E4F7', '토스뱅크'], ['신한', '신', '#C9DCF5', '신한은행'],
  ['우리', '우', '#C9E4F7', '우리은행'], ['하나', '하', '#C8EBD8', '하나은행'], ['케이뱅크', 'K', '#DCCDF0', '케이뱅크'],
  ['우체국', '우체', '#FFD0C4', '우체국'], ['수협', '수', '#C9E4F7', '수협은행']
].map(([name, mark, color, toss]) => ({ name, mark, color, toss }));
const bankOf = name => BANKS.find(b => b.name === name) || { name, mark: '?', color: '#EEE', toss: name };
const bankDot = (name, size = 28) => { const b = bankOf(name); return `<span class="bk" style="width:${size}px;height:${size}px;background:${b.color};font-size:${size * .42}px">${esc(b.mark)}</span>`; };

/* ---------- 카테고리 / 아이콘 ---------- */
const CATS = [
  { n: '장보기', c: '#FCE083', i: '🛒' }, { n: '배달·외식', c: '#FFB4A2', i: '🍗' }, { n: '카페', c: '#A0D9B8', i: '☕' },
  { n: '생활용품', c: '#A9C4F0', i: '🧻' }, { n: '교통', c: '#C9B5F0', i: '🚗' }, { n: '놀이', c: '#F5B5D6', i: '🎮' }, { n: '기타', c: '#DCC99A', i: '🧾' }
];
const CUSTOM_COLORS = ['#F2B880', '#8FD3D0', '#E3A6C8', '#B5D98A', '#9DB8E8'];
const GROUP_ICONS = ['🏠', '🎮', '✈️', '🍗', '☕', '🛒'];
const SETTLE_ICONS = ['🛒', '🍗', '☕', '🧻', '🚗'];
const PASTELS = ['#FFE3D3', '#E6DAFB', '#CFE9FA', '#FFE0E0', '#FFF0C8', '#D4F5EA', '#E8F3C8'];
const iconBg = e => PASTELS[[...String(e)].reduce((a, c) => a + c.codePointAt(0), 0) % PASTELS.length];
const iconBubble = (e, size = 44) => `<span class="ibub" style="width:${size}px;height:${size}px;background:${iconBg(e)};font-size:${size * .5}px">${esc(e)}</span>`;
const firstEmoji = s => {
  s = String(s || '').trim(); if (!s) return '';
  return window.Intl && Intl.Segmenter ? [...new Intl.Segmenter().segment(s)][0].segment : [...s][0];
};

/* ---------- 날짜 ---------- */
function fmtFull(date, time) {
  const [y, m, d] = date.split('-').map(Number);
  const [hh, mm] = time.split(':').map(Number);
  return `${y}.${pad(m)}.${pad(d)} (${DOW[new Date(y, m - 1, d).getDay()]}) ${hh < 12 ? '오전' : '오후'} ${hh % 12 || 12}:${pad(mm)}`;
}
const md = iso => iso.slice(5, 7) + '.' + iso.slice(8, 10);
const realToday = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
function dayDiff(t) { const a = new Date(t); a.setHours(0, 0, 0, 0); const b = new Date(); b.setHours(0, 0, 0, 0); return Math.round((b - a) / 864e5); }
const groupLabel = t => { const d = dayDiff(t); return d <= 0 ? '오늘' : d === 1 ? '어제' : '이전'; };
function timeLabel(t) {
  const d = dayDiff(t);
  if (d <= 0) { const m = Math.floor((Date.now() - t) / 6e4); return m < 1 ? '방금' : m < 60 ? m + '분 전' : Math.floor(m / 60) + '시간 전'; }
  if (d === 1) return '어제';
  const x = new Date(t); return `${pad(x.getMonth() + 1)}.${pad(x.getDate())}`;
}
/* 한글 조사 (이/가) */
const josaIGa = w => { const c = w.charCodeAt(w.length - 1) - 0xAC00; return c >= 0 && c <= 11171 && c % 28 !== 0 ? '이' : '가'; };

/* ---------- 아바타 / 캐릭터 ---------- */
const AV_BG = ['#FFCFC0', '#FDEDBF', '#DCEBA0', '#C5DDF5'];
const charSvg = px => `<svg width="${px}" height="${px}" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 50 L12 28 A44 44 0 1 1 12 72 Z" fill="#F7DC6F" stroke="#5A4528" stroke-width="5" stroke-linejoin="round"/><circle cx="52" cy="30" r="4" fill="#5A4528"/><circle cx="64" cy="54" r="7" fill="#F5C45A" opacity=".6"/></svg>`;
function avatarHtml(u, size = 44) {
  const a = (u && u.avatar) || u || { type: 'basic', idx: 0 };
  const s = `width:${size}px;height:${size}px`;
  if (a.type === 'photo') return `<span class="av" style="${s}"><img src="${a.url}" alt=""></span>`;
  return `<span class="av" style="${s};background:${AV_BG[(a.idx || 0) % 4]}">${charSvg(Math.round(size * .78))}</span>`;
}
function resizeImage(file, max = 240) {
  return new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onerror = rej;
    fr.onload = () => {
      const img = new Image();
      img.onerror = rej;
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        res(c.toDataURL('image/jpeg', .82));
      };
      img.src = fr.result;
    };
    fr.readAsDataURL(file);
  });
}

/* ---------- 아이콘 (stroke SVG) ---------- */
const IC = {
  back: '<path d="M15 5l-7 7 7 7"/>', right: '<path d="M9 5l7 7-7 7"/>', down: '<path d="M6 9l6 6 6-6"/>',
  bell: '<path d="M6 17v-6a6 6 0 1112 0v6l1.5 2h-15z"/><path d="M10 21a2 2 0 004 0"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  search: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 012-2h9"/>',
  home: '<path d="M4 11l8-7 8 7v9H4z"/><path d="M10 20v-6h4v6"/>',
  won: '<path d="M3 6l3.5 12L10 8l3.5 10L17 6l-.5 0M3 11h18M3 14.5h18" transform="translate(1 0)"/>',
  cal: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4M8 14h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6z"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.5 3-5.5 6.5-5.5s6.5 2 6.5 5.5z"/><path d="M16 4.8a3.5 3.5 0 010 6.4M18 14.8c2 .6 3.5 2.2 3.5 5.2"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>', check: '<path d="M5 12l5 5 9-10"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  pencil: '<path d="M4 20l1-4L16 5l3 3L8 19z"/>', lock: '<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V8a4 4 0 018 0v2"/>',
  sparkle: '<path d="M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z" fill="currentColor" stroke="none"/>'
};
const ic = (n, s = 22) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n]}</svg>`;

if (typeof module !== 'undefined') module.exports = { split, tossUrl, fmtFull, josaIGa, firstEmoji };
