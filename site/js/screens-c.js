/* screens-c.js — 프로필 · 내 정보 · 친구 · 설정 */

/* ================= 프로필 ================= */
SCREENS.me = () => {
  const me = Data.me(), req = Data.incoming(me.id).length;
  return `<div class="page-body prof">
  <div class="prof-h">${avatarHtml(me, 108)}<h2>${esc(me.name)}</h2><p>@${esc(me.loginId)}</p></div>
  <section class="card list menu">
    <button class="mrow" data-a="go" data-h="#/me/info">${ic('user', 24)}<b>내 정보</b>${ic('right', 20)}</button>
    <button class="mrow" data-a="go" data-h="#/friends">${ic('users', 24)}<b>친구 관리</b>${badge(req)}${ic('right', 20)}</button>
    <button class="mrow" data-a="go" data-h="#/settings">${ic('gear', 24)}<b>앱 설정</b>${ic('right', 20)}</button>
  </section></div>`;
};

/* ================= 내 정보 (보기 / 수정) ================= */
ENTER['me-info'] = () => { F.info = { edit: false }; };
const acctShow = a => esc(a);
SCREENS['me-info'] = () => {
  const me = Data.me(), f = F.info;
  if (!f.edit) return `${hdr('내 정보', { fb: '#/me' })}<div class="page-body">
    <div class="prof-h">${`<span class="av-wrap">${avatarHtml(me, 96)}<button class="cam" data-a="info-edit" aria-label="수정">${ic('pencil', 16)}</button></span>`}<h2>${esc(me.name)}</h2><p>@${esc(me.loginId)}</p></div>
    <h3 class="sec">기본 정보</h3>
    <section class="card list"><div class="fr"><span class="k">이름</span><b class="v">${esc(me.name)}</b></div><div class="fr"><span class="k">나이</span><b class="v">${me.age ? me.age + '살' : '-'}</b></div><div class="fr"><span class="k">아이디</span><b class="v">${esc(me.loginId)}</b></div><div class="fr"><span class="k">비밀번호</span><b class="v">${'•'.repeat(8)}</b></div></section>
    <h3 class="sec">정산 계좌</h3>
    <section class="card list"><div class="fr"><span class="k">은행</span><b class="v">${bankDot(me.bank, 24)} ${esc(me.bank)}</b></div><div class="fr"><span class="k">계좌번호</span><b class="v">${acctShow(me.account)}</b></div></section>
    <button class="btn primary big" data-a="info-edit">정보 수정</button></div>`;
  return `${hdr('내 정보', { fb: '#/me' })}<div class="page-body">
    ${avatarPicker(f.avatar, 'in')}
    <h3 class="sec">기본 정보</h3>
    <section class="card list">
      <label class="fr"><span class="k">이름</span><input class="r" data-in="info.name" value="${esc(f.name)}" maxlength="12"></label>
      <label class="fr"><span class="k">나이</span><input class="r" data-in="info.age" value="${esc(f.age)}" inputmode="numeric" maxlength="3"></label>
      <div class="fr"><span class="k">아이디</span><b class="v">${esc(me.loginId)}</b></div>
      <label class="fr"><span class="k">비밀번호</span><input class="r" type="password" data-in="info.pw" value="${esc(f.pw)}" placeholder="바꿀 때만 입력" autocomplete="new-password"><button class="eye" data-a="eye" type="button" aria-label="비밀번호 보기">${ic('eye', 22)}</button></label>
    </section>
    <h3 class="sec">정산 계좌</h3>
    <section class="card list">
      <div class="fr"><span class="k">은행</span><button class="pill out" data-a="bank-open" data-t="info">${bankDot(f.bank, 22)} ${esc(f.bank)} ›</button></div>
      <label class="fr"><span class="k">계좌번호</span><input class="r" data-in="info.account" value="${esc(f.account)}" inputmode="numeric" maxlength="20"></label>
    </section>
    <div class="btn-row"><button class="btn outline" data-a="info-cancel">취소</button><button class="btn primary" data-a="info-save">저장하기</button></div></div>`;
};
A['info-edit'] = () => { const me = Data.me(); F.info = { edit: true, avatar: { ...me.avatar }, name: me.name, age: me.age || '', pw: '', bank: me.bank, account: me.account }; render(); };
A['info-cancel'] = () => { F.info = { edit: false }; render(); };
A['in-av'] = t => { F.info.avatar = { type: 'basic', idx: Number(t.dataset.i) }; render(); };
A['in-photo'] = () => $('#in-file').click();
A['in-file'] = async t => { if (!t.files[0]) return; try { F.info.avatar = { type: 'photo', url: await resizeImage(t.files[0]) }; render(); } catch (e) { toastMsg('이미지를 불러오지 못했어요'); } };
A['info-save'] = () => {
  const f = F.info, me = Data.me(), acct = String(f.account).replace(/\D/g, '');
  if (!String(f.name).trim()) return toastMsg('이름을 입력해주세요');
  if (f.age && (Number(f.age) < 1 || Number(f.age) > 120)) return toastMsg('나이를 확인해주세요');
  if (f.pw && f.pw.length < 4) return toastMsg('비밀번호는 4자 이상 입력해주세요');
  if (acct.length < 8 || acct.length > 16) return toastMsg('계좌번호는 숫자 8~16자리로 입력해주세요');
  const patch = { avatar: f.avatar, name: String(f.name).trim(), age: f.age ? Number(f.age) : null, bank: f.bank, account: /^\d+$/.test(String(f.account).trim()) ? acct : String(f.account).trim() };
  if (f.pw) patch.pw = f.pw;
  Data.updateUser(me.id, patch); F.info = { edit: false }; toastMsg('내 정보를 저장했어요'); render();
};

