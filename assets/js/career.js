/* ==========================================
   آیولب — عنوان شغلی، مسیر شغلی و پیشنهادهای متناسب با رزومه
   ۱) AIO_ROLE_META: برای هر عنوان شغلی، رده‌ها، بخش‌ها (مهارت و دستگاه مرتبط)، عنوان‌های نزدیک، دوره‌ها و پست بعدی
   ۲) AIO_CAREER_TABLES: بارم ۱۰۰۰ امتیازی بخش‌ها
   هر دو از «پنل مدیریت ← عنوان‌های شغلی و بارم» قابل ویرایش‌اند (Store: role_meta ، career_tables).
   ========================================== */
const AIO_ROLE_META = {
  "intern":             { v: [1],    rel: ["lab-tech", "sampling-tech"], depts: ["sampling", "hematology", "biochemistry", "microbiology"], table: "clinical", next: "lab-tech", courses: [1, 6, 5, 17] },
  "sampling-tech":      { v: [1, 2], rel: ["reception-officer", "lab-tech", "intern"], depts: ["sampling"], extra: ["biosafety"], table: "sampling", next: "supervisor", courses: [1, 6, 5] },
  "reception-officer":  { v: [2, 3], rel: ["sampling-tech", "lab-tech"], depts: ["sampling"], extra: ["biosafety"], table: "sampling", next: "supervisor", courses: [13, 1, 6] },
  "lab-tech":           { v: [1, 2], rel: ["sampling-tech", "hematology-tech", "biochem-tech", "micro-tech"], depts: ["hematology", "biochemistry", "microbiology", "sampling"], extra: ["biosafety"], table: "clinical", next: "biochem-tech", courses: [11, 6, 3, 2] },
  "hematology-tech":    { v: [3, 4], rel: ["lab-tech", "flow-tech", "supervisor"], depts: ["hematology", "qc"], table: "clinical", next: "supervisor", courses: [7, 3, 2, 15] },
  "biochem-tech":       { v: [3, 4], rel: ["lab-tech", "rnd-specialist", "supervisor"], depts: ["biochemistry", "qc"], table: "clinical", next: "supervisor", courses: [11, 16, 2, 15] },
  "micro-tech":         { v: [3, 4], rel: ["lab-tech", "supervisor"], depts: ["microbiology", "qc"], table: "clinical", next: "supervisor", courses: [10, 6, 2] },
  "molecular-tech":     { v: [3, 4], rel: ["flow-tech", "rnd-specialist", "supervisor"], depts: ["genetics", "qc"], table: "genetics", next: "supervisor", courses: [4, 14, 2] },
  "flow-tech":          { v: [3, 4], rel: ["hematology-tech", "molecular-tech", "supervisor"], depts: ["genetics", "hematology", "qc"], table: "genetics", next: "supervisor", courses: [7, 4, 2] },
  "patho-tech":         { v: [1, 2], rel: ["lab-tech", "supervisor"], depts: ["pathology", "qc"], table: "pathology", next: "supervisor", courses: [12, 6, 2] },
  "qc-officer":         { v: [3, 4], rel: ["doc-officer", "supervisor"], depts: ["qc", "hematology", "biochemistry"], extra: ["reference-lab-standards"], table: "quality", next: "supervisor", courses: [2, 9, 15] },
  "doc-officer":        { v: [3, 4], rel: ["qc-officer"], depts: ["qc"], extra: ["reference-lab-standards"], table: "quality", next: "qc-officer", courses: [9, 2, 13] },
  "supervisor":         { grades: [{ id: "sup-section", v: 5, name: "سرپرست بخش" }, { id: "sup-shift", v: 5, name: "سوپروایزر شیفت" }, { id: "sup-all", v: 5, name: "سوپروایزر کل آزمایشگاه" }],
                          rel: ["technical-manager", "qc-officer", "hematology-tech", "biochem-tech", "micro-tech"], depts: ["hematology", "biochemistry", "microbiology", "qc", "management"], table: "clinical", next: "technical-manager", courses: [8, 2, 9] },
  "technical-manager":  { grades: [{ id: "tm-clinical", v: 6, name: "مسئول فنی بخش بالینی", depts: ["hematology", "biochemistry", "microbiology", "qc", "management"], table: "clinical" },
                                   { id: "tm-pathology", v: 6, name: "مسئول فنی بخش پاتولوژی", depts: ["pathology", "qc", "management"], table: "pathology" },
                                   { id: "tm-genetics", v: 6, name: "مسئول فنی بخش ژنتیک", depts: ["genetics", "qc", "management"], table: "genetics" },
                                   { id: "tm-multi", v: 6, name: "مسئول فنی چند بخش", table: "clinical" }],
                          rel: ["lab-manager", "supervisor", "qc-officer"], depts: ["hematology", "biochemistry", "microbiology", "genetics", "pathology", "qc", "management"], table: "clinical", next: "lab-manager", courses: [8, 9, 2, 6] },
  "lab-manager":        { grades: [{ id: "lm-internal", v: 6, name: "مدیر داخلی" }, { id: "lm-head", v: 6, name: "مدیر آزمایشگاه" }],
                          rel: ["technical-manager", "supervisor"], depts: ["qc", "management"], table: "management", next: "", courses: [8, 9, 13] },
  "service-engineer":   { v: [3, 4], rel: ["product-specialist", "sales-specialist"], depts: ["hematology", "biochemistry"], extra: ["device-install", "troubleshooting", "equipment-knowledge"], only: "device", table: "equipment", next: "product-specialist", courses: [18, 3, 11] },
  "rnd-specialist":     { v: [3, 4], rel: ["biochem-tech", "molecular-tech", "product-specialist"], depts: ["biochemistry", "genetics", "qc"], table: "genetics", next: "supervisor", courses: [16, 4, 9] },
  "sales-specialist":   { v: [3, 4], rel: ["product-specialist", "service-engineer"], depts: [], biz: true, extra: ["equipment-knowledge", "device-install"], only: "device", table: "equipment", next: "product-specialist", courses: [3, 11, 5] },
  "product-specialist": { v: [3, 4], rel: ["sales-specialist", "service-engineer"], depts: ["hematology", "biochemistry"], biz: true, extra: ["equipment-knowledge", "device-install", "troubleshooting"], only: "device", table: "equipment", next: "", courses: [18, 3, 11] }
};

