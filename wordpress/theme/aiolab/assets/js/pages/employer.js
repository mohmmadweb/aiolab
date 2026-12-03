/* پنل کارفرما — همه‌ی داده‌ها از AIO_ME و عملیات با API */
/* [بخش، عنوان، آیکن، فقط برای] — منو بر اساس پرسونا: lab | company (بدون مقدار = هر دو)
   طراحی آزمون، ساخت دوره و تعریف چالش فقط با پرسونای «آموزشگاه» است (پنل آموزشگاه) */
const NAV_ITEMS = [
  ["overview", "پیشخوان", "home"],
  ["addlab", "دفتر اصلی (لوکیشن)", "pin"],
  ["orgprofile", "پروفایل، نوع و مدارک", "doc"],
  ["products", "محصولات من", "machine", "company"],
  ["launch", "معرفی محصول جدید", "star", "company"],
  ["ads", "آگهی تبلیغاتی محصولات", "star", "company"],
  ["inquiries", "استعلام‌ها و درخواست‌ها", "comment"],
  ["market", "یافتن محصول و تعمیرکار", "wrench", "lab"],
  ["market", "آزمایشگاه‌ها و مشتریان", "users", "company"],
  ["cards", "کارت‌های ویزیت", "send"],
  ["post", "ثبت آگهی استخدام", "plus"],
  ["jobs", "آگهی‌های من و متقاضیان", "briefcase"],
  ["resumes", "بانک رزومه", "search"],
  ["matching", "تطبیق هوشمند", "path"],
  ["training", "آموزش پرسنل و مدارک الزامی", "grad"],
  ["sponsor", "اسپانسری چالش علمی", "trophy"],
  ["branding", "برند کارفرمایی", "shield"],
  ["hiring", "خدمات استخدام کامل", "users"],
  ["reports", "گزارش بازار کار", "doc"],
  ["orders", "سفارش‌های من", "bookmark"],
  ["pricing", "تعرفه و اشتراک", "chart"]
];
/* بخش‌های هر جریان (بازار، استخدام، آموزشگاه) در فایل‌های جدا ثبت می‌شوند:
   window.EMP_SECTIONS.push(ctx => {...}) — ctx = { persona, me, showSec } */
window.EMP_SECTIONS = window.EMP_SECTIONS || [];
const E = () => ME() || {};

document.addEventListener("DOMContentLoaded", () => {
  const u = requireLogin("employer");
  if (!u) return;
  if (u.role !== "employer") {
    document.querySelector(".dash-main").innerHTML = `<div class="panel"><h2>این پنل ویژه‌ی کارفرمایان است</h2><p>برای ثبت آگهی استخدام با حساب کارفرما وارد شوید یا حساب کارفرمایی بسازید.</p>
      <a class="btn btn-primary" href="${P.register}?role=employer">ساخت حساب کارفرما</a> <a class="btn btn-outline" href="${u.role === "supplier" ? P.advertise : P.dashboard}">پنل من</a></div>`;
    return;
  }
  /* پرسونا: آزمایشگاه یا شرکت — منو، عنوان‌ها و بخش‌ها */
  const persona = (Auth.persona === "company") ? "company" : "lab";
  const isCo = persona === "company";
  const setTxt = (id, t) => { const el = document.getElementById(id); if (el) el.textContent = t; };
  setTxt("ov-title", isCo ? "پنل شرکت" : "پنل آزمایشگاه");
  setTxt("market-title", isCo ? "آزمایشگاه‌ها و مشتریان" : "یافتن محصول، تعمیرکار و آزمایشگاه‌های هم‌حوزه");
  document.title = (isCo ? "پنل شرکت" : "پنل آزمایشگاه") + " | آیولب";
  const nav = document.getElementById("dash-nav");
  nav.querySelectorAll("a").forEach(a => a.remove());
  nav.insertAdjacentHTML("afterbegin", NAV_ITEMS.filter(x => !x[3] || x[3] === persona)
    .map(([sec, label, icon]) => `<a href="#${sec}" data-sec="${sec}">${ICONS[icon] || ""} ${label}</a>`).join(""));
  nav.querySelector("a").classList.add("active");
  nav.querySelectorAll("a").forEach(a => { a.onclick = e => { e.preventDefault(); showSec(a.dataset.sec); history.replaceState(null, "", "#" + a.dataset.sec); }; });
  nav.querySelector("button").innerHTML = ICONS.logout + " خروج از حساب";

  initAddLab();
  initTalentTools();
  initEmployerServices();
  renderAll();
  /* بخش‌های جریان‌های تازه */
  window.EMP_SECTIONS.forEach(f => { try { f({ persona, isCo, me: E(), showSec }); } catch (err) { console.error(err); } });
  if (location.hash) showSec(location.hash.slice(1));
  window.addEventListener("hashchange", () => showSec(location.hash.slice(1) || "overview"));
});

