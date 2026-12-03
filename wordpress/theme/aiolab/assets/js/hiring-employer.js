/* ==========================================
   آیولب (وردپرس) — پنل آزمایشگاه/شرکت: «آگهی‌های من و متقاضیان» و «آموزش پرسنل و مدارک الزامی» (۱۴۰۵/۰۹)
   داده: AIO_ME.jobs و AIO_ME.applicants (فرایند واقعی استخدام در applications.js / pipeline.php)
   هر آگهی باز می‌شود و متقاضیان همان آگهی با فیلتر، «نمایش بیشتر» و همه‌ی اقدام‌های فرایند (AppUI) دیده می‌شوند.
   ========================================== */
const HiringEmp = (() => {
  const JF = { q: "", status: "", dept: "", sort: "new" }, AF = {}, OPEN = new Set();
  const PAGE = 6;
  const ST = () => (typeof AIO_APP_STATUSES !== "undefined" ? AIO_APP_STATUSES : {});
  const M = () => ME() || {};
  const refresh = () => API.get("me").then(() => { if (typeof renderAll === "function") renderAll(); }).catch(() => {});

  const jobsOf = () => (M().jobs || []);
  const appsOf = J => (M().applicants || []).filter(a => Number(a.jobId) === Number(J.id));
  const jobForMatch = J => J.req ? J : null;

  /* ---------- فهرست آگهی‌ها ---------- */
  function renderJobs() {
    const host = document.getElementById("jobs-list"); if (!host) return;
    const dsel = document.querySelector('[data-jf="dept"]');
    if (dsel && dsel.options.length === 1) dsel.insertAdjacentHTML("beforeend", (AIO_DEPARTMENTS || []).map(d => `<option value="${esc(d.id)}">${esc(d.name)}</option>`).join(""));
    const all = jobsOf();
    let list = all.filter(J => (!JF.q || String(J.title || "").includes(JF.q.trim())) && (!JF.status || J.status === JF.status) && (!JF.dept || J.dept === JF.dept));
    if (JF.sort === "apps") list.sort((a, b) => (b.applicants || 0) - (a.applicants || 0));
    else if (JF.sort === "title") list.sort((a, b) => String(a.title).localeCompare(String(b.title), "fa"));
    else list.sort((a, b) => b.id - a.id);
    const cnt = document.getElementById("jb-count");
    if (cnt) cnt.textContent = all.length ? `${fa(list.length)} آگهی از ${fa(all.length)}` : "";
    host.innerHTML = list.map(J => {
      const apps = appsOf(J), fresh = apps.filter(a => a.status === "sent").length, open = OPEN.has(J.id);
      const dname = J.dept ? ((AIO_DEPARTMENTS || []).find(d => d.id === J.dept) || {}).name || "" : "";
      const meta = [dname, J.plan, J.internal ? "" : "انقضا: " + (J.expire || "—"), J.views ? fa(J.views) + " بازدید" : ""].filter(Boolean).join(" · ");
      const act = J.wpStatus === "publish" || J.wpStatus === "aio_internal"
        ? `<button class="btn btn-sm btn-ghost danger" onclick="jobAction(${J.id},'close',this)">بستن</button>`
        : (J.wpStatus === "aio_expired" || J.wpStatus === "private") ? `<button class="btn btn-sm btn-outline" onclick="jobAction(${J.id},'renew',this)">تمدید</button>` : "";
      return `<div class="jb-card ${open ? "open" : ""}" data-job="${J.id}">
        <div class="jb-head">
          <button type="button" class="jb-toggle" data-open="${J.id}" aria-expanded="${open}"><b>${esc(J.title)}</b><small>${esc(meta)}</small></button>
          <span class="status ${esc(J.status)}">${esc(J.statusText || "")}</span>
          <span class="jb-apps">${fa(apps.length || J.applicants || 0)} متقاضی${fresh ? ` <span class="chip amber">${fa(fresh)} جدید</span>` : ""}</span>
          <span class="jb-acts">
            ${J.wpStatus === "publish" && J.url ? `<a class="btn btn-sm btn-ghost" href="${esc(J.url)}" target="_blank" rel="noopener">مشاهده</a>` : ""}
            ${J.req ? `<a class="btn btn-sm btn-ghost" href="${P.talent}?job=${J.id}">نیروهای پیشنهادی</a>` : ""}
            <button class="btn btn-sm btn-ghost" onclick="editJob(${J.id})">ویرایش</button>${act}
            <button type="button" class="btn btn-sm btn-outline" data-open="${J.id}">${open ? "بستن" : "متقاضیان"}</button></span>
        </div>
        ${open ? `<div class="jb-apps-box" data-apps="${J.id}">${appsHTML(J)}</div>` : ""}
      </div>`;
    }).join("") || (all.length ? '<div class="empty-inline">آگهی‌ای با این فیلترها پیدا نشد.</div>'
      : `<div class="empty-inline">هنوز آگهی ثبت نکرده‌اید. <a href="#post" onclick="showSec('post')">ثبت اولین آگهی</a></div>`);
  }

  /* ---------- متقاضیان یک آگهی ---------- */
  function appsHTML(J) {
    const F = AF[J.id] = AF[J.id] || { q: "", status: "", min: 0, sort: "score", lim: PAGE };
    const apps = appsOf(J);
    if (!apps.length) return `<div class="empty-inline">هنوز درخواستی برای این آگهی نرسیده است.${J.req ? ` <a href="${P.talent}?job=${J.id}">نیروهای مناسب در تطبیق هوشمند</a>` : ""}</div>`;
    let list = apps.filter(a => (!F.q || [a.name, a.city, a.title].some(v => String(v || "").includes(F.q.trim()))) && (!F.status || a.status === F.status) && (a.match || 0) >= F.min);
    if (F.sort === "score") list.sort((a, b) => (b.match || 0) - (a.match || 0));
    else if (F.sort === "new") list.sort((a, b) => (b.ts || 0) - (a.ts || 0));
    else list.sort((a, b) => String(a.name).localeCompare(String(b.name), "fa"));
    const counts = Object.keys(ST()).map(k => [k, apps.filter(a => a.status === k).length]).filter(x => x[1]);
    return `<div class="jb-funnel">${counts.map(([k, n]) => `<span class="status ${esc(k)}">${esc(ST()[k])}: ${fa(n)}</span>`).join("")}</div>
      <div class="lab-filters jb-afilters">
        <input type="search" data-af="q" value="${esc(F.q)}" placeholder="نام، شهر یا عنوان…" aria-label="جستجوی متقاضی">
        <select data-af="status" aria-label="وضعیت"><option value="">همه‌ی وضعیت‌ها</option>${Object.entries(ST()).map(([k, v]) => `<option value="${esc(k)}" ${F.status === k ? "selected" : ""}>${esc(v)}</option>`).join("")}</select>
        <select data-af="min" aria-label="حداقل تطبیق">${[[0, "هر درصد تطبیقی"], [55, "تطبیق ۵۵٪ و بیشتر"], [75, "تطبیق ۷۵٪ و بیشتر"]].map(([v, l]) => `<option value="${v}" ${+F.min === v ? "selected" : ""}>${l}</option>`).join("")}</select>
        <select data-af="sort" aria-label="مرتب‌سازی"><option value="score" ${F.sort === "score" ? "selected" : ""}>بیشترین تطبیق</option><option value="new" ${F.sort === "new" ? "selected" : ""}>جدیدترین درخواست</option><option value="name" ${F.sort === "name" ? "selected" : ""}>نام</option></select>
        <button type="button" class="btn btn-sm btn-ghost" data-areset>حذف فیلترها</button>
      </div>
      <p class="muted" style="margin:4px 0 8px">${fa(list.length)} متقاضی از ${fa(apps.length)}</p>
      ${list.slice(0, F.lim).map(a => `<div class="app-row">
        <span class="avatar" style="background:${esc(a.color || "#0d9488")}">${esc(String(a.name || "؟").charAt(0))}</span>
        <div class="app-main"><b>${esc(a.name)}${a.unread ? ` <span class="badge-dot">${fa(a.unread)}</span>` : ""}</b>
          <small>${esc([a.title, a.city, a.date].filter(Boolean).join(" · "))}</small></div>
        <span class="app-score-wrap">${TUI.fitBadge({ score: a.match || 0, fit: a.fit || "low" })}</span>
        <span class="app-st"><span class="status ${esc(a.status)}">${esc(ST()[a.status] || a.statusText || a.status)}</span>${AppUI.needs(a, "employer") ? `<span class="need-act">${esc(AppUI.needs(a, "employer"))}</span>` : ""}</span>
        <span class="app-acts">
          <button type="button" class="btn btn-sm btn-primary" data-ats="${a.id}">پرونده و اقدام</button>
          <button type="button" class="btn btn-sm btn-outline" data-det="${a.userId}">مشاهده جزئیات</button>
          <button type="button" class="btn btn-sm btn-ghost" data-dl="${a.userId}">دانلود رزومه</button></span>
      </div>`).join("") || '<div class="empty-inline">متقاضی‌ای با این فیلترها نیست.</div>'}
      ${list.length > F.lim ? `<div class="tl-more"><button type="button" class="btn btn-outline" data-amore>نمایش بیشتر (${fa(list.length - F.lim)} نفر دیگر)</button></div>` : ""}`;
  }
  function redrawApps(id) {
    const J = jobsOf().find(x => Number(x.id) === Number(id)); if (!J) return;
    const box = document.querySelector(`[data-apps="${J.id}"]`); if (box) box.innerHTML = appsHTML(J);
  }

  function initJobs() {
    const bar = document.getElementById("jb-filters");
    if (bar) {
      /* فیلد جستجو فقط با input؛ «change» هنگام blur فهرست را دوباره می‌کشید و اولین کلیک روی آگهی گم می‌شد */
      bar.oninput = bar.onchange = ev => { const t = ev.target; if (!t.dataset.jf || (ev.type === "change" && t.type === "search")) return; JF[t.dataset.jf] = t.value; renderJobs(); };
      const rs = bar.querySelector("[data-jreset]");
      if (rs) rs.onclick = () => { Object.assign(JF, { q: "", status: "", dept: "", sort: "new" }); bar.querySelectorAll("[data-jf]").forEach(el => el.value = JF[el.dataset.jf]); renderJobs(); };
    }
    const list = document.getElementById("jobs-list"); if (!list) return;
    list.onclick = ev => {
      const op = ev.target.closest("[data-open]");
      if (op) { const k = Number(op.dataset.open); OPEN.has(k) ? OPEN.delete(k) : OPEN.add(k); renderJobs(); return; }
      const card = ev.target.closest("[data-job]"); if (!card) return;
      const id = Number(card.dataset.job), J = jobsOf().find(x => Number(x.id) === id); if (!J) return;
      const b = ev.target.closest("[data-ats],[data-det],[data-dl],[data-amore],[data-areset]"); if (!b) return;
      if (b.dataset.ats) AppUI.open(Number(b.dataset.ats), "employer", refresh);
      if (b.dataset.det) HiringWP.detail(b.dataset.det, jobForMatch(J), b);
      if (b.dataset.dl) HiringWP.download(b.dataset.dl, b);
      if (b.dataset.amore !== undefined) { AF[id].lim += PAGE; redrawApps(id); }
      if (b.dataset.areset !== undefined) { AF[id] = { q: "", status: "", min: 0, sort: "score", lim: PAGE }; redrawApps(id); }
    };
    list.oninput = list.onchange = ev => {
      const t = ev.target, card = t.closest("[data-job]"); if (!card || !t.dataset.af) return;
      const id = Number(card.dataset.job); AF[id] = AF[id] || { q: "", status: "", min: 0, sort: "score", lim: PAGE };
      AF[id][t.dataset.af] = t.dataset.af === "min" ? Number(t.value) : t.value; AF[id].lim = PAGE;
      if (t.type === "search" && ev.type === "input") {
        clearTimeout(list._t);
        list._t = setTimeout(() => { redrawApps(id); const i = document.querySelector(`[data-apps="${id}"] [data-af="q"]`); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 250);
      } else if (ev.type === "change" && t.type !== "search") redrawApps(id);
    };
  }
  /** باز کردن متقاضیان یک آگهی (از پیشخوان یا لینک قدیمی) */
  function openJob(id) { OPEN.add(Number(id)); if (typeof showSec === "function") showSec("jobs"); history.replaceState(null, "", "#jobs"); renderJobs(); }

  /* ---------- پیشخوان: تازه‌ترین متقاضیان + نمای قیف کامل ---------- */
  function renderOverview() {
    const all = M().applicants || [];
    const fresh = [...all].sort((x, y) => (AppUI.needs(y, "employer") ? 1 : 0) - (AppUI.needs(x, "employer") ? 1 : 0) || y.ts - x.ts).slice(0, 5);
    const mini = document.getElementById("applicants-mini");
    if (mini) mini.innerHTML = fresh.length ? fresh.map(a => `
      <tr class="clickable" style="cursor:pointer" onclick="AppUI.open(${a.id}, 'employer', () => API.get('me').then(renderAll))">
        <td><b>${esc(a.name)}</b>${a.unread ? `<span class="badge-dot">${fa(a.unread)}</span>` : ""}<div style="font-size:12px;color:var(--navy-400)">${esc(a.job)}</div></td>
        <td>${esc(a.city || "—")}</td><td>${TUI.fitBadge({ score: a.match, fit: a.fit || "low" })}</td>
        <td><span class="status ${esc(a.status)}">${esc(a.statusText)}</span>${AppUI.needs(a, "employer") ? `<span class="need-act">${esc(AppUI.needs(a, "employer"))}</span>` : ""}</td>
        <td><button class="btn btn-sm btn-outline" onclick="event.stopPropagation();HiringEmp.openJob(${a.jobId})">آگهی</button></td></tr>`).join("")
      : `<tr><td colspan="5"><div class="empty-inline">متقاضی جدیدی ندارید.</div></td></tr>`;
    const ats = document.getElementById("ats");
    if (ats && ats.closest("details") && ats.closest("details").open) AppUI.employer(ats);
  }

  /* ---------- آموزش پرسنل و مدارک الزامی ---------- */
  const orgId = () => (window.EMP_ADAPTER ? Number(EMP_ADAPTER.orgId()) : 0);
  const approved = () => (((M().orgCourses) || {})[String(orgId())] || []).map(String);
  function renderTraining() {
    const box = document.getElementById("tr-approved"); if (!box) return;
    const cat = document.getElementById("tr-cat");
    if (cat && cat.options.length === 1) cat.insertAdjacentHTML("beforeend", (AIO_COURSE_CATS || []).map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join(""));
    const labs = M().labs || [];
    const org = labs.find(l => Number(l.id) === orgId());
    const ap = approved();
    document.getElementById("tr-count").textContent = fa(ap.length) + " دوره" + (labs.length > 1 && org ? " · " + org.name : "");
    const row = (c, on) => `<div class="tr-row"><div><b><a href="${esc(c.url || "#")}">${esc(c.title)}</a></b>
        <small>${esc(courseCat(c.cat).name || "")} · ${esc(c.level || "")} · ${esc(courseFormat(c.format).short || "")} · ${coursePrice(c)}</small></div>
      ${on ? `<button type="button" class="btn btn-sm btn-ghost danger" data-unap="${c.id}">برداشتن</button>` : `<button type="button" class="btn btn-sm btn-outline" data-ap="${c.id}">+ تأیید این دوره</button>`}</div>`;
    if (!org) {
      box.innerHTML = '<div class="empty-inline">ابتدا سازمان خود را در «دفتر اصلی (لوکیشن)» ثبت کنید؛ دوره‌های مورد تأیید برای هر سازمان جدا ذخیره می‌شود.</div>';
      document.getElementById("tr-catalog").innerHTML = "";
    } else {
      const apList = AIO_COURSES.filter(c => ap.includes(String(c.id)));
      box.innerHTML = apList.length ? apList.map(c => row(c, true)).join("") + '<p class="muted" style="font-size:13px;margin:10px 0 0">در فرم «ثبت آگهی استخدام» ← «گواهی دوره‌های آیولب (الزامی)» این دوره‌ها بالای فهرست‌اند.</p>'
        : '<div class="empty-inline">هنوز دوره‌ای تأیید نکرده‌اید. از فهرست زیر دوره‌هایی را که برای استخدام در مرکز شما لازم است اضافه کنید.</div>';
      const q = document.getElementById("tr-q").value.trim(), cv = cat ? cat.value : "";
      const rest = AIO_COURSES.filter(c => !ap.includes(String(c.id)) && (!q || String(c.title).includes(q)) && (!cv || c.cat === cv));
      document.getElementById("tr-catalog").innerHTML = rest.map(c => row(c, false)).join("") || '<div class="empty-inline">دوره‌ای پیدا نشد.</div>';
    }
    const rec = document.getElementById("training-rec");
    if (rec) rec.innerHTML = sortCourses(AIO_COURSES.filter(c => ["qc", "safety", "management"].includes(c.cat)), "rating").slice(0, 3).map(c => courseCardHTML(c, { compact: true })).join("");
  }
  function initTraining() {
    const sec = document.getElementById("sec-training"); if (!sec) return;
    sec.addEventListener("click", async ev => {
      const b = ev.target.closest("[data-ap],[data-unap],#tr-reset"); if (!b) return;
      if (b.id === "tr-reset") { document.getElementById("tr-q").value = ""; document.getElementById("tr-cat").value = ""; return renderTraining(); }
      let ap = approved();
      if (b.dataset.ap) ap.push(b.dataset.ap); else ap = ap.filter(x => x !== b.dataset.unap);
      try {
        await busy(b, () => API.post("hiring/org-courses", { orgId: orgId(), courses: [...new Set(ap)].map(Number) }));
        toast(b.dataset.ap ? "دوره به «مورد تأیید مرکز» اضافه شد" : "دوره برداشته شد");
        renderTraining();
        if (typeof posForm !== "undefined" && posForm && posForm.refresh) posForm.refresh();
      } catch (_) { /* پیام خطا را busy نشان داده است */ }
    });
    const q = document.getElementById("tr-q"); if (q) q.oninput = renderTraining;
    const c = document.getElementById("tr-cat"); if (c) c.onchange = renderTraining;
  }

  return { renderJobs, renderOverview, renderTraining, openJob, init() { initJobs(); initTraining(); } };
})();

window.EMP_SECTIONS = window.EMP_SECTIONS || [];
window.EMP_SECTIONS.push(() => {
  HiringEmp.init();
  HiringEmp.renderJobs();
  HiringEmp.renderTraining();
  /* نمای قیف کامل (همه‌ی آگهی‌ها) فقط وقتی باز شود ساخته می‌شود */
  const det = document.getElementById("ats-all");
  if (det) det.addEventListener("toggle", () => { if (det.open) AppUI.employer(document.getElementById("ats")); });
  /* لینک‌های قدیمی #applicants به «آگهی‌های من و متقاضیان» می‌روند */
  if (location.hash === "#applicants") { showSec("jobs"); history.replaceState(null, "", "#jobs"); }
});