/* بارم ۱۰۰۰ امتیازی: exam = شناسه‌ی آزمون آیولب که امتیاز این بخش را پر می‌کند؛ cat = دسته‌ی دوره‌ی جبرانی در آکادمی */
const AIO_CAREER_TABLES = {
  clinical:   { name: "بخش بالینی", rows: [
    { name: "هماتولوژی", w: 250, exam: 1, cat: "hematology" }, { name: "بیوشیمی", w: 150, exam: null, cat: "biochemistry" },
    { name: "هورمون‌شناسی", w: 150, exam: null, cat: "biochemistry" }, { name: "کنترل کیفیت", w: 150, exam: 2, cat: "qc" },
    { name: "میکروب‌شناسی", w: 100, exam: null, cat: "microbiology" }, { name: "ایمنی و بیوسیفتی", w: 100, exam: 3, cat: "safety" },
    { name: "انگل‌شناسی", w: 50, exam: null, cat: "microbiology" }, { name: "مولکولی و ژنتیک", w: 50, exam: null, cat: "genetics" }] },
  genetics:   { name: "ژنتیک و مولکولی", rows: [
    { name: "تشخیص مولکولی و PCR", w: 350, exam: null, cat: "genetics" }, { name: "کاریوتایپ و سیتوژنتیک", w: 200, exam: null, cat: "genetics" },
    { name: "NGS", w: 150, exam: null, cat: "genetics" }, { name: "کنترل کیفیت", w: 200, exam: 2, cat: "qc" }, { name: "ایمنی و بیوسیفتی", w: 100, exam: 3, cat: "safety" }] },
  pathology:  { name: "پاتولوژی", rows: [
    { name: "پاساژ و برش بافت", w: 250, exam: null, cat: "pathology" }, { name: "رنگ‌آمیزی H&E", w: 200, exam: null, cat: "pathology" },
    { name: "ایمونوهیستوشیمی", w: 200, exam: null, cat: "pathology" }, { name: "سیتولوژی", w: 150, exam: null, cat: "pathology" },
    { name: "کنترل کیفیت", w: 100, exam: 2, cat: "qc" }, { name: "ایمنی و بیوسیفتی", w: 100, exam: 3, cat: "safety" }] },
  sampling:   { name: "نمونه‌گیری و پذیرش", rows: [
    { name: "نمونه‌گیری وریدی", w: 350, exam: null, cat: "sampling" }, { name: "پذیرش و جوابدهی", w: 200, exam: null, cat: "sampling" },
    { name: "نمونه‌گیری اطفال", w: 150, exam: null, cat: "sampling" }, { name: "ایمنی و بیوسیفتی", w: 200, exam: 3, cat: "safety" }, { name: "کار با LIS", w: 100, exam: null, cat: "lis" }] },
  quality:    { name: "کنترل کیفیت و مستندسازی", rows: [
    { name: "کنترل کیفیت داخلی و خارجی", w: 450, exam: 2, cat: "qc" }, { name: "ISO 15189 و مستندسازی", w: 300, exam: null, cat: "qc" },
    { name: "ایمنی و بیوسیفتی", w: 150, exam: 3, cat: "safety" }, { name: "LIS و تحلیل داده", w: 100, exam: null, cat: "lis" }] },
  management: { name: "مدیریت آزمایشگاه", rows: [
    { name: "مدیریت و سرپرستی", w: 350, exam: null, cat: "management" }, { name: "کنترل کیفیت", w: 250, exam: 2, cat: "qc" },
    { name: "ایمنی و بیوسیفتی", w: 150, exam: 3, cat: "safety" }, { name: "هماتولوژی", w: 150, exam: 1, cat: "hematology" }, { name: "LIS و تحلیل داده", w: 100, exam: null, cat: "lis" }] },
  equipment:  { name: "تجهیزات و پشتیبانی", rows: [
    { name: "شناخت تجهیزات", w: 350, exam: null, cat: "equipment" }, { name: "نصب و عیب‌یابی", w: 300, exam: null, cat: "equipment" },
    { name: "هماتولوژی", w: 150, exam: 1, cat: "hematology" }, { name: "کنترل کیفیت", w: 150, exam: 2, cat: "qc" }, { name: "ایمنی و بیوسیفتی", w: 50, exam: 3, cat: "safety" }] }
};