function renderAll() {
  const me = E();
  document.getElementById("p-avatar").textContent = me.name.charAt(0);
  document.getElementById("p-name").textContent = me.name;
  const verified = (me.labs || []).some(l => l.verified);
  document.getElementById("p-sub").textContent = verified ? "کارفرمای تأییدشده ✓" : ((me.labs || []).length ? "کارفرما" : "کارفرما — مرکز خود را ثبت کنید");

  const jobs = me.jobs || [], apps = me.applicants || [];
  document.getElementById("st-jobs").textContent = fa(jobs.filter(j => j.wpStatus === "publish").length);
  document.getElementById("st-apps").textContent = fa(apps.length);
  document.getElementById("st-views").textContent = fa(jobs.reduce((s, j) => s + (j.views || 0), 0));
  document.getElementById("st-hired").textContent = fa(apps.filter(a => a.status === "accepted").length);

  const c = me.credits || { job: 0, featured: 0, urgent: 0 };
  document.getElementById("plan-title").textContent = me.planUntil ? `اشتراک ویژه فعال تا ${me.planUntil}` : (me.paidPosting ? "اعتبار آگهی شما" : "ثبت آگهی در دوره‌ی راه‌اندازی رایگان است");
  document.getElementById("plan-bar").style.width = me.planUntil ? "100%" : (me.paidPosting ? Math.min(100, c.job * 10) + "%" : "100%");
  document.getElementById("plan-hint").textContent = `آگهی عادی: ${fa(c.job)} · ویژه: ${fa(c.featured)} · فوری: ${fa(c.urgent)}` + (me.resumeBank ? " · دسترسی بانک رزومه: فعال" : " · بانک رزومه: نیاز به اشتراک");
  const strip = `<span>اعتبار آگهی عادی: ${fa(c.job)}</span><span>ویژه: ${fa(c.featured)}</span><span>فوری: ${fa(c.urgent)}</span>${me.planUntil ? `<span>اشتراک تا ${me.planUntil}</span>` : ""}`;
  document.getElementById("emp-credits").innerHTML = strip;

  /* اطلاعات تماس سازمان اجباری است */
  const missing = (me.labs || []).filter(l => !l.phone || !l.email);
  let warn = document.getElementById("contact-warn");
  if (!warn) { warn = document.createElement("div"); warn.id = "contact-warn"; document.querySelector(".dash-main").prepend(warn); }
  warn.innerHTML = missing.length ? `<div class="notice-box warn" style="margin-bottom:14px">تلفن و ایمیل «${missing.map(l => esc(l.name)).join("، ")}» ناقص است؛ تا کامل نشود ثبت آگهی ممکن نیست. <a href="#orgprofile" onclick="EmpTalent.adapter.setOrgId(${missing[0].id});EmpTalent.orgProfile(document.getElementById('org-profile'));showSec('orgprofile')">تکمیل اطلاعات تماس</a></div>` : "";
  renderMyLabs();
  renderJobs();
  fillJobFilter();
  renderApplicants();
  renderTraining();
  renderEmployerOrders();
}

function showSec(sec) {
  if (sec === "applicants") sec = "jobs";   /* ۱۴۰۵/۰۹: متقاضیان زیر هر آگهی در «آگهی‌های من» */
  document.querySelectorAll(".dash-main > section").forEach(s => s.classList.remove("active"));
  const el = document.getElementById("sec-" + sec);
  if (el) el.classList.add("active");
  document.querySelectorAll("#dash-nav a").forEach(a => a.classList.toggle("active", a.dataset.sec === sec));
  window.scrollTo({ top: 0 });
  if (sec === "addlab" && picker && picker.map) setTimeout(() => picker.map.invalidateSize(), 80);
  if (sec === "resumes" || sec === "matching") mountTalent(sec);
}

