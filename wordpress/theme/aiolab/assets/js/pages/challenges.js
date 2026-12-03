/* چالش علمی (وردپرس): سؤال رایگان دیده می‌شود ← ورود ← پرداخت ورودیه (سفارش و درگاه) ← ارسال پاسخ ← داوری آموزشگاه ← سه پاسخ برتر
   داده: AIO_CHALLENGES (عمومی) + AIO_ME.chEntries؛ عملیات با CH_ADAPTER (teach-wp.js) */
let chTab = "all";

document.addEventListener("DOMContentLoaded", () => {
  const tabs = document.getElementById("ch-tabs");
  if (tabs) tabs.onclick = ev => {
    const b = ev.target.closest("[data-tab]"); if (!b) return;
    chTab = b.dataset.tab;
    tabs.querySelectorAll(".cp").forEach(x => x.classList.toggle("on", x === b));
    renderOpen();
  };
  document.getElementById("ch-open").addEventListener("click", onOpenClick);
  renderOpen();
  renderPast();
  if (location.hash) { const el = document.getElementById(location.hash.slice(1)); if (el) setTimeout(() => el.scrollIntoView({ block: "start" }), 60); }
});

function entryBox(c) {
  const u = Auth.user, e = myEntry(c.id);
  if (c.status !== "open")
    return `<div class="notice-box info">مهلت ارسال پاسخ تمام شده و این چالش ${CH_STATUS[c.status]} است.${e && e.text ? " پاسخ شما ثبت شده است." : ""}</div>`;
  if (!u)
    return `<button type="button" class="btn btn-primary btn-block btn-lg" data-login="${c.id}">ورود و شرکت در چالش</button>
      <p class="muted ch-note">برای شرکت باید ثبت‌نام کنید؛ ورودیه ${c.fee ? fa(c.fee) + " تومان" : "رایگان"} پیش از ارسال پاسخ.</p>`;
  if (Auth.persona === "lab" || Auth.persona === "company")
    return `<div class="notice-box info">شرکت در چالش ویژه‌ی افراد است. سازمان شما می‌تواند <a href="${P.employer}#sponsor">اسپانسر چالش</a> شود.</div>`;
  if (Auth.persona === "teacher" && +c.ownerId === +((ME() || {}).id))
    return `<div class="notice-box info">این چالش را خودتان طراحی کرده‌اید؛ پاسخ‌ها را در <a href="${P.teach}#challenges">پنل آموزشگاه</a> داوری کنید.</div>`;
  if (e && e.text)
    return `<div class="ch-mine-answer"><b>پاسخ شما ثبت شد</b><small>ارسال: ${esc(e.submittedAt || "")} · نتایج پس از داوری اعلام می‌شود</small><p>${esc(e.text)}</p></div>`;
  if (e && e.paid)
    return `<div class="form-field"><label for="ans-${c.id}">پاسخ شما</label>
        <textarea id="ans-${c.id}" rows="7" maxlength="4000" placeholder="${esc(c.hint || "پاسخ خود را بنویسید")}"></textarea></div>
      <button type="button" class="btn btn-primary btn-block" data-submit="${c.id}">ارسال پاسخ</button>
      <p class="muted ch-note">ورودیه پرداخت شد. پاسخ پس از ارسال قابل ویرایش نیست.</p>`;
  return `<button type="button" class="btn btn-primary btn-block btn-lg" data-pay="${c.id}">${c.fee ? "پرداخت " + fa(c.fee) + " تومان و ارسال پاسخ" : "شرکت رایگان و ارسال پاسخ"}</button>
    <p class="muted ch-note">سؤال را با دقت بخوانید؛ پس از پرداخت، کادر پاسخ باز می‌شود.</p>`;
}