const AioRole = (() => {
  const GENERIC = ["microscopy", "lis", "excel", "spss", "teamwork", "patient-communication", "time-management", "problem-solving", "training", "accuracy"];
  const arr = x => Array.isArray(x) ? x : (x ? [x] : []);
  const meta = id => {
    const base = AIO_ROLE_META[id], o = Store.get("role_meta", {})[id];
    return base || o ? Object.assign({ v: [1, 2, 3, 4], rel: [], depts: [], extra: [], courses: [] }, base, o || {}) : null;
  };
  /* رده‌های مجاز برای عنوان(های) انتخاب‌شده: [[id, name, v]] */
  function grades(roles) {
    const out = [];
    arr(roles).forEach(id => {
      const m = meta(id); if (!m) return;
      const list = m.grades && m.grades.length ? m.grades : m.v.map(v => ({ id: "s" + v, v, name: (AIO_SENIORITY.find(s => s.v === v) || {}).name }));
      list.forEach(g => { if (!out.some(x => x[0] === g.id)) out.push([g.id, g.name, g.v]); });
    });
    return out.length ? out : AIO_SENIORITY.map(s => ["s" + s.v, s.name, s.v]);
  }
  const gradeObj = id => { for (const r of Object.keys(AIO_ROLE_META)) { const g = ((meta(r) || {}).grades || []).find(x => x.id === id); if (g) return g; } return null; };
  const gradeName = r => { const g = r && r.grade && gradeObj(r.grade); return g ? g.name : (AIO_SENIORITY.find(s => s.v === +((r || {}).seniority)) || { name: "—" }).name; };
  /* بخش‌های یک نفر: اگر رده، بخش مشخصی دارد (مثلاً مسئول فنی پاتولوژی) همان؛ وگرنه بخش‌های عنوان شغلی */
  function depts(roles, grade) {
    const g = grade && gradeObj(grade), s = new Set();
    arr(roles).forEach(id => { const m = meta(id); if (!m) return; (g && g.depts && (m.grades || []).some(x => x.id === g.id) ? g.depts : m.depts).forEach(d => s.add(d)); });
    return s;
  }
  /* مهارت/دستگاه مرتبط با عنوان؛ بدون عنوان همه مرتبط‌اند */
  function skillOk(roles, grade) {
    const ms = arr(roles).map(meta).filter(Boolean);
    if (!ms.length) return () => true;
    const ds = depts(roles, grade), extra = new Set(ms.flatMap(m => m.extra || [])), biz = ms.some(m => m.biz);
    return id => {
      const s = AIO_SKILLS.find(x => x.id === id);
      if (!s) return true;
      if (extra.has(id) || GENERIC.includes(id)) return true;
      if (s.group === "business") return biz;
      return !!s.dept && ds.has(s.dept);
    };
  }
  const relRoles = roles => { const r = arr(roles); return [...new Set([...r, ...r.flatMap(id => (meta(id) || { rel: [] }).rel)])]; };
  /* نسبت یک آگهی با عنوان شغلی کاربر: exact = هم‌عنوان، near = نزدیک، none */
  function relation(roles, job) {
    const role = (job.req || {}).role, r = arr(roles);
    if (!r.length) return "none";
    if (role && r.includes(role)) return "exact";
    if (role && relRoles(r).includes(role)) return "near";
    return "none";
  }
  /* آگهی‌های مرتب‌شده: اول هم‌عنوان، بعد نزدیک، بعد بر اساس درصد تطبیق */
  function rankJobs(r, jobs) {
    const rank = { exact: 2, near: 1, none: 0 };
    return AioMatch.jobsFor(r, jobs).map(x => Object.assign(x, { rel: relation(r.targetRoles, x.job) }))
      .sort((a, b) => rank[b.rel] - rank[a.rel] || b.m.score - a.m.score);
  }
  const fits = x => x.rel !== "none" || x.m.fit === "high" || x.m.fit === "mid";
  /* آگهی هم‌عنوان با درصد پایین «نامرتبط» نیست؛ فقط درصد نشان داده می‌شود */
  const badge = x => x.rel !== "none" && (x.m.fit === "none" || x.m.fit === "low") ? `<span class="fit-badge low">${fa(x.m.score)}٪ تطبیق</span>` : TUI.fitBadge(x.m);
  return { badge, meta, grades, gradeObj, gradeName, depts, skillOk, relRoles, relation, rankJobs, fits };
})();