/* ================== سازمان، محصولات، پوزیشن ساخت‌یافته، مرکز تطبیق ================== */
let posForm = null;
function initTalentTools() {
  EmpTalent.orgProfile(document.getElementById("org-profile"));
  EmpTalent.products(document.getElementById("org-products"));
  posForm = EmpTalent.positionForm(document.getElementById("pos-form"), () => { renderAll(); showSec("jobs"); talentPromise = null; talentMounted = {}; });
}
let talentMounted = {}, talentPromise = null;
async function mountTalent(sec) {
  const host = document.getElementById(sec === "resumes" ? "emp-resumes" : "emp-talent");
  if (!host || talentMounted[sec]) return;
  talentMounted[sec] = true;
  host.innerHTML = '<div class="empty-inline">در حال بارگذاری رزومه‌ها و پوزیشن‌ها…</div>';
  try { await (talentPromise = talentPromise || loadTalent()); }
  catch (e) {
    talentMounted[sec] = false; talentPromise = null;
    host.innerHTML = e.data && e.data.needPlan
      ? `<div class="notice-box warn">جستجوی پیشرفته و تطبیق هوشمند بخشی از <a href="#pricing" onclick="showSec('pricing')">اشتراک بانک رزومه</a> است.</div>`
      : `<div class="notice-box err">${esc(e.message)}</div>`;
    return;
  }
  TalentCenter.mount(host, { tab: sec === "resumes" ? "filter" : undefined, saved: TalentSaved, candActions: talentCandActions });
}

/* پرش و هایلایت فیلد ناقص */
function focusField(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.scrollIntoView({ behavior: "smooth", block: "center" });
  const box = el.closest(".form-field") || el;
  box.classList.add("field-error");
  setTimeout(() => box.classList.remove("field-error"), 2600);
  if (el.focus && el.tagName !== "DIV") el.focus();
}
function apiFieldError(err, map) { const f = err.data && err.data.field; if (f && map[f]) focusField(map[f]); }

/* ================== ثبت / ویرایش مرکز + نقشه ================== */
let picker = null, pinned = null, editingLab = 0;

function initAddLab() {
  const opt = (id, arr, val, label) => document.getElementById(id).innerHTML =
    arr.map(x => `<option value="${esc(val ? x[val] : x)}">${esc(label ? x[label] : x)}</option>`).join("");
  /* ترتیب: نوع سازمان (ثابت، همان نوع حساب) ← حوزه فعالیت ← دسته سازمان (وابسته به نوع و حوزه) */
  const co = Auth.persona === "company";
  document.querySelectorAll("[name=lb-otype]").forEach(r => { r.checked = r.value === (co ? "company" : "lab"); const l = r.closest("label"); if (l) l.hidden = !r.checked; });
  document.getElementById("lb-groups").innerHTML = Tax.list("groups").map(g => `<button type="button" class="cp" data-g="${esc(g.id)}">${esc(g.name)}</button>`).join("");
  document.getElementById("lb-groups").onclick = ev => { const b = ev.target.closest(".cp"); if (b) { b.classList.toggle("on"); fillKind(); } };
  fillKind();
  opt("lb-sector", AIO_SECTORS, "id", "name");
  opt("lb-size", AIO_ORG_SIZES);
  bindProvinceCity("lb-prov", "lb-city", () => goToCity(), { mode: "form" });
  document.getElementById("lb-perks").innerHTML = AIO_BENEFITS.map(b => `<button type="button" class="cp" onclick="this.classList.toggle('on')">${esc(b)}</button>`).join("");
  document.getElementById("lb-salary-date").value = new Date().toLocaleDateString("fa-IR");
  picker = renderPickerMap("pick-map", {
    onPick(latlng) {
      pinned = latlng;
      document.getElementById("coord").innerHTML = `مختصات: <b>${latlng.lat.toFixed(5)}</b> , <b>${latlng.lng.toFixed(5)}</b> ✓`;
    }
  });
  /* نوع انتخاب‌شده هنگام ثبت‌نام (نوع آزمایشگاه یا انواع شرکت) */
  const ct = E().centerType, cts = E().companyTypes || [];
  const pre = co ? cts[0] : ct;
  if (pre) { const s = document.getElementById("lb-kind"); s.dataset.pre = pre; }
  if (!(E().labs || []).length) document.getElementById("lb-name").value = E().name || "";
  restoreLabDraft();
}

