/* screens-b.js — 정산 목록 · 정산 만들기 · 영수증 · 캘린더 · AI 분석 */

/* ================= 정산 목록 ================= */
ENTER.pay = () => { F.payTab = F.payTab || 'open'; };
SCREENS.pay = () => {
  const me = Data.me(), st = Data.stats(me.id);
  const all = Data.settlementsOf(me.id).sort((a, b) => b.date.localeCompare(a.date) || b.time.localeCompare(a.time));
  const open = all.filter(s => !Data.isDone(s)), done = all.filter(Data.isDone), tab = F.payTab;
  return `<div class="page-body">
  <div class="pay-top"><h2 class="ttl">정산</h2><button class="pill" data-a="go" data-h="#/pay-new">+ 정산 만들기</button></div>
  <section class="card sum"><div class="sum-2 l"><div><span>보낼 돈</span><b class="red">${won(st.owe)}</b></div><i></i><div><span>받을 돈</span><b class="green">${won(st.recv)}</b></div></div></section>
  <div class="tabs"><button class="${tab === 'open' ? 'on' : ''}" data-a="pay-tab" data-t="open">진행 중 ${open.length}</button><button class="${tab === 'done' ? 'on' : ''}" data-a="pay-tab" data-t="done">완료 ${done.length}</button></div>
  ${(tab === 'open' ? open : done).map(s => payRow(s, me.id)).join('') || empty(tab === 'open' ? '🎉' : '🧾', tab === 'open' ? '진행 중인 정산이 없어요' : '완료된 정산이 없어요')}
  ${tab === 'open' && open.length ? `<p class="note">완료된 정산은 '완료' 탭에서 볼 수 있어요</p>` : ''}
</div>`;
};
function payRow(s, uid) {
  const g = Data.group(s.gid), mine = s.shares[uid], payer = s.paidBy === uid, done = Data.isDone(s);
  let amt, sub, cls;
  if (done) { amt = won(mine.amount); sub = payer ? '수금 완료' : '송금 완료'; cls = 'done'; }
  else if (payer) {
    const rest = Object.entries(s.shares).filter(([u, x]) => u !== uid && x.status !== 'paid'), sum = rest.reduce((a, [, x]) => a + x.amount, 0), wait = rest.filter(([, x]) => x.status === 'pending').length;
    amt = '+' + won(sum); sub = wait ? `입금 확인 ${wait}건` : `${rest.length}명 미송금`; cls = wait ? 'wait' : 'out';
    amt = `<span class="green">${amt}</span>`;
  } else { amt = `<span class="red">-${won(mine.amount)}</span>`; sub = mine.status === 'pending' ? '입금 확인 중' : '내가 미송금'; cls = mine.status === 'pending' ? 'wait' : 'out'; }
  return `<button class="prow" data-a="go" data-h="#/receipt/${s.id}">${iconBubble(s.icon, 48)}<div class="pt"><b>${esc(s.title)}</b><small>${esc(g ? g.name : '')} · ${md(s.date)}</small></div><div class="pa"><b>${amt}</b><small class="st ${cls}">${sub}</small></div></button>`;
}
A['pay-tab'] = t => { F.payTab = t.dataset.t; render(); };