/* رزومه‌ی کاربر: ذخیره‌شده ← نمونه (فقط حساب نمونه‌ی دمو) ← پیش‌پر از ثبت‌نام */
const MyResume = {
  isSample() { const u = Auth.user; return !!u && Auth.persona === "seeker" && !u.registered; },
  saved: () => Store.get("resume", null),
  get() {
    const s = MyResume.saved(); if (s) return s;
    const u = Auth.user || {};
    if (!u.registered) {
      const c = JSON.parse(JSON.stringify(AIO_CANDIDATES[0]));
      delete c.id; delete c.certs; delete c.updated; c.name = u.name || c.name;
      return c;
    }
    return Object.assign({ name: u.name, targetRoles: [], experience: [], education: [], skills: [], licenses: [], langs: [] }, Store.get("resume_seed", {}));
  }
};

/* ---------- کارنامه‌ی ۱۰۰۰ امتیازی و مسیر ارتقا ---------- */
const MyExams = {
  all: () => Store.get("exam_results", {}),
  save(id, score) { const a = MyExams.all(); if (!a[id] || a[id].score < score) a[id] = { score }; Store.set("exam_results", a); },
  score(id) { const r = MyExams.all()[id], c = MyCerts.all().find(x => +x.examId === +id); return r || c ? Math.max(r ? r.score : 0, c ? +c.score || 0 : 0) : null; }
};
const AioCareer = {
  table: id => Object.assign({}, AIO_CAREER_TABLES[id] || AIO_CAREER_TABLES.clinical, Store.get("career_tables", {})[id] || {}),
  of(r) {
    const p = AioMatch.profile(r), cur = p.current || p.last;
    const role = (r.targetRoles || [])[0] || (cur && cur.role) || "", m = AioRole.meta(role);
    if (!m) return null;
    const g = r.grade && AioRole.gradeObj(r.grade), tid = (g && (m.grades || []).some(x => x.id === g.id) && g.table) || m.table;
    const t = AioCareer.table(tid);
    const rows = t.rows.map(x => {
      const ex = x.exam && AIO_EXAMS.find(e => e.id === +x.exam), sc = ex ? MyExams.score(ex.id) : null;
      return Object.assign({}, x, { ex, score: sc, pts: sc == null ? 0 : Math.round(x.w * sc / 100), ok: sc != null && sc >= ((ex || {}).passScore || 60) });
    });
    return { role, meta: m, tableId: tid, table: t, rows, total: rows.reduce((s, x) => s + x.pts, 0), max: rows.reduce((s, x) => s + +x.w, 0), next: m.next };
  }
};