function renderMyLabs() {
  const labs = E().labs || [];
  const box = document.getElementById("my-labs-panel");
  box.style.display = labs.length ? "" : "none";
  box.innerHTML = `<h2>مراکز ثبت‌شده‌ی من</h2>` + labs.map(l => `
    <div class="order-item">
      <span class="oi-code" style="background:${l.color};color:#fff">${l.logo ? `<img src="${l.logo}" alt="" style="width:28px;height:28px;border-radius:6px;object-fit:cover">` : esc(l.name.charAt(0))}</span>
      <div class="oi-body"><b>${esc(l.name)} ${l.verified ? "✓" : ""}</b><small>${esc(l.type)} · ${esc(l.city)}</small></div>
      <span class="status ${l.status === "publish" ? "active" : "pending"}">${l.status === "publish" ? "منتشرشده" : "در انتظار تأیید"}</span>
      ${l.status === "publish" ? `<a class="btn btn-sm btn-ghost" href="${l.url}" target="_blank">مشاهده</a>` : ""}
      <label class="btn btn-sm btn-outline" style="cursor:pointer">لوگو<input type="file" accept="image/png,image/jpeg,image/webp" hidden onchange="uploadLogo(${l.id}, this)"></label>
      <button class="btn btn-sm btn-primary" onclick="editLab(${l.id})">ویرایش</button>
    </div>`).join("");
}

function editLab(id) {
  const l = (E().labs || []).find(x => x.id === id);
  editingLab = l ? l.id : 0;
  const set = (k, v) => { const el = document.getElementById(k); if (el) el.value = v == null ? "" : v; };
  document.getElementById("lb-form-title").textContent = l ? `ویرایش «${l.name}»` : "اطلاعات مرکز";
  document.getElementById("lb-submit").textContent = l ? "ذخیره تغییرات مرکز" : "ثبت مرکز و ارسال برای تأیید";
  document.getElementById("lb-cancel").style.display = l ? "" : "none";
  document.getElementById("lb-draft").style.display = l ? "none" : "";
  if (!l) { ["lb-name", "lb-address", "lb-about", "lb-salary", "lb-phone", "lb-email", "lb-website", "lb-staff"].forEach(k => set(k, "")); clearPin(); document.querySelectorAll("#lb-perks .cp, #lb-groups .cp").forEach(b => b.classList.remove("on")); fillKind(); restoreLabDraft(); return; }
  fillLab(l);
  document.getElementById("lb-name").scrollIntoView({ behavior: "smooth", block: "center" });
}
function fillLab(l) {
  const set = (k, v) => { const el = document.getElementById(k); if (el) el.value = v == null ? "" : v; };
  set("lb-name", l.name); set("lb-address", l.address); set("lb-about", l.about); set("lb-salary", l.avgSalary || "");
  set("lb-phone", l.phone); set("lb-email", l.email); set("lb-website", l.website); set("lb-staff", l.staff || "");
  set("lb-sector", l.sector); set("lb-size", l.size);
  document.querySelectorAll("#lb-groups .cp").forEach(b => b.classList.toggle("on", (l.groups || []).includes(b.dataset.g)));
  const ks = document.getElementById("lb-kind"); ks.value = ""; ks.dataset.pre = Auth.persona === "company" ? ((l.companyTypes || [])[0] || "") : (l.labType || "");
  fillKind();
  set("lb-prov", l.provinceId); document.getElementById("lb-prov").dispatchEvent(new Event("change")); set("lb-city", l.city);
  document.querySelectorAll("#lb-perks .cp").forEach(b => b.classList.toggle("on", (l.perks || []).includes(b.textContent)));
  if (picker && l.lat) picker.setPin(l.lat, l.lng);
  previewSalary();
}

