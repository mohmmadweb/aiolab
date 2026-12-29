/* ==========================================
   آیولب — منطق کلاینت (دمو / بدون بک‌اند)
   ========================================== */

/* ---------- SVG icons ---------- */
const ICONS = {
  flask: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 2v6L4.5 18a2.5 2.5 0 0 0 2.2 3.7h10.6a2.5 2.5 0 0 0 2.2-3.7L14 8V2"/><path d="M8.5 2h7"/><path d="M7 15h10"/></svg>',
  drop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.7 6.8 9.6a6.5 6.5 0 1 0 10.4 0L12 2.7z"/></svg>',
  microbe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="5.5"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4M4.9 4.9l2.9 2.9M16.2 16.2l2.9 2.9M19.1 4.9l-2.9 2.9M7.8 16.2l-2.9 2.9"/></svg>',
  scope: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 18h8"/><path d="M3 22h18"/><path d="M14 22a7 7 0 1 0 0-14h-1"/><path d="M9 14h2"/><path d="M9 12a2 2 0 0 1-2-2V6h6v4a2 2 0 0 1-2 2Z"/><path d="M12 6V3a1 1 0 0 0-1-1H9a1 1 0 0 0-1 1v3"/></svg>',
  syringe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m18 2 4 4"/><path d="m17 7 3-3"/><path d="M19 9 8.7 19.3a2.4 2.4 0 0 1-3.4 0l-.6-.6a2.4 2.4 0 0 1 0-3.4L15 5"/><path d="m9 11 4 4"/><path d="m5 19-3 3"/></svg>',
  shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-3.5 8-10V5l-8-3-8 3v7c0 6.5 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>',
  dna: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 3c0 6 16 6 16 12M20 3c0 6-16 6-16 12M4 21c0-2 1.3-3.6 3.3-4.7M20 21c0-6-16-6-16-12"/><path d="M7 7h10M7 17h10"/></svg>',
  briefcase: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M3 13h18"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m21 21-4-4"/></svg>',
  pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/></svg>',
  users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/></svg>',
  building: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01M16 6h.01M12 6h.01M8 10h.01M16 10h.01M12 10h.01M8 14h.01M16 14h.01M12 14h.01"/></svg>',
  doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8"/></svg>',
  chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M3 3v18h18"/><path d="M7 15v3M12 10v8M17 6v12"/></svg>',
  heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14c1.5-1.5 3-3.3 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.2 1.5 4 3 5.5l7 7z"/></svg>',
  comment: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
  share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/></svg>',
  bookmark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>',
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/></svg>',
  bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/></svg>',
  settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
  logout: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  grad: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5"/></svg>',
  path: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="6" cy="19" r="3"/><circle cx="18" cy="5" r="3"/><path d="M9 19h6.5a3.5 3.5 0 0 0 0-7h-7a3.5 3.5 0 0 1 0-7H15"/></svg>',
  machine: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M6 9h4M6 13h2"/><circle cx="16.5" cy="12" r="2.5"/></svg>',
  clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/></svg>',
  filter: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 3H2l8 9.5V19l4 2v-8.5z"/></svg>',
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
  star:     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9z"/></svg>',
  trophy:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3a3 3 0 0 1-3 4M7 5H4a3 3 0 0 0 3 4"/></svg>',
  wrench:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18v3h3l6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z"/></svg>',
  eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  eyeOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9.9 5.2A10.6 10.6 0 0 1 12 5c6.4 0 10 7 10 7a17.5 17.5 0 0 1-3.2 4M6.6 6.6A17 17 0 0 0 2 12s3.6 7 10 7a10 10 0 0 0 4.5-1.1"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2M3 3l18 18"/></svg>',
  send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/></svg>'
};

const LOGO_SVG = `<svg class="logo-mark" viewBox="0 0 48 48" fill="none">
  <rect x="4" y="4" width="40" height="40" rx="12" fill="#0d9488"/>
  <path d="M20 12v8.5L13.5 32a4 4 0 0 0 3.5 6h14a4 4 0 0 0 3.5-6L28 20.5V12" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
  <path d="M17.5 12h13" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>
  <path d="M16.5 27h15" stroke="#5eead4" stroke-width="2.6" stroke-linecap="round"/>
  <circle cx="22" cy="32" r="1.6" fill="#5eead4"/>
  <circle cx="27" cy="34" r="1.2" fill="#5eead4"/>
</svg>`;

/* نشان آزمون/گواهی: کلید آیکن (drop, shield, …) یا مقدار قدیمی ذخیره‌شده؛ همیشه آیکن خطی رسمی برمی‌گرداند */
const BADGE_ALIAS = { "\u{1FA78}": "drop", "\u{1F6E1}\u{FE0F}": "shield", "\u{1F6E1}": "shield", "\u{1F9E4}": "flask", "\u{1F9EC}": "dna", "\u{1F52C}": "scope", "\u{1F396}\u{FE0F}": "shield", "\u{1F396}": "shield", "\u{1F393}": "grad" };
function badgeHTML(b) { const k = BADGE_ALIAS[b] || b; return ICONS[k] || ICONS.shield; }

/* ---------- Demo auth (localStorage) ---------- */
/* چهار پرسونا:
   کارجو      → role "seeker" (stage: "pro" | "student")؛ «volunteer» (داوطلب قبلی) همان کارجو با stage=student است
   آزمایشگاه  → role "employer" + org "lab"
   شرکت       → role "employer" + org "company"؛ «supplier» (تأمین‌کننده‌ی قبلی) همین است
   آموزش      → role "teacher" + acct "personal" (مدرس) | "business" (آموزشگاه / مرکز آموزشی) */
const Auth = {
  get user() {
    let u; try { u = JSON.parse(localStorage.getItem("aio_user")); } catch { u = null; }
    if (!u) return null;
    if (u.role === "supplier") { u.role = "employer"; u.org = "company"; }
    if (u.role === "employer" && !u.org) u.org = "lab";
    if (u.role === "volunteer") u.stage = "student";
    return u;
  },
  /* persona: "seeker" | "lab" | "company" | "teacher" — برای متن و مسیر هر نقش */
  get persona() { const u = Auth.user; return !u ? null : (u.role === "employer" ? u.org : (u.role === "teacher" ? "teacher" : "seeker")); },
  login(name, role, extra) { localStorage.setItem("aio_user", JSON.stringify(Object.assign({ name, role }, extra || {}))); },
  logout() { localStorage.removeItem("aio_user"); location.href = "index.html"; }
};

/* خانه‌ی هر پرسونا: پنل، عنوان پنل و مقصد «اعلان‌ها» */
function personaHome(u) {
  u = u || Auth.user;
  if (!u) return { href: "dashboard.html", label: "داشبورد من", inbox: "dashboard.html#notifications", inboxLabel: "اعلان‌ها" };
  if (u.role === "employer") return u.org === "company"
    ? { href: "employer.html", label: "پنل شرکت", inbox: "employer.html#inquiries", inboxLabel: "استعلام‌های آزمایشگاه‌ها" }
    : { href: "employer.html", label: "پنل آزمایشگاه", inbox: "employer.html#jobs", inboxLabel: "آگهی‌ها و متقاضیان" };
  if (u.role === "teacher") return { href: "teach.html", label: "پنل آموزشگاه", inbox: "teach.html#students", inboxLabel: "دانشجویان" };
  return { href: "dashboard.html", label: "داشبورد من", inbox: "dashboard.html#notifications", inboxLabel: "اعلان‌ها" };
}

/* ---------- Local store (دمو: جای دیتابیس) ---------- */
const Store = {
  get(k, fallback) { try { const v = JSON.parse(localStorage.getItem("aio_" + k)); return v === null ? fallback : v; } catch { return fallback; } },
  set(k, v) { localStorage.setItem("aio_" + k, JSON.stringify(v)); },
  push(k, v) { const a = Store.get(k, []); a.push(v); Store.set(k, a); return a; }
};

/* گواهی‌های کسب‌شده، هشدارهای شغلی، نتیجه MBTI و خودارزیابی */
const MyCerts   = { all: () => Store.get("certs", []),  add: c => Store.push("certs", c) };
const MyAlerts  = { all: () => Store.get("alerts", []), add: a => Store.push("alerts", a),
                    remove(i) { const a = MyAlerts.all(); a.splice(i, 1); Store.set("alerts", a); } };
