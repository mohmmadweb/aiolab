/* تست جریان آموزشگاه و چالش علمی (۱۴۰۵/۰۹):
   آموزشگاه: پروفایل ← ساخت دوره با نوبت حضوری + درس اسلایدی (آپلود PDF) ← ارسال ← انتشار مدیر
   کارجو: نمای جدولی/فیلتر شهر ← ثبت‌نام در نوبت ← نمایشگر اسلاید؛ سد سازنده‌ی دوره و طراحی آزمون برای غیرآموزشگاه
   آموزشگاه: طراحی آزمون ← تعریف چالش؛ کارجو: پرداخت ورودیه (سفارش + تأیید مدیر) ← ارسال پاسخ
   آزمایشگاه: اسپانسری چالش موجود ← تأیید آموزشگاه؛ داوری و انتشار برندگان؛ «چالش‌های من»؛ سرریز افقی در ۳۹۰px */
const { testPhone, browser, page, check, done, BASE, SHOTS, newCtx, wp } = require("./lib");
const fs = require("fs"), path = require("path");

const PDF = path.join(SHOTS, "teach-slides.pdf");
fs.writeFileSync(PDF, "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n");

async function register(b, role, name, extra) {
  const ctx = await newCtx(b);
  const p = await page(ctx);
  await p.goto(BASE + "/register/" + (role ? "?role=" + role : ""), { waitUntil: "networkidle" });
  await p.fill("#name", name); await p.fill("#email", `${role || "seeker"}${Date.now()}@example.com`); await p.fill("#pass", "Test12345!"); await p.fill("#phone", testPhone());
  if (extra) await extra(p);
  await Promise.all([p.waitForNavigation({ waitUntil: "networkidle" }), p.click(".auth-form button[type=submit]")]);
  return p;
}
async function overflow(p) { return p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); }

