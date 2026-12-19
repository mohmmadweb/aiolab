/* ثبت‌نام واقعی با چهار پرسونا: کارجو (باتجربه یا تازه‌کار)، آزمایشگاه، شرکت، آموزشگاه — ایمیل + رمز عبور */
let role = "seeker";
const HINTS = {
  seeker: "برای همه‌ی کسانی که در آزمایشگاه کار می‌کنند یا می‌خواهند کار کنند؛ از دانشجو و تازه‌کار تا مسئول فنی. وضعیت خود را پایین‌تر مشخص کنید.",
  student: "اولین تجربه‌ی کاری شماست؟ مسیر شما با کارآموزی، خودارزیابی و آزمون مهارت شروع می‌شود و نبود سابقه مانع ثبت رزومه نیست.",
  lab: "آزمایشگاه، بیمارستان یا مرکز پژوهشی: آگهی استخدام، بانک رزومه، یافتن محصول و تعمیرکار، و آموزش پرسنل.",
  company: "شرکت تولیدی، وارداتی، پخش یا خدماتی (تعمیر): معرفی شرکت و محصولات به آزمایشگاه‌ها، استخدام، تبلیغات و اسپانسری.",
  teacher: "مدرس یا آموزشگاه: ساخت دوره‌ی ویدئویی، متنی و اسلاید، برگزاری کلاس حضوری یا آنلاین، آزمون و گواهی.",
  teacherBiz: "آموزشگاه، دانشگاه یا مرکزی که دوره برگزار می‌کند؛ چند مدرس را زیر یک حساب مدیریت کنید."
};
const NAMES = {
  seeker: ["نام و نام خانوادگی", "مثلاً: علی رضایی"],
  lab: ["نام مرکز / آزمایشگاه", "مثلاً: آزمایشگاه نور"],
  company: ["نام شرکت", "مثلاً: شرکت زیست‌تجهیز"],
  teacher: ["نام و نام خانوادگی", "مثلاً: دکتر مریم احمدی"],
  teacherBiz: ["نام آموزشگاه / مرکز", "مثلاً: آموزشگاه علوم آزمایشگاهی پویا"]
};
/* نقش‌های قدیمی در لینک‌ها: employer → آزمایشگاه، supplier → شرکت، volunteer → کارجوی تازه‌کار */
const ROLE_ALIAS = { employer: "lab", supplier: "company", volunteer: "seeker" };
const $ = id => document.getElementById(id);
const stage = () => (document.querySelector("input[name=stage]:checked") || {}).value || "pro";
const acct = () => (document.querySelector("input[name=acct]:checked") || {}).value || "personal";

document.addEventListener("DOMContentLoaded", () => {
  if (Auth.user) { location.href = personaHome().href; return; }
  $("prov").innerHTML = `<option value="">استان خود را انتخاب کنید</option>` + AIO_PROVINCES.map(p => `<option value="${p.id}">${p.name}</option>`).join("");
  $("center-pick").innerHTML = Tax.list("labTypes").map(t => `<button type="button" class="cp" data-v="${esc(t.id)}" onclick="this.classList.toggle('on')">${esc(t.name)}</button>`).join("");
  $("prov-pick").innerHTML = AIO_PROVINCES.map(p => `<button type="button" class="cp" data-v="${esc(p.id)}" onclick="this.classList.toggle('on')">${esc(p.name)}</button>`).join("");
  $("ctype-pick").innerHTML = Tax.list("companyTypes").map(t =>
    `<button type="button" class="cp" data-v="${esc(t.id)}" title="${esc(t.desc || "")}" onclick="this.classList.toggle('on')">${esc(t.name)}</button>`).join("");
  $("job-role").innerHTML = `<option value="">بعداً در رزومه مشخص می‌کنم</option>` + AIO_ROLES.filter(x => x.id !== "intern").map(x => `<option value="${esc(x.id)}">${esc(x.name)}</option>`).join("");
  if (/^09\d{9}$/.test(qs("phone") || "")) $("phone").value = qs("phone");
  $("expo-ic").innerHTML = ICONS.machine;
  const q = qs("role");
  if (q === "volunteer") { const s = document.querySelector('input[name=stage][value=student]'); if (s) s.checked = true; }
  setRole(ROLE_ALIAS[q] || (NAMES[q] ? q : "seeker"));
  const alt = document.querySelector('.alt-link a[href="/login/"]');
  if (alt && qs("redirect")) alt.href = P.login + "?redirect=" + encodeURIComponent(qs("redirect"));
});

function setStage() { setRole("seeker"); }

function setRole(r) {
  role = r;
  ["seeker", "lab", "company", "teacher"].forEach(x => { const b = $("rb-" + x); if (b) b.classList.toggle("active", x === r); });
  const key = r === "seeker" && stage() === "student" ? "student" : (r === "teacher" && acct() === "business" ? "teacherBiz" : r);
  $("role-hint").textContent = HINTS[key];
  const [label, ph] = NAMES[key] || NAMES[r];
  $("name-label").textContent = label;
  $("name").placeholder = ph;
  const show = (id, on) => { const el = $(id); if (el) el.style.display = on ? "block" : "none"; };
  show("f-stage", r === "seeker");
  show("f-role", r === "seeker" && stage() === "pro");
  show("f-vol", r === "seeker" && stage() === "student");
  show("f-field", r === "lab");
  show("f-ctype", r === "company");
  show("f-acct", r === "teacher");
  show("f-prov", r !== "company");
  show("f-provs", r === "company");
  show("phone-note", r === "lab" || r === "company");
}
const picked = id => [...document.querySelectorAll("#" + id + " .cp.on")].map(b => b.dataset.v);

async function doRegister(e) {
  e.preventDefault();
  const m = $("form-msg");
  m.textContent = "";
  const types = [...document.querySelectorAll("#ctype-pick .cp.on")].map(b => b.dataset.v);
  if (role === "company" && !types.length) { m.textContent = "نوع شرکت را انتخاب کنید (یک یا چند مورد)."; m.className = "form-msg"; return; }
  if (role === "company" && !picked("prov-pick").length) { m.textContent = "استان‌های فعالیت شرکت را انتخاب کنید (یک یا چند مورد)."; m.className = "form-msg"; return; }
  if (role === "lab" && !picked("center-pick").length) { m.textContent = "نوع آزمایشگاه را انتخاب کنید (یک یا چند مورد)."; m.className = "form-msg"; return; }
  const btn = e.target.querySelector("button[type=submit]");
  try {
    const r = await busy(btn, () => API.post("auth/register", {
      role: role === "seeker" ? (stage() === "student" ? "volunteer" : "seeker") : role,
      name: $("name").value.trim(),
      email: $("email").value.trim(),
      phone: $("phone").value.trim(),
      password: $("pass").value,
      province: role === "company" ? (picked("prov-pick")[0] || "") : $("prov").value,
      provinces: role === "company" ? picked("prov-pick") : [],
      center_types: role === "lab" ? picked("center-pick") : [],
      company_types: types,
      acct: acct(),
      job_role: role === "seeker" && stage() === "pro" ? $("job-role").value : "",
      vol_status: $("vol-status") ? $("vol-status").value : "",
      redirect: qs("redirect") || ""
    }));
    m.textContent = "حساب شما ساخته شد؛ در حال انتقال…"; m.className = "form-msg ok";
    location.href = r.redirect;
  } catch (err) { m.textContent = err.message; m.className = "form-msg"; }
}