/* ================= 정산 만들기 ================= */
const CAT_ICON = Object.fromEntries(CATS.map(c => [c.n, c.i]));
ENTER['pay-new'] = gid => {
  const me = Data.me(), gs = Data.groupsOf(me.id), g = (gid && gs.find(x => x.id === gid)) || gs[0] || null;
  F.snew = { gid: g ? g.id : null, icon: '🛒', iconTouched: false, customIcon: false, title: '', category: '장보기', total: '', date: TODAY, parts: g ? g.members.slice() : [], addCat: false, newCat: '' };
};
const splitInfo = f => {
  const n = f.parts.length, t = Number(f.total) || 0;
  return n ? { n, t, ...split(t, n) } : { n: 0, t, base: 0, rem: 0 };
};
SCREENS['pay-new'] = () => {
  const me = Data.me(), f = F.snew, g = f.gid && Data.group(f.gid);
  if (!g) return hdr('정산 만들기', { fb: '#/pay' }) + `<div class="page-body">${empty('👥', '정산할 모임이 아직 없어요<br>먼저 모임을 만들어주세요')}<button class="btn primary big" data-a="go" data-h="#/group-new">모임 만들기</button></div>`;
  const cats = Data.allCats(me.id), customSel = f.icon && !SETTLE_ICONS.includes(f.icon);
  const sp = splitInfo(f);
  return `${hdr('정산 만들기', { fb: '#/pay' })}
<div class="page-body">
  <section class="card pad">
    <h3 class="lbl">아이콘</h3>
    <div class="icons">${SETTLE_ICONS.map(i => `<button class="ico ${f.icon === i && !f.customIcon ? 'sel' : ''}" data-a="sn-icon" data-i="${i}">${iconBubble(i, 44)}</button>`).join('')}
      <button class="ico plus ${f.customIcon || customSel ? 'sel' : ''}" data-a="sn-custom">${customSel ? iconBubble(f.icon, 44) : ic('plus', 24)}</button></div>
    ${f.customIcon ? `<div class="emo-in"><input id="sn-emoji" value="${customSel ? esc(f.icon) : ''}" placeholder="🍺" data-in="snew.emoji" maxlength="8"><span>키보드에서 이모티콘 하나를 골라 넣어요</span></div>` : ''}
    <h3 class="lbl">정산 이름</h3>
    <input class="input" data-in="snew.title" value="${esc(f.title)}" placeholder="예: 곱창 먹방" maxlength="24">
    <div class="lbl-r"><h3 class="lbl">카테고리</h3><span class="amb">AI 지출 분석에 쓰여요</span></div>
    <div class="chips">${cats.map(c => `<button class="chip ${f.category === c.n ? 'on' : ''}" data-a="sn-cat" data-n="${esc(c.n)}"><i style="background:${c.c}"></i>${esc(c.n)}</button>`).join('')}
      <button class="chip dash" data-a="sn-addcat">+ 직접 만들기</button></div>
    ${f.addCat ? `<div class="addcat"><input class="input" id="sn-newcat" data-in="snew.newCat" value="${esc(f.newCat)}" placeholder="카테고리 이름" maxlength="10" data-enter="sn-catadd"><button class="pill" data-a="sn-catadd">추가</button></div>` : ''}
    <h3 class="lbl">금액</h3>
    <div class="amt"><input data-in="snew.total" data-num="1" value="${f.total ? num(f.total) : ''}" placeholder="0" inputmode="numeric" maxlength="13"><span>원</span></div>
  </section>
  <section class="card list">
    <button class="fr btnrow" data-a="sn-group"><b>${iconBubble(g.icon, 22)} 모임 선택</b><span class="val">${esc(g.name)} ${ic('right', 14)}</span></button>
    <label class="fr"><b>📅 날짜</b><input type="date" data-in="snew.date" value="${f.date}" class="date"></label>
    <div class="fr"><b>결제한 사람</b><span class="val">${avatarHtml(me, 24)} 나</span></div>
  </section>
  <section class="card pad">
    <div class="sec-h"><h3 class="lbl m0">같이 낼 사람</h3><button class="link-s amb" data-a="sn-all">${f.parts.length === g.members.length ? '전체 해제' : '전체 선택'}</button></div>
    <div id="sn-parts">${partsList(g, f, me)}</div>
    <div class="splitbox" id="sn-split">${splitBox(sp)}</div>
  </section>
  <button class="btn primary big" data-a="sn-submit">정산 만들기</button>
</div>`;
};
function partsList(g, f, me) {
  const order = [me.id, ...g.members.filter(m => m !== me.id)];
  return order.map(m => { const u = Data.user(m), on = f.parts.includes(m), self = m === me.id; return `<button class="frow ${on ? '' : 'off'}" data-a="sn-part" data-id="${m}">${avatarHtml(u, 40)}<span class="ft"><b>${esc(u.name)}${self ? ' (나)' : ''}</b></span>${on ? '' : '<em>참여 안 함</em>'}<span class="chk ${on ? 'on' : ''}">${on ? ic('check', 16) : ''}</span></button>`; }).join('');
}
function splitBox(sp) {
  if (!sp.n) return `<div><b>참여자를 선택해주세요</b></div>`;
  return `<div><b>1/n · ${sp.n}명이 나눠요</b>${sp.rem ? `<small>남는 ${sp.rem}원은 결제한 내가 내요</small>` : ''}</div><strong>1인 ${won(sp.base)}</strong>`;
}
const refreshSplit = () => { const el = $('#sn-split'); if (el) el.innerHTML = splitBox(splitInfo(F.snew)); };
A['sn-icon'] = t => { F.snew.icon = t.dataset.i; F.snew.customIcon = false; F.snew.iconTouched = true; render(); };
A['sn-custom'] = () => { F.snew.customIcon = true; F.snew.icon = ''; F.snew.iconTouched = true; render(); setTimeout(() => { const i = $('#sn-emoji'); i && i.focus(); }, 30); };
A['in:snew.emoji'] = el => { F.snew.icon = firstEmoji(el.value); const p = $('.ico.plus'); if (p) p.innerHTML = F.snew.icon ? iconBubble(F.snew.icon, 44) : ic('plus', 24); };
A['in:snew.total'] = refreshSplit;
A['sn-cat'] = t => {
  F.snew.category = t.dataset.n;
  if (!F.snew.iconTouched && CAT_ICON[t.dataset.n]) { F.snew.icon = CAT_ICON[t.dataset.n]; F.snew.customIcon = false; }
  render();
};
A['sn-addcat'] = () => { F.snew.addCat = !F.snew.addCat; render(); setTimeout(() => { const i = $('#sn-newcat'); i && i.focus(); }, 30); };
A['sn-catadd'] = () => {
  const n = (F.snew.newCat || '').trim(), me = Data.me();
  if (!n) return toastMsg('카테고리 이름을 입력해주세요');
  if (!Data.addCat(me.id, n)) return toastMsg('이미 있는 카테고리예요');
  F.snew.category = n; F.snew.addCat = false; F.snew.newCat = ''; render();
};
A['sn-group'] = () => {
  const me = Data.me();
  openSheet(`${sheetHead('모임 선택')}<div class="sheet-body">${Data.groupsOf(me.id).map(g => `<button class="gitem ${g.id === F.snew.gid ? 'sel' : ''}" data-a="sn-gpick" data-id="${g.id}">${iconBubble(g.icon, 44)}<div class="gi-t"><b>${esc(g.name)}</b><span>${g.members.length}명</span></div></button>`).join('')}</div>`);
};
A['sn-gpick'] = t => {
  const g = Data.group(t.dataset.id); F.snew.gid = g.id; F.snew.parts = g.members.slice(); closeSheet(); render();
};
A['sn-part'] = t => {
  const f = F.snew, me = Data.me(), id = t.dataset.id;
  if (id === me.id) return toastMsg('결제한 사람은 항상 참여해요');
  const i = f.parts.indexOf(id); i >= 0 ? f.parts.splice(i, 1) : f.parts.push(id);
  const g = Data.group(f.gid); $('#sn-parts').innerHTML = partsList(g, f, me); refreshSplit();
  const b = $('.sec-h .link-s'); if (b) b.textContent = f.parts.length === g.members.length ? '전체 해제' : '전체 선택';
};
A['sn-all'] = () => {
  const f = F.snew, g = Data.group(f.gid), me = Data.me();
  f.parts = f.parts.length === g.members.length ? [me.id] : g.members.slice(); render();
};
A['sn-submit'] = () => {
  const f = F.snew, me = Data.me(), total = Number(f.total) || 0;
  if (!f.icon) return toastMsg('아이콘을 골라주세요');
  if (!f.title.trim()) return toastMsg('정산 이름을 입력해주세요');
  if (total <= 0) return toastMsg('금액을 입력해주세요');
  if (!f.date) return toastMsg('날짜를 선택해주세요');
  if (f.parts.length < 2) return toastMsg('같이 낼 사람을 선택해주세요');
  const s = Data.createSettlement({ gid: f.gid, title: f.title.trim(), icon: f.icon, category: f.category, total, paidBy: me.id, date: f.date, parts: f.parts });
  toastMsg('정산을 만들었어요. 멤버에게 알림이 갔어요'); go('#/receipt/' + s.id);
};

