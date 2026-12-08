/* screens-a.js — 로그인 · 회원가입 · 홈 · 모임 · 알림 */

/* ================= 로그인 ================= */
SCREENS.login = () => `
<div class="page login"><div class="login-in">
  <div class="logo"><img src="img/logo.png" alt="엔빵이" draggable="false"></div>
  <p class="tagline"><img src="img/tagline.png" alt="더 쉬운 금융 관리" draggable="false"></p>
  <div class="hero"><img src="img/hero.png" alt="" draggable="false"></div>
  <label class="field"><span class="fi">${ic('user', 20)}</span><input id="lg-id" placeholder="아이디를 입력해주세요." autocomplete="username" autocapitalize="off" data-enter="login"></label>
  <label class="field"><span class="fi">${ic('lock', 20)}</span><input id="lg-pw" type="password" placeholder="비밀번호를 입력해주세요." autocomplete="current-password" data-enter="login"><button class="eye" data-a="eye" type="button" aria-label="비밀번호 보기">${ic('eye', 22)}</button></label>
  <button class="btn primary big" data-a="login">로그인</button>
  <p class="sub">계정이 없으신가요? <a class="lnk" href="#/signup">회원가입</a></p>
  ${CFG.DEMO_MODE ? `<p class="demo">테스트 계정 <button class="chip-s" data-a="demo-fill" data-v="soyeon_0312">soyeon_0312</button> / <button class="chip-s" data-a="demo-fill" data-v="1234">1234</button></p>` : ''}
  <p class="demo"><a class="lnk" href="index.html">← 서비스 소개 · 시연 영상 보기</a></p>
</div></div>`;
A.login = () => {
  const id = $('#lg-id').value, pw = $('#lg-pw').value;
  if (!id.trim() || !pw) return toastMsg('아이디와 비밀번호를 입력해주세요');
  if (!Data.login(id, pw)) return toastMsg('아이디 또는 비밀번호가 맞지 않아요');
  go('#/home');
};
A['demo-fill'] = t => { $(t.dataset.v === '1234' ? '#lg-pw' : '#lg-id').value = t.dataset.v; };

/* ================= 회원가입 / 은행 시트 ================= */
const newSignup = () => ({ avatar: { type: 'basic', idx: 0 }, name: '', age: '', loginId: '', idOk: null, pw: '', bank: '', account: '' });
ENTER.signup = () => { F.signup = newSignup(); };