/* دسته سازمان وابسته به نوع سازمان و حوزه‌های فعالیت */
const KIND_BY_GROUP = { genetics: "genetics", pathology: "pathology" };
function fillKind() {
  const co = Auth.persona === "company";
  const groups = [...document.querySelectorAll("#lb-groups .cp.on")].map(b => b.dataset.g);
  let list = Tax.list(co ? "companyTypes" : "labTypes").slice();
  const hint = !co && groups.length && groups.every(g => KIND_BY_GROUP[g] && KIND_BY_GROUP[g] === KIND_BY_GROUP[groups[0]]) ? KIND_BY_GROUP[groups[0]] : "";
  if (hint) list.sort((a, b) => (b.id === hint) - (a.id === hint));
  const sel = document.getElementById("lb-kind"), prev = sel.value || sel.dataset.pre || "";
  sel.innerHTML = `<option value="">${groups.length ? "انتخاب کنید" : "اول حوزه‌ی فعالیت را انتخاب کنید"}</option>` + list.map(t => `<option value="${esc(t.id)}">${esc(t.name)}</option>`).join("");
  sel.disabled = !groups.length;
  sel.value = list.some(t => t.id === prev) ? prev : (hint || "");
  const h = document.getElementById("lb-kind-hint"); if (h) h.textContent = co ? "(نوع شرکت)" : "(نوع آزمایشگاه)";
}

function goToCity() {
  const p = provinceById(document.getElementById("lb-prov").value);
  if (p && picker) picker.goTo(p.lat, p.lng, 11);
}
function locateMe() {
  if (!navigator.geolocation) { toast("مرورگر شما موقعیت‌یابی را پشتیبانی نمی‌کند"); return; }
  navigator.geolocation.getCurrentPosition(
    pos => { picker.setPin(pos.coords.latitude, pos.coords.longitude); toast("موقعیت فعلی شما روی نقشه پین شد"); },
    () => toast("دسترسی به موقعیت داده نشد"));
}
function clearPin() { if (picker) picker.clear(); pinned = null; document.getElementById("coord").textContent = "مختصات: هنوز انتخاب نشده"; }
function previewSalary() {
  const inp = document.getElementById("lb-salary");
  let v = parseFloat(inp.value);
  /* حقوق منفی یا غیرواقعی پذیرفته نمی‌شود */
  if (v < 0) { inp.value = ""; v = NaN; toast("میانگین حقوق نمی‌تواند منفی باشد"); }
  if (v > 500) { inp.value = 500; v = 500; }
  const box = document.getElementById("salary-preview");
  if (!v) { document.getElementById("sp-val").textContent = "—"; document.getElementById("sp-cmp").textContent = ""; box.classList.remove("on"); return; }
  box.classList.add("on");
  document.getElementById("sp-val").textContent = fa(v);
  const withSal = AIO_LABS.filter(l => l.avgSalary);
  if (!withSal.length) { document.getElementById("sp-cmp").textContent = ""; return; }
  const market = withSal.reduce((s, l) => s + l.avgSalary, 0) / withSal.length;
  const diff = Math.round((v - market) / market * 100);
  document.getElementById("sp-cmp").innerHTML = diff >= 0
    ? `<i class="up">▲ ${fa(Math.abs(diff))}٪ بالاتر از میانگین بازار (${fa(market.toFixed(1))} م.ت)</i>`
    : `<i class="down">▼ ${fa(Math.abs(diff))}٪ پایین‌تر از میانگین بازار (${fa(market.toFixed(1))} م.ت)</i>`;
}