/* ================= 친구 ================= */
ENTER.friends = () => { F.friendTab = F.friendTab || 'list'; F.fq = ''; };
SCREENS.friends = () => {
  const me = Data.me(), fl = Data.friendsOf(me.id), inc = Data.incoming(me.id), out = Data.outgoing(me.id), tab = F.friendTab;
  const q = (F.fq || '').trim().toLowerCase();
  const shown = fl.filter(f => !q || f.loginId.toLowerCase().includes(q) || f.name.includes(q));
  return `${hdr('친구 관리', { fb: '#/me', right: `<button class="pill" data-a="go" data-h="#/friends/add">+ 친구 추가</button>` })}
<div class="tabs top"><button class="${tab === 'list' ? 'on' : ''}" data-a="friend-tab" data-t="list">친구 ${fl.length}</button><button class="${tab === 'req' ? 'on' : ''}" data-a="friend-tab" data-t="req">친구 요청 ${badge(inc.length)}</button></div>
<div class="page-body">${tab === 'list' ? `
  <label class="search"><span>${ic('search', 20)}</span><input data-in="fq" value="${esc(F.fq)}" placeholder="아이디로 친구 검색"></label>
  <h3 class="sec">내 친구 ${fl.length}명</h3>
  ${shown.length ? `<section class="card list" id="fl">${friendRows(shown)}</section>` : empty('🫥', fl.length ? '검색 결과가 없어요' : '아직 친구가 없어요<br>아이디로 친구를 추가해보세요')}` : `
  <h3 class="sec">받은 요청 ${inc.length}</h3>
  ${inc.length ? `<section class="card list">${inc.map(r => { const u = Data.user(r.from); return `<div class="frow">${avatarHtml(u, 46)}<span class="ft"><b>${esc(u.name)}</b><small>@${esc(u.loginId)}</small></span><button class="pill out" data-a="fr-reject" data-id="${r.id}">거절</button><button class="pill" data-a="fr-accept" data-id="${r.id}">수락</button></div>`; }).join('')}</section>` : '<p class="empty-s">받은 요청이 없어요</p>'}
  <h3 class="sec">보낸 요청 ${out.length}</h3>
  ${out.length ? `<section class="card list">${out.map(r => { const u = Data.user(r.to); return `<div class="frow">${avatarHtml(u, 46)}<span class="ft"><b>${esc(u.name)}</b><small>@${esc(u.loginId)}</small></span><span class="gray sm">대기 중</span><button class="pill out" data-a="fr-cancel" data-id="${r.id}">취소</button></div>`; }).join('')}</section>` : '<p class="empty-s">보낸 요청이 없어요</p>'}
  <p class="note">요청은 상대가 수락하면 친구가 돼요.</p>`}</div>`;
};
const friendRows = list => list.map(f => `<button class="frow" data-a="go" data-h="#/friend/${f.id}">${avatarHtml(f, 46)}<span class="ft"><b>${esc(f.name)}</b><small>@${esc(f.loginId)}</small></span>${ic('right', 20)}</button>`).join('');
A['friend-tab'] = t => { F.friendTab = t.dataset.t; render(true); };
A['in:fq'] = () => {
  const q = F.fq.trim().toLowerCase(), me = Data.me(), el = $('#fl');
  const shown = Data.friendsOf(me.id).filter(f => !q || f.loginId.toLowerCase().includes(q) || f.name.includes(q));
  if (el) el.innerHTML = shown.length ? friendRows(shown) : '<p class="empty-s">검색 결과가 없어요</p>';
};
A['fr-accept'] = t => { Data.accept(t.dataset.id); toastMsg('친구가 되었어요'); render(); };
A['fr-reject'] = t => { Data.dropRequest(t.dataset.id); toastMsg('요청을 거절했어요'); render(); };
A['fr-cancel'] = t => { Data.dropRequest(t.dataset.id); toastMsg('요청을 취소했어요'); render(); };