/* 프로필 선택 영역: 회원가입 / 내 정보 수정 공용 */
function avatarPicker(av, prefix) {
  const photo = av.type === 'photo';
  return `<div class="av-pick">
    <div class="av-big">${avatarHtml(av, 96)}<button class="cam" data-a="${prefix}-photo" aria-label="사진 올리기">${ic('camera', 18)}</button></div>
    <div class="av-opts">${[0, 1, 2, 3].map(i => `<button class="avo ${av.type === 'basic' && av.idx === i ? 'sel' : ''}" data-a="${prefix}-av" data-i="${i}" aria-label="기본 엔빵이 ${i + 1}">${avatarHtml({ type: 'basic', idx: i }, 50)}</button>`).join('')}
      <button class="avo up ${photo ? 'sel' : ''}" data-a="${prefix}-photo" aria-label="내 사진">${photo ? avatarHtml(av, 50) : ic('camera', 22)}</button></div>
    <p class="hint">기본 엔빵이를 고르거나 내 사진을 올려요</p>
    <input type="file" id="${prefix}-file" accept="image/*" hidden data-change="${prefix}-file">
  </div>`;
}
SCREENS.signup = () => {
  const f = F.signup;
  return `${hdr('회원가입', { fb: '#/login' })}
<div class="page-body">
  ${avatarPicker(f.avatar, 'su')}
  <h3 class="sec">기본 정보</h3>
  <div class="card list">
    <label class="fr"><b>이름</b><input data-in="signup.name" value="${esc(f.name)}" placeholder="이름을 입력해주세요." maxlength="12"></label>
    <label class="fr"><b>나이</b><input data-in="signup.age" value="${esc(f.age)}" placeholder="나이 (선택)" inputmode="numeric" maxlength="3"></label>
    <label class="fr"><b>아이디</b><input data-in="signup.loginId" value="${esc(f.loginId)}" placeholder="아이디를 입력해주세요." autocapitalize="off" maxlength="20"><button class="pill sm" data-a="su-check" type="button">중복확인</button></label>
    <p id="idmsg" class="idmsg ${f.idOk === true ? 'ok' : f.idOk === false ? 'no' : ''}">${f.idOk === true ? '사용할 수 있는 아이디예요' : f.idOk === false ? (f.idErr || '이미 사용 중인 아이디예요') : '영문·숫자·밑줄 4~20자'}</p>
    <label class="fr"><b>비밀번호</b><input type="password" data-in="signup.pw" value="${esc(f.pw)}" placeholder="비밀번호를 입력해주세요." autocomplete="new-password"><button class="eye" data-a="eye" type="button" aria-label="비밀번호 보기">${ic('eye', 22)}</button></label>
  </div>
  <h3 class="sec">정산 받을 계좌</h3>
  <div class="card list">
    <button class="fr btnrow" data-a="bank-open" data-t="signup"><b>은행</b><span class="${f.bank ? 'val' : 'ph'}">${f.bank ? bankDot(f.bank, 24) + ' ' + esc(f.bank) : '은행을 선택해주세요.'}</span>${ic('down', 20)}</button>
    <label class="fr"><b>계좌번호</b><input data-in="signup.account" value="${esc(f.account)}" placeholder="'-' 없이 숫자만 입력" inputmode="numeric" maxlength="20"></label>
  </div>
  <p class="note">계좌번호는 같은 모임·정산에 참여한 사람과 친구에게만 보여요. 앱은 돈을 보관하거나 이체하지 않아요.</p>
  <button class="btn primary big" data-a="su-submit">회원가입</button>
  <p class="sub">이미 계정이 있으신가요? <a class="lnk" href="#/login">로그인</a></p>
</div>`;
};
A['in:signup.loginId'] = () => {
  F.signup.idOk = null; const m = $('#idmsg'); if (m) { m.className = 'idmsg'; m.textContent = '영문·숫자·밑줄 4~20자'; }
};
A['su-check'] = () => {
  const id = (F.signup.loginId || '').trim();
  if (!/^[A-Za-z0-9_]{4,20}$/.test(id)) { F.signup.idOk = false; F.signup.idErr = '영문·숫자·밑줄 4~20자로 입력해주세요'; }
  else { F.signup.idOk = !Data.idTaken(id); F.signup.idErr = ''; }
  const m = $('#idmsg'); m.className = 'idmsg ' + (F.signup.idOk ? 'ok' : 'no');
  m.textContent = F.signup.idOk ? '사용할 수 있는 아이디예요' : (F.signup.idErr || '이미 사용 중인 아이디예요');
};
A['su-av'] = t => { F.signup.avatar = { type: 'basic', idx: Number(t.dataset.i) }; render(); };
A['su-photo'] = () => $('#su-file').click();
A['su-file'] = async t => {
  if (!t.files[0]) return;
  try { F.signup.avatar = { type: 'photo', url: await resizeImage(t.files[0]) }; render(); } catch (e) { toastMsg('이미지를 불러오지 못했어요'); }
};
A['su-submit'] = () => {
  const f = F.signup, acct = f.account.replace(/\D/g, '');
  if (!f.name.trim()) return toastMsg('이름을 입력해주세요');
  if (f.age && (Number(f.age) < 1 || Number(f.age) > 120)) return toastMsg('나이를 확인해주세요');
  if (!/^[A-Za-z0-9_]{4,20}$/.test(f.loginId.trim())) return toastMsg('아이디를 확인해주세요');
  if (f.idOk !== true) return toastMsg('아이디 중복확인을 해주세요');
  if (f.pw.length < 4) return toastMsg('비밀번호는 4자 이상 입력해주세요');
  if (!f.bank) return toastMsg('정산 받을 은행을 선택해주세요');
  if (acct.length < 8 || acct.length > 16) return toastMsg('계좌번호는 숫자 8~16자리로 입력해주세요');
  Data.signup({ ...f, account: acct });
  toastMsg('가입을 환영해요!'); go('#/home');
};