function labForm() {
  const v = id => document.getElementById(id).value.trim();
  const co = Auth.persona === "company", kind = v("lb-kind"), kt = Tax.find(co ? "companyTypes" : "labTypes", kind);
  const groups = [...document.querySelectorAll("#lb-groups .cp.on")].map(b => b.dataset.g);
  /* دسته‌ی قدیمی (orgKind) برای فیلترهای موجود از نوع تازه ساخته می‌شود */
  const orgKind = co ? (["manufacturer", "importer", "distributor"].includes(kind) ? kind : "distributor") : (["research", "university"].includes(kind) ? "research" : "clinical");
  return { name: v("lb-name"), orgType: co ? "company" : "lab", type: kt ? kt.name : "", sector: v("lb-sector"), orgKind, size: v("lb-size"),
    groups, labType: co ? "" : kind, companyTypes: co && kind ? [kind] : [],
    staff: v("lb-staff"), provinceId: v("lb-prov"), city: v("lb-city"), address: v("lb-address"),
    phone: v("lb-phone"), email: v("lb-email"), website: v("lb-website"), about: v("lb-about"), avgSalary: v("lb-salary"),
    lat: pinned ? pinned.lat : 0, lng: pinned ? pinned.lng : 0, perks: [...document.querySelectorAll("#lb-perks .cp.on")].map(b => b.textContent) };
}
/* پیش‌نویس فرم ثبت مرکز روی سرور (بدون اعتبارسنجی) */
async function saveLabDraft(btn) {
  const r = await busy(btn, () => API.post("employer/lab-draft", { lab: labForm() }));
  E().labDraft = Object.assign(labForm(), { saved: r.saved });
  toast("پیش‌نویس ذخیره شد ✓ هر وقت برگردید، فرم از همین‌جا ادامه پیدا می‌کند");
  const n = document.getElementById("lb-draft-note"); if (n) n.innerHTML = `آخرین پیش‌نویس: ${esc(r.saved)} · <button type="button" class="btn btn-sm btn-ghost" onclick="dropLabDraft(this)">حذف پیش‌نویس</button>`;
}
async function dropLabDraft(btn) {
  await busy(btn, () => API.post("employer/lab-draft", { lab: {} }));
  E().labDraft = null; editLab(0); toast("پیش‌نویس حذف شد");
}
function restoreLabDraft() {
  const d = E().labDraft;
  const n = document.getElementById("lb-draft-note");
  if (!d || editingLab) { if (n) n.innerHTML = ""; return; }
  fillLab(d);
  if (n) n.innerHTML = `پیش‌نویس ذخیره‌شده (${esc(d.saved || "")}) بارگذاری شد · <button type="button" class="btn btn-sm btn-ghost" onclick="dropLabDraft(this)">حذف پیش‌نویس</button>`;
}

async function submitLab(btn) {
  const v = id => document.getElementById(id).value.trim();
  if (!v("lb-name")) { toast("نام مرکز را وارد کنید"); focusField("lb-name"); return; }
  if (!v("lb-prov")) { toast("استان مرکز را انتخاب کنید"); focusField("lb-prov"); return; }
  if (!v("lb-city")) { toast("شهر مرکز را انتخاب کنید"); focusField("lb-city"); return; }
  if (!document.querySelector("#lb-groups .cp.on")) { toast("حوزه‌ی فعالیت را انتخاب کنید"); focusField("lb-groups"); return; }
  if (!v("lb-kind")) { toast("دسته‌ی سازمان را انتخاب کنید"); focusField("lb-kind"); return; }
  const sal = parseFloat(v("lb-salary"));
  if (!(sal > 0) || sal > 500) { toast("میانگین حقوق را درست وارد کنید (عدد مثبت، میلیون تومان)"); focusField("lb-salary"); return; }
  if (!/^0\d{9,10}$/.test(v("lb-phone").replace(/[۰-۹]/g, d => "۰۱۲۳۴۵۶۷۸۹".indexOf(d)).replace(/[\s-]/g, ""))) { toast("تلفن سازمان را با پیش‌شماره وارد کنید"); focusField("lb-phone"); return; }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v("lb-email"))) { toast("ایمیل سازمان را وارد کنید"); focusField("lb-email"); return; }
  if (!pinned) { toast("لطفاً موقعیت مرکز را روی نقشه پین کنید"); focusField("pick-map"); return; }
  try {
    const r = await busy(btn, () => API.post("employer/lab", { lab: Object.assign(labForm(), { id: editingLab }) }));
    toast(editingLab ? "تغییرات مرکز ذخیره شد ✓" : "مرکز ثبت شد ✓ پس از تأیید کارشناسان، روی نقشه سراسری نمایش داده می‌شود");
    if (!editingLab) { E().labDraft = null; restoreLabDraft(); }
    editLab(0);
    renderAll();
    if (!r.id) return;
    EmpTalent.adapter.setOrgId(r.id);
    EmpTalent.orgProfile(document.getElementById("org-profile"));
    EmpTalent.products(document.getElementById("org-products"));
    showSec("orgprofile");
  } catch (err) { apiFieldError(err, { name: "lb-name", prov: "lb-prov", city: "lb-city", map: "pick-map", phone: "lb-phone", email: "lb-email" }); }
}

async function uploadLogo(id, inp) {
  const f = inp.files[0]; if (!f) return;
  if (f.size > 2 * 1024 * 1024) { toast("حجم لوگو باید کمتر از ۲ مگابایت باشد"); return; }
  await busy(inp.parentElement, () => API.upload("employer/lab/" + id + "/logo", f)).finally(() => inp.value = "");
  toast("لوگوی مرکز ذخیره شد ✓"); renderMyLabs();
}