/* ----- 친구 추가 (아이디 정확 일치 검색) ----- */
ENTER['friend-add'] = () => { F.fa = { q: '', result: undefined }; };
SCREENS['friend-add'] = () => {
  const me = Data.me(), f = F.fa;
  return `${hdr('친구 추가', { fb: '#/friends' })}<div class="page-body">
  <h3 class="sec">아이디로 친구 찾기</h3>
  <label class="search"><span>${ic('search', 20)}</span><input id="fa-q" data-in="fa.q" value="${esc(f.q)}" placeholder="친구 아이디" autocapitalize="off" data-enter="fa-search"><button class="pill sm" data-a="fa-search">검색</button></label>
  <p class="note l">아이디를 정확히 입력해야 검색돼요.</p>
  ${f.result === undefined ? '' : `<h3 class="sec">검색 결과</h3>${f.result ? resultCard(me, f.result) : `<div class="card empty-c">일치하는 아이디가 없어요</div>`}`}
  <h3 class="sec">내 아이디</h3>
  <section class="card list"><div class="frow">${avatarHtml(me, 46)}<span class="ft"><b>${esc(me.name)}</b><small>@${esc(me.loginId)}</small></span><button class="pill out" data-a="copy" data-v="${esc(me.loginId)}" data-msg="내 아이디를 복사했어요">${ic('copy', 15)} 복사</button></div></section>
  <p class="note">내 아이디를 알려주면 친구가 나를 찾을 수 있어요.${CFG.DEMO_MODE ? '<br>(테스트: taeyang_01, mina_22 로 검색해 보세요)' : ''}</p></div>`;
};
function resultCard(me, u) {
  const rel = Data.relation(me.id, u.id);
  const act = { self: '<span class="gray sm">나예요</span>', friend: '<span class="gray sm">이미 친구예요</span>', sent: '<span class="gray sm">요청함</span>', received: `<button class="pill" data-a="fa-accept" data-id="${u.id}">수락</button>`, none: `<button class="pill" data-a="fa-add" data-id="${u.id}">친구 추가</button>` }[rel];
  return `<section class="card list"><div class="frow">${avatarHtml(u, 46)}<span class="ft"><b>${esc(u.name)}</b><small>@${esc(u.loginId)}</small></span>${act}</div></section>`;
}
A['fa-search'] = () => {
  const q = (F.fa.q || '').trim(); if (!q) return toastMsg('아이디를 입력해주세요');
  F.fa.result = Data.findByLoginId(q); render();
};
A['fa-add'] = t => { if (Data.request(Data.me().id, t.dataset.id)) toastMsg('친구 요청을 보냈어요'); render(); };
A['fa-accept'] = t => { const r = Data.incoming(Data.me().id).find(x => x.from === t.dataset.id); if (r) { Data.accept(r.id); toastMsg('친구가 되었어요'); } render(); };