/* 은행 선택 시트 (회원가입 / 내 정보 수정 공용) */
function bankGrid(q) {
  const list = BANKS.filter(b => !q || b.name.toLowerCase().includes(q.toLowerCase()) || b.toss.includes(q));
  return list.length ? list.map(b => `<button class="bank" data-a="bank-pick" data-n="${esc(b.name)}"><span class="bk lg" style="background:${b.color}">${esc(b.mark)}</span><span>${esc(b.name)}</span></button>`).join('') : '<p class="empty-s">검색 결과가 없어요</p>';
}
A['bank-open'] = t => {
  F.bankTarget = t.dataset.t;
  openSheet(`${sheetHead('은행 선택')}<label class="search"><span>${ic('search', 20)}</span><input id="bank-q" placeholder="은행 이름으로 검색" data-change="noop"></label><div class="bank-grid" id="bank-grid">${bankGrid('')}</div>`, 'tall');
  $('#bank-q').addEventListener('input', e => { $('#bank-grid').innerHTML = bankGrid(e.target.value); });
};
A['bank-pick'] = t => { (F[F.bankTarget] || {}).bank = t.dataset.n; closeSheet(); render(); };

/* ================= 홈 ================= */
SCREENS.home = () => {
  const me = Data.me(), st = Data.stats(me.id), gs = Data.groupsOf(me.id), unread = Data.unread(me.id);
  return `<div class="page-body home">
  <div class="home-top"><img class="logo-s" src="img/wordmark.png" alt="엔빵이" draggable="false"><button class="ib bell" data-a="go" data-h="#/notifications" aria-label="알림">${ic('bell', 26)}<i id="bell-dot" class="dot" ${unread ? '' : 'hidden'}></i></button></div>
  <h2 class="hello">안녕하세요, ${esc(me.name)}님!</h2><p class="hello-s">이번 달도 함께 정산해요!</p>
  <section class="card sum">
    <div class="sum-2"><div><span>내가 낼 금액</span><b class="red">${won(st.owe)}</b></div><i></i><div><span>받을 금액</span><b class="green">${won(st.recv)}</b></div></div>
    <button class="sum-link" data-a="go" data-h="#/pay">미정산 ${st.open}건 ${ic('right', 14)}</button>
  </section>
  <section class="card big">
    <div class="sec-h"><h3>참여 중인 모임</h3><button class="link-s" data-a="groups-all">전체보기 ${ic('right', 14)}</button></div>
    ${groupCards(gs, me.id, 3)}
    <button class="dashed" data-a="go" data-h="#/group-new">+ 새 모임 만들기</button>
  </section>
</div>`;
};
function groupCards(gs, uid, max) {
  if (!gs.length) return `<p class="empty-s">아직 모임이 없어요. 친구들과 첫 모임을 만들어볼까요?</p>`;
  return gs.slice(0, max || 99).map(g => {
    const st = Data.stats(uid, g.id), all = Data.settlementsOf(uid, g.id).length;
    const state = st.open ? `미정산 ${st.open}건` : all ? '정산 완료' : '아직 정산이 없어요';
    return `<button class="gitem" data-a="go" data-h="#/group/${g.id}">${iconBubble(g.icon, 46)}<div class="gi-t"><b>${esc(g.name)}</b><span>${g.members.length}명 · ${state}</span></div><span class="stack">${g.members.slice(0, 3).map(m => avatarHtml(Data.user(m), 30)).join('')}</span></button>`;
  }).join('');
}
A.go = t => go(t.dataset.h);
A['groups-all'] = () => {
  const me = Data.me(), gs = Data.groupsOf(me.id);
  openSheet(`${sheetHead('참여 중인 모임', gs.length + '개')}<div class="sheet-body">${groupCards(gs, me.id)}<button class="dashed" data-a="sheet-go" data-h="#/group-new">+ 새 모임 만들기</button></div>`);
};
A['sheet-go'] = t => { closeSheet(); go(t.dataset.h); };
AFTER.home = () => {
  const me = Data.me();
  if (sessionStorage.getItem('toastShown')) return;
  sessionStorage.setItem('toastShown', '1');
  const n = Data.notifications(me.id).find(x => !x.read && x.type === 'nudge');
  if (n && me.settings.push && me.settings.settle) setTimeout(() => banner(n), 500);
};

