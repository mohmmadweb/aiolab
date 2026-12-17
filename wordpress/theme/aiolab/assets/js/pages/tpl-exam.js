let EX = null, answers = [], idx = 0, timeLeft = 0, timerId = null, endAt = 0;
const secPerQ = () => +EX.secPerQ || AIO_SEC_PER_Q;

document.addEventListener("DOMContentLoaded", () => {
  EX = AIO_EXAMS.find(e => e.id === Number(qs("id"))) || ((ME() && ME().myExams) || []).find(e => e.id === Number(qs("id")));
  if (!EX) { document.getElementById("intro").innerHTML = `<h2>این آزمون در دسترس نیست</h2><a class="btn btn-primary" href="${P.exams}">همه‌ی آزمون‌ها</a>`; return; }
  const l = lab(EX.authorLabId) || { name: "آیولب" };
  document.getElementById("i-badge").innerHTML = badgeHTML(EX.badge);
  document.getElementById("i-title").textContent = EX.title;
  document.getElementById("bc-exam").textContent = EX.title;
  document.getElementById("i-by").textContent = "طراح آزمون: " + (EX.by || l.name) + (!EX.by && l.verified ? " ✓" : "");
  document.getElementById("i-desc").textContent = EX.desc;
  document.getElementById("i-meta").innerHTML = `
    <div><b>${fa(EX.qCount)}</b><span>سؤال چندگزینه‌ای</span></div>
    <div><b>${fa(secPerQ())} ثانیه</b><span>زمان هر سؤال</span></div>
    <div><b>${fa(EX.passScore)}٪</b><span>حد نصاب قبولی</span></div>
    <div><b>${EX.level}</b><span>سطح آزمون</span></div>
    <div><b>${EX.price ? fa(EX.price) + " تومان" : "رایگان"}</b><span>هزینه شرکت</span></div>`;
  document.getElementById("i-sec").textContent = fa(secPerQ());
  const mine = ((ME() && ME().exams) || {})[EX.id];
  const cert = MyCerts.all().find(c => c.type === "exam" && c.refId === EX.id);
  const note = document.createElement("div");
  if (cert) note.innerHTML = `<div class="notice-box ok">شما این آزمون را با نمره‌ی ${fa(cert.score)}٪ قبول شده‌اید — کد گواهی <a href="${cert.verify}" dir="ltr">${cert.code}</a></div>`;
  else if (mine && mine.attempts) note.innerHTML = `<div class="notice-box info">آخرین نمره‌ی شما: ${fa(mine.lastScore)}٪ — امکان شرکت مجدد ${fa(EX.retakeDays)} روز پس از آخرین تلاش فراهم است.</div>`;
  if (note.innerHTML) document.getElementById("i-meta").after(note);
});

let TOKEN = "", QS = [];
async function startExam() {
  if (!Auth.user) { toast("برای شرکت در آزمون ابتدا وارد حساب شوید"); setTimeout(() => location.href = loginUrl(), 1200); return; }
  const btn = window.event && window.event.target && window.event.target.closest ? window.event.target.closest("button") : null;
  let r;
  try { r = await busy(btn, () => API.post("exams/" + EX.id + "/start")); }
  catch (e) {
    if (e.data && e.data.needPay) {
      const o = await API.post("orders", { exam_id: EX.id });
      if (o.checkout) setTimeout(() => location.href = o.checkout, 900);
    }
    return;
  }
  TOKEN = r.token; QS = r.questions;
  EX.questions = QS; EX.secPerQ = r.secPerQ;
  answers = new Array(QS.length).fill(-1);
  document.getElementById("intro").style.display = "none";
  document.getElementById("runner").style.display = "";
  document.getElementById("q-total").textContent = fa(EX.questions.length);
  startQ(0);
  const top = document.getElementById("runner").getBoundingClientRect().top + window.scrollY - 90;
  window.scrollTo({ top: Math.max(0, top) });
}

/* زمان‌سنج هر سؤال جدا؛ بر اساس ساعت واقعی تا با کند شدن مرورگر در پس‌زمینه عقب نیفتد */
function startQ(i) {
  showQ(i);
  endAt = Date.now() + secPerQ() * 1000;
  clearInterval(timerId); tick(); timerId = setInterval(tick, 200);
}
function tick() {
  timeLeft = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
  const t = document.getElementById("timer");
  t.textContent = fa(timeLeft) + " ثانیه";
  t.classList.toggle("warn", timeLeft <= 5);
  document.getElementById("q-time").style.width = Math.max(0, (endAt - Date.now()) / (secPerQ() * 10)) + "%";
  if (Date.now() >= endAt) nextQ();
}
function nextQ() { clearInterval(timerId); idx < EX.questions.length - 1 ? startQ(idx + 1) : finishExam(); }

