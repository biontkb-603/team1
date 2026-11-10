/* store.js — 데이터 계층
 * 지금은 localStorage(같은 브라우저의 탭끼리 실시간 공유)로 동작하는 시연용 구현입니다.
 * 실서비스에서는 이 파일의 Data.* 함수들을 Firebase(Auth/Firestore/Functions)로 교체합니다. (개발계획.md 3~4장)
 * 화면 코드는 Data.* 만 호출하므로 화면은 수정할 필요가 없도록 분리했습니다.
 */
const DB_KEY = 'enppang_db_v1', SESSION_KEY = 'enppang_uid';
let DB = null;
const GHOST = { id: '_ghost', loginId: '', name: '탈퇴한 사용자', avatar: { type: 'basic', idx: 0 }, bank: '', account: '' };
const uid8 = () => Math.random().toString(36).slice(2, 9);

function dbLoad() {
  try { DB = JSON.parse(localStorage.getItem(DB_KEY)); } catch (e) { DB = null; }
  if (!DB || !DB.users) { DB = seedDb(); dbSave(); }
}
function dbSave() { localStorage.setItem(DB_KEY, JSON.stringify(DB)); }

function seedDb() {
  const U = (id, name, age, av, bank, account) => ({
    id, loginId: id, pw: '1234', name, age, avatar: { type: 'basic', idx: av }, bank, account,
    aiTone: 'kind', aiToneCustom: '', settings: { push: true, vibrate: true, settle: true, paid: true, friend: true }
  });
  const list = [
    U('soyeon_0312', '소연', 23, 0, '카카오뱅크', '3333-01-2345678'), U('minsu_99', '민수', 24, 1, '카카오뱅크', '3333-01-7654321'),
    U('jieun_21', '지은', 22, 2, '신한', '110-345-678901'), U('jiho_07', '지호', 23, 3, '토스뱅크', '1000-1234-5678'),
    U('hana_77', '하나', 25, 1, 'KB국민', '123456-04-123456'), U('doyun_12', '도윤', 24, 0, '우리', '1002-345-678901'),
    U('seojun_05', '서준', 26, 2, '하나', '123-456789-01234'), U('yujin_88', '유진', 22, 3, 'NH농협', '352-1234-5678-93'),
    U('taeyang_01', '태양', 24, 1, '케이뱅크', '100-200-300400'), U('mina_22', '미나', 21, 2, '카카오뱅크', '3333-02-1112223')
  ];
  const users = {}; list.forEach(u => users[u.id] = u);
  const me = 'soyeon_0312', fr = ['minsu_99', 'jieun_21', 'jiho_07', 'hana_77'];
  const friends = { [me]: fr.slice() }; fr.forEach(f => friends[f] = [me]);
  const mk = (id, gid, title, icon, category, total, paidBy, date, time, parts, paidList) => {
    const { base, rem } = split(total, parts.length), shares = {};
    parts.forEach(u => shares[u] = { amount: u === paidBy ? base + rem : base, status: (u === paidBy || paidList.includes(u)) ? 'paid' : 'unpaid', nudge: null });
    return { id, gid, title, icon, category, total, paidBy, date, time, shares };
  };
  const G1 = [me, 'minsu_99', 'jieun_21', 'jiho_07'], G2 = [...G1, 'hana_77'], G3 = [me, 'minsu_99', 'jieun_21', 'hana_77'];
  const settlements = [
    mk('s1', 'g1', '마트 장보기', '🛒', '장보기', 45000, me, '2026-10-12', '18:24', G1, ['minsu_99']),
    mk('s2', 'g1', '치킨 주문', '🍗', '배달·외식', 32000, 'minsu_99', '2026-10-10', '20:12', G1, ['jieun_21', 'jiho_07']),
    mk('s3', 'g1', '카페', '☕', '카페', 18000, 'jieun_21', '2026-10-08', '15:40', [me, 'jieun_21', 'jiho_07'], [me, 'jiho_07']),
    mk('s4', 'g1', '휴지', '🧻', '생활용품', 10000, 'minsu_99', '2026-10-05', '12:10', [me, 'minsu_99'], [me]),
    mk('s5', 'g3', '렌트카', '🚗', '교통', 60000, 'hana_77', '2026-10-03', '09:30', G3, ['minsu_99', 'jieun_21']),
    mk('s6', 'g2', 'PC방', '🎮', '놀이', 50000, 'jiho_07', '2026-09-27', '21:00', G2, G2)
  ];
  const now = Date.now(), min = 6e4, day = 864e5;
  const N = (id, type, title, body, at, read, icon, ref) => ({ id, type, title, body, at, read, icon, ref });
  return {
    users, friends,
    requests: [{ id: 'r1', from: 'doyun_12', to: me }, { id: 'r2', from: 'seojun_05', to: me }, { id: 'r3', from: me, to: 'yujin_88' }],
    groups: [
      { id: 'g1', name: '우리집', icon: '🏠', owner: me, members: G1 },
      { id: 'g2', name: '게임 모임', icon: '👾', owner: 'jiho_07', members: G2 },
      { id: 'g3', name: '제주도 여행', icon: '✈️', owner: 'hana_77', members: G3 }
    ],
    settlements, customCats: {}, analysis: {}, aiUsage: {},
    notifications: {
      [me]: [
        N('n1', 'nudge', '민수님이 돈죠를 보냈어요', '치킨 주문 8,000원을 보내주세요', now - 10 * min, false, { u: 'minsu_99' }, { sid: 's2' }),
        N('n2', 'pay', '민수님이 송금했어요', '마트 장보기 11,250원 입금 완료', now - day, false, { u: 'minsu_99' }, { sid: 's1' }),
        N('n3', 'new', '새 정산이 등록됐어요', '제주도 여행 · 렌트카 · 내가 보낼 돈 15,000원', now - day - 36e5, true, { e: '🚗', bg: '#CFE9FA' }, { sid: 's5' }),
        N('n4', 'new', '새 정산이 등록됐어요', '우리집 · 치킨 주문 32,000원', now - 3 * day, true, { e: '🧾', bg: '#D4F5EA' }, { sid: 's2' }),
        N('n5', 'friend', '도윤님이 친구 요청을 보냈어요', '@doyun_12', now - 3 * day, true, { u: 'doyun_12' }, { tab: 'req' }),
        N('n6', 'ai', '10월 AI 지출 분석이 도착했어요', '소비 점수와 카테고리별 지출을 확인해 보세요', now - 3 * day, true, { ai: 1 }, { gid: 'g1' })
      ]
    }
  };
}

