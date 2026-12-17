const ADV = [
  ["a-type", AIO_JOB_TYPES], ["a-shift", AIO_SHIFTS], ["a-exp", AIO_EXPERIENCES],
  ["a-degree", AIO_DEGREES], ["a-field", AIO_FIELDS_STUDY], ["a-gender", AIO_GENDERS],
  ["a-military", AIO_MILITARY], ["a-benefit", AIO_BENEFITS]
];

/* بعضی بخش‌ها از صفحه‌ی اول برداشته شده‌اند؛ $el برای آن‌ها عنصر جدا برمی‌گرداند تا خطا ندهد */
const $el = id => document.getElementById(id) || document.createElement("div");

document.addEventListener("DOMContentLoaded", () => {
  // stat icons
  $el("ic-1").innerHTML = ICONS.briefcase;
  $el("ic-2").innerHTML = ICONS.users;
  $el("ic-3").innerHTML = ICONS.flask;
  $el("ic-4").innerHTML = ICONS.shield;

  // province + city (وابسته به هم، همه استان‌ها و شهرها)
  bindProvinceCity("prov", "city");

  // job categories
  const deptSel = $el("dept");
  AIO_DEPARTMENTS.forEach(d => deptSel.insertAdjacentHTML("beforeend", `<option value="${d.id}">${d.name}</option>`));

  // advanced panel selects
  ADV.forEach(([id, arr]) => $el(id).insertAdjacentHTML("beforeend",
    arr.map(v => `<option value="${v}">${v}</option>`).join("")));
  $el("a-band").insertAdjacentHTML("beforeend",
    AIO_SALARY_BANDS.map(b => `<option value="${b.id}">${b.name}</option>`).join(""));
  $el("a-sector").insertAdjacentHTML("beforeend",
    AIO_SECTORS.map(s => `<option value="${s.id}">${s.name}</option>`).join(""));
  $el("a-kind").insertAdjacentHTML("beforeend",
    AIO_ORG_KINDS.map(s => `<option value="${s.id}">${s.name}</option>`).join(""));
  $el("a-age").insertAdjacentHTML("beforeend",
    AIO_POST_AGES.map(a => `<option value="${a.id}">${a.name}</option>`).join(""));

  renderPersonas(); renderPulse(); renderCompanies();
  // featured jobs (urgent+featured first)
  const sorted = [...AIO_JOBS].sort((a, b) => (b.urgent - a.urgent) || (b.featured - a.featured) || (a.days - b.days));
  $el("featured-jobs").innerHTML = sorted.slice(0, 4).map(jobCardHTML).join("")
    || `<div class="empty-state" style="grid-column:1/-1"><b>هنوز آگهی استخدامی منتشر نشده است</b>آگهی‌های آزمایشگاه‌ها و شرکت‌ها پس از ثبت، همین‌جا نمایش داده می‌شوند.<div style="margin-top:14px"><a class="btn btn-outline" href="${P.employer}#post">ثبت آگهی استخدام</a></div></div>`;
  // academy — پرمخاطب‌ترین دوره‌ها
  $el("home-courses").innerHTML = sortCourses(AIO_COURSES, "popular").slice(0, 4).map(c => courseCardHTML(c, { compact: true })).join("")
    || `<div class="empty-state" style="grid-column:1/-1"><b>هنوز دوره‌ای منتشر نشده است</b>دوره‌های مدرسان و آموزشگاه‌ها پس از بازبینی، همین‌جا نمایش داده می‌شوند.<div style="margin-top:14px"><a class="btn btn-outline" href="${P.register}?role=teacher">تدریس در آیولب</a></div></div>`;
});