function showQ(i) {
  idx = Math.max(0, Math.min(EX.questions.length - 1, i));
  const q = EX.questions[idx];
  document.getElementById("q-now").textContent = fa(idx + 1);
  document.getElementById("eb-fill").style.width = ((idx + 1) / EX.questions.length * 100) + "%";
  document.getElementById("q-text").textContent = q.q;
  document.getElementById("q-options").innerHTML = q.options.map((o, k) => `
    <label class="q-opt ${answers[idx] === k ? "sel" : ""}">
      <input type="radio" name="opt" ${answers[idx] === k ? "checked" : ""} onchange="pick(${k})">
      <span class="q-key">${"۱۲۳۴۵۶"[k]}</span><span>${esc(o)}</span>
    </label>`).join("");
  document.getElementById("q-next").textContent = idx === EX.questions.length - 1 ? "پایان و ثبت پاسخ‌ها" : "سؤال بعدی";
  document.getElementById("q-nav").innerHTML = EX.questions.map((_, k) =>
    `<span class="qn ${k === idx ? "cur" : ""} ${answers[k] > -1 ? "done" : ""}">${fa(k + 1)}</span>`).join("");
}

function pick(k) { answers[idx] = k; showQ(idx); }

let finishing = false;
async function finishExam() {
  if (finishing) return;
  finishing = true;
  clearInterval(timerId);
  let r;
  try { r = await API.post("exams/" + EX.id + "/submit", { token: TOKEN, answers: answers.map(a => a === -1 ? null : a) }); }
  catch (e) {
    toast(e.message); finishing = false;
    document.getElementById("q-next").textContent = "ثبت دوباره‌ی پاسخ‌ها"; document.getElementById("q-next").onclick = () => finishExam();
    return;
  }
  const score = r.score, passed = r.pass;
  document.getElementById("runner").style.display = "none";
  document.getElementById("result").style.display = "";
  const issuer = (lab(EX.authorLabId) || {}).name || "آیولب";
  document.getElementById("res-hero").innerHTML = passed ? `
    <div class="rh pass">
      <div class="rh-icon">${badgeHTML(EX.badge)}</div>
      <h1>قبول شدید!</h1>
      <p>نمره شما <b>${fa(score)}٪</b> از حد نصاب <b>${fa(r.passScore)}٪</b></p>
      <div class="cert-strip">
        <b>گواهی «${esc(EX.title)}»</b>
        <span>به رزومه شما اضافه شد · کد رهگیری: <a href="${r.cert.verify}" dir="ltr">${r.cert.code}</a></span>
        <small>صادرکننده: ${esc(issuer)} — تأییدشده توسط آیولب</small>
      </div>
      <p class="rh-note">از این پس پروفایل شما نشان مهارت تأییدشده دارد و در فیلتر «دارای نشان مهارت» بانک رزومه کارفرمایان نمایش داده می‌شود.</p>
      <a class="btn btn-primary" href="${P.dashboard}#certs">گواهی‌های من</a>
    </div>` : `
    <div class="rh fail">
      <div class="rh-icon">${ICONS.doc}</div>
      <h1>${r.late ? "زمان آزمون به پایان رسیده بود" : "این بار نشد"}</h1>
      <p>نمره شما <b>${fa(score)}٪</b> — حد نصاب قبولی <b>${fa(r.passScore)}٪</b> است.</p>
      <p class="rh-note">این نمره در پروفایل عمومی شما نمایش داده نمی‌شود. می‌توانید پس از ${fa(EX.retakeDays || 7)} روز دوباره شرکت کنید. امتیاز این بخش در «مسیر ارتقاء شغلی» داشبورد شما ثبت شد.</p>
      <a class="btn btn-outline" href="${P.courses}?cat=${EX.dept === "management" ? "safety" : EX.dept}">دوره‌های آمادگی</a>
    </div>`;
  document.getElementById("res-breakdown").innerHTML = `
    <h2>مرور پاسخ‌ها</h2>
    ${QS.map((q, i) => {
      const ok = answers[i] === r.key[i];
      return `<div class="rb-item ${ok ? "ok" : "no"}">
        <div class="rb-q"><span>${fa(i + 1)}</span> ${esc(q.q)}</div>
        <div class="rb-a">
          <span class="rb-yours">پاسخ شما: ${answers[i] > -1 ? esc(q.options[answers[i]]) : "بی‌پاسخ"}</span>
          ${ok ? "" : `<span class="rb-right">پاسخ درست: ${esc(q.options[r.key[i]])}</span>`}
        </div>
      </div>`;
    }).join("")}`;
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function hash(s) { let h = 0; for (let i = 0; i < s.length; i++) h = (h << 5) - h + s.charCodeAt(i) | 0; return h; }