const MyMBTI    = { get: () => Store.get("mbti", null),  set: r => Store.set("mbti", r) };
const MyAssess  = { get: () => Store.get("assess", null), set: r => Store.set("assess", r) };
/* آگهی‌های استخدام ذخیره‌شده و درخواست‌های ارسال‌شده‌ی کارجو */
const MySaved   = { all: () => Store.get("saved_jobs", []), has: id => MySaved.all().includes(+id),
                    toggle(id) { const a = MySaved.all(), i = a.indexOf(+id); i < 0 ? a.unshift(+id) : a.splice(i, 1); Store.set("saved_jobs", a); return i < 0; } };
const MyApps    = { all: () => Store.get("applications", []), has: id => MyApps.all().some(a => +a.jobId === +id),
                    add(a) { if (MyApps.has(a.jobId)) return false; Store.set("applications", [a, ...MyApps.all()]); return true; } };
const MyLabs    = { all: () => Store.get("mylabs", []),  add: l => Store.push("mylabs", l) };


/* ==========================================
   نقشه سایت — منبع حقیقت واحد برای لینک‌دهی داخلی
   هر صفحه: path، عنوان، والد (برای بردکرامب و JSON-LD)، گروه فوتر، و
   قرارداد پارامترهای URL. فوتر، بردکرامب ساخت‌یافته و 404 از همین‌جا می‌خوانند.
   قرارداد deep-link (سند کامل: Docs/LINK-STRUCTURE.md):
     job.html?id=        lab.html?id=        exam.html?id=      course.html?id= | ?draft=
     learn.html?id=[&lesson=m:l]   path.html?id=   course-builder.html[?id=][&step=]
     jobs.html?q=&prov=&city=&dept=&type=&shift=&benefit=&remote=1&urgent=1
     courses.html?cat=&q=&skill=&level=&type=course|guided&free=1   services.html#<groupId>
     dashboard.html#<section>   employer.html#<section>   teach.html#<section>   login.html?role=   register.html?role=seeker|lab|company|teacher
     products.html?q=&group=&cat=&item=&brand=&org=&ctype=&new=1&tab=repair&rgroup=&ritem=&rbrand=&model=   admin.html#<section>
   ========================================== */
const AIO_SITEMAP = [
  { path: "index.html",          title: "خانه",                         parent: null },
  { path: "jobs.html",           title: "فرصت‌های شغلی",                parent: "index.html",      group: "seeker" },
  { path: "job.html",            title: "جزئیات آگهی",                  parent: "jobs.html",       dynamic: true },
  { path: "labs.html",           title: "آزمایشگاه‌ها روی نقشه",        parent: "index.html",      group: "company" },
  { path: "lab.html",            title: "پروفایل مرکز",                 parent: "labs.html",       dynamic: true },
  { path: "companies.html",      title: "شرکت‌ها",                      parent: "index.html",      group: "company" },
  { path: "products.html",       title: "نمایشگاه دائمی تجهیزات پزشکی", parent: "companies.html",  group: "company" },
  { path: "ads.html",            title: "آگهی محصولات و خدمات",          parent: "companies.html",  group: "company" },
  { path: "challenges.html",     title: "چالش علمی",                    parent: "index.html",      group: "seeker" },
  { path: "teach.html",          title: "پنل آموزشگاه",                 parent: "index.html",      auth: "teacher" },
  { path: "admin.html",          title: "پنل مدیریت سایت",              parent: "index.html",      noindex: true },
  { path: "product.html",        title: "محصول",                        parent: "products.html",   dynamic: true },
  { path: "talent.html",         title: "تطبیق هوشمند",                 parent: "employer.html",   auth: "employer" },
  { path: "ranking.html",        title: "رتبه‌بندی مراکز",              parent: "labs.html",       group: "company" },
  { path: "dashboard.html",      title: "داشبورد کارجو",                parent: "index.html",      auth: "seeker" },
  { path: "employer.html",       title: "پنل کارفرما",                  parent: "index.html",      auth: "employer" },
  { path: "exams.html",          title: "آزمون و گواهینامه",            parent: "index.html",      group: "seeker" },
  { path: "exam.html",           title: "آزمون",                        parent: "exams.html",      dynamic: true },
  { path: "assessment.html",     title: "خودارزیابی مهارت",             parent: "index.html",      group: "seeker" },
  { path: "mbti.html",           title: "تست شخصیت‌شناسی MBTI",         parent: "assessment.html" },
  { path: "courses.html",        title: "آکادمی آیولب",                 parent: "index.html",      group: "seeker" },
  { path: "course.html",         title: "دوره",                         parent: "courses.html",    dynamic: true },
  { path: "learn.html",          title: "محیط یادگیری",                 parent: "course.html",     dynamic: true, auth: "any" },
  { path: "path.html",           title: "مسیر یادگیری",                 parent: "courses.html#paths", dynamic: true },
  { path: "course-builder.html", title: "ساخت دوره",                    parent: "courses.html",    auth: "any" },
  { path: "magazine.html",       title: "مجله آیولب",                   parent: "index.html",      group: "company" },
  { path: "community.html",      title: "جامعه آزمایشگاهی",             parent: "index.html",      group: "company" },
  { path: "faq.html",            title: "سؤالات پرتکرار",               parent: "index.html",      group: "company" },
  { path: "services.html",       title: "خدمات آیولب",                  parent: "index.html",      group: "company" },
  { path: "pricing.html",        title: "تعرفه‌ها و اشتراک‌ها",          parent: "services.html",   group: "company" },
  { path: "reports.html",        title: "گزارش بازار کار",              parent: "services.html",   group: "company" },
  { path: "advertise.html",      title: "تبلیغات و همکاری",             parent: "services.html",   group: "employer" },
  { path: "about.html",          title: "درباره ما",                    parent: "index.html",      group: "company" },
  { path: "contact.html",        title: "تماس با ما",                   parent: "index.html",      group: "company" },
  { path: "login.html",          title: "ورود",                         parent: "index.html" },
  { path: "register.html",       title: "ثبت‌نام",                      parent: "index.html" },
  { path: "404.html",            title: "صفحه پیدا نشد",                parent: "index.html", noindex: true }
];
const route = path => AIO_SITEMAP.find(r => r.path === (path || "").split("#")[0].split("?")[0]);
const currentPath = () => (location.pathname.split("/").pop() || "index.html");

