/* ==========================================
   آیولب — افزوده‌های پرسونای «آموزش»
   نوبت‌های برگزاری (زمان و محل)، جدول دوره‌ها، ثبت‌نام در یک نوبت، پروفایل مدرس/آموزشگاه
   بعد از app.js بارگذاری شود. داده: AIO_COURSES[].sessions (data.js) و پیش‌نویس‌ها (MyCreated)
   ========================================== */

/* آداپتور ذخیره‌سازی: دمو = حافظه‌ی مرورگر؛ وردپرس = API سرور (window.ACAD_ADAPTER پیش از این فایل) */
const ACAD = Object.assign({
  bookings: () => Store.get("session_bookings", []),
  addBooking: b => { Store.push("session_bookings", b); return Promise.resolve(); },
  /* ثبت‌نام در یک نوبت: دمو = رزرو + ثبت‌نام در دوره */
  enrollSession: (c, i, s) => { if (!MySessions.has(c.id, i)) MySessions.add({ courseId: c.id, index: Number(i), title: c.title, place: sessionPlace(s), start: s.start, days: s.days, time: s.time, date: "امروز" });
    enrollCourse(c.id, false); toast(`جای شما در نوبت ${s.start || ""} (${sessionPlace(s)}) رزرو شد ✓`); return Promise.resolve(); },
  profileGet: () => Store.get("teacher_profile", null),
  profileSet: p => { Store.set("teacher_profile", p); return Promise.resolve(); },
  loginUrl: () => "login.html",
  /* نشانی صفحه‌ی دوره (پیش‌نویس‌ها شناسه‌ی رشته‌ای دارند و با ?draft= باز می‌شوند) */
  courseUrl: (c, s) => (typeof c.id === "string" ? "course.html?draft=" : "course.html?id=") + c.id + (s ? "#sessions" : "")
}, (typeof window !== "undefined" && window.ACAD_ADAPTER) || {});

/* «۱۴۰۵/۰۹/۱۵» → 14050915 برای مرتب‌سازی */
function jDateNum(s) { return Number(String(s || "").replace(/[۰-۹]/g, d => "۰۱۲۳۴۵۶۷۸۹".indexOf(d)).replace(/\D/g, "")) || 99999999; }

/* نوبت‌های یک دوره (دوره‌ی منتشرشده یا پیش‌نویس) */
function courseSessions(c) { return (c && Array.isArray(c.sessions)) ? c.sessions.filter(s => s && (s.city || s.venue || s.start)) : []; }

/* نزدیک‌ترین نوبت‌ها در همه‌ی دوره‌ها → [{ course, session, index }] */
function upcomingSessions(limit, list) {
  const rows = [];
  (list || AIO_COURSES).forEach(c => courseSessions(c).forEach((s, i) => rows.push({ course: c, session: s, index: i })));
  rows.sort((a, b) => jDateNum(a.session.start) - jDateNum(b.session.start));
  return limit ? rows.slice(0, limit) : rows;
}

const sessionEsc = s => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
function sessionPlace(s) { return s.online ? "آنلاین" : [s.city, s.venue].filter(Boolean).join(" · "); }
function sessionPrice(c, s) { return (s && s.price != null && s.price !== "") ? (Number(s.price) ? fa(s.price) + " تومان" : "رایگان") : coursePrice(c); }
function courseTeachers(c) {
  const names = (c.instructorIds || []).map(i => instructor(i).name).filter(Boolean);
  return { names: names.join("، "), provider: provider(c.providerId).name || "" };
}

/* یک ردیف جدول برای یک نوبت؛ session = null یعنی دوره‌ی خودآموز (آنلاین — هر زمان) */
function sessionRowHTML(c, s, opts) {
  opts = opts || {};
  const t = courseTeachers(c), href = opts.href || ACAD.courseUrl(c, s);
  const fmt = courseFormat(c.format).short || "";
  const selfPaced = c.format === "self";
  const place = s ? sessionPlace(s) : (selfPaced ? "آنلاین — هر زمان" : "به‌زودی اعلام می‌شود");
  const when = s ? ([s.days, s.time].filter(Boolean).join(" · ") || "—") : (selfPaced ? "با سرعت خودتان" : "—");
  const start = s ? (s.start || "—") : (selfPaced ? "همین حالا" : "—");
  const seats = s && s.seats ? `<small class="sx-muted">ظرفیت ${fa(s.seats)} نفر</small>` : "";
  return `<tr>
    <td data-l="دوره"><a class="sx-title" href="${href}">${sessionEsc(c.title)}</a><small class="sx-muted">${sessionEsc(courseCat(c.cat).name || "")}</small></td>
    <td data-l="مدرس / ارائه‌دهنده">${sessionEsc(t.names || "—")}<small class="sx-muted">${sessionEsc(t.provider)}</small></td>
    <td data-l="نوع برگزاری"><span class="chip ${s && !s.online ? "teal" : ""}">${sessionEsc(fmt)}</span></td>
    <td data-l="محل">${sessionEsc(place)}${s && s.address ? `<small class="sx-muted">${sessionEsc(s.address)}</small>` : ""}</td>
    <td data-l="روز و ساعت">${sessionEsc(when)}</td>
    <td data-l="تاریخ شروع">${sessionEsc(start)}${seats}</td>
    <td data-l="مبلغ"><b>${sessionPrice(c, s)}</b></td>
    <td class="sx-act">${opts.action || `<a class="btn btn-sm btn-primary" href="${href}">${s ? "ثبت‌نام" : "مشاهده"}</a>`}</td>
  </tr>`;
}

