let ans = [], i = 0;

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("m-total").textContent = fa(AIO_MBTI_QUESTIONS.length);
  const prev = MyMBTI.get();
  if (prev && AIO_MBTI_TYPES[prev.type]) document.getElementById("prev-result").innerHTML =
    `<div class="prev-note">نتیجه قبلی شما: <b>${prev.type}</b> — ${AIO_MBTI_TYPES[prev.type].name}
     <a href="#m-res" onclick="showResult(MyMBTI.get());return false">مشاهده دوباره</a></div>`;
});

function start() {
  ans = new Array(AIO_MBTI_QUESTIONS.length).fill(null);
  i = 0;
  document.getElementById("m-intro").style.display = "none";
  document.getElementById("m-run").style.display = "";
  show();
}

function show() {
  const q = AIO_MBTI_QUESTIONS[i];
  document.getElementById("m-now").textContent = fa(i + 1);
  document.getElementById("m-fill").style.width = ((i + 1) / AIO_MBTI_QUESTIONS.length * 100) + "%";
  document.getElementById("m-q").textContent = q.q;
  const a = document.getElementById("opt-a"), b = document.getElementById("opt-b");
  a.textContent = q.a; b.textContent = q.b;
  a.classList.toggle("sel", ans[i] === "a");
  b.classList.toggle("sel", ans[i] === "b");
}

function answer(v) {
  ans[i] = v;
  if (i < AIO_MBTI_QUESTIONS.length - 1) { i++; show(); }
  else compute();
}

function back() { if (i > 0) { i--; show(); } }

function compute() {
  const score = { E: 0, I: 0, S: 0, N: 0, T: 0, F: 0, J: 0, P: 0 };
  AIO_MBTI_QUESTIONS.forEach((q, k) => {
    if (!ans[k]) return;
    const pair = q.d.split("");             // "EI" -> ["E","I"]
    score[ans[k] === "a" ? pair[0] : pair[1]]++;
  });
  const type = (score.E >= score.I ? "E" : "I") + (score.S >= score.N ? "S" : "N") +
               (score.T >= score.F ? "T" : "F") + (score.J >= score.P ? "J" : "P");
  const res = { type, score, date: faDate() };
  showResult(res);
  if (Auth.user) MyMBTI.set(res).then(() => toast("نتیجه در پروفایل شما ذخیره شد ✓")).catch(e => toast(e.message));
  else toast("برای ذخیره‌ی نتیجه روی رزومه، وارد حساب شوید");
}

function pct(a, b) { return Math.round(a / Math.max(1, a + b) * 100); }

function showResult(res) {
  const t = AIO_MBTI_TYPES[res.type], s = res.score;
  const r = Auth.persona === "seeker" ? MyResume.get() : {}, roles = r.targetRoles || [];
  document.getElementById("m-intro").style.display = "none";
  document.getElementById("m-run").style.display = "none";
  const box = document.getElementById("m-res");
  box.style.display = "";
  box.innerHTML = `
    <div class="mbti-hero">
      <div class="mh-type">${res.type}</div>
      <h1>${t.name}</h1>
      <p>${t.short}</p>
    </div>
    <h2>چهار ترجیح شما</h2>
    <p class="muted" style="font-size:13px;margin-bottom:12px">هر ردیف دو سر دارد و جمع آن‌ها ۱۰۰٪ است. سمتی که پررنگ و زیرش خط است، ترجیح شماست.</p>
    <div class="mbti-bars">
      ${bar("برون‌گرا (E)", "درون‌گرا (I)", pct(s.E, s.I))}
      ${bar("حسی (S)", "شهودی (N)", pct(s.S, s.N))}
      ${bar("منطقی (T)", "احساسی (F)", pct(s.T, s.F))}
      ${bar("قضاوتی (J)", "ادراکی (P)", pct(s.J, s.P))}
    </div>
    <div class="mbti-fit">
      <h2>محیط‌های کاری هم‌خوان با تیپ شما</h2>
      <div class="fit-chips">${t.fit.map(f => `<span>${f}</span>`).join("")}</div>
      <div class="mbti-why"><b>این پیشنهاد از کجا آمده؟</b>
        <p>فقط از پاسخ‌های شما به همین ${fa(AIO_MBTI_QUESTIONS.length)} سؤال؛ نه از رزومه یا مدرک شما:</p>
        <ul>${res.type.split("").map(l => `<li><b>${WHY[l][0]}</b>: ${WHY[l][1]}</li>`).join("")}</ul>
        <p>این فهرست درباره‌ی «فضای کاری» است، نه سمت شما.${roles.length ? ` عنوان شغلی رزومه‌ی شما <b>${roles.map(x => TUI.e(TUI.name.role(x))).join("، ")}</b> است و آگهی‌ها و دوره‌ها بر همان اساس پیشنهاد می‌شوند، نه تیپ شخصیتی.` : ""}</p></div>
      <div class="fit-jobs" id="fit-jobs"></div>
    </div>
    <div class="mbti-privacy">
      <label class="check-item"><input type="checkbox" id="show-emp" ${ME() && ME().mbtiPublic ? "checked" : ""} onchange="togglePrivacy()">
        نمایش تیپ شخصیتی من به کارفرمایان روی پروفایل</label>
    </div>
    <div class="res-actions">
      <a class="btn btn-outline" href="/assessment/">رفتن به خودارزیابی مهارت</a>
      <a class="btn btn-primary" href="/dashboard/#resume">مشاهده رزومه من</a>
    </div>`;

  /* آگهی‌ها: اگر رزومه عنوان شغلی دارد بر اساس رزومه، وگرنه بر اساس تیپ */
  const matched = roles.length ? AioRole.rankJobs(r, AIO_JOBS.filter(j => j.req)).filter(AioRole.fits).slice(0, 3).map(x => x.job)
    : AIO_JOBS.filter(j => t.fit.some(f => j.title.includes(f.split(" ")[0]) || (dept(j.dept) || { name: "" }).name.includes(f.split(" ")[0]))).slice(0, 3);
  document.getElementById("fit-jobs").innerHTML = matched.length
    ? `<h3>${roles.length ? "آگهی‌های متناسب با رزومه‌ی شما" : "آگهی‌های فعال مرتبط"}</h3><div class="job-grid">${matched.map(jobCardHTML).join("")}</div>` : "";
}