/* ----- 친구 프로필 ----- */
SCREENS.friend = fid => {
  const me = Data.me(), f = Data.user(fid);
  if (!DB.users[fid] || Data.relation(me.id, fid) !== 'friend') return hdr('친구 프로필', { fb: '#/friends' }) + empty('🫥', '친구를 찾을 수 없어요');
  let owe = 0, recv = 0;
  const shared = DB.settlements.filter(s => s.shares[me.id] && s.shares[fid]).sort((a, b) => b.date.localeCompare(a.date));
  shared.forEach(s => {
    if (s.paidBy === fid && s.shares[me.id].status !== 'paid') owe += s.shares[me.id].amount;
    if (s.paidBy === me.id && s.shares[fid].status !== 'paid') recv += s.shares[fid].amount;
  });
  return `${hdr('친구 프로필', { fb: '#/friends' })}<div class="page-body">
  <div class="prof-h">${avatarHtml(f, 92)}<h2>${esc(f.name)}</h2><p>@${esc(f.loginId)}</p></div>
  <div class="two"><div class="stat pink"><span>내가 보낼 돈</span><b>${won(owe)}</b></div><div class="stat yel"><span>내가 받을 돈</span><b>${won(recv)}</b></div></div>
  <h3 class="sec">${esc(f.name)}의 계좌</h3>
  <section class="card pad"><div class="acct">${bankDot(f.bank, 28)}<span>${esc(f.bank)}</span><b>${esc(f.account)}</b></div>
    <div class="btn-row"><button class="btn outline" data-a="copy" data-v="${esc(f.account)}" data-msg="계좌번호를 복사했어요">${ic('copy', 16)} 계좌 복사</button><button class="btn primary" data-a="toss" data-bank="${esc(f.bank)}" data-acct="${esc(f.account)}" data-amt="${owe}">토스 결제</button></div></section>
  <h3 class="sec">정산 내역</h3>
  ${shared.length ? `<section class="card list">${shared.map(s => {
    const mine = s.shares[me.id], theirs = s.shares[fid], debtorMe = s.paidBy === fid, x = debtorMe ? mine : theirs;
    const st = x.status === 'paid' ? '<em class="green">송금 완료</em>' : x.status === 'pending' ? '<em class="amb">입금 확인 중</em>' : debtorMe ? `<em class="red">보낼 돈 ${won(x.amount)}</em>` : `<em class="green">받을 돈 ${won(x.amount)}</em>`;
    return `<button class="frow" data-a="go" data-h="#/receipt/${s.id}"><span class="ft"><b>${esc(s.title)}</b><small>${md(s.date)}</small></span>${st}</button>`;
  }).join('')}</section>` : '<p class="empty-s">함께한 정산이 없어요</p>'}
  </div>`;
};