/* ================= 영수증 (결제자 / 참여자 뷰) ================= */
SCREENS.receipt = sid => {
  const me = Data.me(), s = Data.settlement(sid), g = s && Data.group(s.gid);
  if (!s || !g || !g.members.includes(me.id)) return hdr('영수증', { fb: '#/pay' }) + empty('🫥', '정산을 찾을 수 없어요');
  const payer = Data.user(s.paidBy), done = Data.isDone(s), mine = s.shares[me.id], isPayer = s.paidBy === me.id;
  const owers = Object.entries(s.shares).filter(([u]) => u !== s.paidBy);
  const head = `<div class="rc-h">${done ? '<div class="stamp">완료</div>' : ''}<h2>${esc(s.title)}</h2><p>${esc(g.name)}</p><span class="rl">결제금액</span><div class="rc-amt">${won(s.total)}</div><div class="rc-d">${fmtFull(s.date, s.time)}</div></div>`;
  const payerRow = `<div class="rc-sec"><h4>결제한 사람</h4><div class="payer">${avatarHtml(payer, 46)}<div><b>${esc(payer.name)}${isPayer ? ' (나)' : ''}</b><small>${esc(payer.bank)}</small></div>
    <button class="pill out" data-a="copy" data-v="${esc(payer.account)}" data-msg="계좌번호를 복사했어요">${ic('copy', 15)} 계좌 복사</button>
    <button class="pill" data-a="toss" data-bank="${esc(payer.bank)}" data-acct="${esc(payer.account)}" data-amt="${isPayer ? s.total : (mine ? mine.amount : 0)}">토스 결제</button></div></div>`;
  if (isPayer) {
    const rest = owers.filter(([, x]) => x.status !== 'paid'), recv = rest.reduce((a, [, x]) => a + x.amount, 0);
    return `${hdr('영수증', { fb: '#/pay' })}<div class="page-body"><section class="card rc">${head}${payerRow}
    <div class="rc-sec"><div class="sec-h"><h4>돈 내야 할 사람</h4><span class="cnt gray">${owers.length}명</span></div>
    ${owers.map(([u, x]) => {
      const user = Data.user(u), left = Data.nudgeLeft(x);
      const txt = x.status === 'paid' ? `${won(x.amount)} · 송금 완료` : x.status === 'pending' ? `${won(x.amount)} · 송금했대요,<br>확인해주세요` : `${won(x.amount)} · 미송금`;
      const act = x.status === 'paid' ? `<button class="pill dis" disabled>돈죠</button>`
        : x.status === 'pending' ? `<div class="act"><button class="pill" data-a="rc-confirm" data-sid="${s.id}" data-u="${u}">입금 확인</button><small>통장 확인 후 눌러요</small></div>`
          : `<div class="act"><button class="pill ${left ? '' : 'dis'}" data-a="rc-nudge" data-sid="${s.id}" data-u="${u}" ${left ? '' : 'disabled'}>돈죠</button><small>${left ? `오늘 ${left}번 남음` : '오늘은 모두 보냈어요'}</small></div>`;
      return `<div class="orow">${avatarHtml(user, 46)}<div class="ot"><b>${esc(user.name)}</b><small class="${x.status === 'paid' ? '' : x.status === 'pending' ? 'amb' : 'red'}">${txt}</small></div>${stateIcon(x.status, 40, false)}${act}</div>`;
    }).join('')}</div>
    <div class="rc-foot"><span>받을 돈</span><b>${won(recv)}</b></div></section></div>`;
  }
  if (mine) {
    const left = owers.length, okN = owers.filter(([, x]) => x.status === 'paid').length;
    const btn = mine.status === 'paid' ? `<button class="btn big done-b" disabled>${ic('check', 18)} 송금 완료</button>`
      : mine.status === 'pending' ? `<button class="btn big dis" disabled>입금 확인을 기다리는 중이에요</button>`
        : `<button class="btn primary big" data-a="rc-paid" data-sid="${s.id}">송금했어요</button>`;
    return `${hdr('영수증', { fb: '#/pay' })}<div class="page-body"><section class="card rc">${head}${payerRow}
    <div class="mybox"><div><span>내가 보낼 돈</span><b class="${mine.status === 'paid' ? 'green' : 'red'}">${won(mine.amount)}</b></div><div class="r"><span>${won(s.total)} ÷ ${Object.keys(s.shares).length}명</span><em>${esc(payer.bank)}</em><em>${esc(payer.account)}</em></div></div>
    <div class="rc-sec"><div class="sec-h"><h4>참여자 현황</h4><span class="cnt gray">${left}명 중 ${okN}명 완료</span></div>
    ${owers.map(([u, x]) => { const user = Data.user(u), me2 = u === me.id; const st = x.status === 'paid' ? '송금 완료' : x.status === 'pending' ? '입금 확인 중' : '미송금'; return `<div class="prow2 ${me2 ? 'me' : ''}">${avatarHtml(user, 40)}<b>${esc(user.name)}${me2 ? ' (나)' : ''}</b><span class="${x.status === 'paid' ? 'gray' : x.status === 'pending' ? 'amb' : 'red'}">${won(x.amount)} · ${st}</span></div>`; }).join('')}</div>
    ${mine.status === 'unpaid' ? `<p class="note">송금 후 '송금했어요'를 눌러야 ${esc(payer.name)}님에게 알림이 가요</p>` : ''}</section>${btn}</div>`;
  }
  return `${hdr('영수증', { fb: '#/pay' })}<div class="page-body"><section class="card rc">${head}${payerRow}
    <div class="rc-sec"><h4>참여자</h4>${owers.map(([u, x]) => `<div class="prow2">${avatarHtml(Data.user(u), 40)}<b>${esc(Data.user(u).name)}</b><span>${won(x.amount)} · ${x.status === 'paid' ? '송금 완료' : '미송금'}</span></div>`).join('')}</div><p class="note">이 정산에는 참여하지 않았어요</p></section></div>`;
};
A['rc-paid'] = t => {
  openSheet(`${sheetHead('송금했어요?')}<p class="sheet-p">${esc(Data.user(Data.settlement(t.dataset.sid).paidBy).name)}님에게 송금을 마쳤다면 알림을 보낼게요.<br>결제한 사람이 통장을 확인하면 정산이 완료돼요.</p><div class="btn-row"><button class="btn outline" data-a="sheet-close">아직이요</button><button class="btn primary" data-a="rc-paid-ok" data-sid="${t.dataset.sid}">송금했어요</button></div>`);
};
A['rc-paid-ok'] = t => { closeSheet(); if (Data.markPaid(t.dataset.sid, Data.me().id)) toastMsg('알림을 보냈어요. 입금 확인을 기다려요'); render(); };
A['rc-confirm'] = t => { if (Data.confirm(t.dataset.sid, t.dataset.u, Data.me().id)) toastMsg('입금을 확인했어요'); render(); };
A['rc-nudge'] = t => {
  const r = Data.nudge(t.dataset.sid, t.dataset.u, Data.me().id);
  toastMsg(r.ok ? `${Data.user(t.dataset.u).name}님을 콕 찔렀어요! 오늘 ${r.left}번 남음` : '오늘은 돈죠를 모두 보냈어요');
  render();
};

