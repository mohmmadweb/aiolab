/* ==========================================
   آیولب (وردپرس) — آداپتور استخدام (۱۴۰۵/۰۹)
   بعد از talent-wp.js و پیش از employer-talent / talent-center / resume-builder بار می‌شود.
   - دوره‌های مورد تأیید هر سازمان برای فیلد «گواهی دوره‌های آیولب (الزامی)» فرم آگهی
   - رزومه‌ی ساخت‌یافته‌ی یک کارجو از سرور برای «مشاهده جزئیات» و «دانلود رزومه»
   ========================================== */
if (window.EMP_ADAPTER) {
  Object.assign(window.EMP_ADAPTER, {
    orgCourses: orgId => (((ME() && ME().orgCourses) || {})[String(orgId)] || []).map(Number)
  });
}

const HiringWP = (() => {
  const cache = {};
  /** رزومه‌ی ساخت‌یافته (همان قالب کارجوی مرکز تطبیق) + اطلاعات تماس اگر دسترسی باشد */
  async function cand(uid) {
    uid = Number(uid);
    if (cache[uid]) return cache[uid];
    const local = (typeof aioCandidates === "function" ? aioCandidates() : []).find(c => Number(c.id) === uid);
    if (local && local.experience) return local;
    const r = await API.get("hiring/cv/" + uid);
    return (cache[uid] = r.cand);
  }
  /** پنجره‌ی جزئیات (رزومه‌ی کامل + تطبیق با آگهی، اگر آگهی داده شود) */
  async function detail(uid, job, btn) {
    try {
      const c = await (btn ? busy(btn, () => cand(uid)) : cand(uid));
      const m = job && job.req ? AioMatch.score(c, job) : null;
      const contact = (c.email || c.phone) ? `<div class="table-wrap" style="margin-top:12px"><table class="data spec-table"><tbody>
          ${c.email ? `<tr><td>ایمیل</td><td dir="ltr"><a href="mailto:${esc(c.email)}">${esc(c.email)}</a></td></tr>` : ""}
          ${c.phone ? `<tr><td>موبایل</td><td dir="ltr"><a href="tel:${esc(c.phone)}">${esc(c.phone)}</a></td></tr>` : ""}
          ${c.file ? `<tr><td>فایل رزومه</td><td><a href="${esc(c.file)}" target="_blank" rel="noopener">دانلود فایل</a></td></tr>` : ""}</tbody></table></div>` : "";
      TalentCenter.open(TUI.candDetail(c, m) + contact +
        `<div class="fb-actions" style="margin-top:18px"><button type="button" class="btn btn-outline" onclick="HiringWP.download(${Number(uid)})">دانلود رزومه</button></div>`);
    } catch (err) {
      toast(err.message || "رزومه باز نشد");
      if (err.data && err.data.needPlan && typeof showSec === "function") setTimeout(() => showSec("pricing"), 1200);
    }
  }
  async function download(uid, btn) {
    try { const c = await (btn ? busy(btn, () => cand(uid)) : cand(uid)); TUI.downloadResume(c); toast("رزومه‌ی " + (c.name || "") + " دانلود شد"); }
    catch (err) { toast(err.message || "دانلود نشد"); }
  }
  return { cand, detail, download };
})();
