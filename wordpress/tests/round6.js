/* دور ۶ (آذر ۱۴۰۵): ثبت‌نام آزمایشگاه با چند نوع، شرکت با چند استان، دفتر اصلی و پروفایل بدون تکرار،
   بدون میانگین حقوق و تعداد پرسنل، منوی ویژه‌ی آزمایشگاه، تلفن کوتاه، پیام «در انتظار تأیید»، کد امنیتی کهنه، ایمیل تکراری */
const { browser, page, check, done, BASE, SHOTS, newCtx, wp, testPhone } = require("./lib");
const PASS = "Round6-pass!", stamp = Date.now();
const labMail = `r6-lab-${stamp}@example.com`, coMail = `r6-co-${stamp}@example.com`, labPhone = testPhone(), coPhone = testPhone();
(async () => {
  const b = await browser();
  try {
    /* ---------- ثبت‌نام آزمایشگاه: نوع چندانتخابی ---------- */
    const ctx = await newCtx(b);
    const p = await page(ctx);
    await p.goto(BASE + "/register/?role=lab", { waitUntil: "networkidle" });
    check(await p.locator("#center-pick .cp").count() >= 5, "نوع آزمایشگاه چندانتخابی است");
    check(await p.locator("#phone-note").isVisible(), "توضیح یکتا بودن موبایل و ایمیل");
    await p.fill("#name", "آزمایشگاه پاتوبیولوژی و ژنتیک آزمون");
    for (const v of ["clinical", "genetics", "pathology"]) await p.click(`#center-pick .cp[data-v="${v}"]`);
    await p.selectOption("#prov", "tehran");
    await p.fill("#email", labMail); await p.fill("#phone", labPhone); await p.fill("#pass", PASS);
    const terms = p.locator("form input[type=checkbox][required]"); if (await terms.count()) await terms.first().check();
    await p.click("button[type=submit]");
    await p.waitForURL(/\/employer\//, { timeout: 60000 });
    await p.waitForSelector("#lb-kinds .cp");
    check(await p.innerText("#lb-otype-ro") === "آزمایشگاه", "نوع سازمان: فقط «آزمایشگاه»");
    const on = await p.$$eval("#lb-kinds .cp.on", x => x.map(b => b.dataset.v));
    check(on.join() === "clinical,genetics,pathology", "نوع آزمایشگاه از ثبت‌نام آمد: " + on);
    const gs = await p.$$eval("#lb-groups .cp", x => x.map(b => b.dataset.g));
    check(!gs.includes("general") && gs.includes("toxicology"), "بخش‌های فعال: HPLC هست، تجهیزات عمومی نیست");
    check(await p.locator("#lb-salary").count() === 0 && await p.locator("#lb-staff").count() === 0, "میانگین حقوق و تعداد پرسنل در دفتر اصلی نیست");
    check(/تلفن آزمایشگاه/.test(await p.innerText("#sec-addlab")), "برچسب «تلفن آزمایشگاه»");
    const nav = await p.innerText("#main-nav");
    check(!/فرصت‌های شغلی|رزومه حرفه‌ای من|تست شخصیت|خودارزیابی/.test(nav) && /آموزش و مدارک/.test(nav), "منوی آزمایشگاه بدون بخش‌های کارجو");
    await p.screenshot({ path: SHOTS + "/r6-office.png", fullPage: true }).catch(() => {});

    /* ---------- ثبت دفتر اصلی با تلفن کوتاه ---------- */
    await p.click('#lb-groups .cp[data-g="pathology"]');
    await p.selectOption("#lb-prov", "tehran"); await p.waitForTimeout(300);
    await p.selectOption("#lb-city", { index: 1 });
    await p.fill("#lb-phone", "41950"); await p.fill("#lb-email", "lab-" + stamp + "@example.com");
    await p.evaluate(() => picker.setPin(35.72, 51.41));
    await p.click("#lb-submit");
    await p.waitForFunction(() => (ME().labs || []).length > 0, null, { timeout: 30000 });
    const lab = await p.evaluate(() => ME().labs[0]);
    check(lab.status === "pending", "مرکز با تلفن ۵ رقمی ثبت شد و در انتظار تأیید است");
    check(JSON.stringify(lab.labTypes) === '["clinical","genetics","pathology"]', "چند نوع آزمایشگاه ذخیره شد " + JSON.stringify(lab.labTypes));

    /* ---------- پروفایل: نوع و بخش‌ها فقط‌خواندنی، بدون تعداد پرسنل ---------- */
    await p.evaluate(() => showSec("orgprofile")); await p.waitForTimeout(800);
    const prof = await p.innerText("#sec-orgprofile");
    check(/در «دفتر اصلی» ثبت می‌شوند/.test(prof) && !/تعداد پرسنل/.test(prof), "پروفایل: نوع/بخش‌ها فقط‌خواندنی و بدون تعداد پرسنل");
    check(/در فهرست نیست/.test(prof), "راهنمای افزودن دستگاه یا برند تازه");

    /* ---------- صفحه‌ی آزمایشگاه‌ها: پیام در انتظار تأیید ---------- */
    await p.goto(BASE + "/labs/", { waitUntil: "networkidle" });
    check(await p.locator(".pending-lab-note").count() === 1, "پیام «در انتظار تأیید» برای صاحب مرکز");
    check(!/میانگین حقوق/.test(await p.innerText("body")), "صفحه‌ی آزمایشگاه‌ها بدون میانگین حقوق");

    /* ---------- کد امنیتی کهنه («بررسی کوکی انجام نشد») ---------- */
    const p2 = await page(ctx);
    await p2.goto(BASE + "/login/", { waitUntil: "networkidle" });
    await p2.evaluate(() => { AIO_CFG.nonce = "0000000000"; });
    const r = await p2.evaluate(async () => { try { await API.get("me"); return "ok"; } catch (e) { return e.message; } });
    check(r === "ok", "کد امنیتی کهنه خودکار تازه می‌شود: " + r);

    /* ---------- منتشر شود و صفحه‌ی عمومی بدون حقوق/پرسنل/دسته ---------- */
    wp(`wp_update_post(["ID" => ${lab.id}, "post_status" => "publish"]); echo "ok";`);
    await p.goto(BASE + "/?p=" + lab.id, { waitUntil: "networkidle" });
    const pub = await p.innerText("body");
    check(!/میانگین حقوق|تعداد پرسنل|دسته سازمان/.test(pub), "صفحه‌ی عمومی آزمایشگاه بدون حقوق، پرسنل و دسته");
    check(/ژنتیک/.test(pub) && /پاتولوژی/.test(pub), "صفحه‌ی عمومی چند نوع آزمایشگاه را نشان می‌دهد");
    await p.screenshot({ path: SHOTS + "/r6-lab.png" }).catch(() => {});
    const errs = [...p.errors, ...p2.errors].filter(x => !/403/.test(x));   /* ۴۰۳ همان کد کهنه‌ی عمدی است که تازه شد */
    check(!errs.length, "بدون خطای مرورگر " + errs.join(" | "));

    /* ---------- ایمیل تکراری: پیام روشن و شمرده نشدن در سقف ثبت‌نام ---------- */
    const c3 = await newCtx(b); const q = await page(c3);
    await q.goto(BASE + "/register/?role=company", { waitUntil: "networkidle" });
    check(await q.locator("#prov-pick").isVisible() && !(await q.locator("#f-prov").isVisible()), "شرکت: چند استان");
    await q.fill("#name", "شرکت آزمون دور شش"); await q.click("#ctype-pick .cp >> nth=0");
    await q.click('#prov-pick .cp[data-v="tehran"]'); await q.click('#prov-pick .cp[data-v="isfahan"]');
    await q.fill("#email", labMail); await q.fill("#phone", coPhone); await q.fill("#pass", PASS);
    const t3 = q.locator("form input[type=checkbox][required]"); if (await t3.count()) await t3.first().check();
    await q.click("button[type=submit]"); await q.waitForTimeout(1500);
    check(/ایمیل خود مجموعه/.test(await q.innerText("#form-msg")), "ایمیل تکراری: راهنمای روشن");
    await q.fill("#email", coMail); await q.click("button[type=submit]");
    await q.waitForURL(/\/employer\//, { timeout: 60000 });
    const provs = wp(`$u = get_user_by("email", "${coMail}"); echo implode(",", (array) get_user_meta($u->ID, "aio_provinces", true));`).trim();
    check(provs === "tehran,isfahan", "استان‌های شرکت ذخیره شد: " + provs);
    await q.setViewportSize({ width: 390, height: 800 }); await q.goto(BASE + "/register/?role=company", { waitUntil: "networkidle" }).catch(() => {});
    const qe = q.errors.filter(x => !/409/.test(x));   /* ۴۰۹ همان ایمیل تکراری عمدی است */
    check(!qe.length, "شرکت بدون خطا " + qe.join(" | "));

    /* ---------- مهمان: منوی کامل ---------- */
    const c4 = await newCtx(b); const g = await page(c4);
    await g.goto(BASE + "/", { waitUntil: "networkidle" });
    check(/فرصت‌های شغلی/.test(await g.innerText("#main-nav")), "مهمان منوی کامل دارد");
  } catch (e) { check(false, "استثنا: " + e.message.split("\n").slice(0, 6).join(" / ")); }
  finally { await b.close(); done(); }
})();
