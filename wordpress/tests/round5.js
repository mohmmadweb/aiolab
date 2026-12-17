/* دور ۵ (آذر ۱۴۰۵): ورود/ثبت‌نام/بازیابی، رزومه و مسیر شغلی، ذخیره و درخواست، آزمون زمان‌دار، خدمات مرحله‌ای، پنهان‌بودن نام کاربری */
const { browser, page, login, check, done, BASE, SHOTS, newCtx, wp, testPhone } = require("./lib");
const LIVE = !BASE.includes("127.0.0.1"), PASS = "Round5-pass!", stamp = Date.now();
const mail = `r5-${stamp}@example.com`, phone = testPhone();
(async () => {
  const b = await browser();
  try {
    /* ---------- نام کاربری از بیرون دیده نشود ---------- */
    const anon = await newCtx(b), names = wp('foreach (get_users(["role__in" => ["administrator"]]) as $u) echo $u->user_login . ",";').split(",").filter(x => x && x.length > 3);
    for (const u of ["/wp-json/wp/v2/users", "/wp-json/wp/v2/users/1", "/?rest_route=/wp/v2/users", "/?author=1", "/author/" + names[0] + "/", "/wp-sitemap-users-1.xml"]) {
      const r = await anon.request.get(BASE + u, { maxRedirects: 0 }); check(r.status() === 404, `${u.replace(names[0], "…")} → ${r.status()}`);
    }
    for (const u of ["/", "/magazine/", "/feed/", "/wp-json/wp/v2/pages?per_page=5", "/wp-json/wp/v2/posts", "/aio-data.js"]) {
      const t = await (await anon.request.get(BASE + u)).text(); check(!names.some(n => (n === "admin" ? /\/author\/admin|"slug":"admin"/ : new RegExp(`\\b${n}\\b`)).test(t)) && !/"author":\d/.test(t), `${u} نام کاربری مدیر ندارد`);
    }
    /* ---------- ورود ناموفق → ثبت‌نام با همان شماره ---------- */
    const c = await newCtx(b); let p = await page(c);
    await p.goto(BASE + "/login/", { waitUntil: "networkidle" });
    check(await p.locator(".pass-eye").count() === 1, "آیکن چشم رمز");
    check(!/۸٬۵۰۰|حالت دمو/.test(await p.innerText("body")), "متن دمو و آمار نمایشی در ورود نیست");
    await p.fill("#email", phone); await p.fill("#pass", "wrong-pass"); await p.click("#login-form button[type=submit]");
    await p.waitForSelector("#login-msg .am-act"); check(true, "پیام ورود ناموفق با دکمه‌ی ثبت‌نام");
    await p.screenshot({ path: SHOTS + "/r5-login.png" });
    p.errors.length = 0;
    await Promise.all([p.waitForNavigation({ waitUntil: "networkidle" }), p.click("#login-msg a")]);
    check(await p.inputValue("#phone") === phone, "شماره در ثبت‌نام پر است");
    await p.fill("#name", "کاربر دور پنج"); await p.fill("#email", mail); await p.fill("#pass", PASS);
    await p.selectOption("#job-role", "biochem-tech"); await p.selectOption("#prov", { index: 3 });
    await p.screenshot({ path: SHOTS + "/r5-register.png", fullPage: true });
    const terms = p.locator('form input[type=checkbox][required]'); if (await terms.count()) await terms.first().check();
    await Promise.all([p.waitForNavigation({ waitUntil: "networkidle" }), p.click("form button[type=submit]")]);
    check(p.url().includes("/dashboard/"), "ثبت‌نام → داشبورد");
    /* ---------- داشبورد تازه ---------- */
    check(await p.locator("#ov-stats a").count() === 4, "چهار آمار پیشخوان");
    const seed = await p.evaluate(() => MyResume.get()); check(seed.targetRoles[0] === "biochem-tech" && !!seed.provinceId, "عنوان شغلی و استان از ثبت‌نام آمد");
    await p.evaluate(() => showSec("career")); check(await p.locator(".cr-row").count() > 4, "کارنامه‌ی ۱۰۰۰ امتیازی");
    check(/از ۱٬۰۰۰|از ۱۰۰۰/.test(await p.innerText("#career-box")), "مجموع بارم ۱۰۰۰");
    await p.screenshot({ path: SHOTS + "/r5-career.png", fullPage: true });
    await p.evaluate(() => showSec("courses")); check(/کارشناس/.test(await p.innerText("#rec-why")) && await p.locator("#created-panel").isHidden(), "دلیل پیشنهاد دوره؛ پنل دوره‌های ساخته‌شده پنهان");
    await p.evaluate(() => openHash("resume-guided")); check(await p.locator(".rb-guide").count() === 1, "رزومه‌ساز گام‌به‌گام");
    await p.screenshot({ path: SHOTS + "/r5-guided.png", fullPage: true });
    await p.evaluate(() => setResumeMode("smart")); check(await p.locator(".rm-smart .steps-num li").count() >= 3, "مراحل رزومه‌ساز هوشمند");
    await p.evaluate(() => setResumeMode("manual"));
    await p.evaluate(() => showSec("services")); check(await p.locator("#seeker-services .sm-card").count() > 2, "خدمات دسته‌ای");
    await p.locator("#seeker-services .sm-card").first().click(); check(await p.locator("#seeker-services .service-card, #seeker-services .svc-card").count() > 0, "جزئیات دسته");
    await p.screenshot({ path: SHOTS + "/r5-services.png", fullPage: true });
    check(!p.errors.length, "داشبورد بدون خطا " + p.errors.join(" | "));
    /* ---------- رزومه‌ی واقعی با رده ---------- */
    const g = await p.evaluate(async () => { const r = AioRole.grades(["supervisor"]); const cv = Object.assign(MyResume.get(), { gender: "خانم", birth: "1995-04-20", provinceId: "tehran", city: "تهران", targetRoles: ["biochem-tech"], grade: "s4", seniority: 4, skills: AIO_SKILLS.filter(s => s.dept === "biochemistry").slice(0, 4).map(s => ({ id: s.id, lvl: 4 })) }); await API.post("me/cv", { cv }); await API.get("me"); return [r.length, ME().cv.grade]; });
    check(g[0] === 3 && g[1] === "s4", "رده‌های سوپروایزر و ذخیره‌ی رده " + g);
    /* ---------- آگهی‌ها: متناسب با رزومه، ذخیره، درخواست ---------- */
    await p.goto(BASE + "/jobs/", { waitUntil: "networkidle" });
    const jobs = await p.evaluate(() => AIO_JOBS.length);
    check(await p.locator(".rm-bar").count() === 1, "نوار تناسب با رزومه");
    if (jobs) {
      await p.uncheck("#rm-only").catch(() => {}); const n1 = await p.locator("#job-list > *").count(); check(n1 === jobs, "نمایش همه " + n1);
      await p.screenshot({ path: SHOTS + "/r5-jobs.png" });
      await p.locator(".jc-save").first().click(); await p.waitForSelector(".jc-save.on"); check(await p.evaluate(() => MySaved.all().length) === 1, "ذخیره از روی کارت");
      const url = await p.evaluate(() => AIO_JOBS.find(j => !MySaved.has(j.id)).url);
      await p.goto(BASE + url.replace(BASE, ""), { waitUntil: "networkidle" });
      await p.click("#save-btn"); await p.waitForFunction(() => /ذخیره شده/.test(document.getElementById("save-btn").textContent)); check(true, "ذخیره در صفحه‌ی آگهی");
      await p.click("#apply-btn"); await p.click("#ap-send"); await p.waitForSelector("#apply-done .auth-msg"); check(await p.locator("#apply-btn").isHidden(), "درخواست ثبت شد و روی صفحه ماند");
      await p.reload({ waitUntil: "networkidle" }); check(await p.locator("#apply-done .auth-msg").count() === 1, "پس از بارگذاری دوباره هم «ارسال شده»");
      await p.screenshot({ path: SHOTS + "/r5-job.png" });
      await p.goto(BASE + "/dashboard/#applications", { waitUntil: "networkidle" }); check(await p.locator("#apps-body tr.clickable").count() === 1, "درخواست در داشبورد");
      await p.evaluate(() => showSec("saved")); check(await p.locator("#saved-jobs .jc-save.on").count() === 2, "دو آگهی ذخیره‌شده");
      await p.screenshot({ path: SHOTS + "/r5-dash.png" });
    } else check(/پیدا نشد|آگهی/.test(await p.innerText("#empty")), "حالت خالی آگهی‌ها");
    /* ---------- آزمون: هر سؤال زمان جدا ---------- */
    await p.goto(BASE + "/exams/", { waitUntil: "networkidle" });
    const ex = await p.evaluate(() => (AIO_EXAMS.find(e => !e.price) || {}).url);
    if (ex) {
      await p.goto(BASE + ex.replace(BASE, ""), { waitUntil: "networkidle" });
      const sec = await p.evaluate(() => secPerQ()); check(sec >= 5 && /ثانیه/.test(await p.innerText("#i-meta")), "زمان هر سؤال " + sec);
      await p.click("#intro .btn-primary"); await p.waitForSelector("#q-options label");
      const total = await p.evaluate(() => EX.questions.length);
      await p.screenshot({ path: SHOTS + "/r5-exam.png" });
      await p.evaluate(() => { endAt = Date.now() - 1; }); await p.waitForFunction(() => idx === 1); check(true, "پایان زمان → سؤال بعد");
      for (let i = 1; i < total; i++) { await p.locator("#q-options label").first().click(); await p.click("#q-next"); }
      await p.waitForSelector("#result .rh"); check(await p.locator(".rb-item").count() === total, "نتیجه و مرور پاسخ‌ها");
      const sc = await p.evaluate(async () => { await API.get("me"); return MyExams.score(EX.id); }); check(sc != null, "نمره در کارنامه ثبت شد: " + sc);
    } else check(/هنوز آزمونی/.test(await p.innerText("#exam-grid")), "حالت خالی آزمون‌ها");
    /* ---------- MBTI ---------- */
    await p.goto(BASE + "/mbti/", { waitUntil: "networkidle" });
    await p.evaluate(() => showResult({ type: "ISTJ", score: { E: 1, I: 4, S: 4, N: 1, T: 3, F: 2, J: 5, P: 0 } }));
    check(await p.locator(".mb-side.win").count() === 4 && await p.locator(".mbti-why li").count() === 4, "دو سر درصددار و دلیل پیشنهاد");
    await p.screenshot({ path: SHOTS + "/r5-mbti.png", fullPage: true });
    /* ---------- خدمات ---------- */
    await p.goto(BASE + "/services/", { waitUntil: "networkidle" });
    check(await p.locator("#payer-tabs button").count() >= 2 && await p.locator(".sm-card").count() > 1, "خدمات: گروه ← دسته");
    check(!p.errors.length, "بدون خطای مرورگر " + p.errors.join(" | "));
    /* ---------- بازیابی رمز ---------- */
    const a = await newCtx(b); p = await page(a);
    await p.goto(BASE + "/login/?role=company", { waitUntil: "networkidle" });
    check(await p.locator("#login-hint").isVisible(), "راهنمای شرکت");
    await p.click("text=رمز عبور را فراموش"); await p.fill("#rs-id", mail); await p.click("#reset-form button[type=submit]");
    await p.waitForSelector("#reset-body .auth-msg.ok"); check(true, "بازیابی با ایمیل");
    if (!LIVE) {
      const pin = wp(`aio_sms_send; `.slice(0, 0) + `$u = get_user_by("email", "${mail}"); update_user_meta($u->ID, "aio_reset_pin", ["h" => wp_hash_password("54321"), "exp" => time() + 300, "n" => 0]); echo "ok";`); check(pin.endsWith("ok"), "کد آزمایشی");
      const bad = await a.request.post(BASE + "/wp-json/aio/v1/auth/reset", { data: { login: phone, pin: "11111", password: "New-pass-55" } }); check(bad.status() === 422, "کد غلط رد می‌شود");
      const ok = await a.request.post(BASE + "/wp-json/aio/v1/auth/reset", { data: { login: "+98" + phone.slice(1), pin: "۵۴۳۲۱", password: "New-pass-55" } }); check(ok.ok(), "کد درست با ارقام فارسی " + ok.status() + (ok.ok() ? "" : await ok.text()));
      const again = await a.request.post(BASE + "/wp-json/aio/v1/auth/reset", { data: { login: phone, pin: "54321", password: "New-pass-66" } }); check(again.status() === 422, "کد یک‌بارمصرف است");
      const q = await login(a, phone, "New-pass-55"); check(q.url().includes("/dashboard/"), "ورود با موبایل و رمز جدید");
    }
    /* ---------- موبایل ---------- */
    const m = await newCtx(b, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    p = await page(m);
    for (const u of ["/", "/login/", "/register/", "/services/", "/community/", "/courses/", "/exams/", "/jobs/"]) {
      await p.goto(BASE + u, { waitUntil: "networkidle" });
      const w = await p.evaluate(() => document.documentElement.scrollWidth); check(w <= 391, `موبایل ${u} بدون اسکرول افقی (${w})`);
      await p.screenshot({ path: `${SHOTS}/r5-m${u.replace(/\//g, "_")}.png`, fullPage: true });
    }
    check(!p.errors.length, "موبایل بدون خطا " + p.errors.join(" | "));
  } catch (e) { check(false, "استثنا: " + e.message.split("\n").slice(0, 6).join(" / ")); } finally { await b.close(); done(); }
})();