/* ---------- چهار پرسونا: هر کارت = کارهای اصلی همان نقش + ورود به پنلش ---------- */
function personaDefs() {
  return [
    { id: "seeker", icon: "users", color: "#0d9488", bg: "#ccfbf1", title: "کارجو", sub: "پرسنل، دانشجو و تازه‌کار",
      links: [[P.dashboard + "#resume", "ثبت رزومه"], [P.jobs, "فرصت‌های شغلی"], [P.courses, "دوره‌ها و آزمون"], [P.challenges, "چالش علمی"]], cta: [P.register, "ثبت‌نام کارجو"] },
    { id: "lab", icon: "flask", color: "#0369a1", bg: "#e0f2fe", title: "آزمایشگاه", sub: "تشخیص طبی، بیمارستانی، پژوهشی",
      links: [[P.employer + "#post", "آگهی استخدام"], [P.employer + "#resumes", "بانک رزومه"], [P.products, "نمایشگاه تجهیزات"], [P.products + "?tab=repair", "یافتن تعمیرکار"]], cta: [P.register + "?role=lab", "ثبت آزمایشگاه"] },
    { id: "company", icon: "building", color: "#6d28d9", bg: "#ede9fe", title: "شرکت", sub: "تولیدی، وارداتی، پخش، خدماتی",
      links: [[P.employer + "#products", "معرفی محصولات"], [P.employer + "#market", "آزمایشگاه‌ها و مشتریان"], [P.ads, "آگهی تبلیغاتی"], [P.employer + "#cards", "کارت ویزیت"]], cta: [P.register + "?role=company", "ثبت شرکت"] },
    { id: "teacher", icon: "grad", color: "#b45309", bg: "#fef3c7", title: "آموزش", sub: "مدرس یا آموزشگاه",
      links: [[P["course-builder"], "ساخت دوره"], [P.teach + "#schedule", "کلاس حضوری"], [P.teach + "#students", "دانشجویان"], [P.courses, "آکادمی"]], cta: [P.register + "?role=teacher", "ثبت مدرس / آموزشگاه"] }
  ];
}
function renderPersonas() {
  const me = Auth.persona, host = $el("persona-grid");
  host.innerHTML = personaDefs().map(p => `
    <div class="persona-card ${me === p.id ? "me" : ""}" style="--pc:${p.color};--pbg:${p.bg}">
      <div class="pc-top"><span class="pc-ic">${ICONS[p.icon]}</span><div><h3>${p.title}</h3><small>${p.sub}</small></div>${me === p.id ? '<span class="chip teal">شما</span>' : ""}</div>
      <ul>${p.links.map(([h, t]) => `<li><a href="${h}">${t}</a></li>`).join("")}</ul>
      <a class="btn ${me === p.id ? "btn-primary" : "btn-outline"} btn-block" href="${me === p.id ? personaHome().href : p.cta[0]}">${me === p.id ? "ورود به " + personaHome().label : p.cta[1]}</a>
    </div>`).join("");
}
/* ---------- پیش‌نمایش: چالش علمی، آگهی محصولات، کلاس پیش‌رو ---------- */
function renderPulse() {
  const cards = [];
  /* هر بخش جداگانه امن است: اگر داده‌ی یکی آماده نباشد، بقیه نمایش داده می‌شوند */
  const safe = f => { try { return f(); } catch (_) { return null; } };
  const ch = safe(() => (typeof openChallenges === "function" ? openChallenges() : [])[0]);
  cards.push(`<div class="pulse-card"><div class="pulse-h"><b>چالش علمی</b><a href="${P.challenges}">همه</a></div>
    ${ch ? `<a class="pulse-main" href="${P.challenges}#ch-${ch.id}"><b>${esc(ch.title)}</b><small>${esc(ch.prize || "")}</small></a>` : '<p class="muted">چالش بازی نیست.</p>'}</div>`);
  const ad = safe(() => ProductAds.active()[0]);
  const adOrg = ad ? (AIO_LABS.find(l => l.id === +ad.orgId) || {}) : {};
  cards.push(`<div class="pulse-card"><div class="pulse-h"><b>آگهی محصولات</b><a href="${P.ads}">همه</a></div>
    ${ad ? `<a class="pulse-main" href="${P.ads}"><b>${esc(ad.title)}</b><small>${esc(adOrg.name || "")}${ad.offer ? " · " + esc(ad.offer) : ""}</small></a>` : '<p class="muted">آگهی فعالی نیست.</p>'}</div>`);
  const ses = safe(() => upcomingSessions(1)) || [];
  cards.push(`<div class="pulse-card"><div class="pulse-h"><b>کلاس پیش‌رو</b><a href="${P.courses}?view=table">جدول</a></div>
    ${ses.length ? `<a class="pulse-main" href="${ses[0].course.url || P.courses}"><b>${esc(ses[0].course.title)}</b><small>${esc([ses[0].session.city, ses[0].session.days, ses[0].session.start].filter(Boolean).join(" · "))}</small></a>` : '<p class="muted">کلاسی ثبت نشده است.</p>'}</div>`);
  $el("pulse-grid").innerHTML = cards.join("");
}
/* ---------- انواع شرکت و جستجوی تعمیرکار ---------- */
function renderCompanies() {
  const cos = AIO_LABS.filter(l => l.orgType === "company");
  const typesOf = o => (o.companyTypes && o.companyTypes.length) ? o.companyTypes : (({ manufacturer: ["manufacturer"], importer: ["importer"], distributor: ["distributor"] })[o.orgKind] || []);
  $el("home-ctypes").innerHTML = Tax.list("companyTypes").map(t => {
    const n = cos.filter(o => typesOf(o).includes(t.id)).length;
    return `<a class="ctype" href="${P.companies}?type=${esc(t.id)}"><b>${esc(t.name)}</b>${n ? `<small>${fa(n)} شرکت</small>` : ""}</a>`;
  }).join("");
  $el("hr-group").insertAdjacentHTML("beforeend", Tax.list("groups").map(g => `<option value="${esc(g.id)}">${esc(g.name)}</option>`).join(""));
  $el("hr-brand").insertAdjacentHTML("beforeend", Tax.list("brands").map(b => `<option value="${esc(b.id)}">${esc(b.name)}</option>`).join(""));
  /* لینک‌های بخش (در HTML دمو به نام فایل‌اند) */
  document.querySelectorAll("#companies .home-links a, #companies .section-head a.more").forEach(a => {
    const m = (a.getAttribute("href") || "").match(/^\/?([a-z-]+)\/?$/); if (m && P[m[1]]) a.href = P[m[1]];
  });
}
function goRepair(ev) {
  ev.preventDefault();
  const q = new URLSearchParams({ tab: "repair" });
  [["rgroup", "hr-group"], ["rbrand", "hr-brand"], ["model", "hr-model"]].forEach(([k, id]) => { const v = $el(id).value; if (v && String(v).trim()) q.set(k, String(v).trim()); });
  location.href = P.products + "?" + q.toString();
}