/* ================= 앱 설정 ================= */
SCREENS.settings = () => {
  const me = Data.me();
  return `${hdr('앱 설정', { fb: '#/me' })}<div class="page-body">
  <h3 class="sec">알림</h3><section class="card list menu"><button class="mrow" data-a="go" data-h="#/settings/noti"><b>알림 설정</b>${ic('right', 20)}</button></section>
  <h3 class="sec">기타</h3><section class="card list menu">
    <a class="mrow" href="index.html"><b>서비스 소개 · 시연 영상</b>${ic('right', 20)}</a>
    <button class="mrow" data-a="doc" data-k="help"><b>도움말 · 1:1 문의</b>${ic('right', 20)}</button>
    <button class="mrow" data-a="doc" data-k="terms"><b>이용약관</b>${ic('right', 20)}</button>
    <button class="mrow" data-a="doc" data-k="privacy"><b>개인정보 처리방침</b>${ic('right', 20)}</button></section>
  ${CFG.DEMO_MODE ? `<h3 class="sec">시연용 (배포 시 제거)</h3><section class="card pad demo-box">
    <p class="note l">다른 탭에서 다른 계정으로 로그인하면 알림이 실시간으로 오가는 걸 볼 수 있어요. 아래 버튼은 이 탭의 계정을 바꿔요.</p>
    <div class="chips">${['soyeon_0312', 'minsu_99', 'jieun_21', 'jiho_07'].filter(x => x !== me.id).map(x => `<button class="chip" data-a="demo-switch" data-id="${x}">${esc(Data.user(x).name)}</button>`).join('')}</div>
    <button class="link-s red" data-a="demo-reset">시연 데이터 초기화</button></section>` : ''}
  <button class="btn primary big" data-a="logout-ask">로그아웃</button>
  <button class="lnk-btn" data-a="delete-ask">계정 탈퇴</button>
  <p class="ver">버전 1.0.0</p></div>`;
};
const DOCS = {
  help: ['도움말 · 1:1 문의', '<b>정산은 어떻게 하나요?</b><br>정산 탭에서 + 정산 만들기를 눌러 금액과 함께 낼 사람을 고르세요. 1/n로 자동 계산돼요.<br><br><b>송금은 앱에서 되나요?</b><br>엔빵이는 돈을 보관하거나 이체하지 않아요. 토스 결제 버튼은 토스 앱의 송금 화면으로 연결만 해요. 토스가 없다면 계좌 복사를 이용하세요.<br><br><b>문의</b><br>support@enppang.example (예시)'],
  terms: ['이용약관', '이용약관 초안입니다. 서비스 목적, 계정 책임, 정산 정보의 정확성, 금지 행위 등을 정식 배포 전에 작성해 주세요.'],
  privacy: ['개인정보 처리방침', '수집 항목: 이름, 아이디, (선택)나이, 프로필 사진, 정산 계좌 정보.<br>계좌번호는 같은 모임·정산 참여자와 친구에게만 표시됩니다. 정식 배포 전에 보관 기간과 파기 절차를 확정해 주세요.']
};
A.doc = t => { const [ti, body] = DOCS[t.dataset.k]; openSheet(`${sheetHead(ti)}<div class="sheet-body doc">${body}</div>`); };
A['logout-ask'] = () => openSheet(`${sheetHead('로그아웃할까요?')}<div class="btn-row"><button class="btn outline" data-a="sheet-close">취소</button><button class="btn primary" data-a="logout">로그아웃</button></div>`);
A.logout = () => { closeSheet(); Data.logout(); go('#/login'); };
A['delete-ask'] = () => openSheet(`${sheetHead('정말 탈퇴할까요?')}<p class="sheet-p">내 계정과 친구 관계가 삭제되고 되돌릴 수 없어요.</p><div class="btn-row"><button class="btn outline" data-a="sheet-close">취소</button><button class="btn danger" data-a="delete-ok">탈퇴하기</button></div>`);
A['delete-ok'] = () => {
  const r = Data.deleteUser(Data.me().id); closeSheet();
  if (!r.ok) return toastMsg(r.reason);
  toastMsg('탈퇴가 완료됐어요'); go('#/login');
};
A['demo-switch'] = t => { Data.logout(); Data.login(t.dataset.id, '1234'); sessionStorage.removeItem('toastShown'); go('#/home'); };
A['demo-reset'] = () => { const id = Data.me().id; Data.resetAll(); Data.login(id, '1234') || Data.logout(); toastMsg('시연 데이터를 초기화했어요'); go('#/home'); };

/* ----- 알림 설정 ----- */
SCREENS['settings-noti'] = () => {
  const s = Data.me().settings, off = !s.push;
  return `${hdr('알림 설정', { fb: '#/settings' })}<div class="page-body">
  <h3 class="sec">전체 알림</h3><section class="card list"><div class="fr"><b>푸시 알림</b>${toggle('push', s.push)}</div><div class="fr"><b>진동</b>${toggle('vibrate', s.vibrate && s.push, off)}</div></section>
  <h3 class="sec">정산 알림</h3><section class="card list"><div class="fr"><b>정산 요청 · 돈죠</b>${toggle('settle', s.settle && s.push, off)}</div><div class="fr"><b>입금 완료</b>${toggle('paid', s.paid && s.push, off)}</div></section>
  <h3 class="sec">친구 알림</h3><section class="card list"><div class="fr"><b>친구 요청</b>${toggle('friend', s.friend && s.push, off)}</div></section>
  <p class="note">푸시 알림을 끄면 아래 알림도 모두 꺼져요. 알림 목록에는 계속 쌓여요.</p></div>`;
};
A.tog = t => {
  const me = Data.me(), k = t.dataset.k, s = { ...me.settings };
  if (k === 'push') s.push = !s.push; else if (s.push) s[k] = !s[k];
  Data.updateUser(me.id, { settings: s }); render();
};