/* ================= 캘린더 ================= */
ENTER.calendar = () => {
  const ym = TODAY.slice(0, 7); F.cal = { ym, sel: null };
  const days = Data.settlementsOf(Data.me().id).map(s => s.date).filter(d => d.startsWith(ym) && d <= TODAY).sort();
  F.cal.sel = days.length ? days[days.length - 1] : TODAY;
};
SCREENS.calendar = () => {
  const me = Data.me(), { ym, sel } = F.cal, [y, m] = ym.split('-').map(Number);
  const first = new Date(y, m - 1, 1).getDay(), last = new Date(y, m, 0).getDate();
  const mine = Data.settlementsOf(me.id).filter(s => s.date.startsWith(ym));
  const dots = d => {
    const ds = `${ym}-${pad(d)}`, c = new Set();
    mine.filter(s => s.date === ds).forEach(s => c.add(Data.isDone(s) ? 'g' : s.paidBy === me.id ? 'y' : 'r'));
    return ['y', 'r', 'g'].filter(k => c.has(k)).map(k => `<i class="d ${k}"></i>`).join('');
  };
  let cells = ''; for (let i = 0; i < first; i++) cells += '<span></span>';
  for (let d = 1; d <= last; d++) {
    const ds = `${ym}-${pad(d)}`, dow = (first + d - 1) % 7;
    cells += `<button class="cd ${dow === 0 ? 'sun' : ''} ${ds === sel ? 'sel' : ''} ${ds === TODAY ? 'today' : ''}" data-a="cal-sel" data-d="${ds}"><span>${d}</span><em>${dots(d)}</em></button>`;
  }
  const day = mine.filter(s => s.date === sel), paidByMe = day.filter(s => s.paidBy === me.id), others = day.filter(s => s.paidBy !== me.id);
  const myShare = day.reduce((a, s) => a + s.shares[me.id].amount, 0), sd = new Date(sel + 'T00:00:00');
  return `<div class="page-body"><h2 class="ttl">캘린더</h2>
  <section class="card pad cal"><div class="cal-h"><button class="ib" data-a="cal-m" data-v="-1" aria-label="이전 달">${ic('back', 22)}</button><b>${y}년 ${m}월</b><button class="ib" data-a="cal-m" data-v="1" aria-label="다음 달">${ic('right', 22)}</button></div>
  <div class="cal-w">${DOW.map((d, i) => `<span class="${i === 0 ? 'sun' : ''}">${d}</span>`).join('')}</div><div class="cal-g">${cells}</div>
  <p class="legend c"><i class="lg y"></i>내가 결제 <i class="lg r"></i>미정산 <i class="lg g"></i>정산 완료</p></section>
  <div class="sec-h s2"><h3 class="sec m0">${sd.getMonth() + 1}월 ${sd.getDate()}일 (${DOW[sd.getDay()]}) 지출 내역</h3><span class="gray sm">${day.length ? '내 몫 ' + won(myShare) : ''}</span></div>
  ${paidByMe.map(s => { const rest = Object.entries(s.shares).filter(([u, x]) => u !== me.id && x.status !== 'paid').length; return `<button class="prow" data-a="go" data-h="#/receipt/${s.id}">${iconBubble(s.icon, 46)}<div class="pt"><b>${esc(s.title)}</b><small>${esc(Data.group(s.gid).name)} · ${Object.keys(s.shares).length}명</small></div><div class="pa"><small class="tag ${rest ? 'r' : 'g'}">${rest ? `미정산 ${rest}건` : '정산 완료'}</small><b>${won(s.total)}</b></div></button>`; }).join('') || `<div class="card empty-c">이 날 결제한 지출은 없어요</div>`}
  <h3 class="sec">정산 내역</h3>
  ${others.map(s => { const x = s.shares[me.id]; return `<button class="prow" data-a="go" data-h="#/receipt/${s.id}">${iconBubble(s.icon, 46)}<div class="pt"><b>${esc(s.title)}</b><small>${esc(Data.user(s.paidBy).name)}님이 결제</small></div><div class="pa"><small class="tag ${x.status === 'paid' ? 'g' : 'r'}">${x.status === 'paid' ? '송금 완료' : x.status === 'pending' ? '입금 확인 중' : '내가 미송금'}</small><b>${won(x.amount)}</b></div></button>`; }).join('') || `<div class="card empty-c">다른 사람이 결제한 정산은 없어요</div>`}
  </div>`;
};
A['cal-sel'] = t => { F.cal.sel = t.dataset.d; render(); };
A['cal-m'] = t => {
  let [y, m] = F.cal.ym.split('-').map(Number); m += Number(t.dataset.v); if (m < 1) { m = 12; y--; } if (m > 12) { m = 1; y++; }
  F.cal.ym = `${y}-${pad(m)}`; F.cal.sel = `${y}-${pad(m)}-01`; render();
};

