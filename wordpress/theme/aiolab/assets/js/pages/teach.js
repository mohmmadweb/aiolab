/* پنل آموزشگاه (وردپرس) — پروفایل مدرس/آموزشگاه، دوره‌ها، طراحی آزمون، چالش علمی، برنامه‌ی کلاس‌ها، دانشجویان و درآمد
   داده: AIO_ME (teacherProfile، created، myExams، teachStudents، teachEarnings، chOwned …) و عملیات با API */
const NAV_ITEMS = [
  ["overview", "پیشخوان", "home"],
  ["profile", "پروفایل", "doc"],
  ["courses", "دوره‌های من", "grad"],
  ["exams", "طراحی آزمون و گواهی", "shield"],
  ["challenges", "چالش‌های علمی", "trophy"],
  ["schedule", "برنامه کلاس‌ها", "clock"],
  ["students", "دانشجویان", "users"],
  ["earnings", "سفارش‌ها و درآمد", "chart"],
  ["business", "آموزش سازمانی", "building"]
];
const ACCTS = { personal: "مدرس (حساب شخصی)", business: "آموزشگاه / مرکز آموزشی (حساب سازمانی)" };
const BIZ_KINDS = ["آموزشگاه تخصصی", "دانشگاه / دانشکده", "آزمایشگاه (واحد آموزش)", "شرکت (آموزش کاربری محصول)", "انجمن علمی"];
const e = s => esc(s);
let U, PR;

document.addEventListener("DOMContentLoaded", () => {
  U = requireLogin(); if (!U) return;
  if (Auth.persona !== "teacher") {
    document.getElementById("tch-layout").hidden = true;
    document.getElementById("tch-gate").hidden = false;
    const p = Auth.persona;
    document.getElementById("gate-role").textContent = p === "company" ? "شرکت" : p === "lab" ? "آزمایشگاه" : "کارجو";
    document.getElementById("gate-back").href = personaHome().href;
    const reg = document.querySelector('#tch-gate a[href*="register"]'); if (reg) reg.href = P.register + "?role=teacher";
    return;
  }
  PR = Object.assign(defaultProfile(), (ME() || {}).teacherProfile || {}); normProfile();
  const nav = document.getElementById("dash-nav");
  nav.querySelectorAll("a").forEach((a, i) => {
    const it = NAV_ITEMS[i]; if (!it) return;
    const [sec, label, icon] = it;
    a.innerHTML = (ICONS[icon] || "") + " " + label;
    a.dataset.sec = sec;
    a.onclick = ev => go(ev, sec);
  });
  const lo = nav.querySelector("button"); if (lo) lo.innerHTML = ICONS.logout + " خروج از حساب";
  document.getElementById("org-cat").innerHTML = AIO_COURSE_CATS.map(c => `<option value="${c.id}">${e(c.name)}</option>`).join("");
  const pay = (ME() || {}).teacherPayout || {};
  document.getElementById("pay-owner").value = pay.owner || "";
  document.getElementById("pay-iban").value = pay.iban || "";
  fixLinks();
  renderAll();
  initExamBuilder();
  if (typeof ChallengeAdmin !== "undefined") ChallengeAdmin.mount(document.getElementById("tch-challenges"), { ownerId: (ME() || {}).id });
  if (location.hash) showSec(location.hash.slice(1));
  window.addEventListener("hashchange", () => showSec(location.hash.slice(1) || "overview"));
});

/* نشانی‌های دمو در HTML برگه ← نشانی‌های وردپرس */
function fixLinks() {
  document.querySelectorAll('#tch-layout a[href="course-builder.html"], #tch-layout a[href^="course-builder.html"]').forEach(a => a.href = P["course-builder"]);
  document.querySelectorAll('#tch-layout a[href^="courses.html"]').forEach(a => a.href = P.courses + (a.getAttribute("href").split("courses.html")[1] || ""));
  document.querySelectorAll('#tch-layout a[href^="employer.html"]').forEach(a => a.href = P.employer + (a.getAttribute("href").split("employer.html")[1] || ""));
}
const builderUrl = (id, step) => P["course-builder"] + (id ? "?id=" + id + (step ? "&step=" + step : "") : "");