/* معنی هر حرف در محیط آزمایشگاه */
const WHY = {
  E: ["برون‌گرا", "از کار با مراجع و همکار انرژی می‌گیرید؛ پذیرش، هماهنگی و سرپرستی."],
  I: ["درون‌گرا", "کار متمرکز و کم‌وقفه را ترجیح می‌دهید؛ کار پشت دستگاه، لام یا میز فنی."],
  S: ["حسی", "به جزئیات و روال مشخص تکیه می‌کنید؛ کار روتین دقیق و دستورالعمل‌محور."],
  N: ["شهودی", "به الگو و ایده‌ی تازه علاقه دارید؛ پژوهش، توسعه‌ی روش و ژنتیک."],
  T: ["منطقی", "با معیار و عدد تصمیم می‌گیرید؛ کنترل کیفیت، عیب‌یابی و مدیریت فنی."],
  F: ["احساسی", "حال طرف مقابل برایتان مهم است؛ نمونه‌گیری، جوابدهی و آموزش."],
  J: ["قضاوتی", "برنامه و نظم را دوست دارید؛ مستندسازی، ممیزی و کار زمان‌بندی‌شده."],
  P: ["ادراکی", "با تغییر و کار پیش‌بینی‌نشده راحت‌ترید؛ پشتیبانی، میدان و پروژه."]
};
/* هر دو سر با درصد خودش؛ رنگ از سمت ترجیح غالب پر می‌شود. ۵۰–۵۰ یعنی ترجیح روشنی نیست */
function bar(a, b, p) {
  const A = p >= 50;
  return `<div class="mb-row">
    <span class="mb-side ${A ? "win" : ""}">${a}<b>${fa(p)}٪</b></span>
    <div class="mb-track" role="img" aria-label="${a} ${fa(p)} درصد، ${b} ${fa(100 - p)} درصد"><i class="${A ? "win" : ""}" style="width:${p}%"></i><i class="${A ? "" : "win"}" style="width:${100 - p}%"></i></div>
    <span class="mb-side end ${A ? "" : "win"}">${b}<b>${fa(100 - p)}٪</b></span>
  </div>${p === 50 ? '<p class="mb-even">در این مورد ترجیح روشنی ندارید؛ هر دو سر برابرند.</p>' : ""}`;
}

async function togglePrivacy() {
  const cb = document.getElementById("show-emp"), on = cb.checked;
  if (!Auth.user) { cb.checked = false; toast("برای نمایش نتیجه به کارفرمایان ابتدا وارد شوید"); setTimeout(() => location.href = loginUrl(), 1200); return; }
  try { await API.post("me/mbti-public", { on }); } catch (e) { cb.checked = !on; return; }
  toast(on ? "تیپ شخصیتی شما برای کارفرمایان نمایش داده می‌شود" : "تیپ شخصیتی شما مخفی شد");
}