/* ================= AI 지출 분석 ================= */
const TONES = [
  { k: 'kind', n: '다정한 엔빵이', q: '"이번 달도 잘 쓰셨어요, 수고했어요!"' },
  { k: 'blunt', n: '팩폭 엔빵이', q: '"치킨 또 시켰어요? 지갑이 울고 있어요."' },
  { k: 'cute', n: '귀여운 엔빵이', q: '"냠냠~ 오늘도 알뜰하게 가보자구우!"' }
];
const TIPS = { '장보기': '장보기 전에 목록을 적어가면 더 아낄 수 있어요', '배달·외식': '배달 대신 한 번쯤 같이 요리하면 더 아낄 수 있어요', '카페': '카페는 텀블러 할인만 챙겨도 꽤 아낄 수 있어요', '생활용품': '생활용품은 묶음 구매로 단가를 낮춰보세요', '교통': '교통비는 정기권이나 카풀로 줄일 수 있어요', '놀이': '놀이 비용은 모임 예산을 미리 정해두면 좋아요', '기타': '기타 항목이 크다면 카테고리를 나눠 기록해보세요' };
const toneName = u => u.aiTone === 'custom' ? (u.aiToneCustom || '직접 설정') : (TONES.find(t => t.k === u.aiTone) || TONES[0]).n.replace(' 엔빵이', '') + ' 말투';
const scoreInfo = s => s >= 80 ? ['아주 알뜰해요', 'good'] : s >= 60 ? ['무난해요', 'mid'] : s >= 40 ? ['조금 많이 썼어요', 'bad'] : ['지갑이 위험해요', 'bad'];

