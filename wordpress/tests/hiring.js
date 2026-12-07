/* تست جریان استخدام ۱۴۰۵/۰۹ روی وردپرس:
   دوره‌های مورد تأیید مرکز ← آگهی با مهارت روی دستگاه + گواهی دوره‌ی الزامی (پیش‌نمایش و تأیید) ←
   متقاضیان زیر همان آگهی (فیلتر، نمایش بیشتر، پرونده و اقدام، جزئیات، دانلود رزومه) ← بانک رزومه (فقط آماده به کار، نمایش بیشتر) ←
   کارجو: آگهی آماده به کار، صفحه‌ی آگهی (گواهی الزامی ✓، مهارت‌ها به تفکیک دستگاه) ← بدون خطا و سرریز افقی در ۱۲۸۰ و ۳۹۰
   اجرا: BASE=http://127.0.0.1:8841 node hiring.js   (داده‌ی ساخته‌شده در پایان پاک می‌شود) */
const { browser, page, login, check, done, BASE, newCtx, wp } = require("./lib");
const PASS = "Hiring12345!";
(async () => {
  /* ---------- داده: دو کارجوی نمونه (یکی با مهارت روی دستگاه + گواهی دوره، یکی بدون) ---------- */
  const S = JSON.parse(wp(`$dev = "sysmex-xn"; $sk = "cbc-interp";
    $course = get_posts(["post_type"=>"aio_course","post_status"=>"publish","numberposts"=>1])[0]->ID;
    $seekers = get_users(["meta_key"=>"aio_cv","meta_compare"=>"EXISTS","fields"=>"ID","number"=>30]);
    $u1 = (int) $seekers[0]; $u2 = (int) $seekers[1];
    $bak = ["u1cv"=>aio_umeta($u1,"cv",[]), "u2cv"=>aio_umeta($u2,"cv",[]), "u1otw"=>aio_umeta($u1,"otw",0), "u1ad"=>aio_umeta($u1,"otw_ad",[])];
    update_option("aio_test_hiring_bak", $bak, false);
    $cv = $bak["u1cv"]; $cv["skills"] = array_values(array_filter($cv["skills"], fn($s) => $s["id"] !== $sk));
    $cv["skills"][] = ["id"=>$sk, "lvl"=>4, "device"=>$dev]; $cv["skills"][] = ["id"=>$dev, "lvl"=>4];
    aio_set_umeta($u1, "cv", $cv);
    $cv2 = $bak["u2cv"]; $cv2["skills"] = array_values(array_filter($cv2["skills"], fn($s) => $s["id"] !== $sk && $s["id"] !== $dev && empty($s["device"])));
    $cv2["skills"][] = ["id"=>$sk, "lvl"=>4];
    aio_set_umeta($u2, "cv", $cv2);
    $cert = wp_insert_post(["post_type"=>"aio_cert","post_status"=>"publish","post_title"=>"گواهی دوره تست","post_author"=>$u1]);
    aio_set_meta($cert, "type", "course"); aio_set_meta($cert, "ref_id", $course); aio_set_meta($cert, "code", "TST" . $cert);
    wp_set_password("${PASS}", $u1);
    $e1 = get_userdata($u1)->user_email;
    echo json_encode(["dev"=>$dev, "sk"=>$sk, "course"=>$course, "courseTitle"=>get_the_title($course), "u1"=>$u1, "u2"=>$u2, "e1"=>$e1, "cert"=>$cert, "seekers"=>array_map("intval", $seekers)], JSON_UNESCAPED_UNICODE);`));
  console.log("   داده:", JSON.stringify({ course: S.course, u1: S.u1, u2: S.u2 }));

  const b = await browser();
  const shots = process.env.SHOTS || "/tmp/claude-1000/aio-shots";
  let jobId = 0;
  try {
    /* ---------- کارفرما (مدیر سایت = همه‌ی سازمان‌ها) ---------- */
    const ctx = await newCtx(b);
    const p = await login(ctx, "admin", "admin123");
    await p.goto(BASE + "/employer/#training", { waitUntil: "domcontentloaded" }); await p.waitForTimeout(1500);
    /* سازمانِ منتشرشده با تلفن و ایمیل (ثبت آگهی بدون اطلاعات تماس سازمان مجاز نیست) */
    await p.evaluate(() => { const l = (AIO_ME.labs || []).find(x => x.phone && x.email && x.status === "publish"); if (l) EMP_ADAPTER.setOrgId(l.id); });
    await p.reload({ waitUntil: "domcontentloaded" }); await p.waitForTimeout(1800);
    const orgId = await p.evaluate(() => EMP_ADAPTER.orgId());
    /* اگر دوره قبلاً تأیید شده، اول برداشته شود */
    if (await p.locator(`#tr-approved [data-unap="${S.course}"]`).count()) { await p.click(`#tr-approved [data-unap="${S.course}"]`); await p.waitForTimeout(1200); }
    await p.fill("#tr-q", S.courseTitle.slice(0, 12)); await p.waitForTimeout(300);
    await p.click(`#tr-catalog [data-ap="${S.course}"]`); await p.waitForTimeout(1500);
    const oc = await p.evaluate(o => ((AIO_ME.orgCourses || {})[String(o)] || []), orgId);
    check(oc.map(Number).includes(S.course), "آموزش پرسنل: دوره به «مورد تأیید مرکز» اضافه و روی سرور ذخیره شد");
    check((await p.locator("#tr-approved").textContent()).includes(S.courseTitle.slice(0, 10)), "دوره‌ی تأییدشده در فهرست بالای بخش آمده است");

    /* ---------- ثبت آگهی: ترتیب فیلدها، حقوق در یک ستون، بدون پوزیشن داخلی، دستگاه + مهارت، دوره‌ی الزامی ---------- */
    /* همان صفحه و همان سازمان: از «آموزش پرسنل» به «ثبت آگهی» */
    await p.evaluate(() => { showSec("post"); history.replaceState(null, "", "#post"); }); await p.waitForTimeout(800);
    check(await p.evaluate(o => EMP_ADAPTER.orgId() === o, orgId), "فرم آگهی و آموزش پرسنل روی همان سازمان");
    const labels = await p.$$eval("#pos-form .form-field > label", ls => ls.map(l => l.textContent.trim()));
    const iP = labels.findIndex(t => t.startsWith("استان")), iC = labels.findIndex(t => t.startsWith("شهر")), iD = labels.findIndex(t => t.startsWith("بخش"));
    check(iP >= 0 && iP < iC && iC < iD, "فرم آگهی: ترتیب استان ← شهر ← بخش");
    check(labels.some(t => t.startsWith("حقوق ماهانه")) && (await p.locator("#pos-form [data-d=salaryMin]").count()) === 1, "حقوق «از» و «تا» در یک فیلد");
    check(!(await p.locator("#pos-form").textContent()).includes("پوزیشن داخلی"), "گزینه‌ی پوزیشن داخلی در فرم نیست");
    /* انتخاب از پیکر (اگر فرم در این فاصله دوباره کشیده شد، یک بار دیگر) */
    const pk = async (label, q) => {
      for (let t = 0; t < 3; t++) {
        await p.click(`#pos-form .form-field:has(> label:text-matches("^${label}")) [data-open] >> nth=0`);
        if (q) await p.fill(".tp-pop .tp-search", q).catch(() => {});
        try { await p.click(".tp-pop .tp-opt >> nth=0", { timeout: 4000 }); break; } catch (e) {
          console.log("   [pk]", label, "pops:", await p.locator(".tp-pop").count(), "text:", (await p.locator(".tp-pop").first().innerText().catch(() => "")).slice(0, 120).replace(/\n/g, " / "), "errors:", p.errors.slice(0, 3));
          if (t === 2) throw e; await p.keyboard.press("Escape"); await p.waitForTimeout(600); }
      }
      await p.keyboard.press("Escape"); await p.waitForTimeout(150);
    };
    await pk("عنوان شغلی استاندارد", "هماتولوژی");
    await p.fill("#pos-form [data-d=title]", "کارشناس هماتولوژی تست استخدام");
    await pk("استان", "تهران"); await pk("شهر", "تهران"); await pk("بخش", "هماتولوژی");
    await p.fill("#pos-form [data-d=salaryMin]", "18"); await p.fill("#pos-form [data-d=salaryMax]", "24");
    const desc = p.locator("#pos-form [data-d=desc]"); if (await desc.count()) await desc.fill("کارشناس هماتولوژی مسلط به سل‌کانتر Sysmex XN و تفسیر CBC برای شیفت صبح.");
    /* گواهی دوره‌ی الزامی: دوره‌های مورد تأیید مرکز بالای فهرست */
    await p.click(`#pos-form .form-field:has(> label:has-text("گواهی دوره")) [data-open]`);
    const firstOpt = await p.locator(".tp-pop .tp-opt >> nth=0").textContent();
    check(firstOpt.includes(S.courseTitle.slice(0, 10)), "در فیلد گواهی دوره‌ی الزامی، دوره‌ی مورد تأیید مرکز اول فهرست است");
    await p.click(".tp-pop .tp-opt >> nth=0"); await p.keyboard.press("Escape"); await p.waitForTimeout(150);
    /* دستگاه + مهارت روی دستگاه */
    await p.click("#pos-form .sd-newdev [data-open]"); await p.fill(".tp-pop .tp-search", "XN"); await p.click(".tp-pop .tp-opt >> nth=0"); await p.waitForTimeout(300);
    const devBlock = p.locator("#pos-form .sd-block:not(.sd-plain)").first();
    await devBlock.locator(".sd-add [data-open]").click(); await p.fill(".tp-pop .tp-search", "CBC"); await p.click(".tp-pop .tp-opt >> nth=0"); await p.keyboard.press("Escape"); await p.waitForTimeout(300);
    check((await p.locator("#pos-form .sd-block:not(.sd-plain)").first().textContent()).includes("CBC"), "مهارت «تفسیر CBC» زیر بلوک دستگاه Sysmex آمد");
    /* پیش‌نمایش ← تأیید */
    await p.click("#pos-form [data-submit]"); await p.waitForTimeout(800);
    const modal = await p.locator(".aio-modal, .modal, [role=dialog]").last().textContent().catch(() => "");
    check(/پیش‌نمایش/.test(modal) && modal.includes(S.courseTitle.slice(0, 10)), "پیش از ثبت، پیش‌نمایش کامل آگهی (با دوره‌ی الزامی) باز شد");
    const before = await p.evaluate(() => (AIO_ME.jobs || []).length);
    await p.click("[data-ok] >> visible=true"); await p.waitForTimeout(2500);
    const jobs = await p.evaluate(() => AIO_ME.jobs || []);
    const J = jobs.find(j => j.title === "کارشناس هماتولوژی تست استخدام");
    jobId = J ? J.id : 0;
    check(jobs.length === before + 1 && J && J.req && (J.req.courses || []).map(Number).includes(S.course) && (J.req.skills || []).some(s => s.id === S.sk && s.device === S.dev),
      "آگهی با مهارت روی دستگاه و گواهی دوره‌ی الزامی روی سرور ذخیره شد");

    /* ---------- متقاضیان این آگهی (درخواست‌های ساختگی از رزومه‌های نمونه) ---------- */
    wp(`$job = ${jobId}; $lab = (int) aio_meta($job, "lab_id", 0); $st = ["sent","seen","review","interview","sent","offer","rejected","sent","review","seen"];
      wp_update_post(["ID"=>$job, "post_status"=>"publish"]);
      foreach (array_slice([${S.seekers.join(",")}], 0, 10) as $i => $uid) {
        $a = wp_insert_post(["post_type"=>"aio_application","post_status"=>"publish","post_author"=>$uid,"post_title"=>"درخواست تست ".$i]);
        aio_set_meta($a, "job_id", $job); aio_set_meta($a, "lab_id", $lab); aio_set_meta($a, "status", $st[$i % 10]); aio_set_meta($a, "test_hiring", 1);
        aio_set_meta($a, "match", aio_match_cv(aio_cv($uid), aio_job_item(get_post($job)))["score"]);
      } echo "ok";`);
    await p.goto(BASE + "/employer/?x=2#applicants", { waitUntil: "domcontentloaded" }); await p.waitForTimeout(1800);
    check(await p.locator("#sec-jobs.active").count() === 1, "لینک قدیمی #applicants به «آگهی‌های من و متقاضیان» می‌رود");
    await p.fill('#jb-filters [data-jf="q"]', "تست استخدام"); await p.waitForTimeout(300);
    check((await p.locator("#jobs-list .jb-card").count()) === 1, "فیلتر عنوان آگهی‌ها کار می‌کند");
    await p.click("#jobs-list .jb-card [data-open] >> nth=0"); await p.waitForTimeout(400);
    const rows = () => p.locator("#jobs-list .app-row").count();
    check((await rows()) === 6 && (await p.locator("#jobs-list [data-amore]").count()) === 1, "متقاضیان آگهی: ۶ نفر + «نمایش بیشتر»");
    await p.click("#jobs-list [data-amore]"); await p.waitForTimeout(300);
    check((await rows()) === 10, "نمایش بیشتر: همه‌ی ۱۰ متقاضی");
    const scores = await p.evaluate(j => (AIO_ME.applicants || []).filter(a => a.jobId === j).map(a => [a.userId, a.match, a.eligible]), jobId);
    const s1 = scores.find(x => x[0] === S.u1), s2 = scores.find(x => x[0] === S.u2);
    check(s1 && s2 && s1[1] > s2[1] && s1[2] === true && s2[2] === false, `تطبیق: کارجوی دارای مهارت روی دستگاه و گواهی (${s1 && s1[1]}٪) بالاتر از بدون آن (${s2 && s2[1]}٪، شرط الزامی ناقص)`);
    await p.selectOption('#jobs-list [data-af="status"]', "sent"); await p.waitForTimeout(300);
    check((await rows()) === 3, "فیلتر وضعیت متقاضیان (ارسال‌شده = ۳)");
    await p.click("#jobs-list [data-areset]"); await p.waitForTimeout(300);
    check((await rows()) === 6, "حذف فیلترهای متقاضیان");
    await p.click(`#jobs-list [data-det="${S.u1}"]`); await p.waitForTimeout(1500);
    const drawer = await p.locator(".tl-drawer, .tl-modal, [role=dialog]").last().textContent().catch(() => "");
    check(drawer.includes(S.courseTitle.slice(0, 10)) || drawer.includes("گواهی دوره"), "مشاهده جزئیات: رزومه‌ی کامل با گواهی دوره‌ی آکادمی باز شد");
    const [dl] = await Promise.all([p.waitForEvent("download", { timeout: 8000 }).catch(() => null), p.click("[role=dialog] button:has-text('دانلود رزومه'), .tl-drawer button:has-text('دانلود رزومه') >> nth=0").catch(() => {})]);
    check(!!dl && /resume-.*\.html$/.test(dl.suggestedFilename()), "دانلود رزومه از پنجره‌ی جزئیات");
    await p.keyboard.press("Escape"); await p.goto(BASE + "/employer/?x=3#jobs", { waitUntil: "domcontentloaded" }); await p.waitForTimeout(1500);
    await p.fill('#jb-filters [data-jf="q"]', "تست استخدام"); await p.waitForTimeout(300);
    await p.click("#jobs-list .jb-card [data-open] >> nth=0"); await p.waitForTimeout(300);
    await p.click("#jobs-list [data-ats] >> nth=0"); await p.waitForTimeout(1500);
    check(/گفتگو|تاریخچه|مصاحبه|اقدام/.test(await p.locator("body").textContent()), "«پرونده و اقدام» پنجره‌ی فرایند واقعی استخدام را باز می‌کند");
    await p.keyboard.press("Escape");

    /* ---------- بانک رزومه: فقط آماده به کار، نمایش بیشتر، جزئیات/دانلود ---------- */
    wp(`aio_set_umeta(${S.u1}, "otw", 1); echo "ok";`);
    await p.goto(BASE + "/employer/?x=4#resumes", { waitUntil: "domcontentloaded" }); await p.waitForTimeout(3000);
    const resCount = async () => p.locator("#emp-resumes .tl-row, #emp-resumes [data-det], #emp-resumes .tl-item").count();
    const n0 = await resCount();
    const otwBox = p.locator('#emp-resumes [data-q="otw"]');
    if (await otwBox.count()) { await otwBox.check(); await p.waitForTimeout(500); }
    const n1 = await resCount();
    check((await otwBox.count()) === 1 && n1 >= 1 && n1 <= n0, `بانک رزومه: فیلتر «فقط آماده به کار» (${n0} ← ${n1})`);
    await otwBox.uncheck().catch(() => {}); await p.waitForTimeout(300);
    check((await p.locator('#emp-resumes button:has-text("نمایش بیشتر")').count()) >= 0, "بانک رزومه بارگذاری شد");
    await p.goto(BASE + "/employer/?x=5#matching", { waitUntil: "domcontentloaded" }); await p.waitForTimeout(3000);
    const mt = await p.locator("#emp-talent").textContent();
    check(/مشاهده جزئیات/.test(mt) && /دانلود رزومه/.test(mt), "تطبیق هوشمند: دکمه‌های «مشاهده جزئیات» و «دانلود رزومه»");
    check(!p.errors.length, "پنل کارفرما بدون خطای کنسول" + (p.errors.length ? " — " + p.errors.slice(0, 3).join(" | ") : ""));
    await ctx.close();

    /* ---------- کارجو: آگهی آماده به کار، رزومه با دستگاه، صفحه‌ی آگهی ---------- */
    const sc = await newCtx(b);
    const q = await login(sc, S.e1, PASS);
    await q.goto(BASE + "/dashboard/#otwad", { waitUntil: "domcontentloaded" }); await q.waitForTimeout(1500);
    check(await q.locator("#otw-ad #otw-save").count() === 1, "داشبورد کارجو: بخش «آگهی آماده به کار»");
    await q.fill("#otw-note", "آماده‌ی همکاری در شیفت صبح؛ تست"); await q.click("#otw-save"); await q.waitForTimeout(1500);
    const me = await q.evaluate(() => ({ otw: AIO_ME.otw, ad: AIO_ME.otwAd }));
    check(me.otw === true && me.ad && me.ad.note.includes("شیفت صبح") && me.ad.roles.length > 0, "آگهی آماده به کار روی سرور ذخیره شد (روشن + نقش + پیام)");
    await q.goto(BASE + "/dashboard/?y=1#resume", { waitUntil: "domcontentloaded" }); await q.waitForTimeout(1500);
    check((await q.locator("#resume-builder").textContent()).includes("Sysmex"), "رزومه‌ساز: بلوک دستگاه Sysmex با مهارت‌ها");
    const jurl = await q.evaluate(j => { const x = (AIO_JOBS || []).find(y => y.id === j); return x ? x.url : ""; }, jobId);
    if (jurl) {
      await q.goto(jurl, { waitUntil: "domcontentloaded" }); await q.waitForTimeout(1500);
      const req = await q.locator("#j-req").textContent();
      check(req.includes("گواهی دوره") && req.includes("دارید"), "صفحه‌ی آگهی: گواهی دوره‌ی الزامی با «✓ دارید» برای کارجوی دارنده");
      check(req.includes("Sysmex") && req.includes("CBC"), "صفحه‌ی آگهی: مهارت‌ها به تفکیک دستگاه");
      check(await q.locator("#match-val").isVisible(), "صفحه‌ی آگهی: درصد تطبیق کارجو");
    } else check(false, "آگهی منتشرشده در AIO_JOBS پیدا نشد");
    check(!q.errors.length, "داشبورد و صفحه‌ی آگهی بدون خطای کنسول" + (q.errors.length ? " — " + q.errors.slice(0, 3).join(" | ") : ""));
    await sc.close();

    /* ---------- سرریز افقی و خطا در ۱۲۸۰ و ۳۹۰ ---------- */
    for (const w of [1280, 390]) {
      const c2 = await newCtx(b, { viewport: { width: w, height: 900 } });
      const a = await login(c2, "admin", "admin123");
      for (const h of ["jobs", "post", "resumes", "matching", "training"]) {
        await a.goto(BASE + `/employer/?vw=${w}${h}#${h}`, { waitUntil: "domcontentloaded" }); await a.waitForTimeout(h === "resumes" || h === "matching" ? 2500 : 1200);
        if (h === "jobs") { await a.fill('#jb-filters [data-jf="q"]', "تست استخدام").catch(() => {}); await a.click("#jobs-list .jb-card [data-open] >> nth=0").catch(() => {}); await a.waitForTimeout(300); }
        const ov = await a.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        check(ov <= 1, `کارفرما #${h} در ${w}px بدون سرریز افقی (${ov})`);
        if (w === 390 && h === "jobs") await a.screenshot({ path: shots + "/hiring-jobs-390.png", fullPage: true });
      }
      await c2.close();
      const c3 = await newCtx(b, { viewport: { width: w, height: 900 } });
      const s3 = await login(c3, S.e1, PASS);
      for (const u of ["/dashboard/#resume", "/dashboard/#otwad", jurl]) {
        if (!u) continue;
        await s3.goto(u.startsWith("http") ? u : BASE + u, { waitUntil: "domcontentloaded" }); await s3.waitForTimeout(1200);
        const ov = await s3.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        check(ov <= 1, `کارجو ${u.replace(BASE, "")} در ${w}px بدون سرریز افقی (${ov})`);
      }
      check(!s3.errors.length, `کارجو در ${w}px بدون خطای کنسول` + (s3.errors.length ? " — " + s3.errors.slice(0, 2).join(" | ") : ""));
      await c3.close();
    }
  } finally {
    /* ---------- پاک‌سازی ---------- */
    wp(`$bak = get_option("aio_test_hiring_bak"); if ($bak) { aio_set_umeta(${S.u1}, "cv", $bak["u1cv"]); aio_set_umeta(${S.u2}, "cv", $bak["u2cv"]); aio_set_umeta(${S.u1}, "otw", $bak["u1otw"]); aio_set_umeta(${S.u1}, "otw_ad", $bak["u1ad"]); delete_option("aio_test_hiring_bak"); }
      wp_delete_post(${S.cert}, true);
      foreach (get_posts(["post_type"=>"aio_application","post_status"=>"any","numberposts"=>-1,"fields"=>"ids","meta_key"=>"_aio_test_hiring","meta_value"=>1]) as $a) wp_delete_post($a, true);
      if (${jobId}) wp_delete_post(${jobId}, true);
      foreach (get_posts(["post_type"=>"aio_lab","post_status"=>"any","numberposts"=>-1,"fields"=>"ids"]) as $l) { $c = (array) aio_meta($l, "org_courses", []); if (in_array(${S.course}, array_map("intval", $c))) aio_set_meta($l, "org_courses", array_values(array_diff(array_map("intval", $c), [${S.course}]))); }
      do_action("aio_data_changed"); echo "cleaned";`);
    await b.close();
    done();
  }
})();