function acct() { const m = ME() || {}; return m.acct === "business" ? "business" : "personal"; }
/* نام آموزشگاه جدا از نام شخص است؛ در حساب سازمانی نام کاربر پیش‌فرض نام مرکز نمی‌شود */
function defaultProfile() {
  return { name: U.name, title: "", bio: "", cats: [], city: "", years: "", history: "", linkedin: "", photo: "",
           centerName: "", kind: BIZ_KINDS[0], licenses: [], address: "", phone: "", website: "", staff: [] };
}
function normProfile() {
  PR.licenses = TeachLic.norm(PR.licenses);
  if (PR.centerName && PR.centerName.trim() === String(PR.name || U.name || "").trim()) PR.centerName = "";
}
function go(ev, sec) { if (ev) ev.preventDefault(); showSec(sec); history.replaceState(null, "", "#" + sec); }
function showSec(sec) {
  if (!document.getElementById("sec-" + sec)) sec = "overview";
  document.querySelectorAll(".dash-main > section").forEach(s => s.classList.toggle("active", s.id === "sec-" + sec));
  document.querySelectorAll("#dash-nav a").forEach(a => a.classList.toggle("active", a.dataset.sec === sec));
  window.scrollTo({ top: 0 });
}
function renderAll() { renderSide(); renderOverview(); renderProfile(); renderCourses(); renderSchedule(); renderStudents(); renderEarnings(); renderOrgOffers(); }

/* ---------- دوره‌های من ---------- */
const myDrafts = () => MyCreated.all();
const myCourses = () => myDrafts().map(d => draftAsCourse(JSON.parse(JSON.stringify(d))));
const displayName = () => TeachLic.name(PR, acct() === "business", U.name) || "آموزشگاه شما";
const students = () => (ME() || {}).teachStudents || [];
const earnings = () => (ME() || {}).teachEarnings || [];

function renderSide() {
  const av = document.getElementById("p-avatar");
  av.style.background = PR.photo ? `url("${encodeURI(PR.photo)}") center/cover` : "var(--teal-600)";
  av.textContent = PR.photo ? "" : displayName().replace("دکتر ", "").charAt(0);
  document.getElementById("p-name").textContent = displayName();
  document.getElementById("p-acct").textContent = acct() === "business" ? "حساب سازمانی" : "مدرس";
}

function profilePct() {
  const lic = TeachLic.clean(PR.licenses).length;
  const f = acct() === "business" ? [PR.centerName, PR.kind, PR.city, PR.address, PR.phone, lic, PR.cats.length, PR.staff.length, PR.bio]
                                  : [PR.name, PR.title, PR.bio, PR.cats.length, PR.city, PR.years, PR.linkedin, PR.photo, lic];
  return Math.round(f.filter(Boolean).length / f.length * 100);
}

function renderOverview() {
  const list = myDrafts(), sess = upcomingSessions(0, myCourses()), earn = earnings();
  const avg = (() => { const pub = myCourses().filter(c => c.status === "published" && course(c.id)); const r = pub.map(c => course(c.id).rating).filter(Boolean); return r.length ? (r.reduce((a, b) => a + b, 0) / r.length).toFixed(1) : null; })();
  const nm = TeachLic.name(PR, acct() === "business", U.name);
  document.getElementById("ov-title").textContent = (acct() === "business" ? "پنل آموزشگاه" : "پنل مدرس") + (nm ? " — " + nm : "");
  document.getElementById("ov-stats").innerHTML = `
    <div class="dash-stat"><b>${fa(list.length)}</b><span>دوره ساخته‌شده</span></div>
    <div class="dash-stat"><b>${fa(students().length)}</b><span>دانشجو</span></div>
    <div class="dash-stat"><b>${fa(Math.round(earn.reduce((s, r) => s + r.mine, 0) / 1e5) / 10)}</b><span>میلیون تومان سهم شما</span></div>
    <div class="dash-stat"><b>${avg ? fa(avg) : "—"}</b><span>امتیاز فراگیران</span></div>`;
  const pct = profilePct();
  document.getElementById("ov-profile").innerHTML = `<b style="font-size:16px">تکمیل پروفایل ${acct() === "business" ? "آموزشگاه" : "مدرس"}: ${fa(pct)}٪</b>
    <div class="bar"><i style="width:${pct}%"></i></div>
    <small>پروفایل کامل در صفحه‌ی دوره‌ها و جدول کلاس‌ها نمایش داده می‌شود. <a href="#profile" onclick="go(event,'profile')">تکمیل پروفایل ←</a></small>`;
  const steps = [
    ["تکمیل پروفایل", acct() === "business" ? "نام مرکز، مجوزها، نشانی و مدرسان" : "عنوان تخصصی، بیوگرافی، حوزه‌ها و عکس", `<a href="#profile" onclick="go(event,'profile')">رفتن به پروفایل</a>`, pct >= 80],
    ["ساخت اولین دوره", "ویدئو، متن، اسلاید و آزمون در پنج گام", `<a href="${builderUrl()}">ساخت دوره</a>`, list.length > 0],
    ["زمان و محل کلاس‌ها", "برای دوره‌های حضوری/زنده نوبت تعریف کنید", `<a href="#schedule" onclick="go(event,'schedule')">برنامه کلاس‌ها</a>`, sess.length > 0],
    ["ارسال برای انتشار", "بازبینی علمی تا ۳ روز کاری", `<a href="#courses" onclick="go(event,'courses')">دوره‌های من</a>`, list.some(c => c.status !== "draft")]
  ];
  document.getElementById("ov-steps").innerHTML = steps.map(([t, d, a, ok], i) => `<div class="step-card"><div class="num">${ok ? "✓" : fa(i + 1)}</div><h3>${t}</h3><p>${d}</p><p style="margin-top:6px">${a}</p></div>`).join("");
  document.getElementById("ov-sessions").innerHTML = sessionsTableHTML(sess.slice(0, 4).map(r => Object.assign(r, { action: editAction(r) })),
    { href: "#", empty: "هنوز کلاس حضوری یا زنده‌ای تعریف نکرده‌اید." });
  fixSessionLinks("ov-sessions", sess.slice(0, 4));
}