/* ================== ویرایش آگهی / پوزیشن (فرم ساخت‌یافته) ================== */
function editJob(id) {
  showSec("post");
  posForm.load(id);
}

function renderJobs() { HiringEmp.renderJobs(); }   /* ۱۴۰۵/۰۹: آگهی‌های من + متقاضیان هر آگهی (hiring-employer.js) */
async function jobAction(id, action, btn) {
  if (action === "close" && !confirm("این آگهی بسته شود؟ دیگر در سایت نمایش داده نمی‌شود.")) return;
  await busy(btn, () => API.post("employer/job/" + id + "/status", { action }));
  toast(action === "close" ? "آگهی بسته شد" : "آگهی تمدید شد و پس از تأیید دوباره منتشر می‌شود");
  renderAll();
}

/* ================== متقاضیان (فرایند کامل در applications.js) ================== */
function fillJobFilter() {}   /* فیلترها در hiring-employer.js */
function renderApplicants() { HiringEmp.renderOverview(); }   /* ۱۴۰۵/۰۹: پیشخوان + نمای قیف کامل (hiring-employer.js) */
async function setAppStatus(id, status, el) {
  try { await busy(el, () => API.post("applications/" + id + "/action", { status })); toast("وضعیت درخواست به‌روز و به متقاضی اطلاع داده شد ✓"); renderAll(); }
  catch (e) { renderApplicants(); }
}

async function viewResume(uid, appId) {
  try {
    const r = await API.get("employer/resume/" + uid);
    const x = r.resume;
    if (appId) { const a = (E().applicants || []).find(y => y.id === appId); if (a && a.status === "sent") API.post("employer/application/" + appId, { status: "seen" }).then(() => renderApplicants()).catch(() => {}); }
    const row = (k, v) => v ? `<div class="row"><span>${k}</span><b>${v}</b></div>` : "";
    const app = appId ? (E().applicants || []).find(y => y.id === appId) : null;
    aioModal(`<h2>${esc(x.name)}</h2><p class="muted">${esc(x.title)}${x.volunteer ? " · " + esc(x.volunteer) : ""}</p>
      ${row("شهر", esc(x.city))}${row("سابقه", esc(x.experience))}${row("مدرک", esc([x.degree, x.field].filter(Boolean).join(" — ")))}
      ${row("حقوق موردانتظار", esc(x.salary))}${row("مهارت‌ها", esc((x.skills || []).join("، ")))}${row("دستگاه‌ها", esc((x.devices || []).join("، ")))}
      ${row("گواهی‌ها", esc((x.certs || []).join("، ")))}${row("تیپ شخصیتی", esc(x.mbti))}
      ${row("ایمیل", x.email ? `<a href="mailto:${esc(x.email)}" dir="ltr">${esc(x.email)}</a>` : "")}${row("موبایل", x.phone ? `<a href="tel:${esc(x.phone)}" dir="ltr">${esc(x.phone)}</a>` : "")}
      ${x.summary ? `<p style="margin-top:12px;line-height:2">${esc(x.summary)}</p>` : ""}
      ${app && app.note ? `<div class="notice-box info" style="margin-top:12px"><b>پیام متقاضی:</b> ${esc(app.note)}</div>` : ""}
      <div class="modal-actions">${x.file ? `<a class="btn btn-outline" href="${x.file}" target="_blank">دانلود فایل رزومه</a>` : ""}</div>`);
  } catch (e) { if (e.data && e.data.needPlan) setTimeout(() => showSec("pricing"), 1200); }
}

/* ================== دوره‌های آموزشی من ================== */
function renderTraining() { HiringEmp.renderTraining(); }   /* ۱۴۰۵/۰۹: آموزش پرسنل و مدارک الزامی (hiring-employer.js) */
async function deleteCreated(id, btn) {
  if (!confirm("این دوره حذف شود؟")) return;
  await busy(btn, () => MyCreated.remove(id));
  renderTraining(); toast("حذف شد");
}