/* ---------- پیشنهاد دوره بر اساس عنوان، بخش، شهر و خودارزیابی ---------- */
function recommendCourses(r, n) {
  const roles = r.targetRoles || [], enrolled = new Set(MyCourses.all().map(x => x.id));
  const ids = roles.flatMap(x => (AioRole.meta(x) || { courses: [] }).courses);
  const ds = AioRole.depts(roles, r.grade);
  const a = MyAssess.get(), MAP = { qc: "qc", safety: "safety", soft: "soft", digital: "lis", growth: "soft", tech: "hematology" };
  const weak = a ? [...a.groups].sort((x, y) => x.pct - y.pct).slice(0, 2).map(g => MAP[g.id]) : [];
  return AIO_COURSES.filter(c => !enrolled.has(c.id)).map(c => {
    const i = ids.indexOf(c.id), why = [];
    let s = 0;
    if (i >= 0) { s += 10 - i; why.push("مرتبط با «" + TUI.name.role(roles.find(x => (AioRole.meta(x) || { courses: [] }).courses.includes(c.id))) + "»"); }
    else if (ds.has(c.cat)) { s += 3; why.push("مرتبط با بخش کاری شما"); }
    if (weak.includes(c.cat)) { s += 4; why.push("تقویت نتیجه‌ی خودارزیابی"); }
    if (!s) return { c, s: 0 };
    /* محل: دوره‌ی حضوری فقط اگر نوبتی در شهر کاربر دارد؛ دوره‌ی خودآموز/آنلاین برای همه */
    const sess = c.sessions || [], online = c.format === "self" || c.format === "live" || sess.some(x => x.online), here = r.city && sess.some(x => x.city === r.city);
    if (here) { s += 3; why.push("نوبت حضوری در " + r.city); }
    else if (online) why.push(c.format === "self" ? "بدون نیاز به حضور" : "آنلاین");
    else s -= 8;
    return { c, s, why };
  }).filter(x => x.s > 0).sort((x, y) => y.s - x.s).slice(0, n || 3);
}