/* جدول کامل: rows = [{ course, session|null, index }] */
function sessionsTableHTML(rows, opts) {
  opts = opts || {};
  if (!rows.length) return `<div class="empty-inline">${opts.empty || "نوبتی برای نمایش وجود ندارد."}</div>`;
  return `<div class="table-wrap sx-table"><table class="data">
    <thead><tr><th>عنوان دوره</th><th>مدرس / ارائه‌دهنده</th><th>نوع برگزاری</th><th>محل (شهر · مکان)</th><th>روز و ساعت</th><th>تاریخ شروع</th><th>مبلغ</th><th></th></tr></thead>
    <tbody>${rows.map(r => sessionRowHTML(r.course, r.session, Object.assign({}, opts, r.action ? { action: r.action } : {}))).join("")}</tbody>
  </table></div>`;
}

/* ثبت‌نام در یک نوبت مشخص (حضوری/زنده) — دمو: رزرو در حافظه‌ی مرورگر + ثبت‌نام در دوره */
const MySessions = {
  all: () => ACAD.bookings(),
  has: (cid, i) => MySessions.all().some(b => Number(b.courseId) === Number(cid) && Number(b.index) === Number(i)),
  add: b => ACAD.addBooking(b)
};
function enrollSession(cid, i) {
  const c = course(cid); if (!c) return;
  const s = courseSessions(c)[i]; if (!s) return;
  if (!Auth.user) {
    toast("برای ثبت‌نام ابتدا وارد شوید");
    Store.set("after_login", "course.html?id=" + c.id + "#sessions");
    setTimeout(() => location.href = ACAD.loginUrl(), 1100); return;
  }
  return ACAD.enrollSession(c, Number(i), s);
}

/* پروفایل مدرس / آموزشگاه — دمو: حافظه‌ی مرورگر */
const TeacherProfile = {
  get: () => ACAD.profileGet(),
  set: p => ACAD.profileSet(p)
};

/* ---------- پروفایل مدرس / آموزشگاه: مجوزها (فهرست چندتایی، جدا از حوزه‌ها) ----------
   ref = نام متغیر سراسری پروفایل در صفحه (دمو: P، سایت اصلی: PR)؛ بعد از هر تغییر ساختاری renderProfile() صدا زده می‌شود */
const TeachLic = (() => {
  const x = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const blank = () => ({ title: "", issuer: "", number: "", expires: "" });
  /* داده‌ی قدیمی یک متن بود («مجوز الف، مجوز ب») → فهرست */
  const norm = v => Array.isArray(v)
    ? v.filter(o => o && typeof o === "object").map(o => ({ title: String(o.title || ""), issuer: String(o.issuer || ""), number: String(o.number || ""), expires: String(o.expires || "") }))
    : String(v || "").split(/[،,\n]+/).map(t => t.trim()).filter(Boolean).map(t => Object.assign(blank(), { title: t }));
  const clean = v => norm(v).map(o => ({ title: o.title.trim(), issuer: o.issuer.trim(), number: o.number.trim(), expires: o.expires.trim() })).filter(o => o.title);
  function panel(list, ref) {
    const rows = norm(list).map((o, i) => `<div class="lic-row">
        <input aria-label="عنوان مجوز" placeholder="عنوان مجوز / اعتبارنامه *" maxlength="120" value="${x(o.title)}" oninput="${ref}.licenses[${i}].title=this.value">
        <input aria-label="مرجع صادرکننده" placeholder="مرجع صادرکننده" maxlength="90" value="${x(o.issuer)}" oninput="${ref}.licenses[${i}].issuer=this.value">
        <input aria-label="شماره مجوز" placeholder="شماره مجوز" dir="ltr" maxlength="40" value="${x(o.number)}" oninput="${ref}.licenses[${i}].number=this.value">
        <input aria-label="اعتبار تا" placeholder="اعتبار تا (مثلاً ۱۴۰۶/۱۲)" maxlength="20" value="${x(o.expires)}" oninput="${ref}.licenses[${i}].expires=this.value">
        <button type="button" aria-label="حذف این مجوز" onclick="${ref}.licenses.splice(${i},1);renderProfile()">✕</button></div>`).join("");
    return `<div class="panel" id="pf-lic"><h2>مجوزها و اعتبارنامه‌ها</h2>
      <p style="margin-bottom:10px">هر مجوز را جداگانه ثبت کنید. حوزه‌های آموزشی جدا از مجوزها، در بخش بالا انتخاب می‌شوند.</p>
      <div class="lic-list">${rows || '<p class="lic-empty">هنوز مجوزی ثبت نشده است.</p>'}</div>
      <button type="button" class="btn btn-sm btn-outline" style="margin-top:10px" onclick="${ref}.licenses.push({title:'',issuer:'',number:'',expires:''});renderProfile()">+ افزودن مجوز</button></div>`;
  }
  /* نام نمایشی: حساب آموزشگاه فقط نام مرکز (نام شخص جای آن نمی‌نشیند) */
  const name = (p, biz, personName) => biz ? String((p && p.centerName) || "").trim() : (String((p && p.name) || "").trim() || personName || "");
  return { norm, clean, panel, name, blank };
})();
