/* ==========================================
   آیولب (وردپرس) — آداپتور career.js
   عنوان‌ها و بارم از «تنظیمات آیولب ← مسیر شغلی و بارم» (AIO_CAREER)، رزومه و نمره‌ی آزمون‌ها از AIO_ME
   ========================================== */
(() => {
  const C = typeof AIO_CAREER !== "undefined" ? AIO_CAREER : { roles: {}, tables: {} };
  Object.keys(AIO_ROLE_META).forEach(id => { AIO_ROLE_META[id].courses = []; });   /* شناسه‌ی دوره‌های نمونه‌ی دمو */
  Object.keys(C.roles || {}).forEach(id => { AIO_ROLE_META[id] = C.roles[id]; });
  if (Object.keys(C.tables || {}).length) {
    Object.keys(AIO_CAREER_TABLES).forEach(id => delete AIO_CAREER_TABLES[id]);
    Object.assign(AIO_CAREER_TABLES, C.tables);
  }
  /* رزومه‌ی ذخیره‌شده؛ تا پیش از آن، عنوان شغلی و استانِ فرم ثبت‌نام */
  MyResume.isSample = () => false;
  MyResume.saved = () => { const c = (ME() || {}).cv; return c && Object.keys(c).length ? c : null; };
  MyResume.get = () => {
    const me = ME() || {};
    return Object.assign({ targetRoles: [], experience: [], education: [], skills: [], licenses: [], langs: [] }, MyResume.saved() || me.seed || {}, { name: me.name || "", phone: me.phone || "" });
  };
  MyExams.all = () => (ME() && ME().exams) || {};
  MyExams.save = () => {};
  MyExams.score = id => { const r = MyExams.all()[id]; return r && r.attempts ? Number(r.best) || 0 : null; };
  AioCareer.table = id => AIO_CAREER_TABLES[id] || AIO_CAREER_TABLES.clinical || Object.values(AIO_CAREER_TABLES)[0];
})();
/* دوره‌های رسیدن به یک پست: فهرست مدیر؛ اگر خالی است، دوره‌های بخش‌های همان پست */
function roleCourses(m, n) {
  const list = (m.courses || []).map(course).filter(Boolean);
  return list.length ? list : sortCourses(AIO_COURSES.filter(c => (m.depts || []).includes(c.cat)), "rating").slice(0, n || 4);
}