function renderOpen() {
  const list = challenges().filter(c => c.status === "open" || c.status === "judging")
    .filter(c => chTab === "all" || c.period === chTab)
    .sort((a, b) => (a.status === "open" ? 0 : 1) - (b.status === "open" ? 0 : 1) || (a.period === "weekly" ? 0 : 1) - (b.period === "weekly" ? 0 : 1));
  document.getElementById("ch-open").innerHTML = list.length ? list.map(c => `
    <article class="ch-block" id="ch-${c.id}">
      <div class="detail-layout ch-layout">
        <main class="panel">
          <div class="job-meta"><span class="chip ${c.period === "weekly" ? "teal" : "violet"}">چالش ${CH_PERIODS[c.period]}</span><span class="chip">${esc(_chGroup(c.group))}</span><span class="chip ${c.status === "open" ? "amber" : ""}">${CH_STATUS[c.status]}</span></div>
          <h2 class="ch-title">${esc(c.title)}</h2>
          <div class="ch-question">${esc(c.question)}</div>
          ${c.image ? `<div class="ch-image">${esc(c.image)}</div>` : ""}
          ${c.hint ? `<p class="muted ch-note">${esc(c.hint)}</p>` : ""}
          <p class="muted ch-note">طراح: ${esc(CH.ownerOf(c))}</p>
          <div class="ch-entry">${entryBox(c)}</div>
        </main>
        <aside class="side-card">
          <div class="ch-prize"><small>جایزه</small><b>${esc(c.prize)}</b></div>
          <div class="row"><span>ورودیه</span><b>${c.fee ? fa(c.fee) + " تومان" : "رایگان"}</b></div>
          <div class="row"><span>شروع</span><b>${esc(c.opens || "—")}</b></div>
          <div class="row"><span>مهلت ارسال</span><b>${esc(c.deadline || "—")}</b></div>
          <div class="row"><span>زمان باقی‌مانده</span><b>${c.status !== "open" ? "—" : c.daysLeft > 0 ? fa(c.daysLeft) + " روز" : "آخرین روز"}</b></div>
          <div class="row"><span>شرکت‌کنندگان</span><b>${fa(c.participantsShown || 0)} نفر</b></div>
          ${challengeSponsorHTML(c)}
        </aside>
      </div>
    </article>`).join("") : `<div class="empty-inline">در حال حاضر چالش ${chTab === "all" ? "" : CH_PERIODS[chTab] + "‌ای "}باز نیست. چالش بعدی به‌زودی اعلام می‌شود.</div>`;
}

function renderPast() {
  const past = pastChallenges().filter(c => c.status === "closed");
  document.getElementById("ch-past").innerHTML = past.length ? past.map(c => `
    <div class="panel ch-past" id="ch-${c.id}">
      <div class="syllabus-head"><div>
        <div class="job-meta"><span class="chip ${c.period === "weekly" ? "teal" : "violet"}">چالش ${CH_PERIODS[c.period]}</span><span class="chip">${esc(_chGroup(c.group))}</span>${c.deadline ? `<span class="chip">مهلت ${esc(c.deadline)}</span>` : ""}<span class="chip">${fa(c.participantsShown || 0)} شرکت‌کننده</span></div>
        <h3 class="ch-title">${esc(c.title)}</h3></div>${challengeSponsorHTML(c, true)}</div>
      <details class="ch-q-small"><summary>متن سؤال</summary><p>${esc(c.question)}</p></details>
      ${challengeWinnersHTML(c)}
    </div>`).join("") : '<div class="empty-inline">هنوز چالشی به پایان نرسیده است.</div>';
}

async function onOpenClick(ev) {
  const b = ev.target.closest("[data-login],[data-pay],[data-submit]"); if (!b) return;
  if (b.dataset.login) { location.href = loginUrl(); return; }
  if (b.dataset.pay) {
    const c = challenge(b.dataset.pay);
    if (!c.fee) {
      const e = await busy(b, () => payChallengeFee(c.id)).catch(() => null);
      if (e) { renderOpen(); const t = document.getElementById("ans-" + c.id); if (t) t.focus(); }
      return;
    }
    const m = _chModal(`<h3>پرداخت ورودیه</h3>
      <p>چالش «${esc(c.title)}»</p>
      <div class="side-card" style="position:static;margin:14px 0;padding:14px 16px"><div class="row"><span>مبلغ</span><b>${fa(c.fee)} تومان</b></div><div class="row"><span>پرداخت‌کننده</span><b>${esc(Auth.user.name)}</b></div></div>
      <p class="muted" style="font-size:13px">پس از پرداخت از درگاه، به همین صفحه برگردید تا کادر پاسخ باز شود. سفارش در «سفارش‌های من» هم ثبت می‌شود.</p>
      <div class="modal-actions"><button type="button" class="btn btn-ghost" data-close>انصراف</button><button type="button" class="btn btn-primary" data-confirm>ادامه و پرداخت</button></div>`);
    m.querySelector("[data-confirm]").onclick = async ev2 => {
      const e = await busy(ev2.target, () => payChallengeFee(c.id)).catch(() => null);
      if (e) { m.remove(); toast("ورودیه پرداخت شد ✓ حالا پاسخ خود را بنویسید"); renderOpen(); const t = document.getElementById("ans-" + c.id); if (t) t.focus(); }
    };
    return;
  }
  if (b.dataset.submit) {
    const id = b.dataset.submit, t = document.getElementById("ans-" + id);
    try { await busy(b, () => submitAnswer(id, t.value)); toast("پاسخ شما ثبت شد ✓ نتایج پس از داوری اعلام می‌شود"); renderOpen(); }
    catch (err) { /* busy پیام خطا را نشان داده است */ }
  }
}