function toggleAdv() {
  const p = document.getElementById("adv-panel");
  p.style.display = p.style.display === "none" ? "" : "none";
}

function goSearch(e, adv) {
  e.preventDefault();
  const p = new URLSearchParams();
  const set = (k, v) => { if (v) p.set(k, v); };
  set("q", document.getElementById("q").value.trim());
  set("prov", document.getElementById("prov").value);
  set("city", document.getElementById("city").value);
  set("dept", document.getElementById("dept").value);
  if (adv) {
    /* همه‌ی فیلترهای پنل پیشرفته به صفحه‌ی جستجو منتقل می‌شوند */
    [["type", "a-type"], ["shift", "a-shift"], ["band", "a-band"], ["exp", "a-exp"], ["degree", "a-degree"], ["field", "a-field"],
     ["gender", "a-gender"], ["military", "a-military"], ["sector", "a-sector"], ["kind", "a-kind"], ["benefit", "a-benefit"], ["age", "a-age"]]
      .forEach(([k, id]) => set(k, document.getElementById(id).value));
    if (document.getElementById("a-remote").checked) p.set("remote", "1");
    if (document.getElementById("a-verified").checked) p.set("verified", "1");
  }
  location.href = P.jobs + (p.toString() ? "?" + p.toString() : "");
}

/* (فرم هشدار سریع از صفحه‌ی اول برداشته شد؛ تابع برای سازگاری می‌ماند) */
async function quickAlert(e) {
  e.preventDefault();
  if (!Auth.user) { toast("برای ساخت هشدار شغلی ابتدا ثبت‌نام کنید"); setTimeout(() => location.href = P.register + "?redirect=" + encodeURIComponent(location.pathname + "#alerts"), 1200); return; }
  const d = document.getElementById("al-dept").value;
  const pr = document.getElementById("al-prov").value;
  const title = [d ? dept(d).name : "همه بخش‌ها", pr ? provinceById(pr).name : "سراسر کشور"].join(" · ");
  await busy(e.submitter || e.target.querySelector("button"), () => MyAlerts.add({ title, filters: { dept: d, provinceId: pr }, channels: ["ایمیل", "اعلان سایت"], freq: "خلاصه روزانه" }));
  toast("هشدار شغلی «" + title + "» ساخته شد. آگهی‌های جدید به ایمیل و اعلان‌های شما می‌آید.");
}