/* ---------- پروفایل (شخصی / سازمانی) ---------- */
function renderProfile() {
  const biz = acct() === "business";
  document.getElementById("pf-title").textContent = biz ? "پروفایل آموزشگاه / مرکز آموزشی" : "پروفایل مدرس";
  document.getElementById("pf-sub").textContent = biz
    ? "اطلاعات مرکز آموزشی شما روی صفحه‌ی دوره‌ها به‌عنوان «ارائه‌دهنده» نمایش داده می‌شود."
    : "این اطلاعات در بخش «مدرسان» صفحه‌ی هر دوره و فهرست مدرسان آکادمی نمایش داده می‌شود.";
  const catPick = `<div class="chips-pick">${AIO_COURSE_CATS.map(c => `<button type="button" class="cp ${PR.cats.includes(c.id) ? "on" : ""}" onclick="toggleCat('${c.id}',this)">${e(c.name)}</button>`).join("")}</div>`;
  const cities = [...new Set([...(typeof AIO_ALL_CITIES !== "undefined" ? AIO_ALL_CITIES : []), ...AIO_CITIES])];
  const city = `<select data-p="city"><option value="">انتخاب شهر…</option>${cities.map(c => `<option ${PR.city === c ? "selected" : ""}>${e(c)}</option>`).join("")}</select>`;
  const acctSel = `<div class="form-field full"><label>نوع حساب آموزش</label><div style="display:flex;gap:18px;flex-wrap:wrap">
      ${Object.entries(ACCTS).map(([k, v]) => `<label class="check-item inline"><input type="radio" name="acct" value="${k}" ${acct() === k ? "checked" : ""} onchange="switchAcct('${k}')"> ${v}</label>`).join("")}</div></div>`;
  const photoBox = `<div class="form-field full" style="display:flex;gap:14px;align-items:center">
          <div class="tch-photo" style="background:${PR.photo ? `url(&quot;${e(encodeURI(PR.photo))}&quot;) center/cover` : "var(--teal-600)"}">${PR.photo ? "" : e((PR.name || "؟").replace("دکتر ", "").charAt(0))}</div>
          <div><label class="btn btn-outline btn-sm">${PR.photo ? "تعویض عکس" : "افزودن عکس"}<input type="file" accept="image/jpeg,image/png,image/webp" hidden onchange="pickPhoto(this)"></label>
          ${PR.photo ? `<button type="button" class="btn btn-sm btn-ghost" onclick="PR.photo='';renderProfile();renderSide()">حذف</button>` : ""}</div></div>`;
  const personal = `
      <div class="panel"><div class="form-grid">${acctSel}${photoBox}
        <div class="form-field"><label>نام و نام خانوادگی *</label><input type="text" data-p="name" maxlength="80" value="${e(PR.name)}"></div>
        <div class="form-field"><label>عنوان تخصصی *</label><input type="text" data-p="title" maxlength="90" value="${e(PR.title)}" placeholder="مثلاً: دکترای بیوشیمی بالینی · مسئول فنی"></div>
        <div class="form-field full"><label>بیوگرافی کوتاه *</label><textarea rows="4" maxlength="800" data-p="bio" placeholder="سابقه، تخصص و سبک تدریس">${e(PR.bio)}</textarea></div>
        <div class="form-field full"><label>حوزه‌های تدریس</label>${catPick}</div>
        <div class="form-field"><label>شهر</label>${city}</div>
        <div class="form-field"><label>سال‌های سابقه‌ی تدریس</label><input type="number" min="0" max="60" data-p="years" value="${e(PR.years)}"></div>
        <div class="form-field full"><label>سابقه‌ی تدریس و همکاری‌ها</label><textarea rows="3" maxlength="800" data-p="history" placeholder="دانشگاه‌ها، آزمایشگاه‌ها و کارگاه‌هایی که در آن‌ها تدریس کرده‌اید">${e(PR.history)}</textarea></div>
        <div class="form-field full"><label>لینکدین</label><input type="url" dir="ltr" maxlength="200" data-p="linkedin" value="${e(PR.linkedin)}" placeholder="https://www.linkedin.com/in/..."></div>
      </div></div>`;
  const business = `
      <div class="panel"><div class="form-grid">${acctSel}
        <div class="form-field"><label>نام آموزشگاه / مرکز *</label><input type="text" data-p="centerName" maxlength="90" value="${e(PR.centerName)}" placeholder="مثلاً: آموزشگاه علوم آزمایشگاهی پویا"></div>
        <div class="form-field"><label>نوع مرکز *</label><select data-p="kind">${BIZ_KINDS.map(k => `<option ${PR.kind === k ? "selected" : ""}>${k}</option>`).join("")}</select></div>
        <div class="form-field full"><label>معرفی مرکز</label><textarea rows="3" maxlength="800" data-p="bio">${e(PR.bio)}</textarea></div>
        <div class="form-field full"><label>حوزه‌های آموزشی</label>${catPick}</div>
        <div class="form-field"><label>شهر *</label>${city}</div>
        <div class="form-field"><label>تلفن *</label><input type="tel" dir="ltr" maxlength="20" data-p="phone" value="${e(PR.phone)}" placeholder="02122220000"></div>
        <div class="form-field full"><label>نشانی</label><input type="text" maxlength="200" data-p="address" value="${e(PR.address)}"></div>
        <div class="form-field full"><label>وب‌سایت</label><input type="url" dir="ltr" maxlength="200" data-p="website" value="${e(PR.website)}" placeholder="https://"></div>
      </div></div>
      <div class="panel"><h2>مدرسان مرکز</h2>
        <p style="margin-bottom:10px">مدرسانی که برای مرکز شما تدریس می‌کنند؛ در سازنده‌ی دوره قابل انتخاب‌اند.</p>
        <div class="list-edit tch-list">${PR.staff.map((s, i) => `<div class="le-row"><input placeholder="نام مدرس" value="${e(s.name)}" oninput="PR.staff[${i}].name=this.value"><input placeholder="عنوان / تخصص" value="${e(s.title)}" oninput="PR.staff[${i}].title=this.value"><button type="button" onclick="PR.staff.splice(${i},1);renderProfile()" aria-label="حذف">✕</button></div>`).join("")
          || '<p style="font-size:12.5px;color:var(--navy-400)">هنوز مدرسی اضافه نشده است.</p>'}</div>
        <button type="button" class="btn btn-sm btn-outline" style="margin-top:10px" onclick="PR.staff.push({name:'',title:''});renderProfile()">+ مدرس</button>
      </div>`;
  document.getElementById("pf-form").innerHTML = (biz ? business : personal) + TeachLic.panel(PR.licenses, "PR") + `
    <div class="panel"><h2>پیش‌نمایش در آکادمی</h2><p style="margin-bottom:10px">با هر تغییر در فرم، همین‌جا به‌روز می‌شود.</p><div class="instr-grid" id="pf-preview" style="max-width:320px">${previewCard()}</div></div>
    <div style="display:flex;justify-content:flex-end"><button type="button" class="btn btn-primary btn-lg" onclick="saveProfile(this)">ذخیره پروفایل</button></div>`;
  document.querySelectorAll("#pf-form [data-p]").forEach(el => el.addEventListener("input", () => { PR[el.dataset.p] = el.value; }));
  document.querySelectorAll("#pf-form select[data-p]").forEach(el => el.addEventListener("change", () => { PR[el.dataset.p] = el.value; }));
  /* پیش‌نمایش زنده: هر ورودی فرم (پس از نشستن مقدار روی PR) */
  const f = document.getElementById("pf-form");
  f.oninput = f.onchange = refreshPreview;
}
function refreshPreview() { const el = document.getElementById("pf-preview"); if (el) el.innerHTML = previewCard(); renderSide(); }
function previewCard() {
  const biz = acct() === "business", n = displayName();
  return `<div class="instr-card">
    <div class="avatar" style="background:${PR.photo && !biz ? `url(&quot;${e(encodeURI(PR.photo))}&quot;) center/cover` : "var(--teal-600)"}">${PR.photo && !biz ? "" : e(n.replace("دکتر ", "").charAt(0))}</div>
    <b>${e(n)}</b><span>${e(biz ? PR.kind : (PR.title || "عنوان تخصصی"))}</span><span>${e(PR.city || "")}</span>
    <div class="im"><span>${fa(myDrafts().length)} دوره</span><span>${PR.cats.map(c => courseCat(c).name).filter(Boolean).slice(0, 2).join("، ") || "حوزه‌ها"}</span></div>
    ${TeachLic.clean(PR.licenses).length ? `<div class="lic-n">${fa(TeachLic.clean(PR.licenses).length)} مجوز ثبت‌شده</div>` : ""}</div>`;
}
function toggleCat(id, b) { PR.cats = PR.cats.includes(id) ? PR.cats.filter(x => x !== id) : [...PR.cats, id]; b.classList.toggle("on"); refreshPreview(); }
async function switchAcct(k) {
  await busy(null, () => API.post("teach/acct", { acct: k }));
  normProfile(); renderAll(); toast("نوع حساب: " + ACCTS[k]);
}
async function pickPhoto(input) {
  const f = input.files && input.files[0]; if (!f) return;
  if (!/^image\//.test(f.type)) return toast("فقط تصویر");
  const r = await busy(input.closest("label"), () => API.upload("teach/upload?kind=photo", f)).catch(() => null);
  if (r && r.file) { PR.photo = r.file.url; renderProfile(); renderSide(); toast("عکس بارگذاری شد؛ «ذخیره پروفایل» را بزنید"); }
}
async function saveProfile(btn) {
  const biz = acct() === "business";
  if (biz) {
    if (!(PR.centerName || "").trim() || !PR.city) return toast("نام مرکز و شهر لازم است");
    const ph = String(PR.phone || "").replace(/[۰-۹]/g, d => "۰۱۲۳۴۵۶۷۸۹".indexOf(d)).replace(/[\s-]/g, "");
    if (!/^0\d{9,10}$/.test(ph)) return toast("تلفن مرکز را با پیش‌شماره وارد کنید");
    PR.phone = ph;
    PR.staff = PR.staff.filter(s => (s.name || "").trim());
  } else if (!(PR.name || "").trim() || !(PR.title || "").trim() || !(PR.bio || "").trim()) return toast("نام، عنوان تخصصی و بیوگرافی لازم است");
  if ([PR.linkedin, PR.website].some(u => u && !/^https:\/\/[^\s<>"']+$/.test(u))) return toast("لینک‌ها باید با https:// شروع شوند");
  if (TeachLic.norm(PR.licenses).some(o => !o.title.trim() && (o.issuer.trim() || o.number.trim() || o.expires.trim()))) return toast("عنوان هر مجوز لازم است");
  PR.licenses = TeachLic.clean(PR.licenses);
  await busy(btn, () => TeacherProfile.set(PR)).then(() => { PR = Object.assign(defaultProfile(), (ME() || {}).teacherProfile || {}); normProfile(); renderAll(); toast("پروفایل ذخیره شد ✓"); }, () => null);
}

/* ---------- دوره‌های من ---------- */
function renderCourses() {
  const list = myDrafts(), st = { draft: "پیش‌نویس", pending: "در انتظار بازبینی", published: "منتشرشده" };
  const n = k => list.filter(c => c.status === k).length;
  document.getElementById("crs-stats").innerHTML = `
    <div class="dash-stat"><b>${fa(list.length)}</b><span>دوره ساخته‌شده</span></div>
    <div class="dash-stat"><b>${fa(n("pending"))}</b><span>در انتظار بازبینی</span></div>
    <div class="dash-stat"><b>${fa(n("published"))}</b><span>منتشرشده</span></div>
    <div class="dash-stat"><b>${fa(n("draft"))}</b><span>پیش‌نویس</span></div>`;
  document.getElementById("my-created").innerHTML = list.length ? list.map(c => {
    const d = draftAsCourse(JSON.parse(JSON.stringify(c))), lessons = d.syllabus.flatMap(m => m.lessons);
    const types = Object.entries(AIO_LESSON_TYPES).map(([k, t]) => [t, lessons.filter(l => l.type === k).length]).filter(([, x]) => x).map(([t, x]) => `${e(t.icon || "")} ${fa(x)}`).join(" ");
    const pub = c.status === "published";
    return `<div class="created-row">
      <div><b>${e(c.title || "بدون عنوان")} <span class="status-pill ${c.status}">${st[c.status] || ""}</span></b>
        <small>${e(courseCat(d.cat).name || "")} · ${e(courseFormat(d.format).short || "")} · ${fa(d.syllabus.length)} ماژول · ${fa(lessons.length)} درس ${types ? "(" + types + ")" : ""} · ${fa(courseSessions(d).length)} نوبت · ${coursePrice(d)}</small></div>
      <div class="cr-act">
        <a class="btn btn-sm btn-outline" href="${e(pub ? c.url : (c.url + (c.url.includes("?") ? "&" : "?") + "preview=1"))}" target="_blank" rel="noopener">${pub ? "مشاهده" : "پیش‌نمایش"}</a>
        ${pub ? "" : `<a class="btn btn-sm btn-primary" href="${builderUrl(c.id)}">ویرایش</a>`}
      </div></div>`;
  }).join("") : `<div class="empty-inline">هنوز دوره‌ای نساخته‌اید. «ساخت دوره جدید» را بزنید؛ پیش‌نویس‌ها روی سرور ذخیره می‌شوند.</div>`;
}

/* ---------- برنامه کلاس‌ها ---------- */
const editAction = r => r.course.status === "published" ? `<a class="btn btn-sm btn-outline" href="${e(r.course.url || "#")}#sessions">مشاهده</a>`
  : `<a class="btn btn-sm btn-outline" href="${builderUrl(r.course.id, 4)}">ویرایش نوبت</a>`;
function fixSessionLinks(boxId, rows) {
  document.querySelectorAll("#" + boxId + " .sx-title").forEach((a, i) => { const c = rows[i] && rows[i].course; if (c) a.href = c.status === "published" && c.url ? c.url + "#sessions" : builderUrl(c.id, 4); });
}
function renderSchedule() {
  const rows = upcomingSessions(0, myCourses()).map(r => Object.assign(r, { action: editAction(r) }));
  document.getElementById("sch-table").innerHTML = sessionsTableHTML(rows, { href: "#", empty: "هنوز نوبتی ثبت نشده است. در سازنده‌ی دوره، شیوه‌ی برگزاری را «حضوری»، «ترکیبی» یا «آنلاین زنده» کنید و نوبت‌ها را وارد کنید." });
  fixSessionLinks("sch-table", rows);
}

/* ---------- دانشجویان و درآمد (واقعی) ---------- */
function renderStudents() {
  const list = students();
  document.getElementById("stu-body").innerHTML = list.length ? list.map(r => `<tr>
    <td><b>${e(r.name)}</b></td><td>${e(r.course)}</td><td>${e(r.session)}</td><td>${e(r.date)}</td>
    <td><div class="bar" style="height:6px;background:var(--navy-100);border-radius:9px;overflow:hidden;min-width:80px"><i style="display:block;height:100%;width:${r.pct}%;background:var(--teal-600)"></i></div><small>${fa(r.pct)}٪</small></td>
    <td>${r.cert ? '<span class="chip teal">صادر شد</span>' : "—"}</td></tr>`).join("")
    : `<tr><td colspan="6"><div class="empty-inline">هنوز فراگیری در دوره‌های شما ثبت‌نام نکرده است.</div></td></tr>`;
}
function renderEarnings() {
  const rows = earnings(), sum = k => rows.reduce((s, r) => s + r[k], 0), share = (ME() || {}).teacherShare || 80;
  document.getElementById("earn-stats").innerHTML = `
    <div class="dash-stat"><b>${fa(sum("n"))}</b><span>ثبت‌نام پولی</span></div>
    <div class="dash-stat"><b>${fa(sum("total"))}</b><span>مبلغ کل (تومان)</span></div>
    <div class="dash-stat"><b>${fa(sum("mine"))}</b><span>سهم شما (تومان)</span></div>
    <div class="dash-stat"><b>${fa(share)}٪</b><span>سهم ارائه‌دهنده</span></div>`;
  document.getElementById("earn-body").innerHTML = rows.length ? rows.map(r => `<tr><td><b>${e(r.title)}</b></td><td>${fa(r.n)}</td><td>${fa(r.total)}</td><td>${fa(r.fee)}</td><td><b>${fa(r.mine)}</b></td><td><span class="chip">در انتظار تسویه</span></td></tr>`).join("")
    : `<tr><td colspan="6"><div class="empty-inline">هنوز فروشی ثبت نشده است.</div></td></tr>`;
}
async function savePayout(btn) {
  const iban = document.getElementById("pay-iban").value.replace(/\s/g, "").toUpperCase();
  if (iban && !/^IR\d{24}$/.test(iban)) return toast("شماره شبا باید با IR و ۲۴ رقم باشد");
  await busy(btn, () => API.post("teach/payout", { owner: document.getElementById("pay-owner").value.trim(), iban })).then(() => toast("اطلاعات تسویه ذخیره شد ✓"), () => null);
}

/* ---------- آموزش سازمانی ---------- */
async function saveOrgOffer(btn) {
  const t = document.getElementById("org-title").value.trim();
  if (t.length < 6) return toast("عنوان کارگاه را بنویسید");
  const price = document.getElementById("org-price").value;
  await busy(btn, () => API.post("teach/org-offer", { title: t, cat: document.getElementById("org-cat").value, hours: document.getElementById("org-hours").value,
    price: price === "" ? null : Number(price), cities: document.getElementById("org-cities").value.trim() })).then(() => {
    ["org-title", "org-hours", "org-price", "org-cities"].forEach(id => document.getElementById(id).value = "");
    renderOrgOffers(); toast("پیشنهاد ثبت شد ✓ پس از تأیید به آزمایشگاه‌ها و شرکت‌ها نشان داده می‌شود");
  }, () => null);
}
function renderOrgOffers() {
  const list = (ME() || {}).teachOrgOffers || [];
  document.getElementById("org-offers").innerHTML = list.length ? `<div class="table-wrap"><table class="data"><thead><tr><th>کارگاه</th><th>حوزه</th><th>مدت</th><th>هزینه</th><th>شهرها</th><th>وضعیت</th><th></th></tr></thead><tbody>${list.map(o => `<tr>
      <td><b>${e(o.title)}</b></td><td>${e(courseCat(o.cat).name || "—")}</td><td>${o.hours ? fa(o.hours) + " ساعت" : "—"}</td><td>${o.price == null ? "توافقی" : fa(o.price) + " تومان"}</td><td>${e(o.cities || "—")}</td>
      <td><span class="status-pill pending">${o.status === "approved" ? "تأییدشده" : "در انتظار تأیید"}</span></td><td><button class="btn btn-sm btn-ghost" style="color:var(--rose-500)" onclick="delOffer('${e(o.id)}',this)">حذف</button></td></tr>`).join("")}</tbody></table></div>` : "";
}
async function delOffer(id, btn) { await busy(btn, () => API.del("teach/org-offer/" + id)).then(renderOrgOffers, () => null); }

/* ---------- طراحی آزمون و گواهی (فقط آموزشگاه؛ تنظیمات از «تنظیمات آیولب ← آزمون و گواهی») ---------- */
let ebQs = [];
function initExamBuilder() {
  const $ = id => document.getElementById(id), X = AIO_CFG_.exam;
  $("eb-dept").innerHTML = AIO_DEPARTMENTS.map(d => `<option value="${d.id}">${e(d.name)}</option>`).join("");
  $("eb-level").innerHTML = AIO_EXAM_LEVELS.map(l => `<option>${e(l)}</option>`).join("");
  const badges = (typeof AIO_EXAM_BADGES !== "undefined" && AIO_EXAM_BADGES) || { shield: "ایمنی و کیفیت" };
  $("eb-badge").innerHTML = Object.entries(badges).map(([k, v]) => `<option value="${k}">${e(v)}</option>`).join("");
  if (X) {
    $("eb-valid").innerHTML = X.valid.map(v => `<option value="${v.months}" ${v.months === X.validDefault ? "selected" : ""}>${e(v.name)}</option>`).join("");
    Object.assign($("eb-duration"), { value: X.duration.def, min: X.duration.min, max: X.duration.max });
    Object.assign($("eb-pass"), { value: X.pass.def, min: X.pass.min, max: 100 });
    for (const [id, k] of [["eb-autocert", "autoCert"], ["eb-top", "top"], ["eb-invite", "invite"]]) {
      if (!$(id)) continue;
      $(id).checked = X[k].def;
      $(id).closest("label").style.display = X[k].edit ? "" : "none";
    }
    if ($("eb-invite-score")) Object.assign($("eb-invite-score"), { value: X.invite.score, min: X.invite.min, max: 100 });
    const note = $("eb-invite-note"); if (note) note.style.display = X.invite.edit ? "" : "none";
  }
  addQuestion();
  renderMyExams();
}
function renderMyExams() {
  const list = (ME() || {}).myExams || [];
  document.getElementById("eb-mine").innerHTML = list.length ? list.map(x => `
    <tr><td><b><span class="ex-badge sm" style="display:inline-flex;vertical-align:middle">${badgeHTML(x.badge)}</span> ${x.status === "publish" ? `<a href="${e(x.url)}">${e(x.title)}</a>` : e(x.title)}</b></td><td>${e(x.level)}</td>
      <td>${fa(x.qCount || 0)}</td><td>${fa(x.takers || 0)}</td><td>${fa(x.certIssued || 0)}</td>
      <td><span class="status ${x.status === "publish" ? "active" : "pending"}">${x.status === "publish" ? "منتشرشده" : "در انتظار بازبینی"}</span></td></tr>`).join("")
    : `<tr><td colspan="6"><div class="empty-inline">هنوز آزمونی طراحی نکرده‌اید.</div></td></tr>`;
}
function addQuestion() { ebQs.push({ q: "", options: ["", "", "", ""], answer: 0 }); renderQuestions(); }
function removeQuestion(i) { ebQs.splice(i, 1); renderQuestions(); }
function renderQuestions() {
  document.getElementById("eb-count").textContent = fa(ebQs.length) + " سؤال";
  document.getElementById("eb-questions").innerHTML = ebQs.map((q, i) => `
    <div class="eb-q">
      <div class="ebq-head"><b>سؤال ${fa(i + 1)}</b><button class="btn btn-sm btn-ghost danger" onclick="removeQuestion(${i})">حذف</button></div>
      <input type="text" class="ebq-text" placeholder="متن سؤال…" value="${e(q.q)}" oninput="ebQs[${i}].q=this.value">
      <div class="ebq-opts">${q.options.map((o, k) => `
        <label class="ebq-opt"><input type="radio" name="ans-${i}" ${q.answer === k ? "checked" : ""} onchange="ebQs[${i}].answer=${k}">
          <input type="text" placeholder="گزینه ${fa(k + 1)}" value="${e(o)}" oninput="ebQs[${i}].options[${k}]=this.value"></label>`).join("")}</div>
      <small class="ebq-hint">گزینه‌ای که رادیوی آن انتخاب شده، پاسخ صحیح است.</small>
    </div>`).join("");
}
function previewExam() {
  const filled = ebQs.filter(q => q.q.trim());
  if (!filled.length) { toast("حداقل یک سؤال بنویسید"); return; }
  aioModal(`<h2>${e(document.getElementById("eb-title").value || "پیش‌نمایش آزمون")}</h2>
    <p class="muted">${fa(filled.length)} سؤال · ${fa(document.getElementById("eb-duration").value)} دقیقه · حد نصاب ${fa(document.getElementById("eb-pass").value)}٪</p>
    ${filled.map((q, i) => `<div class="qz-q"><b>${fa(i + 1)}. ${e(q.q)}</b>${q.options.filter(o => o.trim()).map((o, k) => `<label><input type="radio" disabled ${k === q.answer ? "checked" : ""}> ${e(o)}</label>`).join("")}</div>`).join("")}`);
}
async function submitExam(btn) {
  const $ = id => document.getElementById(id);
  const title = $("eb-title").value.trim();
  const filled = ebQs.filter(q => q.q.trim() && q.options.filter(o => o.trim()).length >= 2);
  if (!title) { toast("عنوان آزمون را وارد کنید"); $("eb-title").focus(); return; }
  const qmin = (AIO_CFG_.exam && AIO_CFG_.exam.questions.min) || 3, qmax = (AIO_CFG_.exam && AIO_CFG_.exam.questions.max) || 100;
  if (filled.length < qmin) { toast(`حداقل ${fa(qmin)} سؤال کامل لازم است (متن سؤال + حداقل ۲ گزینه)`); return; }
  if (filled.length > qmax) { toast(`حداکثر ${fa(qmax)} سؤال مجاز است`); return; }
  const questions = filled.map(q => {
    const opts = q.options.map((o, k) => [o.trim(), k]).filter(([o]) => o);
    return { q: q.q.trim(), options: opts.map(x => x[0]), answer: Math.max(0, opts.findIndex(x => x[1] === q.answer)) };
  });
  const chk = id => $(id) ? $(id).checked : false;
  const r = await busy(btn, () => API.post("teach/exam", { exam: { title, dept: $("eb-dept").value, level: $("eb-level").value,
    duration: Number($("eb-duration").value), passScore: Number($("eb-pass").value), desc: $("eb-desc").value, badge: $("eb-badge").value, questions,
    certValid: Number($("eb-valid").value), autoCert: chk("eb-autocert"), holdersTop: chk("eb-top"), autoInvite: chk("eb-invite"),
    inviteScore: Number(($("eb-invite-score") || {}).value || 90) } })).catch(() => null);
  if (!r) return;
  toast(r.status === "publish" ? `آزمون «${title}» با ${fa(filled.length)} سؤال منتشر شد ✓` : `آزمون «${title}» با ${fa(filled.length)} سؤال برای بازبینی ارسال شد ✓`);
  $("eb-title").value = ""; $("eb-desc").value = "";
  ebQs = []; addQuestion(); renderMyExams();
}