/* ================== خدمات، اشتراک و سفارش‌ها ================== */
function initEmployerServices() {
  document.getElementById("emp-matching").innerHTML = servicesOf("matching").map(x => serviceCardHTML(x)).join("");
  document.getElementById("emp-branding").innerHTML = servicesOf("branding").map(x => serviceCardHTML(x)).join("");
  document.getElementById("emp-hiring").innerHTML = servicesOf("hiring").map(x => serviceCardHTML(x)).join("");
  document.getElementById("emp-reports").innerHTML = servicesOf("report").map(x => serviceCardHTML(x, { cta: "دریافت گزارش" })).join("");
  document.getElementById("emp-posting").innerHTML = servicesOf("posting").map(x => serviceCardHTML(x)).join("");
  document.getElementById("emp-plans").innerHTML = AIO_SERVICES.filter(x => x.plan && x.payer === "lab").map(x => `
    <div class="price-card ${x.highlight ? "featured" : ""}">
      ${x.highlight ? '<span class="plan-badge">پیشنهاد آیولب</span>' : ""}
      <h3>${esc(x.title.replace("اشتراک سالانه ", ""))}</h3>
      <div class="price">${x.price ? fa(x.price) : "رایگان"}</div><div class="per">تومان / ${esc(x.unit || "سالانه")}</div>
      <ul>${(x.features || []).map(f => `<li>${esc(f)}</li>`).join("")}</ul>
      <button class="btn ${x.highlight ? "btn-primary" : "btn-outline"} btn-block" onclick="orderService('${x.code}', this)">انتخاب پلن</button>
    </div>`).join("") + `
    <div class="price-card"><h3>سازمانی</h3><div class="price">تماس بگیرید</div><div class="per">ویژه بیمارستان‌ها و زنجیره‌ای‌ها</div>
      <ul><li>آگهی نامحدود</li><li>دسترسی کامل بانک رزومه</li><li>معرفی نیروی گزینش‌شده</li><li>مدیر حساب اختصاصی</li></ul>
      <button class="btn btn-outline btn-block" onclick="requestConsult(this)">درخواست مشاوره</button></div>`;
}
async function requestConsult(btn) {
  const me = E();
  await busy(btn, () => API.post("contact", { kind: "consult", name: me.name, contact: me.phone || me.email, topic: "اشتراک سازمانی کارفرما", message: "درخواست مشاوره برای اشتراک سازمانی از پنل کارفرما.", role: "employer" }));
  toast("درخواست مشاوره ثبت شد ✓ کارشناسان ما با شما تماس می‌گیرند");
}
function renderEmployerOrders() {
  const box = document.getElementById("emp-orders");
  if (!box) return;
  const list = MyOrders.all();
  box.innerHTML = list.length ? list.map((o, i) => `
    <div class="order-item">
      <span class="oi-code">${esc(o.code)}</span>
      <div class="oi-body"><b>${esc(o.title)}</b><small>${esc(o.unit)} · ثبت: ${o.date} · شماره ${fa(o.number)}</small></div>
      <span class="status ${o.status}">${o.statusText}</span>
      <span class="oi-price">${o.price === 0 ? "رایگان" : fa(o.price) + " تومان"}</span>
      ${o.status === "pending" ? `<a class="btn btn-sm btn-primary" href="${o.payUrl}">پرداخت</a><button class="btn btn-sm btn-ghost" onclick="cancelOrder(${i}, this)">لغو</button>` : ""}
    </div>`).join("")
    : `<p class="muted">هنوز سفارشی ثبت نکرده‌اید. از بخش‌های <a href="#matching" onclick="showSec('matching')">تطبیق هوشمند</a>،
       <a href="#branding" onclick="showSec('branding')">برند کارفرمایی</a> یا <a href="#hiring" onclick="showSec('hiring')">استخدام کامل</a> شروع کنید.</p>`;
  renderAllLite();
}
function renderAllLite() {
  const c = (E().credits) || {};
  const strip = `<span>اعتبار آگهی عادی: ${fa(c.job || 0)}</span><span>ویژه: ${fa(c.featured || 0)}</span><span>فوری: ${fa(c.urgent || 0)}</span>`;
  const el = document.getElementById("emp-credits"); if (el) el.innerHTML = strip;
}
async function cancelOrder(i, btn) {
  if (!confirm("این سفارش لغو شود؟")) return;
  await busy(btn, () => MyOrders.remove(i));
  renderEmployerOrders(); toast("سفارش لغو شد");
}