/* زنجیره‌ی والدها تا خانه — برای JSON-LD BreadcrumbList (نامرئی؛ فقط داده‌ی ساخت‌یافته) */
function breadcrumbChain(path, leafTitle) {
  const chain = []; let r = route(path); let guard = 0;
  while (r && guard++ < 8) { chain.unshift({ path: r.path, title: r.path === path && leafTitle ? leafTitle : r.title }); r = r.parent ? route(r.parent) : null; }
  return chain;
}
function injectBreadcrumbLD(leafTitle) {
  const p = currentPath(); if (p === "index.html" || (route(p) || {}).noindex) return;
  const items = breadcrumbChain(p, leafTitle || document.title.split("|")[0].trim());
  const ld = { "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.title, item: "https://demo.aiolab.ir/" + it.path + (it.path === p ? location.search : "") })) };
  let el = document.getElementById("ld-breadcrumb");
  if (!el) { el = document.createElement("script"); el.type = "application/ld+json"; el.id = "ld-breadcrumb"; document.head.appendChild(el); }
  el.textContent = JSON.stringify(ld);
}
/* لینک‌های فوتر — ستون‌ها ثابت (ظاهر بدون تغییر)، مقصدها از نقشه سایت */
const AIO_FOOTER = [
  { title: "کارجویان", links: [
      ["jobs.html", "جستجوی فرصت شغلی"], ["dashboard.html#resume", "رزومه‌ساز حرفه‌ای"], ["courses.html", "آکادمی و دوره‌ها"],
      ["exams.html", "آزمون و گواهینامه"], ["challenges.html", "چالش علمی هفتگی و ماهانه"], ["services.html#advice", "مشاوره شغلی"] ] },
  { title: "آزمایشگاه‌ها، شرکت‌ها و آموزش", links: [
      ["login.html?role=lab", "ثبت آگهی استخدام"], ["employer.html#resumes", "بانک رزومه"], ["register.html?role=company", "ثبت شرکت و محصولات"],
      ["ads.html", "آگهی محصولات شرکت‌ها"], ["products.html", "نمایشگاه دائمی تجهیزات"], ["products.html?tab=repair", "یافتن تعمیرکار دستگاه"], ["register.html?role=teacher", "تدریس در آیولب"], ["pricing.html", "تعرفه‌ها"] ] },
  { title: "آیولب", links: [
      ["about.html", "درباره ما"], ["contact.html", "تماس با ما"], ["faq.html", "سؤالات پرتکرار"], ["services.html", "خدمات آیولب"],
      ["reports.html", "گزارش بازار کار"], ["magazine.html", "مجله آیولب"], ["admin.html", "پنل مدیریت سایت (دمو)"] ] }
];

/* ---------- ساختار منو ----------
   ده مقصد قبلی حفظ شده‌اند، فقط در ۵ گروه مرتب شده‌اند تا نوار بالا شلوغ نباشد. */
const AIO_NAV = [
  { href: "index.html", key: "nav.home", label: "خانه" },
  { href: "jobs.html",  key: "nav.jobs", label: "فرصت‌های شغلی" },
  { key: "nav.labs", label: "آزمایشگاه‌ها", children: [
      { href: "labs.html",    label: "آزمایشگاه‌ها روی نقشه", desc: "نقشه سراسری مراکز عضو", icon: "pin" },
      { href: "companies.html", label: "شرکت‌ها",           desc: "تولیدکننده، واردکننده و توزیع‌کننده", icon: "building" },
      { href: "products.html",  label: "نمایشگاه دائمی تجهیزات", desc: "دیدن دستگاه، کیت و مواد مصرفی؛ بدون ثبت‌نام", icon: "machine" },
      { href: "ads.html", label: "آگهی محصولات", desc: "پیشنهادهای ویژه‌ی شرکت‌ها", icon: "star" },
      { href: "products.html?tab=repair", label: "یافتن تعمیرکار", desc: "چه کسی دستگاه شما را تعمیر می‌کند؟", icon: "wrench" },
      { href: "ranking.html", label: "رتبه‌بندی مراکز",       desc: "امتیاز کاربران به مراکز", icon: "chart" }
  ]},
  { key: "nav.growth", label: "رشد حرفه‌ای", children: [
      { href: "dashboard.html#resume", label: "رزومه حرفه‌ای من", desc: "رزومه‌ساز تخصصی آزمایشگاه", icon: "doc" },
      { href: "exams.html",     label: "آزمون و گواهینامه", desc: "نشان مهارت تأییدشده روی رزومه", icon: "shield" },
      { href: "assessment.html",label: "خودارزیابی مهارت",  desc: "۶ حوزه، نمودار مهارت و تحلیل شکاف", icon: "chart" },
      { href: "mbti.html",      label: "تست شخصیت‌شناسی MBTI", desc: "تیپ شخصیتی و مشاغل متناسب", icon: "path" },
      { href: "courses.html",   label: "آکادمی آیولب",     desc: "دوره‌های تخصصی، پروژه راهنما و گواهی", icon: "grad" },
      { href: "courses.html#paths", label: "مسیرهای یادگیری", desc: "زنجیره دوره‌ها تا یک نقش شغلی مشخص", icon: "path" },
      { href: "challenges.html", label: "چالش علمی", desc: "سؤال هفتگی و ماهانه، جایزه و دیده‌شدن", icon: "star" }
  ]},
  { key: "nav.content", label: "جامعه و محتوا", children: [
      { href: "magazine.html",  label: "در آزمایشگاه چه می‌گذرد؟", desc: "اخبار و دانش آزمایشگاه به قلم تحریریه", icon: "doc" },
      { href: "community.html", label: "جامعه آزمایشگاهی", desc: "پرسش، پاسخ و تجربه‌ی همکاران", icon: "users" },
      { href: "faq.html",       label: "سؤالات پرتکرار",   desc: "پاسخ کوتاه به پرسش‌های رایج", icon: "comment" }
  ]},
  { key: "nav.services", label: "خدمات و تعرفه", children: [
      { href: "services.html",  label: "خدمات آیولب",     desc: "همه سرویس‌های کارجو، آزمایشگاه و تأمین‌کننده", icon: "briefcase" },
      { href: "pricing.html",   label: "تعرفه‌ها",         desc: "قیمت شفاف تک‌تک خدمات و اشتراک‌ها", icon: "chart" },
      { href: "reports.html",   label: "گزارش بازار کار",  desc: "تحلیل حقوق، عرضه و تقاضای تخصص‌ها", icon: "doc" },
      { href: "advertise.html", label: "تبلیغات و همکاری", desc: "ویژه شرکت‌ها: تبلیغ، معرفی محصول و اسپانسری", icon: "machine" }
  ]}
];

/* منوی آزمایشگاه و شرکت: بخش‌های ویژه‌ی کارجو (فرصت شغلی، رزومه، آزمون، خودارزیابی، MBTI، مسیر یادگیری، چالش) دیده نمی‌شود
   و به‌جایش «مدارک و پروانه‌ها» می‌آید؛ آکادمی می‌ماند تا دوره‌ی پرسنل را انتخاب کنند */
const ORG_HIDDEN_NAV = ["jobs.html", "dashboard.html#resume", "exams.html", "assessment.html", "mbti.html", "courses.html#paths", "challenges.html"];
function navFor(u) {
  const org = u && ["lab", "company"].includes(Auth.persona);
  if (!org) return AIO_NAV;
  return AIO_NAV.filter(it => !ORG_HIDDEN_NAV.includes(it.href)).map(it => {
    if (!it.children) return it;
    const children = it.children.filter(c => !ORG_HIDDEN_NAV.includes(c.href));
    if (it.key === "nav.growth") return Object.assign({}, it, { key: "", label: "آموزش و مدارک", children: [...children,
      { href: "employer.html#orgprofile", label: "مدارک و پروانه‌ها", desc: "پروانه‌ی تأسیس، پروانه‌ی مسئول فنی و گواهی‌های مرکز", icon: "shield" }] });
    if (it.key === "nav.content") return Object.assign({}, it, { children: children.map(c => c.href === "faq.html" ? Object.assign({}, c, { href: "faq.html?for=org" }) : c) });
    return Object.assign({}, it, { children });
  });
}

/* ---------- Header / Footer ---------- */
function renderHeader(active) {
  const u = Auth.user;
  const isOn = href => active === href.split("#")[0];

  const navHTML = navFor(u).map((item, i) => {
    if (!item.children)
      return `<a href="${item.href}" data-i18n="${item.key}" class="nav-link ${isOn(item.href) ? "active" : ""}">${item.label}</a>`;
    const on = item.children.some(c => isOn(c.href));
    return `<div class="nav-group ${on ? "active" : ""}">
      <button class="nav-link" onclick="toggleNavGroup(event,${i})" aria-expanded="false">
        <span${item.key ? ` data-i18n="${item.key}"` : ""}>${item.label}</span>
        <svg class="ng-caret" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="m6 9 6 6 6-6"/></svg>
      </button>
      <div class="nav-menu">
        ${item.children.map(c => `
          <a href="${c.href}" class="${isOn(c.href) ? "on" : ""}">
            <span class="nm-ic">${ICONS[c.icon] || ICONS.flask}</span>
            <span class="nm-txt"><b>${c.label}</b><small>${c.desc}</small></span>
          </a>`).join("")}
      </div>
    </div>`;
  }).join("");

  const unread = (typeof AIO_MESSAGES !== "undefined") ? AIO_MESSAGES.filter(m => m.unread).length : 0;
  const msgBtn = `
    <div class="msg-wrap">
      <button class="icon-btn" title="پیام‌ها" onclick="toggleMsgs(event)">
        ${ICONS.comment}
        ${unread ? `<span class="badge-count">${unread.toLocaleString("fa-IR")}</span>` : ""}
      </button>
      <div class="msg-menu" id="msg-menu">
        <div class="msg-head">پیام‌ها <a href="${personaHome(u).inbox}">مشاهده همه</a></div>
        ${(typeof AIO_MESSAGES !== "undefined" ? AIO_MESSAGES : []).map(m => `
          <div class="msg-item ${m.unread ? "unread" : ""}">
            <b>${m.from}</b>
            <p>${m.text}</p>
            <span>${m.time}</span>
          </div>`).join("")}
      </div>
    </div>`;

  const langBtn = (typeof I18N !== "undefined") ? I18N.switcherHTML() : "";

  const ph = personaHome(u), dash = ph.href;

  let actions;
  if (u) {
    actions = `
      ${langBtn}${msgBtn}
      <div class="user-chip">
        <button onclick="this.nextElementSibling.classList.toggle('open')">
          <span class="avatar">${u.name.charAt(0)}</span>${u.name}
        </button>
        <div class="user-menu">
          <a href="${dash}">${ph.label}</a>
          <a href="${ph.inbox}">${ph.inboxLabel}</a>
          <button class="danger" onclick="Auth.logout()">خروج از حساب</button>
        </div>
      </div>`;
  } else {
    actions = `
      <a href="login.html" class="btn btn-ghost hdr-login" data-i18n="act.login">ورود / ثبت‌نام</a>
      <a href="login.html?role=employer" class="btn btn-primary hdr-emp" data-i18n="act.employer">ثبت آگهی استخدام</a>
      ${langBtn}${msgBtn}`;
  }

  /* نوار باریک بالا — فاز یک: فقط نام آیولب */
  const verticals = `
    <div class="vertical-bar">
      <div class="container">
        <a class="vb-item active" href="index.html" style="--vc:var(--teal-600)">آیولب</a>
        <span class="vb-label">پلتفرم تخصصی آزمایشگاه تشخیص پزشکی</span>
      </div>
    </div>`;

  /* ورود و ثبت‌نام: تا نوع کاربر مشخص نشده، منوی اصلی و دکمه‌های تکراری نمایش داده نمی‌شود */
  if (!u && (active === "login.html" || active === "register.html")) {
    document.getElementById("site-header").innerHTML = `
      ${verticals}
      <div class="container header-inner">
        <a href="index.html" class="logo">${LOGO_SVG}<span>آیو<b>لب</b></span></a>
        <div class="header-actions">${langBtn}<a href="index.html" class="btn btn-ghost">صفحه اصلی</a></div>
      </div>`;
    return;
  }

  /* همان دکمه‌های ورود، داخل منوی موبایل هم تکرار می‌شوند تا در عرض کم چیزی از دست نرود */
  const mobileCta = u ? `
    <div class="nav-cta">
      <a href="${dash}" class="btn btn-primary btn-block">
        ${ph.label}</a>
    </div>` : `
    <div class="nav-cta">
      <a href="login.html" class="btn btn-outline btn-block">ورود / ثبت‌نام</a>
      <a href="register.html?role=lab" class="btn btn-primary btn-block">ثبت آزمایشگاه</a>
      <a href="register.html?role=company" class="btn btn-outline btn-block">ثبت شرکت</a>
      <a href="register.html?role=teacher" class="btn btn-outline btn-block">ثبت مدرس / آموزشگاه</a>
    </div>`;

  document.getElementById("site-header").innerHTML = `
    ${verticals}
    <div class="container header-inner">
      <a href="index.html" class="logo">${LOGO_SVG}<span>آیو<b>لب</b></span></a>
      <nav class="main-nav" id="main-nav">${navHTML}${mobileCta}</nav>
      <div class="header-actions">${actions}
        <button class="menu-toggle" aria-label="منو" onclick="document.getElementById('main-nav').classList.toggle('open')">${ICONS.menu}</button>
      </div>
    </div>`;
}

function toggleNavGroup(e, i) {
  e.preventDefault(); e.stopPropagation();
  const g = e.currentTarget.parentElement;
  const open = g.classList.contains("open");
  document.querySelectorAll(".nav-group.open").forEach(x => x.classList.remove("open"));
  if (!open) g.classList.add("open");
  e.currentTarget.setAttribute("aria-expanded", String(!open));
}

function toggleMsgs(e) {
  e.stopPropagation();
  const u = Auth.user;
  const menu = document.getElementById("msg-menu");
  if (!u) { location.href = "login.html"; return; }
  menu.classList.toggle("open");
}

function renderFooter() {
  document.getElementById("site-footer").innerHTML = `
    <div class="container">
      <div class="footer-grid">
        <div>
          <a href="index.html" class="logo">${LOGO_SVG}<span>آیو<b>لب</b></span></a>
          <p>آیولب، پلتفرم تخصصی آزمایشگاه تشخیص پزشکی؛ استخدام، نمایشگاه تجهیزات و آموزش در یک جا.</p>
        </div>
        ${AIO_FOOTER.map(col => `
        <div>
          <h4>${col.title}</h4>
          <ul>
            ${col.links.map(([href, label]) => `<li><a href="${href}">${label}</a></li>`).join("\n            ")}
          </ul>
        </div>`).join("")}
      </div>
      <div class="footer-bottom">
        <span>© ۱۴۰۵ آیولب — aiolab.ir | تمامی حقوق محفوظ است.</span>
        <span>نسخه پروتوتایپ (دمو)</span>
      </div>
    </div>`;
}

/* ---------- Helpers ---------- */
const lab = id => AIO_LABS.find(l => l.id === id);
const dept = id => AIO_DEPARTMENTS.find(d => d.id === id);
const qs = key => new URLSearchParams(location.search).get(key);

function toast(msg) {
  let t = document.querySelector(".toast");
  if (!t) { t = document.createElement("div"); t.className = "toast"; document.body.appendChild(t); }
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(t._h);
  t._h = setTimeout(() => t.classList.remove("show"), 2600);
}

function timeAgo(days) {
  if (days === 0) return "امروز";
  if (days === 1) return "دیروز";
  return `${days.toLocaleString("fa-IR")} روز پیش`;
}

const fa = n => Number(n).toLocaleString("fa-IR");
/* تاریخ شمسی امروز (یا چند روز بعد/قبل) به شکل ۱۴۰۵/۰۹/۲۶ */
const faDate = (days = 0) => new Date(Date.now() + days * 864e5).toLocaleDateString("fa-IR-u-ca-persian", { year: "numeric", month: "2-digit", day: "2-digit" });

/* ستاره‌های امتیاز */
function starsHTML(rating, size) {
  const full = Math.floor(rating), half = rating - full >= 0.5;
  let s = "";
  for (let i = 1; i <= 5; i++) s += `<span class="st ${i <= full ? "on" : (i === full + 1 && half ? "half" : "")}">★</span>`;
  return `<span class="stars ${size || ""}">${s}</span>`;
}

/* امتیاز کل مرکز = میانگین وزنی شاخص‌ها + وزن تعداد نظر */
function labScore(l) {
  const b = l.ratingBreakdown;
  const avg = (b.salary + b.environment + b.learning + b.management + b.worklife) / 5;
  const confidence = Math.min(1, l.ratingCount / 100);      // اعتبار آماری
  const completeness = (l.verified ? .05 : 0) + (l.avgSalary ? .03 : 0);
  return +(avg * (0.85 + 0.15 * confidence) + completeness * 5).toFixed(2);
}

function sectorName(id) { const s = AIO_SECTORS.find(x => x.id === id); return s ? s.name : "—"; }
function orgKindName(id) { const s = AIO_ORG_KINDS.find(x => x.id === id); return s ? s.name : "—"; }

function jobCardHTML(j) {
  const l = lab(j.labId), d = dept(j.dept);
  const badge = j.urgent ? '<span class="badge-urgent">فوری</span>' : (j.featured ? '<span class="badge-featured">ویژه</span>' : "");
  return `
    <a class="job-card" href="job.html?id=${j.id}">
      ${badge}
      <div class="top">
        <div class="job-logo" style="background:${l.color}">${l.name.replace("آزمایشگاه ", "").charAt(0)}</div>
        <div>
          <h3>${j.title}</h3>
          <div class="org">${l.name} · ${j.city}</div>
        </div>
      </div>
      <div class="job-meta">
        <span class="chip" style="background:${d.bg};color:${d.color}">${d.name}</span>
        <span class="chip">${j.type}</span>
        <span class="chip">شیفت ${j.shift}</span>
        ${j.remote ? '<span class="chip remote">دورکاری</span>' : ""}
      </div>
      <div class="foot">
        <span class="salary">${j.salary}</span>
        <span class="time">${timeAgo(j.days)}</span>
        ${Auth.persona === "seeker" || !Auth.user ? `<button type="button" class="jc-save ${MySaved.has(j.id) ? "on" : ""}" onclick="saveJob(event,${+j.id})" aria-label="ذخیره آگهی" title="ذخیره آگهی">${ICONS.bookmark}</button>` : ""}
      </div>
    </a>`;
}

/* ذخیره / برداشتن آگهی استخدام */
function saveJob(ev, id) {
  if (ev) { ev.preventDefault(); ev.stopPropagation(); }
  if (!requireLogin()) return;
  const on = MySaved.toggle(id);
  document.querySelectorAll(".jc-save").forEach(b => { if ((b.getAttribute("onclick") || "").includes("," + id + ")")) b.classList.toggle("on", on); });
  toast(on ? "آگهی ذخیره شد؛ در داشبورد، بخش «آگهی‌های استخدام ذخیره‌شده»" : "آگهی از ذخیره‌شده‌ها برداشته شد");
  if (typeof renderSaved === "function") renderSaved();
  return on;
}

function labCardHTML(l) {
  const count = AIO_JOBS.filter(j => j.labId === l.id).length;
  return `
    <a class="lab-card" href="lab.html?id=${l.id}">
      <div class="job-logo" style="background:${l.color}">${l.name.replace("آزمایشگاه ", "").replace("شرکت ", "").charAt(0)}</div>
      <h3>${l.name} ${l.verified ? "✓" : ""}</h3>
      <p>${l.type} · ${l.city}</p>
      <div class="lc-rate">${starsHTML(l.rating)}<b>${fa(l.rating)}</b><span>(${fa(l.ratingCount)} نظر)</span></div>
      <span class="open-jobs">${fa(count)} فرصت شغلی فعال</span>
    </a>`;
}

/* ---------- جستجو/فیلتر مشترک ---------- */
/* f = {q, provinceId, city, dept, types[], shifts[], degrees[], genders[], experiences[],
        benefits[], salaryBands[], sectors[], orgKinds[], remote, urgent, featured, postAge, hasExam} */
function filterJobs(f) {
  return AIO_JOBS.filter(j => {
    const l = lab(j.labId);
    if (f.q) {
      const hay = (j.title + " " + l.name + " " + j.skills.join(" ") + " " + j.desc + " " + j.fieldOfStudy);
      if (!hay.includes(f.q)) return false;
    }
    if (f.provinceId && j.provinceId !== f.provinceId) return false;
    if (f.city && j.city !== f.city) return false;
    if (f.dept && j.dept !== f.dept) return false;
    if (f.types && f.types.length && !f.types.includes(j.type)) return false;
    if (f.shifts && f.shifts.length && !f.shifts.includes(j.shift)) return false;
    if (f.degrees && f.degrees.length && !f.degrees.includes(j.degree)) return false;
    if (f.fields && f.fields.length && !f.fields.includes(j.fieldOfStudy)) return false;
    if (f.genders && f.genders.length && !f.genders.includes(j.gender) && j.gender !== "فرقی نمی‌کند") return false;
    if (f.experiences && f.experiences.length && !f.experiences.includes(j.experience)) return false;
    if (f.militaries && f.militaries.length && !f.militaries.includes(j.military) && j.military !== "مهم نیست") return false;
    if (f.benefits && f.benefits.length && !f.benefits.every(b => j.benefits.includes(b))) return false;
    if (f.sectors && f.sectors.length && !f.sectors.includes(l.sector)) return false;
    if (f.orgKinds && f.orgKinds.length && !f.orgKinds.includes(l.orgKind)) return false;
    if (f.sizes && f.sizes.length && !f.sizes.includes(l.size)) return false;
    if (f.salaryBands && f.salaryBands.length) {
      const ok = f.salaryBands.some(id => {
        const b = AIO_SALARY_BANDS.find(x => x.id === id);
        return b && j.salaryMax >= b.min && j.salaryMin <= b.max;
      });
      if (!ok) return false;
    }
    if (f.remote && !j.remote) return false;
    if (f.urgent && !j.urgent) return false;
    if (f.featured && !j.featured) return false;
    if (f.verifiedOnly && !l.verified) return false;
    if (f.postAge) { const d = AIO_POST_AGES.find(x => x.id === f.postAge); if (d && j.days > d.days) return false; }
    return true;
  });
}

function sortJobs(list, sort) {
  const a = [...list];
  if (sort === "new")      a.sort((x, y) => x.days - y.days);
  if (sort === "urgent")   a.sort((x, y) => y.urgent - x.urgent || x.days - y.days);
  if (sort === "featured") a.sort((x, y) => y.featured - x.featured || x.days - y.days);
  if (sort === "salary")   a.sort((x, y) => y.salaryMax - x.salaryMax);
  if (sort === "rating")   a.sort((x, y) => lab(y.labId).rating - lab(x.labId).rating);
  return a;
}

/* پر کردن انتخابگر استان/شهر به‌صورت وابسته
   opts.mode = "filter" (پیش‌فرض، «همه استان‌ها») یا "form" (اجباری، «انتخاب کنید»)
   opts.remote = افزودن گزینه دورکاری (پیش‌فرض فقط در حالت filter) */
function bindProvinceCity(provSelId, citySelId, onChange, opts) {
  const ps = document.getElementById(provSelId), cs = document.getElementById(citySelId);
  if (!ps || !cs) return;
  opts = opts || {};
  const form = opts.mode === "form";
  const remote = opts.remote !== undefined ? opts.remote : !form;
  const provPh = form ? "استان را انتخاب کنید" : "همه استان‌ها";
  const cityPh = form ? "ابتدا استان را انتخاب کنید" : "همه شهرها";

  ps.innerHTML = `<option value="">${provPh}</option>` +
    AIO_PROVINCES.map(p => `<option value="${p.id}">${p.name}</option>`).join("");

  function fillCities() {
    const p = provinceById(ps.value);
    // در فرم، تا وقتی استان انتخاب نشده فهرست شهر خالی می‌ماند تا کاربر گمراه نشود
    const cities = p ? p.cities : (form ? [] : AIO_ALL_CITIES);
    cs.innerHTML = `<option value="">${p || !form ? (form ? "شهر را انتخاب کنید" : "همه شهرها") : cityPh}</option>` +
      cities.map(c => `<option value="${c}">${c}</option>`).join("") +
      (remote ? `<option value="${AIO_REMOTE}">${AIO_REMOTE}</option>` : "");
    /* در فرم‌ها: اگر شهر در فهرست نیست، «سایر» را بزند و نامش را بنویسد */
    if (form && p) cs.insertAdjacentHTML("beforeend", `<option value="__other">سایر (نام شهر را بنویسید)…</option>`);
    cs.disabled = form && !p;
  }
  if (form) cs.addEventListener("change", () => {
    if (cs.value !== "__other") return;
    const v = (prompt("نام شهر یا منطقه را بنویسید:") || "").trim().replace(/[<>"]/g, "");
    if (!v) { cs.value = ""; return; }
    const o = document.createElement("option"); o.value = o.textContent = v;
    cs.insertBefore(o, cs.querySelector('option[value="__other"]')); cs.value = v;
    cs.dispatchEvent(new Event("input", { bubbles: true }));
  });
  fillCities();
  // onchange (نه addEventListener) تا فراخوانی دوباره‌ی این تابع شنونده تکراری نسازد
  ps.onchange = () => { fillCities(); onChange && onChange(); };
  return { fillCities };
}

/* هر صفحه‌ی نیازمند ورود، آدرس فعلی را ذخیره می‌کند تا بعد از ورود کاربر به همان‌جا برگردد */
function requireLogin(role) {
  const u = Auth.user;
  if (!u) {
    Store.set("after_login", currentPath() + location.search + location.hash);
    location.href = "login.html" + (role ? "?role=" + role : "");
    return null;
  }
  return u;
}

/* ==========================================
   خدمات و مدل درآمدی — توابع مشترک
   داده در assets/js/data.js (AIO_SERVICES / AIO_SERVICE_GROUPS)
   ========================================== */

/* قیمت تومان → متن فارسی. 0 = رایگان، null = توافقی */
function priceText(s) {
  if (s.price === 0)    return s.freeLabel || "رایگان";
  if (s.price === null) return s.priceLabel || "استعلام قیمت";
  return fa(s.price) + " تومان";
}

/* عدد بزرگ به شکل خواناتر: ۱٬۰۰۰٬۰۰۰ → ۱ میلیون */
function priceShort(s) {
  if (s.price === 0)    return s.freeLabel || "رایگان";
  if (s.price === null) return s.priceLabel || "استعلام قیمت";
  if (s.price >= 1000000) {
    const m = s.price / 1000000;
    return (Number.isInteger(m) ? fa(m) : fa(+m.toFixed(1))) + " میلیون تومان";
  }
  return fa(s.price) + " تومان";
}

const service      = code => AIO_SERVICES.find(s => s.code === code);
const servicesOf   = groupId => AIO_SERVICES.filter(s => s.group === groupId);
const servicesFor  = payerId => AIO_SERVICES.filter(s => s.payer === payerId);
const groupsFor    = payerId => AIO_SERVICE_GROUPS.filter(g => g.payer === payerId);
const serviceGroup = id => AIO_SERVICE_GROUPS.find(g => g.id === id);
const payerMeta    = id => AIO_PAYERS.find(p => p.id === id);
const payModelName = id => { const m = AIO_PAY_MODELS.find(x => x.id === id); return m ? m.name : "—"; };

/* کارت سرویس — استفاده مشترک در صفحه تعرفه، خدمات، پنل‌ها */
function serviceCardHTML(s, opts) {
  opts = opts || {};
  const g = serviceGroup(s.group) || {};
  const free = s.price === 0, ordered = MyOrders.has(s.code, s.title);
  return `
    <div class="svc-card ${s.highlight ? "featured" : ""} ${free ? "is-free" : ""}" id="svc-${s.code}">
      ${s.highlight ? '<span class="svc-badge">پیشنهاد آیولب</span>' : ""}
      <div class="svc-head">
        <span class="svc-ic" style="background:${g.bg};color:${g.color}">${ICONS[g.icon] || ICONS.flask}</span>
        <div class="svc-ttl">
          <h3>${s.title}</h3>
          <span class="svc-stream">${s.stream}</span>
        </div>
        ${opts.showCode !== false ? `<span class="svc-code">${s.code}</span>` : ""}
      </div>
      <p class="svc-desc">${s.desc}</p>
      <ul class="svc-feats">${(s.features || []).map(f => `<li>${f}</li>`).join("")}</ul>
      <div class="svc-price ${free ? "free" : ""}">
        <b>${priceShort(s)}</b>
        ${s.price ? `<span class="svc-unit">${s.unit}</span>` : ""}
      </div>
      <div class="svc-meta">
        <span class="chip sm">${payModelName(s.model)}</span>
        <span class="chip sm">${s.priceModel}</span>
        ${s.limited ? '<span class="chip sm warn">ظرفیت محدود</span>' : ""}
      </div>
      ${s.note ? `<p class="svc-note">${s.note}</p>` : ""}
      ${s.how ? `<details class="svc-how"><summary>بعد از سفارش چه می‌شود؟</summary><ol>${s.how.map(x => `<li>${x}</li>`).join("")}</ol></details>` : ""}
      ${ordered ? `<a class="btn btn-ghost btn-block" href="${Auth.user.role === "employer" ? "employer.html" : "dashboard.html"}#orders" onclick="if(typeof showSec==='function'){showSec('orders');return false}">ثبت شده؛ مشاهده در سفارش‌ها</a>` : `
      <button class="btn ${s.highlight ? "btn-primary" : "btn-outline"} btn-block"
              onclick="orderService('${s.code}')">${s.cta || opts.cta || (free ? "فعال‌سازی" : "سفارش این خدمت")}</button>`}
    </div>`;
}

/* ردیف فشرده — برای جدول‌ها و پنل‌ها */
function serviceRowHTML(s) {
  return `
    <tr>
      <td><span class="svc-code sm">${s.code}</span></td>
      <td><b>${s.title}</b><br><small class="muted">${s.desc}</small></td>
      <td>${payModelName(s.model)}</td>
      <td>${s.priceModel}</td>
      <td class="ta-c"><b class="${s.price === 0 ? "free-txt" : ""}">${priceShort(s)}</b></td>
      <td><button class="btn btn-sm btn-outline" onclick="orderService('${s.code}')">سفارش</button></td>
    </tr>`;
}

/* سفارش خدمت — دمو: در localStorage ثبت و توست نمایش داده می‌شود */
const MyOrders = {
  all: () => Store.get("orders", []),
  has: (code, title) => !!Auth.user && MyOrders.all().some(o => o.code === code && o.title === title && o.status === "pending"),
  /* هر خدمتِ در انتظار پرداخت فقط یک بار در فهرست می‌آید */
  add: o => (o.status === "pending" && MyOrders.has(o.code, o.title)) ? false : Store.push("orders", o),
  remove(i) { const a = MyOrders.all(); a.splice(i, 1); Store.set("orders", a); }
};

function orderService(code) {
  const s = service(code);
  if (!s) return;
  if (!Auth.user) {
    toast("برای سفارش این خدمت ابتدا وارد شوید");
    const role = s.payer === "lab" ? "?role=employer" : (s.payer === "supplier" ? "?role=supplier" : "");
    setTimeout(() => location.href = "login.html" + role, 1200);
    return;
  }
  /* ابزاری که داخل سایت است (مثل رزومه‌ساز رایگان) سفارش نیست؛ مستقیم باز می‌شود */
  if (s.open) { location.href = s.open; if (typeof openHash === "function") openHash(s.open.split("#")[1]); return; }
  if (!MyOrders.add({ code: s.code, title: s.title, price: s.price, unit: s.unit, date: "امروز", status: "pending" })) {
    toast(`«${s.title}» قبلاً ثبت شده و در «سفارش‌های من» است`); return;
  }
  toast(s.price === 0
    ? `«${s.title}» فعال شد ✓`
    : `«${s.title}» به سفارش‌های شما افزوده شد ✓ (پرداخت در نسخه متصل به درگاه)`);
  // اگر صفحه فهرست سفارش‌ها را نشان می‌دهد، بلافاصله تازه شود
  if (typeof renderEmployerOrders === "function") renderEmployerOrders();
  if (typeof renderSeekerOrders   === "function") renderSeekerOrders();
  document.querySelectorAll("[data-svc-menu]").forEach(h => h._draw && h._draw());
}

/* منوی مرحله‌ای خدمات: اول دسته‌ها، با انتخاب هر دسته جزئیات همان دسته */
function serviceMenu(host, groups, open) {
  let cur = open || null;
  host.dataset.svcMenu = "1";
  host._open = id => { cur = id; host._draw(); };
  host._draw = () => {
    const g = cur && groups.find(x => x.id === cur);
    host.innerHTML = g ? `
      <div class="sm-crumb"><button type="button" class="btn btn-sm btn-outline" data-sm="">بازگشت به همه‌ی دسته‌ها</button></div>
      <div class="svc-group" id="g-${g.id}">
        <div class="svc-group-head"><span class="gh-ic" style="background:${g.bg};color:${g.color}">${ICONS[g.icon] || ICONS.flask}</span>
          <div><h2>${g.name}</h2><p>${g.desc}</p></div></div>
        <div class="svc-grid">${servicesOf(g.id).map(s => serviceCardHTML(s)).join("")}</div>
      </div>` : `
      <div class="sm-grid">${groups.filter(x => servicesOf(x.id).length).map(x => {
        const l = servicesOf(x.id), priced = l.filter(s => s.price), free = l.some(s => s.price === 0);
        return `<button type="button" class="sm-card" data-sm="${x.id}">
          <span class="gh-ic" style="background:${x.bg};color:${x.color}">${ICONS[x.icon] || ICONS.flask}</span>
          <span class="sm-txt"><b>${x.name}</b><small>${x.desc}</small>
          <em>${fa(l.length)} خدمت${free ? " · نسخه‌ی رایگان دارد" : priced.length ? " · از " + priceShort({ price: Math.min(...priced.map(s => s.price)) }) : ""}</em></span></button>`;
      }).join("")}</div>`;
    host.querySelectorAll("[data-sm]").forEach(b => b.onclick = () => { cur = b.dataset.sm || null; host._draw(); host.scrollIntoView({ block: "start" }); });
  };
  host._draw();
}


/* ==========================================
   آکادمی آیولب — توابع مشترک دوره‌ها و مسیرهای یادگیری
   داده در assets/js/data.js (AIO_COURSES / AIO_LEARNING_PATHS / …)
   ========================================== */
const course      = id  => AIO_COURSES.find(c => c.id === Number(id));
const learningPath= id  => AIO_LEARNING_PATHS.find(p => p.id === id);
const courseCat   = id  => AIO_COURSE_CATS.find(c => c.id === id) || {};
const provider    = id  => AIO_PROVIDERS.find(p => p.id === id) || {};
const instructor  = id  => AIO_INSTRUCTORS.find(i => i.id === id) || {};
const courseFormat= id  => AIO_COURSE_FORMATS.find(f => f.id === id) || {};
const coursesOfPath = p => p.courseIds.map(course).filter(Boolean);
const pathsOfCourse = id => AIO_LEARNING_PATHS.filter(p => p.courseIds.includes(Number(id)));

const courseLessons = c => c.syllabus.flatMap((m, mi) => m.lessons.map((l, li) => ({ ...l, key: mi + ":" + li, module: m.title, mi, li })));
const courseCount   = (c, type) => courseLessons(c).filter(l => l.type === type).length;

function coursePrice(c) {
  if (!c.price) return "رایگان";
  return fa(c.price) + " تومان";
}
function ratingHTML(rating, count, size) {
  return `<span class="crs-rating">${starsHTML(rating, size || "sm")}<b>${fa(rating)}</b>${count != null ? `<small>(${fa(count)})</small>` : ""}</span>`;
}
function providerBadgeHTML(pv) {
  return `<span class="crs-prov"><i style="background:${pv.color}">${(pv.name || "").replace("آزمایشگاه ", "").replace("دانشگاه ", "").charAt(0)}</i>${pv.name}</span>`;
}
function courseTypeName(c) { return c.type === "guided" ? "پروژه راهنما" : "دوره"; }

/* ثبت‌نام و پیشرفت — دمو در localStorage */
const MyCourses = {
  all: () => Store.get("courses", []),
  get: id => MyCourses.all().find(e => e.id === Number(id)),
  isEnrolled: id => !!MyCourses.get(id),
  enroll(id) {
    if (MyCourses.isEnrolled(id)) return MyCourses.get(id);
    const e = { id: Number(id), date: "امروز", done: [], last: null };
    Store.push("courses", e); return e;
  },
  update(id, patch) {
    const a = MyCourses.all(); const i = a.findIndex(e => e.id === Number(id));
    if (i < 0) return; a[i] = { ...a[i], ...patch }; Store.set("courses", a);
  },
  markDone(id, key, done) {
    const e = MyCourses.get(id); if (!e) return;
    const set = new Set(e.done); done === false ? set.delete(key) : set.add(key);
    MyCourses.update(id, { done: [...set], last: key });
  },
  remove(id) { Store.set("courses", MyCourses.all().filter(e => e.id !== Number(id))); }
};
const MyWishlist = {
  all: () => Store.get("wishlist", []),
  has: id => MyWishlist.all().includes(Number(id)),
  toggle(id) {
    const a = MyWishlist.all(); const i = a.indexOf(Number(id));
    i < 0 ? a.push(Number(id)) : a.splice(i, 1); Store.set("wishlist", a); return i < 0;
  }
};

function wishCourse(ev, id) {
  ev.preventDefault(); ev.stopPropagation();
  if (!requireLogin()) return;
  const on = MyWishlist.toggle(id);
  document.querySelectorAll(`[data-wish="${id}"]`).forEach(b => b.classList.toggle("on", on));
  toast(on ? "دوره به علاقه‌مندی‌ها اضافه شد؛ در داشبورد، بخش «دوره‌های من»" : "دوره از علاقه‌مندی‌ها حذف شد");
  if (typeof renderMyCourses === "function") renderMyCourses();
}

function courseProgress(c) {
  const e = MyCourses.get(c.id);
  const total = courseLessons(c).length;
  const done = e ? e.done.filter(k => courseLessons(c).some(l => l.key === k)).length : 0;
  return { enrolled: !!e, done, total, pct: total ? Math.round(done / total * 100) : 0, last: e ? e.last : null };
}

function pathProgress(p) {
  const list = coursesOfPath(p);
  const pcts = list.map(c => courseProgress(c).pct);
  return { pct: Math.round(pcts.reduce((a, b) => a + b, 0) / Math.max(1, list.length)), started: list.some(c => MyCourses.isEnrolled(c.id)) };
}

/* ثبت‌نام در دوره؛ اگر کاربر وارد نشده باشد به ورود هدایت می‌شود */
function enrollCourse(id, goLearn) {
  const c = course(id); if (!c) return;
  if (!Auth.user) {
    toast("برای ثبت‌نام در دوره ابتدا وارد شوید");
    Store.set("after_login", "course.html?id=" + c.id);
    setTimeout(() => location.href = "login.html", 1100); return;
  }
  const was = MyCourses.isEnrolled(c.id);
  MyCourses.enroll(c.id);
  if (!was) {
    if (c.price) MyOrders.add({ code: "C" + c.id, title: "دوره: " + c.title, price: c.price, unit: "هر دوره", date: "امروز", status: "pending" });
    toast(c.price ? `در «${c.title}» ثبت‌نام شدید ✓ (پرداخت در نسخه متصل به درگاه)` : `در «${c.title}» ثبت‌نام شدید ✓`);
  }
  if (goLearn !== false) setTimeout(() => location.href = "learn.html?id=" + c.id, was ? 0 : 900);
  if (typeof renderMyCourses === "function") renderMyCourses();
}

/* کارت دوره — الگوی کارت Coursera: ارائه‌دهنده، عنوان، مهارت‌ها، امتیاز، سطح · نوع · مدت */
function courseCardHTML(c, opts) {
  opts = opts || {};
  const cat = courseCat(c.cat), pv = provider(c.providerId), pr = courseProgress(c);
  const tag = c.bestseller ? '<span class="crs-tag hot">پرفروش</span>'
            : c.isNew ? '<span class="crs-tag new">جدید</span>'
            : c.featured ? '<span class="crs-tag">پیشنهاد آیولب</span>' : "";
  return `
    <a class="course-card ${c.type === "guided" ? "guided" : ""}" href="${opts.href || "course.html?id=" + c.id}">
      <div class="cc-thumb" style="background:linear-gradient(135deg,${cat.bg},#fff 70%);color:${cat.color}">
        ${ICONS[cat.icon] || ICONS.grad}
        ${tag}
        ${!c.price ? '<span class="crs-free">رایگان</span>' : ""}
        ${typeof c.id === "number" && (!Auth.user || Auth.persona === "seeker") ? `<button type="button" class="cc-wish ${MyWishlist.has(c.id) ? "on" : ""}" data-wish="${c.id}" onclick="wishCourse(event,${c.id})" aria-label="افزودن به علاقه‌مندی‌ها" title="افزودن به علاقه‌مندی‌ها">${ICONS.heart}</button>` : ""}
      </div>
      <div class="cc-body">
        ${providerBadgeHTML(pv)}
        <h3>${c.title}</h3>
        ${opts.compact ? "" : `<p class="cc-skills"><b>مهارت‌ها:</b> ${c.skills.slice(0, 4).join("، ")}</p>`}
        <div class="cc-rating">${ratingHTML(c.rating, c.ratingCount)}<span>${fa(c.students)} فراگیر</span></div>
        <div class="cc-meta">${c.level} · ${courseTypeName(c)} · ${fa(c.hours)} ساعت · ${courseFormat(c.format).short}</div>
        ${pr.enrolled ? `<div class="cc-progress"><i style="width:${pr.pct}%"></i></div><small class="cc-pct">${fa(pr.pct)}٪ تکمیل شده</small>`
                      : `<div class="cc-price ${!c.price ? "free" : ""}">${coursePrice(c)}${c.oldPrice ? `<s>${fa(c.oldPrice)}</s>` : ""}</div>`}
      </div>
    </a>`;
}

/* کارت مسیر یادگیری (Specialization / گواهی حرفه‌ای) */
function pathCardHTML(p) {
  const list = coursesOfPath(p), hours = list.reduce((s, c) => s + c.hours, 0), pr = pathProgress(p);
  const kind = p.kind === "professional" ? "گواهی حرفه‌ای" : "مسیر تخصصی";
  return `
    <a class="path-card" href="path.html?id=${p.id}" style="--pc:${p.color};--pbg:${p.bg}">
      <div class="pc-head">
        <span class="pc-ic">${ICONS[p.icon] || ICONS.path}</span>
        <span class="pc-kind">${kind}</span>
      </div>
      <h3>${p.title}</h3>
      <p>${p.desc}</p>
      <div class="pc-courses">${list.map((c, i) => `<span><b>${fa(i + 1)}</b>${c.title}</span>`).join("")}</div>
      <div class="pc-meta">
        <span>${fa(list.length)} دوره</span><span>${fa(hours)} ساعت</span><span>${p.level}</span>
        ${ratingHTML(p.rating, null)}
      </div>
      ${pr.started ? `<div class="cc-progress"><i style="width:${pr.pct}%"></i></div><small class="cc-pct">${fa(pr.pct)}٪ مسیر طی شده</small>` : `<span class="pc-role">${p.role}</span>`}
    </a>`;
}

/* فیلتر مشترک کاتالوگ — f = {q, cat, level[], format[], duration[], price, lang[], cert, rating, provider[], type[]} */
function filterCourses(f) {
  f = f || {};
  return AIO_COURSES.filter(c => {
    if (f.q) {
      const hay = [c.title, c.subtitle, c.skills.join(" "), courseCat(c.cat).name, provider(c.providerId).name,
                   c.instructorIds.map(i => instructor(i).name).join(" ")].join(" ");
      if (!hay.includes(f.q)) return false;
    }
    if (f.cat && c.cat !== f.cat) return false;
    if (f.type && f.type.length && !f.type.includes(c.type)) return false;
    if (f.level && f.level.length && !f.level.includes(c.level)) return false;
    if (f.format && f.format.length && !f.format.includes(c.format)) return false;
    if (f.lang && f.lang.length && !f.lang.includes(c.lang)) return false;
    if (f.provider && f.provider.length && !f.provider.includes(c.providerId)) return false;
    if (f.duration && f.duration.length && !f.duration.some(id => { const d = AIO_COURSE_DURATIONS.find(x => x.id === id); return d && c.hours >= d.min && c.hours < d.max; })) return false;
    if (f.price === "free" && c.price) return false;
    if (f.price === "paid" && !c.price) return false;
    if (f.cert && !c.cert) return false;
    if (f.rating && c.rating < f.rating) return false;
    if (f.skill && !c.skills.some(s => s.includes(f.skill)) && !c.title.includes(f.skill)) return false;
    return true;
  });
}
function sortCourses(list, sort) {
  const a = [...list];
  if (sort === "popular") a.sort((x, y) => y.students - x.students);
  if (sort === "rating")  a.sort((x, y) => y.rating - x.rating || y.ratingCount - x.ratingCount);
  if (sort === "new")     a.sort((x, y) => y.updated.localeCompare(x.updated, "fa") || y.id - x.id);
  if (sort === "cheap")   a.sort((x, y) => x.price - y.price);
  if (sort === "short")   a.sort((x, y) => x.hours - y.hours);
  return a;
}


/* ---------- دوره‌های ساخته‌شده توسط کاربر (سازنده دوره) — دمو در localStorage ----------
   هر آیتم همان ساختار AIO_COURSES را دارد + id رشته‌ای «d…»، status (draft|pending|published)، ownerName، providerName */
const MyCreated = {
  all: () => Store.get("created_courses", []),
  get: id => MyCreated.all().find(c => c.id === id),
  save(c) {
    const a = MyCreated.all(); const i = a.findIndex(x => x.id === c.id);
    c.updatedAt = new Date().toISOString();
    i < 0 ? a.unshift(c) : (a[i] = c); Store.set("created_courses", a); return c;
  },
  remove(id) { Store.set("created_courses", MyCreated.all().filter(c => c.id !== id)); }
};
/* پیش‌نویس را به شکل قابل نمایش برای courseCardHTML / course.html درمی‌آورد
   (ارائه‌دهنده و مدرسان سفارشی به‌صورت موقت به فهرست‌های سراسری اضافه می‌شوند) */
function draftAsCourse(d) {
  if (!d) return null;
  if (d.providerId === "mine" && !AIO_PROVIDERS.some(p => p.id === "mine"))
    AIO_PROVIDERS.push({ id: "mine", name: d.providerName || "مرکز من", kind: "مرکز عضو", color: "#0d9488", labId: null, about: "ارائه‌دهنده‌ی این دوره؛ عضو آیولب." });
  else if (d.providerId === "mine") AIO_PROVIDERS.find(p => p.id === "mine").name = d.providerName || "مرکز من";
  (d.newInstructors || []).forEach((n, i) => {
    const id = "n" + i, ex = AIO_INSTRUCTORS.find(x => x.id === id);
    const obj = { id, name: n.name || "مدرس", title: n.title || "", org: d.providerName || "", color: "#0f766e", students: 0, rating: 5, courses: 1, bio: n.bio || "" };
    ex ? Object.assign(ex, obj) : AIO_INSTRUCTORS.push(obj);
  });
  const lessons = (d.syllabus || []).flatMap(m => m.lessons || []);
  const mins = lessons.reduce((s, l) => s + (Number(l.min) || 0), 0);
  return Object.assign({
    type: "course", level: "مقدماتی", format: "self", lang: "فارسی", cat: "soft", providerId: "aiolab",
    instructorIds: [], price: 0, weeks: 1, cert: true, certType: "گواهی مهارت آیولب", rating: 5, ratingCount: 0, students: 0,
    updated: "۱۴۰۵/۰۶", skills: [], outcomes: [], prereq: [], audience: [], syllabus: [], faq: [], reviews: []
  }, d, {
    hours: d.hours || +(mins / 60).toFixed(1),
    instructorIds: [...(d.instructorIds || []), ...(d.newInstructors || []).map((_, i) => "n" + i)],
    syllabus: (d.syllabus || []).map(m => ({ ...m, hours: m.hours || +((m.lessons || []).reduce((s, l) => s + (Number(l.min) || 0), 0) / 60).toFixed(1) }))
  });
}

/* نمایش / پنهان‌کردن رمز عبور (آیکن چشم) */
function addPassEye(inp) {
  if (inp.closest(".pass-wrap")) return;
  const w = document.createElement("div"); w.className = "pass-wrap";
  inp.replaceWith(w); w.appendChild(inp);
  const b = document.createElement("button");
  b.type = "button"; b.className = "pass-eye";
  const draw = () => { const show = inp.type === "text"; b.innerHTML = show ? ICONS.eyeOff : ICONS.eye; b.setAttribute("aria-label", show ? "پنهان‌کردن رمز" : "نمایش رمز"); b.title = b.getAttribute("aria-label"); };
  b.onclick = () => { inp.type = inp.type === "text" ? "password" : "text"; draw(); inp.focus(); };
  draw(); w.appendChild(b);
}

/* ---------- Page bootstrap ---------- */
document.addEventListener("DOMContentLoaded", () => {
  const page = document.body.dataset.page || "";
  if (document.getElementById("site-header")) renderHeader(page);
  if (document.getElementById("site-footer")) renderFooter();
  if (typeof I18N !== "undefined") I18N.apply();
  injectBreadcrumbLD();
  document.querySelectorAll("input[type=password]").forEach(addPassEye);
  /* گزینه‌ی انتخاب‌شده‌ی رادیوها با کلاس هم مشخص می‌شود (سافاری قدیمی :has ندارد) */
  const seg = () => document.querySelectorAll(".seg-pick label").forEach(l => l.classList.toggle("on", !!(l.querySelector("input") || {}).checked));
  seg(); document.addEventListener("change", seg);
  /* آزمایشگاه‌ها دوره ثبت نمی‌کنند: دکمه‌های «ساخت دوره» برایشان نمایش داده نمی‌شود */
  /* ساخت دوره فقط برای پرسونای «آموزشگاه»؛ برای کارجو، آزمایشگاه و شرکتِ واردشده دکمه‌اش پنهان است */
  if (Auth.user && Auth.persona !== "teacher") document.querySelectorAll('a[href^="course-builder.html"]').forEach(a => a.hidden = true);
  document.querySelectorAll('a[target="_blank"]:not([rel])').forEach(a => a.rel = "noopener");
  document.addEventListener("click", e => {
    document.querySelectorAll(".user-menu.open, .msg-menu.open, .lang-menu.open, .nav-group.open").forEach(m => {
      if (!m.contains(e.target) && !m.parentElement.contains(e.target)) {
        m.classList.remove("open");
        const b = m.querySelector(":scope > .nav-link"); if (b) b.setAttribute("aria-expanded", "false");
      }
    });
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape") document.querySelectorAll(".user-menu.open, .msg-menu.open, .lang-menu.open, .nav-group.open, .main-nav.open").forEach(m => m.classList.remove("open"));
  });
  /* وقتی پوینتر از کل گروه بیرون رفت، حالت open کلیکی هم بسته شود تا منو معلق نماند */
  document.querySelectorAll(".nav-group").forEach(g => g.addEventListener("mouseleave", () => {
    if (window.innerWidth > 1080) { g.classList.remove("open"); g.querySelector(".nav-link").setAttribute("aria-expanded", "false"); }
  }));
});

/* ---------- جدول‌ها در گوشی (۱۴۰۵/۱۰): هر ردیف یک کارت؛ برچسب هر خانه از سرستون ----------
   استایل در style.css (table.stk)؛ جدول‌هایی که خودشان نسخه‌ی موبایل دارند با کلاس no-stack کنار گذاشته می‌شوند */
(function () {
  function stackTables() {
    document.querySelectorAll("table.data, table.price-table, table.rank-table").forEach(t => {
      if (t.matches(".ats-table, .no-stack") || t.closest(".sx-table") || !t.tHead || !t.tHead.rows.length) return;
      const heads = [];
      for (const c of t.tHead.rows[0].cells) for (let k = 0; k < (c.colSpan || 1); k++) heads.push(c.textContent.trim());
      if (heads.length < 3) return;
      if (!t.classList.contains("stk")) t.classList.add("stk");
      for (const b of t.tBodies) for (const tr of b.rows) {
        let i = 0;
        for (const td of tr.cells) {
          const span = td.colSpan || 1;
          if (span > 1) { if (!td.classList.contains("stk-full")) td.classList.add("stk-full"); }
          else if (heads[i] && td.getAttribute("data-l") !== heads[i]) td.setAttribute("data-l", heads[i]);
          i += span;
        }
      }
    });
  }
  let queued = 0;
  const run = () => { queued = 0; stackTables(); };
  document.addEventListener("DOMContentLoaded", () => {
    run();
    new MutationObserver(() => { if (!queued) queued = requestAnimationFrame(run); }).observe(document.body, { childList: true, subtree: true });
  });
})();