const AI = {
  /* 실서비스: AI_ENDPOINT(Cloud Function)가 집계 요약만 받아 코멘트를 생성. 키는 서버에만 있음 */
  async comment(sum, tone, custom) {
    if (CFG.AI_ENDPOINT) {
      try {
        const r = await fetch(CFG.AI_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ summary: sum, tone, custom }) });
        const j = await r.json(); if (j && j.comment) return j.comment;
      } catch (e) { /* 실패 시 로컬 템플릿으로 대체 */ }
    }
    await sleep(700); return AI.local(sum, tone, custom);
  },
  local({ total, top, pct, score }, tone, custom) {
    if (!total) return '이번 달은 아직 지출이 없어요. 정산이 쌓이면 분석해 드릴게요!';
    const tip = TIPS[top] || TIPS['기타'], I = top + josaIGa(top);
    if (tone === 'blunt') return `내 몫 ${num(total)}원. ${I} ${pct}%나 차지하네요. ${score < 60 ? '지갑이 울고 있어요.' : '그래도 이 정도면 봐줄 만해요.'} ${tip}.`;
    if (tone === 'cute') return `냠냠~ 이번 달 내 몫은 ${num(total)}원이에요! ${I} ${pct}%로 제일 커요. ${tip}, 오늘도 알뜰하게 가보자구우!`;
    const base = `이번 달 내 몫은 ${num(total)}원이에요! ${I} ${pct}%로 제일 커요. ${tip} :)`;
    return tone === 'custom' && custom ? `(${custom} 말투) ${base}` : base;
  }
};
ENTER.analysis = gid => {
  const me = Data.me(); F.ai = { ym: TODAY.slice(0, 7), text: '', loading: false, gid };
  runAi(false);
};
function aiSummary(me, gid, ym) {
  const ag = Data.aggregate(me.id, gid, ym), cats = Object.entries(ag.byCat).sort((a, b) => b[1] - a[1]);
  const top = cats[0] ? cats[0][0] : '', pct = cats[0] ? Math.round(cats[0][1] / ag.total * 100) : 0;
  return { ag, cats, summary: { total: ag.total, top, pct, score: Data.score(ag.total), byCat: ag.byCat } };
}
async function runAi(consume) {
  const me = Data.me(), f = F.ai; if (!f) return;
  const { ag, summary } = aiSummary(me, f.gid, f.ym), key = `${me.id}|${f.gid}|${f.ym}`, tone = me.aiTone;
  const cached = Data.getReport(key);
  if (!consume && cached && cached.total === ag.total && cached.tone === tone + '|' + me.aiToneCustom) { f.text = cached.text; return; }
  if (consume && !Data.useAi(me.id)) { toastMsg(`오늘 감정 횟수(${CFG.AI_DAILY_LIMIT}회)를 모두 사용했어요`); return; }
  f.loading = true; if (CUR.name === 'analysis') render();
  const text = await AI.comment(summary, tone, me.aiToneCustom);
  f.text = text; f.loading = false;
  Data.setReport(key, { total: ag.total, tone: tone + '|' + me.aiToneCustom, text });
  if (CUR.name === 'analysis') render();
}
const axisLbl = v => v === 0 ? '0' : v >= 10000 ? (v / 10000) + '만' : (v / 1000) + '천';
function lineChart(byDay) {
  const days = Object.keys(byDay).sort(), vals = days.map(d => byDay[d]), max = Math.max(...vals, 1);
  const step = [5000, 10000, 20000, 50000, 100000].find(s => max / s <= 3) || 100000, top = Math.ceil((max + 1) / step) * step;
  const W = 320, H = 190, L = 40, R = 12, T = 12, B = 30, iw = W - L - R, ih = H - T - B;
  const x = i => days.length === 1 ? L + iw / 2 : L + 18 + i * (iw - 36) / (days.length - 1), y = v => T + ih - v / top * ih;
  let grid = ''; for (let v = 0; v <= top; v += step) grid += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" class="gl"/><text x="${L - 8}" y="${y(v) + 4}" class="gt" text-anchor="end">${axisLbl(v)}</text>`;
  const pts = vals.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  const maxI = vals.indexOf(Math.max(...vals));
  return `<svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="하루하루 지출 라인차트">${grid}<polyline points="${pts}" class="ln"/>${vals.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="5" class="pt ${i === maxI ? 'hi' : ''}"/>`).join('')}${days.map((d, i) => `<text x="${x(i)}" y="${H - 8}" class="gt" text-anchor="middle">${Number(d.slice(5, 7))}/${Number(d.slice(8))}</text>`).join('')}</svg>`;
}
SCREENS.analysis = gid => {
  const me = Data.me(), g = Data.group(gid), f = F.ai;
  if (!g || !g.members.includes(me.id)) return hdr('AI 지출 분석', { fb: '#/home' }) + empty('🫥', '모임을 찾을 수 없어요');
  const { ag, cats, summary } = aiSummary(me, gid, f.ym), [y, m] = f.ym.split('-').map(Number), tn = toneName(me);
  const head = (sub) => hdr('AI 지출 분석', { sub, fb: '#/group/' + gid, right: `<button class="pill out sm" data-a="tone-open">말투 설정</button>` });
  const monthNav = `<div class="mnav"><button class="ib" data-a="ai-m" data-v="-1" aria-label="이전 달">${ic('back', 18)}</button><b>${y}년 ${m}월</b><button class="ib" data-a="ai-m" data-v="1" aria-label="다음 달">${ic('right', 18)}</button></div>`;
  if (!ag.total) return `${head(`${esc(g.name)} · ${m}월 · 내 몫 기준`)}<div class="page-body">${monthNav}${empty('📊', `${m}월에는 분석할 지출이 없어요`)}</div>`;
  const score = summary.score, [lbl, tone] = scoreInfo(score), C = 2 * Math.PI * 30;
  const left = Data.aiLeft(me.id), days = Object.keys(ag.byDay).length, maxDay = Math.max(...Object.values(ag.byDay));
  return `${head(`${esc(g.name)} · ${m}월 · 내 몫 기준`)}