/* ================= 모임 상세 (정산 매트릭스) ================= */
SCREENS.group = gid => {
  const me = Data.me(), g = Data.group(gid);
  if (!g || !g.members.includes(me.id)) return hdr('모임') + empty('🫥', '모임을 찾을 수 없어요');
  const st = Data.stats(me.id, gid), members = [me.id, ...g.members.filter(m => m !== me.id)];
  const list = DB.settlements.filter(s => s.gid === gid).sort((a, b) => (Data.isDone(a) - Data.isDone(b)) || b.date.localeCompare(a.date) || b.time.localeCompare(a.time));
  const cols = `grid-template-columns:minmax(0,1fr) repeat(${members.length}, ${members.length > 4 ? 38 : 46}px)`;
  return `${hdr(esc(g.name), { sub: `멤버 ${g.members.length}명`, fb: '#/home' })}
<div class="page-body">
  <div class="two"><div class="stat pink"><span>내가 보낼 돈</span><b>${won(st.owe)}</b></div><div class="stat yel"><span>내가 받을 돈</span><b>${won(st.recv)}</b></div></div>
  <button class="btn outline big ai-btn" data-a="go" data-h="#/analysis/${gid}"><span class="sp">${ic('sparkle', 18)}</span> AI 지출 분석 받기</button>
  ${list.length ? `<div class="mx-h" style="${cols}"><span>항목</span>${members.map(m => { const u = Data.user(m); return `<span class="mh"><i style="background:${u.avatar.type === 'photo' ? '#FDEDBF' : AV_BG[u.avatar.idx % 4]}">${esc(u.name.slice(0, 1))}</i><em>${m === me.id ? '나' : esc(u.name)}</em></span>`; }).join('')}</div>
  ${list.map(s => { const done = Data.isDone(s); return `<button class="mx-r ${done ? 'done' : ''}" style="${cols}" data-a="go" data-h="#/receipt/${s.id}"><span class="mt">${iconBubble(s.icon, 38)}<span><b>${esc(s.title)}</b><small>${won(s.total)}</small>${done ? `<u class="okp">${ic('check', 12)} 완료</u>` : ''}</span></span>${members.map(m => `<span class="mc">${stateIcon(s.shares[m] ? s.shares[m].status : 'none', 36, done)}</span>`).join('')}</button>`; }).join('')}
  <p class="legend"><i class="lg ok"></i>결제·송금 완료 <i class="lg wait"></i>입금 확인 중 <i class="lg no"></i>미납 <span>– 참여 안 함</span></p>` : empty('🧾', '아직 정산이 없어요<br>첫 정산을 추가해볼까요?')}
  <div class="fab-row"><button class="btn primary" data-a="go" data-h="#/pay-new/${gid}">+ 정산 추가</button></div>
</div>`;
};