(async () => {
  const b = await browser();

  /* ---------- آموزشگاه: ثبت‌نام و پروفایل ---------- */
  const t = await register(b, "teacher", "دکتر تست آموزشگاه");
  check(t.url().includes("/teach/"), "ثبت‌نام آموزشگاه → پنل آموزشگاه: " + t.url());
  await t.waitForTimeout(500);
  check(await t.locator("#tch-layout").isVisible(), "پنل آموزشگاه نمایش داده شد");
  const nav = await t.locator("#dash-nav a").allTextContents();
  check(nav.some(x => x.includes("طراحی آزمون")) && nav.some(x => x.includes("چالش")), "منوی پنل: طراحی آزمون و چالش‌های علمی");
  await t.goto(BASE + "/teach/#profile", { waitUntil: "networkidle" });
  await t.fill('#pf-form [data-p="title"]', "دکترای بیوشیمی بالینی");
  await t.fill('#pf-form [data-p="bio"]', "بیست سال سابقه‌ی آموزش بیوشیمی بالینی و کنترل کیفیت در آزمایشگاه‌های مرجع.");
  await t.click('#pf-form button.btn-primary.btn-lg'); await t.waitForTimeout(1200);
  const prof = await t.evaluate(() => (AIO_ME.teacherProfile || {}).title);
  check(prof === "دکترای بیوشیمی بالینی", "پروفایل مدرس روی سرور ذخیره شد");

  /* ---------- سازنده‌ی دوره: نوبت حضوری + درس اسلایدی ---------- */
  await t.goto(BASE + "/course-builder/", { waitUntil: "networkidle" });
  check(await t.locator("#b-format").count() === 1, "سازنده‌ی دوره برای آموزشگاه باز است");
  check((await t.locator("#b-exam").innerHTML()).match(/[\u{1F300}-\u{1FAFF}]/u) === null, "فهرست آزمون مرتبط بدون ایموجی");
  const title = "کارگاه حضوری تست کنترل کیفیت " + Date.now() % 10000;
  await t.fill('[data-k="title"]', title);
  await t.fill('[data-k="subtitle"]', "کارگاه عملی کنترل کیفیت داخلی با نمودار لوی‌جنینگز");
  await t.selectOption("#b-format", "onsite"); await t.waitForTimeout(300);
  check(await t.locator("#b-sessions .sx-edit").count() === 1, "با انتخاب «حضوری» یک نوبت خالی اضافه شد");
  await t.evaluate(() => {
    D.instructorIds = [AIO_INSTRUCTORS[0].id]; D.outcomes = ["رسم نمودار لوی‌جنینگز", "تفسیر قوانین وستگارد", "مستندسازی کنترل کیفیت"];
    D.skills = ["کنترل کیفیت", "وستگارد", "مستندسازی"]; D.price = 0;
    D.syllabus = [{ title: "مبانی", lessons: [{ t: "مقدمه", type: "video", min: 10 }, { t: "اسلایدهای جلسه اول", type: "slides", min: 15 }, { t: "آزمون ماژول", type: "quiz", min: 10 }] }];
    renderSyllabus(); renderLists();
  });
  await t.evaluate(() => goStep(4)); await t.waitForTimeout(300);
  const sx = "#b-sessions .sx-edit >> nth=0";
  await t.selectOption(`${sx} >> select`, "اصفهان");
  await t.fill(`${sx} >> input[placeholder="مثلاً: آزمایشگاه مرجع البرز"]`, "سالن آموزش تست");
  await t.fill(`${sx} >> input[placeholder="۱۴۰۵/۰۹/۱۵"]`, "۱۴۰۵/۱۰/۲۰");
  await t.fill(`${sx} >> input[placeholder="20"]`, "12");
  await t.evaluate(() => goStep(3)); await t.waitForTimeout(300);
  await t.setInputFiles('.sx-file input[type=file]', PDF); await t.waitForTimeout(2500);
  const file = await t.evaluate(() => D.syllabus[0].lessons[1].file);
  check(file && /\.pdf$/.test(file.url || ""), "فایل اسلاید در کتابخانه‌ی رسانه آپلود شد: " + (file && file.url));
  await t.evaluate(() => { D.terms = true; });
  await t.evaluate(() => goStep(5));
  await t.click('[onclick^="submitCourse"]'); await t.waitForTimeout(3500);
  const cid = Number(wp(`$p = get_posts(["post_type"=>"aio_course","post_status"=>"any","title"=>"${title}","numberposts"=>1]); echo $p ? $p[0]->ID : 0;`));
  check(cid > 0 && wp(`echo get_post_status(${cid});`) === "pending", "دوره برای بازبینی ارسال شد (pending): " + cid);
  const meta = JSON.parse(wp(`echo json_encode(["s"=>aio_meta(${cid},"sessions",[]),"l"=>aio_meta(${cid},"syllabus",[])[0]["lessons"][1] ?? null]);`) || "{}");
  check(meta.s && meta.s.length === 1 && meta.s[0].city === "اصفهان" && meta.s[0].seats === 12, "نوبت حضوری روی متای دوره ذخیره شد");
  check(meta.l && meta.l.file && meta.l.file.id > 0, "فایل درس اسلایدی روی سرفصل دوره ذخیره شد");
  check(!t.errors.length, "آموزشگاه بدون خطای JS: " + t.errors.join(" | "));

  /* انتشار توسط مدیر */
  wp(`wp_publish_post(${cid}); do_action("aio_data_changed"); echo 1;`);

  /* ---------- کارجو ---------- */
  const s = await register(b, "", "سارا فراگیر تست");
  await s.goto(BASE + "/courses/?view=table&city=" + encodeURIComponent("اصفهان"), { waitUntil: "networkidle" });
  check(await s.locator("#course-table").isVisible() && !(await s.locator("#course-grid").isVisible()), "نمای جدولی دوره‌ها (?view=table)");
  check((await s.locator("#course-table").textContent()).includes(title), "دوره‌ی تازه با نوبت اصفهان در جدول و فیلتر شهر");
  check((await s.locator("#f-city option").allTextContents()).includes("اصفهان"), "فیلتر شهر از نوبت‌ها ساخته شد");
  await s.click('.sx-views button[data-view="cards"]').catch(() => s.evaluate(() => setView("cards")));
  await s.waitForTimeout(300);
  check(await s.locator("#course-grid").isVisible(), "بازگشت به نمای کارتی");
  await s.goto(BASE + "/course/" + cid + "/#sessions", { waitUntil: "networkidle" });
  check(await s.locator("#sessions").isVisible(), "بخش «زمان و محل» روی صفحه‌ی دوره");
  await s.click('#c-sessions button:has-text("ثبت‌نام در این نوبت")'); await s.waitForTimeout(2000);
  const booked = await s.evaluate(c => ({ b: (AIO_ME.sessionBookings || []).some(x => x.courseId === c), e: MyCourses.isEnrolled(c) }), cid);
  check(booked.b && booked.e, "ثبت‌نام در نوبت: رزرو + ثبت‌نام در دوره");
  check((await s.locator("#c-sessions").textContent()).includes("ثبت‌نام شده"), "نوبت «ثبت‌نام شده» نمایش داده شد");
  check(wp(`echo (int)(aio_meta(${cid},"session_counts",[])[0] ?? 0);`) === "1", "شمارنده‌ی ظرفیت نوبت یکی شد");
  await s.goto(BASE + "/learn/" + cid + "/?lesson=0:1", { waitUntil: "networkidle" }); await s.waitForTimeout(1200);
  check(await s.locator(".slide-pdf iframe, .slide-box").count() > 0, "نمایشگر اسلاید/PDF در محیط یادگیری");
  check(await s.locator('#l-content a[download]').count() === 1, "لینک دانلود فایل ارائه");
  /* سد غیرآموزشگاه */
  await s.goto(BASE + "/course-builder/", { waitUntil: "networkidle" });
  check((await s.locator(".builder-layout").textContent()).includes("فقط با حساب «آموزشگاه»"), "سازنده‌ی دوره برای کارجو بسته است");
  await s.goto(BASE + "/teach/", { waitUntil: "networkidle" });
  check(await s.locator("#tch-gate").isVisible(), "پنل آموزشگاه برای کارجو: پیام دسترسی");
  const exErr = await s.evaluate(() => API.post("teach/exam", { exam: { title: "x" } }).then(() => "ok", e => e.message));
  check(exErr !== "ok", "طراحی آزمون برای کارجو رد شد: " + exErr);

  /* ---------- آموزشگاه: طراحی آزمون ---------- */
  await t.goto(BASE + "/teach/#exams", { waitUntil: "networkidle" });
  await t.fill("#eb-title", "آزمون تست آموزشگاه " + Date.now() % 10000);
  await t.evaluate(() => { ebQs = [1, 2, 3].map(i => ({ q: "سؤال آزمایشی " + i, options: ["الف", "ب", "ج", "د"], answer: i % 4 })); renderQuestions(); });
  await t.selectOption("#eb-badge", "flask");
  await t.click('[onclick="submitExam(this)"]'); await t.waitForTimeout(2000);
  const ex = await t.evaluate(() => (AIO_ME.myExams || []).map(x => x.badge));
  check(ex.length === 1 && ex[0] === "flask", "آزمون آموزشگاه ثبت شد با نشان «flask»");
  check((await t.locator("#eb-mine").textContent()).includes("آزمون تست آموزشگاه"), "آزمون در «آزمون‌های من»");

  /* ---------- آموزشگاه: تعریف چالش ---------- */
  await t.goto(BASE + "/teach/#challenges", { waitUntil: "networkidle" });
  await t.click('#tch-challenges [data-a="new"]');
  const chTitle = "چالش تست آموزشگاه " + Date.now() % 10000;
  await t.fill('#tch-challenges [data-f="title"]', chTitle);
  await t.fill('#tch-challenges [data-f="question"]', "نمونه‌ای با MCV پایین و RDW بالا؛ محتمل‌ترین تشخیص و آزمایش تکمیلی چیست؟");
  await t.fill('#tch-challenges [data-f="prize"]', "دو میلیون تومان");
  await t.fill('#tch-challenges [data-f="fee"]', "20000");
  await t.fill('#tch-challenges [data-f="deadline"]', "۱۴۰۵/۱۰/۳۰");
  check(await t.locator('#tch-challenges [data-f="sponsorOrgId"]').count() === 0, "آموزشگاه اسپانسر را دستی انتخاب نمی‌کند");
  await t.click('#tch-challenges [data-a="save"]'); await t.waitForTimeout(2000);
  const ch = await t.evaluate(tt => (AIO_ME.chOwned || []).find(c => c.title === tt), chTitle);
  check(!!ch && ch.status === "open", "چالش آموزشگاه ساخته شد: " + (ch && ch.id));
  const CHID = ch ? ch.id : 0;
  wp(`do_action("aio_data_changed"); echo 1;`);

  /* ---------- کارجو: ورودیه ← پاسخ ---------- */
  await s.goto(BASE + "/challenges/", { waitUntil: "networkidle" });
  check(await s.locator("#ch-" + CHID).count() === 1, "چالش تازه روی صفحه‌ی عمومی");
  await s.click(`#ch-${CHID} [data-pay]`);
  await Promise.all([s.waitForURL(/\/checkout\//, { timeout: 15000 }), s.click(".modal [data-confirm]")]);
  check(s.url().includes("/checkout/?order="), "ورودیه → سفارش و صفحه‌ی پرداخت");
  const oid = Number(new URL(s.url()).searchParams.get("order"));
  wp(`aio_order_set_status(${oid}, "paid", "تست: تأیید مدیر"); echo 1;`);
  await s.goto(BASE + "/challenges/#ch-" + CHID, { waitUntil: "networkidle" });
  check(await s.locator("#ans-" + CHID).count() === 1, "پس از پرداخت، کادر پاسخ باز شد");
  await s.fill("#ans-" + CHID, "کم‌خونی فقر آهن محتمل‌تر است؛ فریتین سرم و TIBC برای تأیید.");
  await s.click(`#ch-${CHID} [data-submit]`); await s.waitForTimeout(1500);
  check((await s.locator(`#ch-${CHID} .ch-mine-answer`).count()) === 1, "پاسخ ثبت شد و قابل ویرایش نیست");
  const dup = await s.evaluate(id => API.post("challenges/" + id + "/answer", { text: "پاسخ دوم برای تست تکرار" }).then(() => "ok", e => e.message), CHID);
  check(dup !== "ok", "ارسال پاسخ تکراری رد شد: " + dup);
  await s.goto(BASE + "/dashboard/#challenges", { waitUntil: "networkidle" });
  check((await s.locator("#my-challenges").textContent()).includes(chTitle), "داشبورد کارجو: «چالش‌های من»");

  /* ---------- آزمایشگاه: اسپانسری چالش موجود ---------- */
  const l = await register(b, "employer", "آزمایشگاه اسپانسر تست", async p => { await p.selectOption("#prov", "isfahan"); });
  const uid = await l.evaluate(() => AIO_ME.id);
  const labId = Number(wp(`$id = wp_insert_post(["post_type"=>"aio_lab","post_status"=>"publish","post_title"=>"آزمایشگاه اسپانسر تست","post_author"=>${uid}]); do_action("aio_data_changed"); echo $id;`));
  await l.goto(BASE + "/employer/?r=1#sponsor", { waitUntil: "networkidle" }); await l.waitForTimeout(500);
  const opts = await l.locator('#org-sponsor [data-sp="challengeId"] option').allTextContents();
  check(opts.some(o => o.includes(chTitle)), "چالش آموزشگاه در فهرست اسپانسری آزمایشگاه");
  await l.selectOption('#org-sponsor [data-sp="challengeId"]', String(CHID));
  await l.fill('#org-sponsor [data-sp="amount"]', "3000000");
  await l.click("#org-sponsor [data-sp-send]"); await l.waitForTimeout(2000);
  const req = await l.evaluate(() => (AIO_ME.chSponsorReqs || []).slice(-1)[0]);
  check(req && +req.challengeId === CHID && req.status === "pending", "درخواست اسپانسری ثبت شد (در انتظار تأیید آموزشگاه)");
  check(!l.errors.length, "آزمایشگاه بدون خطای JS: " + l.errors.join(" | "));

  /* ---------- آموزشگاه: تأیید اسپانسر، داوری و انتشار برندگان ---------- */
  await t.goto(BASE + "/teach/?r=2#challenges", { waitUntil: "networkidle" });
  await t.click('#tch-challenges [data-a="approve"]'); await t.waitForTimeout(2000);
  check(Number(wp(`echo (int) aio_meta(${CHID}, "sponsor_org", 0);`)) === labId || (await t.evaluate(id => ((AIO_ME.chOwned || []).find(c => c.id === id) || {}).sponsorOrgId, CHID)) === labId, "اسپانسر به چالش متصل شد");
  await t.click(`#tch-challenges [data-a="judge"][data-id="${CHID}"]`); await t.waitForTimeout(300);
  check(await t.locator("#tch-challenges .ch-sub").count() === 1, "پاسخ کارجو در صفحه‌ی داوری آموزشگاه");
  await t.selectOption("#tch-challenges .ch-sub >> nth=0 >> [data-rank]", "1");
  await t.fill("#tch-challenges .ch-sub >> nth=0 >> [data-score]", "95");
  await t.click('#tch-challenges [data-a="publish"]'); await t.waitForTimeout(2000);
  wp(`do_action("aio_data_changed"); echo 1;`);
  await s.goto(BASE + "/challenges/?r=3", { waitUntil: "networkidle" });
  check((await s.locator("#ch-past").textContent()).includes("سارا فراگیر تست"), "برنده در بخش چالش‌های پایان‌یافته");
  check((await s.locator("#ch-" + CHID).textContent()).includes("آزمایشگاه اسپانسر تست"), "نام اسپانسر روی چالش");
  check(!t.errors.length, "آموزشگاه بدون خطای JS: " + t.errors.join(" | "));
  /* ۴۰۳ طراحی آزمون و ۴۰۰ پاسخ تکراری، آزمون‌های منفی عمدی بالا هستند */
  const sErr = s.errors.filter(e => !/teach\/exam|\/answer|status of 40[03]/.test(e));
  check(!sErr.length, "کارجو بدون خطای JS: " + sErr.join(" | "));

  /* ---------- سرریز افقی در موبایل ---------- */
  for (const [pg, url] of [[t, "/teach/#overview"], [t, "/teach/#profile"], [t, "/teach/#exams"], [t, "/teach/#challenges"], [t, "/course-builder/?step=4"],
                           [s, "/courses/?view=table"], [s, "/course/" + cid + "/"], [s, "/challenges/"], [s, "/learn/" + cid + "/?lesson=0:1"]]) {
    await pg.setViewportSize({ width: 390, height: 844 });
    await pg.goto(BASE + url, { waitUntil: "networkidle" }); await pg.waitForTimeout(400);
    const o = await overflow(pg);
    check(o <= 1, `بدون سرریز افقی در ۳۹۰px: ${url} (${o}px)`);
    if (o > 1) await pg.screenshot({ path: path.join(SHOTS, "teach-overflow-" + url.replace(/\W+/g, "_") + ".png"), fullPage: true });
  }
  await b.close();
  done();
})();