<div class="page-body">${monthNav}
  <div class="two"><div class="stat"><span>${m}월 내 몫 총 지출</span><b>${won(ag.total)}</b></div>
    <div class="stat score"><svg viewBox="0 0 80 80" width="74" height="74"><circle cx="40" cy="40" r="30" class="tr"/><circle cx="40" cy="40" r="30" class="pg ${tone}" stroke-dasharray="${(C * score / 100).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 40 40)"/></svg><div><span>소비 점수</span><b class="${tone}">${score}점</b><em class="${tone}">${lbl}</em></div></div></div>
  <section class="card pad"><div class="sec-h"><h3 class="lbl m0">하루하루 지출</h3><span class="gray sm">쓴 날 ${days}일 · 하루 최대 ${won(maxDay)}</span></div>${lineChart(ag.byDay)}</section>
  <section class="card pad"><h3 class="lbl">항목별 지출</h3>${cats.map(([n, v]) => `<div class="bar"><span class="bn"><i style="background:${Data.catColor(me.id, n)}"></i>${esc(n)}</span><span class="bt"><i style="width:${Math.max(4, Math.round(v / ag.total * 100))}%;background:${Data.catColor(me.id, n)}"></i></span><em>${Math.round(v / ag.total * 100)}%</em><b>${won(v)}</b></div>`).join('')}</section>
  <div class="aichat"><div class="who"><b>엔빵이 AI</b> <span>${esc(tn)}</span></div><div class="row">${avatarHtml({ type: 'basic', idx: 1 }, 56)}<div class="bubble">${f.loading ? '<span class="dots"><i></i><i></i><i></i></span>' : esc(f.text)}</div></div></div>
  <button class="btn primary big" data-a="ai-redo" ${f.loading ? 'disabled' : ''}>다시 감정받기</button>
  <p class="note">오늘 ${left}번 더 감정받을 수 있어요 (하루 ${CFG.AI_DAILY_LIMIT}회)</p>