/* ================= 모임 만들기 ================= */
ENTER['group-new'] = () => { F.gnew = { icon: GROUP_ICONS[0], custom: false, name: '', q: '', picked: [] }; };
SCREENS['group-new'] = () => {
  const me = Data.me(), g = F.gnew, fl = Data.friendsOf(me.id);
  const q = (g.q || '').trim().toLowerCase();
  const shown = fl.filter(f => !q || f.loginId.toLowerCase().includes(q) || f.name.includes(q));
  const customSel = g.custom && g.icon && !GROUP_ICONS.includes(g.icon);
  return `${hdr('모임 만들기', { fb: '#/home', right: `<button class="pill" data-a="gn-submit">만들기</button>` })}
<div class="page-body">
  <h3 class="sec s2">모임 아이콘</h3>
  <div class="icons">${GROUP_ICONS.map(i => `<button class="ico ${g.icon === i && !g.custom ? 'sel' : ''}" data-a="gn-icon" data-i="${i}">${iconBubble(i, 46)}</button>`).join('')}
    <button class="ico plus ${g.custom ? 'sel' : ''}" data-a="gn-custom">${customSel ? iconBubble(g.icon, 46) : ic('plus', 26)}</button></div>
  ${g.custom ? `<div class="emo-in"><input id="gn-emoji" value="${customSel ? esc(g.icon) : ''}" placeholder="🐢" data-in="gnew.emoji" maxlength="8"><span>키보드에서 이모티콘 하나를 골라 넣어요</span></div>` : ''}
  <h3 class="sec s2">모임 이름</h3>
  <input class="input" data-in="gnew.name" value="${esc(g.name)}" placeholder="예: 스터디" maxlength="20">
  <div class="sec-h s2"><h3 class="sec">멤버 초대</h3><span class="cnt">${g.picked.length}명 선택</span></div>
  <label class="search"><span>${ic('search', 20)}</span><input data-in="gnew.q" value="${esc(g.q)}" placeholder="아이디로 친구 검색"></label>
  <div class="card list" id="gn-list">${friendPickList(shown, g.picked)}</div>
  <p class="note">친구로 등록된 사람만 초대할 수 있어요</p>
</div>`;
};
function friendPickList(shown, picked) {
  if (!shown.length) return '<p class="empty-s">친구가 없거나 검색 결과가 없어요</p>';
  return shown.map(f => `<button class="frow" data-a="gn-pick" data-id="${f.id}">${avatarHtml(f, 46)}<span class="ft"><b>${esc(f.name)}</b><small>@${esc(f.loginId)}</small></span><span class="chk ${picked.includes(f.id) ? 'on' : ''}">${picked.includes(f.id) ? ic('check', 16) : ''}</span></button>`).join('');
}
A['gn-icon'] = t => { F.gnew.icon = t.dataset.i; F.gnew.custom = false; render(); };
A['gn-custom'] = () => { F.gnew.custom = true; F.gnew.icon = ''; render(); setTimeout(() => { const i = $('#gn-emoji'); i && i.focus(); }, 30); };
A['in:gnew.emoji'] = el => { F.gnew.icon = firstEmoji(el.value); const p = $('.ico.plus'); if (p) p.innerHTML = F.gnew.icon ? iconBubble(F.gnew.icon, 46) : ic('plus', 26); };
A['in:gnew.q'] = () => {
  const me = Data.me(), q = F.gnew.q.trim().toLowerCase();
  $('#gn-list').innerHTML = friendPickList(Data.friendsOf(me.id).filter(f => !q || f.loginId.toLowerCase().includes(q) || f.name.includes(q)), F.gnew.picked);
};
A['gn-pick'] = t => {
  const p = F.gnew.picked, i = p.indexOf(t.dataset.id); i >= 0 ? p.splice(i, 1) : p.push(t.dataset.id);
  A['in:gnew.q'](); $('.cnt').textContent = p.length + '명 선택';
};
A['gn-submit'] = () => {
  const g = F.gnew, me = Data.me();
  if (!g.icon) return toastMsg('모임 아이콘을 골라주세요');
  if (!g.name.trim()) return toastMsg('모임 이름을 입력해주세요');
  if (!g.picked.length) return toastMsg('초대할 친구를 한 명 이상 선택해주세요');
  const made = Data.createGroup({ name: g.name.trim(), icon: g.icon, owner: me.id, members: g.picked });
  toastMsg('모임을 만들었어요'); go('#/group/' + made.id);
};

/* ================= 알림 ================= */
SCREENS.notifications = () => {
  const me = Data.me(), list = Data.notifications(me.id);
  const groups = {}; list.forEach(n => (groups[groupLabel(n.at)] = groups[groupLabel(n.at)] || []).push(n));
  return `${hdr('알림', { fb: '#/home', right: `<button class="link-s all" data-a="read-all">모두 읽음</button>` })}
<div class="page-body">${list.length ? ['오늘', '어제', '이전'].filter(k => groups[k]).map(k => `<h3 class="sec">${k}</h3>${groups[k].map(n => `<button class="nitem ${n.read ? '' : 'unread'}" data-a="open-notif" data-id="${n.id}">${notifIcon(n, 50)}<div class="nt"><b>${esc(n.title)}</b><p>${esc(n.body)}</p></div><span class="nm"><em>${timeLabel(n.at)}</em>${n.read ? '' : '<i class="dot"></i>'}</span></button>`).join('')}`).join('') : empty('🔔', '아직 알림이 없어요')}</div>`;
};
A['read-all'] = () => { Data.readAll(Data.me().id); render(); };
A['open-notif'] = t => { const me = Data.me(); const n = Data.notifications(me.id).find(x => x.id === t.dataset.id); n && openNotif(n); };
