/* ورود با موبایل (یا ایمیل / نام کاربری) و رمز عبور؛ بازیابی با کد پیامکی یا لینک ایمیل */
let role = "seeker";
const ROLE_ALIAS = { employer: "lab", supplier: "company", volunteer: "seeker" };
const $ = id => document.getElementById(id);
document.addEventListener("DOMContentLoaded", () => {
  if (Auth.user) { location.href = qs("redirect") || personaHome().href; return; }
  $("expo-ic").innerHTML = ICONS.machine;
  const r = qs("role");
  setRole(ROLE_ALIAS[r] || (["lab", "company", "teacher"].includes(r) ? r : "seeker"));
});
const regUrl = extra => { const red = qs("redirect"), q = new URLSearchParams(Object.assign(role === "seeker" ? {} : { role }, red ? { redirect: red } : {}, extra || {})).toString(); return P.register + (q ? "?" + q : ""); };

function setRole(r) {
  role = r;
  ["seeker", "lab", "company", "teacher"].forEach(x => { const b = $("rb-" + x); if (b) b.classList.toggle("active", x === r); });
  $("reg-link").href = regUrl();
  const h = $("login-hint");
  h.hidden = r !== "company";
  h.textContent = "شرکت‌ها با همین ورود، دستگاه‌ها و محصولات خود را در نمایشگاه دائمی تجهیزات تعریف می‌کنند.";
}

/* ارقام فارسی و عربی هم پذیرفته می‌شود */
const toEn = s => String(s || "").trim().replace(/[۰-۹]/g, d => "۰۱۲۳۴۵۶۷۸۹".indexOf(d)).replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d));
const isPhone = v => /^09\d{9}$/.test(v), isMail = v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
function msg(html, ok) { const m = $("login-msg"); m.hidden = !html; m.className = "auth-msg" + (ok ? " ok" : ""); m.innerHTML = html || ""; }

async function doLogin(e) {
  e.preventDefault();
  msg("");
  const id = toEn($("email").value);
  try {
    const r = await busy(e.target.querySelector("button[type=submit]"), () => API.post("auth/login", {
      login: id, password: $("pass").value, remember: $("remember") ? $("remember").checked : true, redirect: qs("redirect") || ""
    }));
    msg("ورود موفق؛ در حال انتقال…", true);
    location.href = r.redirect;
  } catch (err) {
    /* پیام عمداً نمی‌گوید حساب وجود دارد یا نه؛ راه ثبت‌نام و بازیابی هر دو نشان داده می‌شود */
    msg(esc(err.message) + (err.data && err.data.notFound ? ` اگر هنوز عضو نشده‌اید، اول ثبت‌نام کنید.
      <span class="am-act"><a class="btn btn-sm btn-primary" href="${esc(regUrl(isPhone(id) ? { phone: id } : {}))}">ثبت‌نام</a>
      <button type="button" class="btn btn-sm btn-outline" onclick="openReset()">بازیابی رمز</button></span>` : ""));
  }
}

/* ---------- بازیابی رمز ---------- */
let RS = null, rsT = null;
const SMS = () => !!AIO_CFG_.smsReset;   /* پیامک در «تنظیمات آیولب ← پیامک و ربات» پیکربندی شده است */
function openReset() {
  RS = { step: "id", id: toEn($("email").value) };
  $("login-form").hidden = true; $("reset-form").hidden = false; drawReset();
}
function closeReset() { clearInterval(rsT); $("reset-form").hidden = true; $("login-form").hidden = false; msg(""); }
function drawReset(err) {
  const b = $("reset-body"), er = err ? `<div class="auth-msg" role="alert">${esc(err)}</div>` : "";
  if (RS.step === "id") b.innerHTML = `<p class="sub">${SMS() ? "شماره موبایل یا ایمیلی را که با آن ثبت‌نام کرده‌اید وارد کنید. برای موبایل کد پیامکی و برای ایمیل لینک بازیابی فرستاده می‌شود."
      : "شماره موبایل یا ایمیلی را که با آن ثبت‌نام کرده‌اید وارد کنید؛ لینک تعیین رمز جدید به ایمیل حساب شما فرستاده می‌شود."}</p>
    <div class="form-field"><label for="rs-id">شماره موبایل یا ایمیل</label><input type="text" id="rs-id" value="${esc(RS.id)}" placeholder="09xxxxxxxxx یا example@mail.com" autocomplete="username" required></div>${er}
    <button class="btn btn-primary btn-block btn-lg" type="submit">ادامه</button>`;
  if (RS.step === "code") b.innerHTML = `<p class="sub">اگر حسابی با شماره <b dir="ltr">${esc(RS.id)}</b> وجود داشته باشد، کد ۵ رقمی به آن پیامک شد.</p>
    <div class="form-field"><label for="rs-code">کد پیامک‌شده</label><input type="text" id="rs-code" inputmode="numeric" maxlength="5" autocomplete="one-time-code" dir="ltr" required></div>
    <div class="form-field"><label for="rs-pass">رمز عبور جدید</label><input type="password" id="rs-pass" minlength="8" placeholder="حداقل ۸ کاراکتر" autocomplete="new-password" required></div>${er}
    <button class="btn btn-primary btn-block btn-lg" type="submit">ثبت رمز جدید</button>
    <button type="button" class="btn btn-ghost btn-block" id="rs-again"></button>`;
  if (RS.step === "mail") b.innerHTML = `<div class="auth-msg ok">${esc(RS.message)}</div>
    <p class="sub">اگر تا چند دقیقه نرسید، پوشه‌ی «هرزنامه / Spam» را هم ببینید.</p>
    <button type="button" class="btn btn-ghost btn-block" id="rs-again"></button>`;
  if (RS.step === "done") b.innerHTML = `<div class="auth-msg ok">رمز عبور جدید ثبت شد. حالا با همین رمز وارد شوید.</div>`;
  b.querySelectorAll("input[type=password]").forEach(addPassEye);
  clearInterval(rsT);
  const again = $("rs-again");
  if (again) {
    let n = 60; const t = () => { again.disabled = n > 0; again.textContent = n > 0 ? "ارسال دوباره تا " + fa(n) + " ثانیه دیگر" : "ارسال دوباره"; if (n-- <= 0) clearInterval(rsT); };
    t(); rsT = setInterval(t, 1000); again.onclick = () => sendReset(again);
  }
  const f = b.querySelector("input"); if (f) f.focus();
}
async function sendReset(btn) {
  try {
    const r = await busy(btn, () => API.post("auth/lost", { login: RS.id }));
    RS.step = r.via === "sms" ? "code" : "mail"; RS.message = r.message; drawReset();
  } catch (err) { drawReset(err.message); }
}
async function resetNext(e) {
  e.preventDefault();
  const btn = e.target.querySelector("button[type=submit]");
  if (RS.step === "id") {
    RS.id = toEn($("rs-id").value);
    if (!isPhone(RS.id) && !isMail(RS.id)) return drawReset("شماره موبایل ۱۱ رقمی یا ایمیل کامل وارد کنید.");
    return sendReset(btn);
  }
  if (RS.step === "code") {
    try {
      await busy(btn, () => API.post("auth/reset", { login: RS.id, pin: toEn($("rs-code").value), password: $("rs-pass").value }));
      RS.step = "done"; $("email").value = RS.id; $("pass").value = ""; drawReset();
    } catch (err) { drawReset(err.message); }
  }
}