</div>`;
};
A['ai-redo'] = () => runAi(true);
A['ai-m'] = t => {
  let [y, m] = F.ai.ym.split('-').map(Number); m += Number(t.dataset.v); if (m < 1) { m = 12; y--; } if (m > 12) { m = 1; y++; }
  F.ai.ym = `${y}-${pad(m)}`; F.ai.text = ''; render(); runAi(false);
};
A['tone-open'] = () => {
  const me = Data.me(); F.tone = { k: me.aiTone, custom: me.aiToneCustom };
  openSheet(`${sheetHead('AI 말투 설정', '엔빵이 AI가 어떤 말투로 평가해줄까요?')}<div class="sheet-body" id="tone-body">${toneBody()}</div>`, 'tall');
};
function toneBody() {
  const t = F.tone;
  return `${TONES.map(o => `<button class="tone ${t.k === o.k ? 'sel' : ''}" data-a="tone-pick" data-k="${o.k}">${avatarHtml({ type: 'basic', idx: 1 }, 50)}<div><b>${o.n}</b><small>${o.q}</small></div><span class="chk ${t.k === o.k ? 'on' : ''}">${t.k === o.k ? ic('check', 16) : ''}</span></button>`).join('')}
  <div class="tone custom ${t.k === 'custom' ? 'sel' : ''}"><b>직접 설정</b><input class="input" id="tone-custom" value="${esc(t.custom)}" placeholder="예: 엄마처럼, 사극 말투, 선생님처럼" maxlength="20" data-in="tone.custom"></div>
  <button class="btn primary big" data-a="tone-save">저장하기</button>`;
}
A['tone-pick'] = t => { F.tone.k = t.dataset.k; $('#tone-body').innerHTML = toneBody(); };
A['in:tone.custom'] = () => { if (F.tone.custom.trim()) { F.tone.k = 'custom'; $$('.tone').forEach(e => e.classList.remove('sel')); $('.tone.custom').classList.add('sel'); } };
A['tone-save'] = () => {
  const me = Data.me(), t = F.tone, custom = (t.custom || '').replace(/[<>]/g, '').trim();
  if (t.k === 'custom' && !custom) return toastMsg('원하는 말투를 입력해주세요');
  Data.updateUser(me.id, { aiTone: t.k, aiToneCustom: custom });   // 계정에 저장 → 기기를 바꿔도 유지
  closeSheet(); toastMsg('말투를 저장했어요'); runAi(true);
};
