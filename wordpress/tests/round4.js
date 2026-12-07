/* تست دور ۴ (۱۴۰۵/۰۹/۱۶) روی وردپرس:
   آموزشگاه: نام مرکز جدا از نام شخص، چند مجوز جدا از حوزه‌ها، پیش‌نمایش زنده، لینک «آزمون‌های منتشرشده»، ارائه‌دهنده‌ی دوره از پروفایل
   آزمایشگاه و شرکت: منوی گروه‌بندی‌شده با زبانه‌ها، لینک مستقیم بخش‌ها، بدون سرریز در ۳۹۰
   اجرا: BASE=http://127.0.0.1:8841 node round4.js   (کاربران و داده‌ی تست در پایان پاک می‌شوند) */
const { browser, page, login, check, done, BASE, newCtx, wp } = require("./lib");
const PASS = "Round12345!";

async function overflow(p) { return p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); }

(async () => {
  const S = JSON.parse(wp(`
    $mk = function ($email, $name, $role, $kind = "") { $u = get_user_by("email", $email); $id = $u ? $u->ID : wp_insert_user(["user_login"=>sanitize_user(strstr($email, "@", true)), "user_email"=>$email, "user_pass"=>"${PASS}", "display_name"=>$name, "role"=>$role]);
      wp_set_password("${PASS}", $id); (new WP_User($id))->set_role($role); if ($kind) update_user_meta($id, "aio_org_kind", $kind); update_user_meta($id, "aio_phone", "09990001" . rand(100, 999)); return (int) $id; };
    $t = $mk("r4-teacher@example.com", "دکتر مریم تستی", "aio_teacher");
    update_user_meta($t, "aio_acct", "personal"); delete_user_meta($t, "aio_teacher_profile");
    $l = $mk("r4-lab@example.com", "آزمایشگاه تست دور۴", "aio_employer", "lab");
    $c = $mk("r4-co@example.com", "شرکت تست دور۴", "aio_employer", "company");
    $ex = wp_insert_post(["post_type"=>"aio_exam","post_status"=>"publish","post_title"=>"آزمون منتشرشده‌ی دور۴","post_author"=>$t]);
    aio_set_meta($ex, "author_teacher", $t);
    $co = wp_insert_post(["post_type"=>"aio_course","post_status"=>"publish","post_title"=>"دوره‌ی تست ارائه‌دهنده دور۴","post_author"=>$t]);
    aio_set_meta($co, "provider", "aiolab");
    do_action("aio_data_changed");
    echo json_encode(["t"=>$t, "l"=>$l, "c"=>$c, "ex"=>$ex, "co"=>$co, "exUrl"=>get_permalink($ex)]);`));
  console.log("   داده:", JSON.stringify(S));
  const b = await browser();
  const errs = [];
  const watch = p => p.on("pageerror", e => errs.push(p.url() + ": " + e.message));
  try {
    /* ---------- آموزشگاه ---------- */
    const tc = await newCtx(b);
    let t = await login(tc, "r4-teacher@example.com", PASS); watch(t);
    await t.goto(BASE + "/teach/#profile", { waitUntil: "networkidle" }); await t.waitForTimeout(600);
    check((await t.inputValue('#pf-form [data-p="name"]')) === "دکتر مریم تستی", "حساب مدرس: نام شخص پیش‌فرض است");
    await t.check('#pf-form input[name=acct][value=business]'); await t.waitForTimeout(1500);
    check((await t.inputValue('#pf-form [data-p="centerName"]')) === "", "حساب آموزشگاه: نام مرکز خالی است (نام شخص پر نشد)");
    check(!(await t.locator("#ov-title").textContent()).includes("مریم"), "عنوان پنل نام شخص را نشان نمی‌دهد: " + await t.locator("#ov-title").textContent());
    check(await t.locator("#pf-lic").count() === 1 && await t.locator('#pf-form input[data-p="licenses"]').count() === 0, "مجوزها بخش جدا دارد (نه کنار حوزه‌ها)");
    await t.fill('#pf-form [data-p="centerName"]', "آموزشگاه تست پویا");
    check((await t.locator("#pf-preview").textContent()).includes("آموزشگاه تست پویا"), "پیش‌نمایش با تایپ نام به‌روز شد");
    await t.selectOption('#pf-form [data-p="city"]', "تهران");
    check((await t.locator("#pf-preview").textContent()).includes("تهران"), "پیش‌نمایش با تغییر شهر به‌روز شد");
    await t.click("#pf-form .chips-pick .cp >> nth=0");
    check(!(await t.locator("#pf-preview").textContent()).includes("حوزه‌ها"), "پیش‌نمایش با انتخاب حوزه به‌روز شد");
    for (let i = 0; i < 2; i++) { await t.click('#pf-lic button:has-text("افزودن مجوز")'); await t.waitForTimeout(150); }
    await t.fill("#pf-lic .lic-row >> nth=0 >> input >> nth=0", "مجوز آموزش آزاد فنی‌وحرفه‌ای");
    await t.fill("#pf-lic .lic-row >> nth=0 >> input >> nth=1", "سازمان فنی‌وحرفه‌ای");
    await t.fill("#pf-lic .lic-row >> nth=1 >> input >> nth=0", "عضویت انجمن علوم آزمایشگاهی");
    check((await t.locator("#pf-preview").textContent()).includes("۲ مجوز"), "پیش‌نمایش تعداد مجوزها را نشان می‌دهد");
    await t.fill('#pf-form [data-p="phone"]', "02122220000");
    await t.click('#pf-form button.btn-primary.btn-lg'); await t.waitForTimeout(2000);
    const sv = JSON.parse(wp(`echo json_encode(aio_umeta(${S.t}, "teacher_profile", []));`));
    check(Array.isArray(sv.licenses) && sv.licenses.length === 2 && sv.licenses[0].issuer === "سازمان فنی‌وحرفه‌ای" && sv.centerName === "آموزشگاه تست پویا", "دو مجوز (با مرجع صادرکننده) و نام آموزشگاه روی سرور ذخیره شد");
    await t.reload({ waitUntil: "networkidle" }); await t.waitForTimeout(600);
    check(await t.locator("#pf-lic .lic-row").count() === 2, "پس از بارگذاری دوباره دو ردیف مجوز هست");
    check((await t.locator("#p-name").textContent()).includes("پویا"), "نام کناری = نام آموزشگاه");
    const bad = await t.evaluate(() => API.post("teach/profile", { profile: Object.assign({}, PR, { licenses: [{ title: "", issuer: "بدون عنوان" }] }) }).then(() => "ok", e => e.message));
    check(bad !== "ok", "سرور مجوز بدون عنوان را رد کرد: " + bad);

    /* آزمون‌های منتشرشده: لینک */
    await t.goto(BASE + "/teach/#exams", { waitUntil: "networkidle" }); await t.waitForTimeout(600);
    const a = t.locator("#eb-mine a", { hasText: "آزمون منتشرشده‌ی دور۴" });
    check(await a.count() === 1 && (await a.getAttribute("target")) === null, "عنوان آزمون منتشرشده لینک است (همان زبانه)");
    await Promise.all([t.waitForNavigation({ waitUntil: "domcontentloaded" }), a.click()]);
    check(decodeURI(t.url()).replace(/\/$/, "") === decodeURI(S.exUrl).replace(/\/$/, "").replace(/^https?:\/\/[^/]+/, BASE.replace(/\/$/, "")), "کلیک روی آزمون به صفحه‌ی آن رفت: " + decodeURI(t.url()));

    /* سازنده‌ی دوره: ارائه‌دهنده */
    await t.goto(BASE + "/course-builder/", { waitUntil: "networkidle" }); await t.waitForTimeout(600);
    check(await t.locator("#b-provider").count() === 0, "فهرست انتخاب «ارائه‌دهنده» حذف شد");
    const ro = (await t.locator("#b-provider-ro").textContent()).trim();
    check(ro.includes("آموزشگاه تست پویا") && ro.includes("آموزشگاه"), "ارائه‌دهنده = نام آموزشگاه از پروفایل: " + ro);
    /* داده‌ی عمومی: دوره‌ی مدرس با ارائه‌دهنده‌ی خودش */
    const pv = await t.evaluate(id => { const c = AIO_COURSES.find(x => x.id === id); return c && { pid: c.providerId, name: provider(c.providerId).name }; }, S.co);
    check(pv && pv.pid === "t" + S.t && pv.name === "آموزشگاه تست پویا", "در آکادمی ارائه‌دهنده‌ی دوره خودِ آموزشگاه است: " + JSON.stringify(pv));

    /* ---------- آزمایشگاه و شرکت ---------- */
    for (const [who, email, n, prev] of [["lab", "r4-lab@example.com", 6, 19], ["company", "r4-co@example.com", 7, 21]]) {
      const c = await newCtx(b);
      const p = await login(c, email, PASS); watch(p);
      await p.goto(BASE + "/employer/", { waitUntil: "networkidle" }); await p.waitForTimeout(800);
      const items = (await p.locator("#dash-nav a").allTextContents()).map(s => s.trim());
      check(items.length === n, `${who}: ${items.length} آیتم منو (قبلاً ${prev}): ` + items.join(" | "));
      check(await p.locator('#dash-nav a[data-group="overview"].active').count() === 1 && await p.locator("#dash-tabs").isHidden(), `${who}: پیشخوان فعال و بدون زبانه`);
      await p.click('#dash-nav a[data-group="hire"]'); await p.waitForTimeout(400);
      const tabs = await p.locator("#dash-tabs button").allTextContents();
      check(tabs.length === 4 && await p.locator("#sec-jobs.active").count() === 1, `${who}: «استخدام» با ۴ زبانه: ` + tabs.join("، "));
      await p.click('#dash-tabs button[data-sec="post"]'); await p.waitForTimeout(400);
      check(await p.locator("#sec-post.active").count() === 1 && /#post$/.test(p.url()), `${who}: زبانه «ثبت آگهی جدید» بخش را باز کرد`);
      await p.click('#dash-nav a[data-group="org"]'); await p.waitForTimeout(200); await p.click('#dash-nav a[data-group="hire"]'); await p.waitForTimeout(300);
      check(await p.locator("#sec-post.active").count() === 1, `${who}: بازگشت به گروه، آخرین زبانه را نگه داشت`);
      await p.click('#dash-tabs button[data-sec="resumes"]'); await p.waitForTimeout(1500);
      check(await p.locator("#sec-resumes.active").count() === 1, `${who}: «بانک رزومه» از زبانه باز شد`);
      const p2 = await page(c); watch(p2);
      await p2.goto(BASE + "/employer/#cards", { waitUntil: "networkidle" }); await p2.waitForTimeout(800);
      check(await p2.locator('#dash-nav a[data-group="market"].active').count() === 1 && await p2.locator('#dash-tabs button.on[data-sec="cards"]').count() === 1, `${who}: لینک مستقیم #cards گروه و زبانه را فعال کرد`);
      const sponsor = await p2.locator('#dash-nav a[data-group="learn"]').count();
      check(sponsor === 1, `${who}: گروه «آموزش و چالش علمی» هست`);
      if (who === "company") {
        await p2.click('#dash-nav a[data-group="products"]'); await p2.waitForTimeout(400);
        check(await p2.locator("#dash-tabs button").count() === 3, "شرکت: گروه «محصولات» با ۳ زبانه");
      }
      const m = await page(c); watch(m);
      await m.setViewportSize({ width: 390, height: 860 });
      await m.goto(BASE + "/employer/#jobs", { waitUntil: "networkidle" }); await m.waitForTimeout(800);
      check((await overflow(m)) <= 1, `${who}@390: بدون اسکرول افقی`);
      const vis = await m.evaluate(() => { const a = document.querySelector("#dash-nav a.active"), n = document.getElementById("dash-nav"); if (!a) return false; const r = a.getBoundingClientRect(), b = n.getBoundingClientRect(); return r.left >= b.left - 1 && r.right <= b.right + 1; });
      check(vis, `${who}@390: آیتم فعال منو در دید است`);
      await c.close();
    }
    check(!errs.length, "بدون خطای JS: " + errs.join(" | "));
  } catch (e) { check(false, "خطای اجرا: " + e.message.split("\n")[0]); }
  finally {
    wp(`require_once ABSPATH . "wp-admin/includes/user.php"; foreach (["r4-teacher@example.com", "r4-lab@example.com", "r4-co@example.com"] as $e) { $u = get_user_by("email", $e); if ($u) wp_delete_user($u->ID); } foreach ([${S.ex}, ${S.co}] as $id) wp_delete_post($id, true); do_action("aio_data_changed"); echo "ok";`);
    await b.close();
    done();
  }
})();