const NUDGE_MAX = () => CFG.NUDGE_DAILY_LIMIT;

const Data = {
  /* ----- 계정 ----- */
  user: id => DB.users[id] || GHOST,
  me() { const id = sessionStorage.getItem(SESSION_KEY); return id && DB.users[id] ? DB.users[id] : null; },
  login(id, pw) { const u = DB.users[String(id).trim().toLowerCase()]; if (u && u.pw === pw) { sessionStorage.setItem(SESSION_KEY, u.id); return u; } return null; },
  logout() { sessionStorage.removeItem(SESSION_KEY); sessionStorage.removeItem('toastShown'); },
  idTaken: id => !!DB.users[String(id).trim().toLowerCase()],
  signup(f) {
    const id = f.loginId.trim().toLowerCase();
    DB.users[id] = {
      id, loginId: id, pw: f.pw, name: f.name.trim(), age: f.age ? Number(f.age) : null, avatar: f.avatar, bank: f.bank, account: f.account.trim(),
      aiTone: 'kind', aiToneCustom: '', settings: { push: true, vibrate: true, settle: true, paid: true, friend: true }
    };
    DB.friends[id] = []; DB.notifications[id] = []; dbSave();
    sessionStorage.setItem(SESSION_KEY, id); return DB.users[id];
  },
  updateUser(id, patch) { Object.assign(DB.users[id], patch); dbSave(); },
  deleteUser(id) {
    if (DB.settlements.some(s => s.shares[id] && !Data.isDone(s))) return { ok: false, reason: '아직 정산이 끝나지 않은 내역이 있어요. 모두 정산한 뒤 탈퇴할 수 있어요.' };
    delete DB.users[id]; delete DB.friends[id]; delete DB.notifications[id];
    Object.keys(DB.friends).forEach(k => DB.friends[k] = DB.friends[k].filter(x => x !== id));
    DB.requests = DB.requests.filter(r => r.from !== id && r.to !== id);
    DB.groups.forEach(g => g.members = g.members.filter(x => x !== id));
    DB.groups = DB.groups.filter(g => g.members.length);
    dbSave(); Data.logout(); return { ok: true };
  },

  /* ----- 친구 ----- */
  friendsOf: id => (DB.friends[id] || []).map(x => DB.users[x]).filter(Boolean),
  incoming: id => DB.requests.filter(r => r.to === id && DB.users[r.from]),
  outgoing: id => DB.requests.filter(r => r.from === id && DB.users[r.to]),
  relation(a, b) {
    if (a === b) return 'self';
    if ((DB.friends[a] || []).includes(b)) return 'friend';
    if (DB.requests.some(r => r.from === a && r.to === b)) return 'sent';
    if (DB.requests.some(r => r.from === b && r.to === a)) return 'received';
    return 'none';
  },
  findByLoginId: id => DB.users[String(id).trim().toLowerCase()] || null,   // 정확 일치만
  request(from, to) {
    if (Data.relation(from, to) !== 'none') return false;
    DB.requests.push({ id: 'r' + uid8(), from, to });
    Data.notify(to, { type: 'friend', title: `${Data.user(from).name}님이 친구 요청을 보냈어요`, body: '@' + from, icon: { u: from }, ref: { tab: 'req' } });
    dbSave(); return true;
  },
  accept(reqId) {
    const r = DB.requests.find(x => x.id === reqId); if (!r) return;
    (DB.friends[r.from] = DB.friends[r.from] || []).push(r.to);
    (DB.friends[r.to] = DB.friends[r.to] || []).push(r.from);
    DB.requests = DB.requests.filter(x => x.id !== reqId); dbSave();
  },
  dropRequest(reqId) { DB.requests = DB.requests.filter(x => x.id !== reqId); dbSave(); },

  /* ----- 모임 ----- */
  groupsOf: id => DB.groups.filter(g => g.members.includes(id)),
  group: gid => DB.groups.find(g => g.id === gid),
  createGroup({ name, icon, owner, members }) {
    const g = { id: 'g' + uid8(), name, icon, owner, members: [owner, ...members] };
    DB.groups.push(g); dbSave(); return g;
  },

  /* ----- 정산 ----- */
  settlement: sid => DB.settlements.find(s => s.id === sid),
  isDone: s => Object.values(s.shares).every(x => x.status === 'paid'),
  settlementsOf: (uid, gid) => DB.settlements.filter(s => s.shares[uid] && (!gid || s.gid === gid)),
  stats(uid, gid) {
    let owe = 0, recv = 0, open = 0;
    Data.settlementsOf(uid, gid).forEach(s => {
      if (Data.isDone(s)) return; open++;
      if (s.paidBy === uid) Object.entries(s.shares).forEach(([u, sh]) => { if (u !== uid && sh.status !== 'paid') recv += sh.amount; });
      else if (s.shares[uid].status !== 'paid') owe += s.shares[uid].amount;
    });
    return { owe, recv, open };
  },
  createSettlement(d) {
    const { base, rem } = split(d.total, d.parts.length), shares = {};
    d.parts.forEach(u => shares[u] = { amount: u === d.paidBy ? base + rem : base, status: u === d.paidBy ? 'paid' : 'unpaid', nudge: null });
    const t = new Date();
    const s = { id: 's' + uid8(), gid: d.gid, title: d.title, icon: d.icon, category: d.category, total: d.total, paidBy: d.paidBy, date: d.date, time: `${pad(t.getHours())}:${pad(t.getMinutes())}`, shares };
    DB.settlements.push(s);
    const g = Data.group(d.gid);
    d.parts.filter(u => u !== d.paidBy).forEach(u => Data.notify(u, {
      type: 'new', title: '새 정산이 등록됐어요', body: `${g.name} · ${d.title} · 내가 보낼 돈 ${won(shares[u].amount)}`, icon: { e: d.icon, bg: iconBg(d.icon) }, ref: { sid: s.id }
    }));
    dbSave(); return s;
  },
  /* 참여자: 송금했어요 (미송금 → 입금 확인 중) */
  markPaid(sid, uid) {
    const s = Data.settlement(sid), sh = s && s.shares[uid];
    if (!sh || sh.status !== 'unpaid' || s.paidBy === uid) return false;
    sh.status = 'pending';
    Data.notify(s.paidBy, { type: 'pay', title: `${Data.user(uid).name}님이 송금했어요`, body: `${s.title} ${won(sh.amount)} · 통장 확인 후 입금 확인을 눌러주세요`, icon: { u: uid }, ref: { sid } });
    dbSave(); return true;
  },
  /* 결제자만: 입금 확인 (→ 송금 완료). 현금 수령 등 미송금 상태에서도 확인 가능 */
  confirm(sid, uid, actor) {
    const s = Data.settlement(sid), sh = s && s.shares[uid];
    if (!sh || s.paidBy !== actor || sh.status === 'paid') return false;
    sh.status = 'paid';
    Data.notify(uid, { type: 'paid', title: '입금이 확인됐어요', body: `${s.title} ${won(sh.amount)} 정산 완료`, icon: { u: actor }, ref: { sid } });
    dbSave(); return true;
  },
  /* 돈죠: 정산 건 × 대상자별 하루 N회 */
  nudgeLeft(sh) { return sh.nudge && sh.nudge.date === realToday() ? Math.max(0, NUDGE_MAX() - sh.nudge.count) : NUDGE_MAX(); },
  nudge(sid, uid, actor) {
    const s = Data.settlement(sid), sh = s && s.shares[uid];
    if (!sh || s.paidBy !== actor || sh.status !== 'unpaid') return { ok: false, left: 0 };
    if (Data.nudgeLeft(sh) <= 0) return { ok: false, left: 0 };
    sh.nudge = { date: realToday(), count: (sh.nudge && sh.nudge.date === realToday() ? sh.nudge.count : 0) + 1 };
    Data.notify(uid, { type: 'nudge', title: `${Data.user(actor).name}님이 돈죠를 보냈어요`, body: `${s.title} ${won(sh.amount)}을 보내주세요`, icon: { u: actor }, ref: { sid } });
    dbSave(); return { ok: true, left: Data.nudgeLeft(sh) };
  },

  /* ----- 카테고리 ----- */
  customCats: uid => DB.customCats[uid] || [],
  allCats: uid => [...CATS, ...Data.customCats(uid)],
  addCat(uid, n) {
    const list = DB.customCats[uid] = DB.customCats[uid] || [];
    if ([...CATS, ...list].some(c => c.n === n)) return false;
    list.push({ n, c: CUSTOM_COLORS[list.length % CUSTOM_COLORS.length], i: '🧾' }); dbSave(); return true;
  },
  catColor(uid, n) { const c = Data.allCats(uid).find(x => x.n === n); return c ? c.c : '#DCC99A'; },

  /* ----- 알림 ----- */
  notifications: uid => (DB.notifications[uid] || []).slice().sort((a, b) => b.at - a.at),
  unread: uid => (DB.notifications[uid] || []).filter(n => !n.read).length,
  notify(uid, n) {
    if (!DB.users[uid]) return;
    (DB.notifications[uid] = DB.notifications[uid] || []).push({ id: 'n' + uid8(), at: Date.now(), read: false, ...n });
  },
  readNotif(uid, id) { const n = (DB.notifications[uid] || []).find(x => x.id === id); if (n) { n.read = true; dbSave(); } },
  readAll(uid) { (DB.notifications[uid] || []).forEach(n => n.read = true); dbSave(); },
  /* 알림 종류 → 설정 키 */
  settingKey: type => ({ nudge: 'settle', new: 'settle', pay: 'paid', paid: 'paid', friend: 'friend' }[type]),

  /* ----- AI 분석 ----- */
  aggregate(uid, gid, ym) {
    const byCat = {}, byDay = {}; let total = 0;
    DB.settlements.filter(s => s.gid === gid && s.date.startsWith(ym) && s.shares[uid]).forEach(s => {
      const a = s.shares[uid].amount; total += a;
      byCat[s.category] = (byCat[s.category] || 0) + a; byDay[s.date] = (byDay[s.date] || 0) + a;
    });
    return { total, byCat, byDay };
  },
  /* 소비 점수: 월 총 지출 기반 임시 산식 (기획안 확인사항 #3 — 확정 시 서버 산식으로 교체) */
  score: total => total <= 0 ? 100 : Math.max(0, Math.min(100, Math.round(134.4 - total * 46 / 30000))),
  aiUsed(uid) { const u = DB.aiUsage[uid]; return u && u.date === realToday() ? u.count : 0; },
  aiLeft: uid => Math.max(0, CFG.AI_DAILY_LIMIT - Data.aiUsed(uid)),
  useAi(uid) { if (Data.aiLeft(uid) <= 0) return false; DB.aiUsage[uid] = { date: realToday(), count: Data.aiUsed(uid) + 1 }; dbSave(); return true; },
  getReport: key => DB.analysis[key] || null,
  setReport(key, v) { DB.analysis[key] = v; dbSave(); },
  resetAll() { localStorage.removeItem(DB_KEY); dbLoad(); }
};

if (typeof module !== 'undefined') module.exports = { Data, seedDb };
