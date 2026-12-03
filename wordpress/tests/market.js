/* تست جریان «بازار» شرکت/آزمایشگاه روی وردپرس محلی:
   مهمان (فهرست شرکت‌ها/آزمایشگاه‌ها با فیلتر نوع/حوزه/برند، محصولات و تعمیرکار، آگهی‌ها، نبود اطلاعات تماس در HTML و داده) ←
   شرکت (پروفایل گسترده: نوع شرکت، مدیرعامل، کاتالوگ و مدرک؛ معرفی محصول جدید؛ آگهی تبلیغاتی) ← مدیر (تأیید مدرک) ←
   آزمایشگاه (استعلام قیمت از صفحه‌ی محصول، کارت ویزیت) ← شرکت (پاسخ استعلام، پذیرش کارت) ← آزمایشگاه (اطلاعات تماس باز شد) ←
   بدون خطای کنسول و سرریز افقی در ۱۲۸۰ و ۳۹۰
   اجرا: BASE=http://127.0.0.1:8841 node market.js   (داده‌ی ساخته‌شده در پایان پاک می‌شود) */
const { browser, page, login, check, done, BASE, newCtx, wp } = require("./lib");
const PASS = "Market12345!";
const PDF = Buffer.from("%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj 3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n");

async function overflow(p) { return p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); }

(async () => {
  const S = JSON.parse(wp(`
    $mk = function ($email, $name, $kind) { $u = get_user_by("email", $email); $id = $u ? $u->ID : wp_insert_user(["user_login"=>sanitize_user(strstr($email, "@", true)), "user_email"=>$email, "user_pass"=>"${PASS}", "display_name"=>$name, "role"=>"aio_employer"]);
      wp_set_password("${PASS}", $id); (new WP_User($id))->set_role("aio_employer"); update_user_meta($id, "aio_org_kind", $kind); return (int) $id; };
    $lu = $mk("mk-lab@example.com", "آزمایشگاه تست بازار", "lab"); $cu = $mk("mk-co@example.com", "شرکت تست بازار", "company");
    $org = function ($uid, $name, $type, $phone, $email) { $id = wp_insert_post(["post_type"=>"aio_lab","post_status"=>"publish","post_title"=>$name,"post_author"=>$uid,"post_content"=>"معرفی کوتاه برای تست بازار"]);
      foreach (["org_type"=>$type, "phone"=>$phone, "email"=>$email, "city"=>"تهران", "province"=>"tehran", "lat"=>35.7, "lng"=>51.4, "org_kind"=>$type === "company" ? "distributor" : "", "mktest"=>1] as $k=>$v) aio_set_meta($id, $k, $v); return (int) $id; };
    $lo = $org($lu, "آزمایشگاه تست بازار", "lab", "02188880001", "mklab@example.com");
    $co = $org($cu, "شرکت تست بازار", "company", "02188880002", "mkco@example.com");
    $pid = wp_insert_post(["post_type"=>"aio_product","post_status"=>"publish","post_title"=>"آنالایزر تست بازار","post_author"=>$cu,"post_content"=>"محصول تست"]);
    aio_set_meta($pid, "lab_id", $co); aio_set_meta($pid, "brand", "sysmex"); aio_set_meta($pid, "mktest", 1); aio_set_meta($pid, "group", "hematology");
    $t = get_terms(["taxonomy"=>"aio_product_cat","hide_empty"=>false,"number"=>1]); if ($t && !is_wp_error($t)) wp_set_object_terms($pid, [$t[0]->term_id], "aio_product_cat");
    do_action("aio_data_changed");
    echo json_encode(["lu"=>$lu, "cu"=>$cu, "lo"=>$lo, "co"=>$co, "pid"=>$pid, "loUrl"=>get_permalink($lo), "coUrl"=>get_permalink($co), "pUrl"=>get_permalink($pid)]);`));
  console.log("   داده:", JSON.stringify(S));
  const b = await browser();
  const errs = [];
  const shot = async (p, n) => p.screenshot({ path: (process.env.SHOTS || "/tmp/claude-1000/aio-shots") + "/market-" + n + ".png", fullPage: false });
  try {
    /* ---------- مهمان ---------- */
    const g = await newCtx(b), gp = await page(g);
    for (const [path, name] of [["/companies/", "companies"], ["/labs/", "labs"], ["/products/", "products"], ["/ads/", "ads"], [S.coUrl.replace(/^https?:\/\/[^/]+/, ""), "co-page"], [S.pUrl.replace(/^https?:\/\/[^/]+/, ""), "product"]]) {
      for (const w of [1280, 390]) {
        await gp.setViewportSize({ width: w, height: 900 });
        const r = await gp.goto(BASE + path, { waitUntil: "domcontentloaded" }); await gp.waitForTimeout(1200);
        const html = await gp.content();
        check(r.status() === 200 && (await overflow(gp)) <= 1, `مهمان ${name} @${w}: ۲۰۰ و بدون سرریز افقی`);
        if (w === 1280) {
          check(!/02188880002|02188880001|mkco@example\.com|mklab@example\.com|02166400000/.test(html), `مهمان ${name}: تلفن/ایمیل سازمان‌ها در HTML نیست`);
          check(await gp.evaluate(() => AIO_LABS.every(l => !l.phone && !l.email && !l.website)), `مهمان ${name}: AIO_LABS بدون اطلاعات تماس`);
        }
        await shot(gp, `${name}-${w}`);
      }
    }
    /* فیلترهای فهرست شرکت‌ها */
    await gp.setViewportSize({ width: 1280, height: 900 });
    await gp.goto(BASE + "/companies/", { waitUntil: "domcontentloaded" }); await gp.waitForTimeout(1200);
    const nType = await gp.locator("#f-type option").count(), nGroup = await gp.locator("#f-group option").count(), nBrand = await gp.locator("#f-brand option").count();
    check(nType > 1 && nGroup > 1 && nBrand > 1, `شرکت‌ها: گزینه‌های نوع (${nType}) / حوزه (${nGroup}) / برند (${nBrand}) از طبقه‌بندی آمده است`);
    const cnt = () => gp.evaluate(() => document.querySelectorAll("#lab-grid > *").length);
    const all = await cnt();
    await gp.selectOption("#f-type", "service"); await gp.waitForTimeout(400);
    const svc = await cnt();
    check(svc < all, `فیلتر نوع شرکت «خدماتی» فهرست را محدود کرد (${all} → ${svc})`);
    await gp.goto(BASE + "/companies/?type=service", { waitUntil: "domcontentloaded" }); await gp.waitForTimeout(1200);
    check((await gp.inputValue("#f-type")) === "service", "پارامتر ?type= در فیلتر نشست");
    check((await gp.locator("text=آچار طب").count()) > 0, "شرکت خدماتی نمونه (آچار طب) با فیلتر «خدماتی» دیده می‌شود");
    /* آگهی‌ها */
    await gp.goto(BASE + "/ads/", { waitUntil: "domcontentloaded" }); await gp.waitForTimeout(1000);
    const nAds = await gp.locator("#a-grid .ad-card").count();
    check(nAds >= 3, `صفحه‌ی آگهی‌ها: ${nAds} آگهی فعال`);
    await gp.check("#a-offer"); await gp.waitForTimeout(300);
    const nOff = await gp.locator("#a-grid .ad-card").count();
    check(nOff > 0 && nOff <= nAds, `فیلتر «فقط پیشنهاد ویژه» (${nOff})`);
    await gp.click("text=حذف فیلترها").catch(() => {}); await gp.waitForTimeout(300);
    check((await gp.locator("#a-grid .ad-card").count()) === nAds, "حذف فیلترها همه‌ی آگهی‌ها را برگرداند");
    /* محصولات: تب تعمیرکار */
    await gp.goto(BASE + "/products/?tab=repair", { waitUntil: "domcontentloaded" }); await gp.waitForTimeout(1000);
    await gp.click('[data-tab="repair"]'); await gp.waitForTimeout(400);
    check(await gp.isVisible("#tab-repair"), "محصولات: تب «یافتن تعمیرکار» باز می‌شود");
    check((await gp.locator("#tab-repair").textContent()).includes("آچار طب"), "تعمیرکار نمونه (آچار طب) در نتایج است");
    /* صفحه‌ی شرکت برای مهمان */
    await gp.goto(S.coUrl, { waitUntil: "domcontentloaded" }); await gp.waitForTimeout(1000);
    check(!(await gp.locator("body").textContent()).includes("88880002"), "صفحه‌ی شرکت برای مهمان: تلفن نمایش داده نمی‌شود");
    errs.push(...gp.errors);
    await g.close();

    /* ---------- شرکت: پروفایل گسترده، فایل‌ها، معرفی محصول، آگهی ---------- */
    const c = await newCtx(b), cp = await login(c, "mk-co@example.com", PASS);
    await cp.goto(BASE + "/employer/#orgprofile", { waitUntil: "domcontentloaded" }); await cp.waitForTimeout(1800);
    const cOrgs = await cp.evaluate(() => EMP_ADAPTER.orgs().map(x => x[0]));
    check(cOrgs.length === 1 && cOrgs[0] === S.co, "شرکت فقط سازمان شرکتی خودش را در پنل می‌بیند");
    await cp.evaluate(() => showSec("orgprofile")); await cp.waitForTimeout(500);
    await cp.click('#org-profile .form-field:has(> label:has-text("نوع شرکت")) [data-open]');
    await cp.click('.tp-pop .tp-opt:has-text("خدمات")').catch(() => cp.click(".tp-pop .tp-opt >> nth=0"));
    await cp.keyboard.press("Escape"); await cp.waitForTimeout(200);
    await cp.fill('#org-profile [data-ceo="name"]', "مهندس تست");
    await cp.fill('#org-profile [data-ceo="title"]', "مدیرعامل");
    await cp.setInputFiles('#org-profile [data-fup="catalogs"]', { name: "catalog.pdf", mimeType: "application/pdf", buffer: PDF }); await cp.waitForTimeout(1500);
    await cp.setInputFiles('#org-profile [data-fup="documents"]', { name: "license.pdf", mimeType: "application/pdf", buffer: PDF }); await cp.waitForTimeout(1500);
    check((await cp.locator("#org-profile .file-row").count()) >= 2, "کاتالوگ و مدرک آپلود شد و در فهرست آمد");
    await cp.click("#org-profile [data-save]"); await cp.waitForTimeout(2500);
    const saved = JSON.parse(wp(`echo json_encode(aio_mk_org_extra(${S.co}, true));`));
    check((saved.companyTypes || []).length > 0, "نوع شرکت روی سرور ذخیره شد: " + (saved.companyTypes || []).join(","));
    check((saved.ceo || {}).name === "مهندس تست", "مدیرعامل ذخیره شد");
    check((saved.catalogs || []).length === 1 && !!saved.catalogs[0].url, "کاتالوگ عمومی با لینک دانلود ذخیره شد");
    check((saved.documents || []).length === 1 && saved.documents[0].status === "pending", "مدرک خصوصی «در انتظار بررسی» ذخیره شد");
    const docUrl = String((saved.documents[0] || {}).dl || "");
    /* مدرک برای مهمان قابل دانلود نیست */
    const anon = await (await fetch(BASE + "/wp-json/aio/v1/" + docUrl)).status;
    check(anon === 401 || anon === 403, "دانلود مدرک خصوصی برای مهمان بسته است (" + anon + ")");
    /* محصول + معرفی محصول جدید */
    await cp.evaluate(() => showSec("launch")); await cp.waitForTimeout(500);
    check((await cp.locator("#org-launch [data-lp] option").count()) >= 1, "معرفی محصول: محصول شرکت در فهرست است");
    await cp.check('#org-launch [data-ch="notify"]');
    await cp.fill("#org-launch [data-msg]", "نسل جدید تست");
    await cp.click("#org-launch [data-go]"); await cp.waitForTimeout(2000);
    const pl = JSON.parse(wp(`echo json_encode(["launched"=>aio_meta(${S.pid},"launched",""), "isNew"=>aio_meta(${S.pid},"is_new",0), "msg"=>aio_meta(${S.pid},"launch_msg","")]);`));
    check(!!pl.isNew && pl.msg === "نسل جدید تست", "معرفی محصول ثبت شد (برچسب جدید + پیام)");
    check(await cp.evaluate(() => (AIO_ME.market.launches || []).length > 0), "معرفی در «معرفی‌های قبلی» پنل آمد");
    /* آگهی تبلیغاتی */
    await cp.evaluate(() => showSec("ads")); await cp.waitForTimeout(500);
    await cp.click("#org-ads [data-new]"); await cp.waitForTimeout(300);
    await cp.fill('#org-ads [data-a="title"]', "آگهی تست بازار");
    await cp.fill('#org-ads [data-a="offer"]', "۱۰٪ تخفیف تست");
    await cp.click("#org-ads [data-ok]"); await cp.waitForTimeout(2000);
    check((await cp.locator("#org-ads .ad-card").count()) >= 1, "آگهی تبلیغاتی در پنل شرکت ثبت شد");
    const adOrder = wp(`$o = get_posts(["post_type"=>"aio_order","numberposts"=>5,"author"=>${S.cu},"post_status"=>"any"]); echo count($o);`);
    check(+adOrder >= 2, "سفارش‌های R21 (اعلان معرفی) و آگهی برای شرکت ساخته شد (" + adOrder + ")");
    for (const w of [1280, 390]) {
      await cp.setViewportSize({ width: w, height: 900 });
      for (const sec of ["orgprofile", "launch", "ads", "inquiries", "market", "cards"]) {
        await cp.evaluate(s => showSec(s), sec); await cp.waitForTimeout(250);
        check((await overflow(cp)) <= 1, `پنل شرکت «${sec}» @${w}: بدون سرریز افقی`);
      }
      await shot(cp, "co-panel-" + w);
    }
    await cp.setViewportSize({ width: 1280, height: 900 });
    errs.push(...cp.errors);

    /* ---------- مدیر: تأیید مدرک ---------- */
    const a = await newCtx(b), ap = await login(a, "admin", "admin123");
    await ap.goto(BASE + "/wp-admin/edit.php?post_type=aio_lab&page=aio-org-docs", { waitUntil: "domcontentloaded" });
    const row = ap.locator('tr:has-text("شرکت تست بازار")');
    check((await row.count()) >= 1, "صفحه‌ی «بررسی مدارک» در پیشخوان وردپرس مدرک شرکت را نشان می‌دهد");
    const dlHref = await row.first().locator("a[href*='market/doc']").getAttribute("href").catch(() => "");
    if (dlHref) { const r = await ap.request.get(dlHref); check(r.status() === 200 && (await r.body()).slice(0, 4).toString() === "%PDF", "مدیر فایل مدرک را دانلود می‌کند"); }
    await Promise.all([ap.waitForNavigation({ waitUntil: "domcontentloaded" }), row.first().locator("button.button-primary").click()]);
    const st = JSON.parse(wp(`echo json_encode(aio_mk_org_extra(${S.co}, false)["documents"]);`));
    check(st.length === 1 && st[0].status === "verified", "مدرک تأیید شد و وضعیت عمومی «verified» است");
    await ap.goto(S.coUrl, { waitUntil: "domcontentloaded" }); await ap.waitForTimeout(800);
    await a.close();

    /* ---------- آزمایشگاه: استعلام از صفحه‌ی محصول + کارت ویزیت ---------- */
    const l = await newCtx(b), lp = await login(l, "mk-lab@example.com", PASS);
    await lp.goto(BASE + "/employer/", { waitUntil: "domcontentloaded" }); await lp.waitForTimeout(1500);
    const lOrgs = await lp.evaluate(() => EMP_ADAPTER.orgs().map(x => x[0]));
    check(lOrgs.length === 1 && lOrgs[0] === S.lo, "آزمایشگاه فقط مرکز خودش را در پنل می‌بیند");
    await lp.goto(S.pUrl, { waitUntil: "domcontentloaded" }); await lp.waitForTimeout(1200);
    check((await lp.locator("body").textContent()).includes("آنالایزر تست بازار"), "صفحه‌ی محصول باز شد");
    await lp.click('button:has-text("استعلام")').catch(() => lp.evaluate(() => inquiry("quote")));
    await lp.fill(".mk-dialog [data-msg]", "پیش‌فاکتور دو دستگاه لطفاً"); await lp.click(".mk-dialog [data-send]"); await lp.waitForTimeout(1500);
    const inq = +wp(`echo count(get_posts(["post_type"=>"aio_inquiry","numberposts"=>-1,"meta_key"=>"_aio_to_org","meta_value"=>${S.co}]));`);
    check(inq === 1, "استعلام قیمت از صفحه‌ی محصول برای شرکت ثبت شد");
    await lp.goto(S.coUrl, { waitUntil: "domcontentloaded" }); await lp.waitForTimeout(1200);
    check(!(await lp.locator("body").textContent()).includes("88880002"), "پیش از کارت ویزیت، تلفن شرکت برای آزمایشگاه بسته است");
    check(await lp.isVisible("#b-card"), "دکمه‌ی «ارسال کارت ویزیت» در صفحه‌ی شرکت");
    check((await lp.locator("body").textContent()).includes("مهندس تست"), "مدیرعامل در صفحه‌ی شرکت نمایش داده می‌شود");
    check((await lp.locator("body").textContent()).includes("مدرک تأییدشده"), "نشان «مدرک تأییدشده» روی صفحه‌ی شرکت");
    await lp.click("#b-card"); await lp.waitForTimeout(400);
    await lp.fill(".mk-dialog [data-offer]", "برای خرید آنالایزر پیش‌فاکتور می‌خواهیم"); await lp.click(".mk-dialog [data-send]"); await lp.waitForTimeout(1800);
    check(await lp.evaluate(co => (AIO_ME.market.cards || []).some(c => +c.toOrg === co), S.co), "کارت ویزیت برای شرکت فرستاده شد");
    errs.push(...lp.errors);

    /* ---------- شرکت: پاسخ استعلام و پذیرش کارت ---------- */
    await cp.goto(BASE + "/employer/?r=2#inquiries", { waitUntil: "domcontentloaded" }); await cp.waitForTimeout(1500);
    await cp.evaluate(() => showSec("inquiries")); await cp.waitForTimeout(400);
    await cp.fill("#org-inquiries [data-reply]", "قیمت و زمان تحویل ارسال شد"); await cp.click("#org-inquiries [data-send]"); await cp.waitForTimeout(1500);
    check((await cp.locator("#org-inquiries").textContent()).includes("قیمت و زمان تحویل"), "شرکت به استعلام پاسخ داد");
    await cp.evaluate(() => showSec("cards")); await cp.waitForTimeout(400);
    await cp.click("#org-cards [data-acc]"); await cp.waitForTimeout(1500);
    check(await cp.evaluate(lo => !!((AIO_ME.market.contacts || {})[lo] || {}).phone, S.lo), "پس از پذیرش، تلفن آزمایشگاه برای شرکت باز شد");
    errs.push(...cp.errors);
    await c.close();

    /* ---------- آزمایشگاه: اطلاعات تماس شرکت باز شده و پاسخ استعلام ---------- */
    await lp.goto(S.coUrl, { waitUntil: "domcontentloaded" }); await lp.waitForTimeout(1200);
    check(await lp.evaluate(co => ((AIO_ME.market.contacts || {})[co] || {}).phone === "02188880002", S.co), "AIO_ME آزمایشگاه حالا تلفن شرکت را دارد");
    check((await lp.locator("body").textContent()).includes("02188880002"), "تلفن شرکت در صفحه‌ی شرکت برای آزمایشگاه نمایش داده می‌شود");
    await lp.goto(BASE + "/employer/#inquiries", { waitUntil: "domcontentloaded" }); await lp.waitForTimeout(1500);
    await lp.evaluate(() => showSec("inquiries")); await lp.waitForTimeout(300);
    check((await lp.locator("#org-inquiries").textContent()).includes("قیمت و زمان تحویل"), "پاسخ شرکت در پنل آزمایشگاه دیده می‌شود");
    for (const w of [1280, 390]) {
      await lp.setViewportSize({ width: w, height: 900 });
      for (const sec of ["orgprofile", "inquiries", "market", "cards"]) { await lp.evaluate(s => showSec(s), sec); await lp.waitForTimeout(250); check((await overflow(lp)) <= 1, `پنل آزمایشگاه «${sec}» @${w}: بدون سرریز افقی`); }
      await shot(lp, "lab-panel-" + w);
    }
    errs.push(...lp.errors);
    await l.close();

    /* ---------- آگهی تازه در صفحه‌ی عمومی ---------- */
    const g2 = await newCtx(b), gp2 = await page(g2);
    await gp2.goto(BASE + "/ads/", { waitUntil: "domcontentloaded" }); await gp2.waitForTimeout(1000);
    check((await gp2.locator("#a-grid").textContent()).includes("آگهی تست بازار"), "آگهی تازه‌ی شرکت در صفحه‌ی آگهی‌ها منتشر شد");
    errs.push(...gp2.errors);
    await g2.close();
  } catch (e) { console.error(e); check(false, "خطای اجرای تست: " + e.message); }
  finally {
    const uniq = [...new Set(errs)];
    check(uniq.length === 0, "بدون خطای کنسول/شبکه" + (uniq.length ? ":\n     " + uniq.slice(0, 12).join("\n     ") : ""));
    await b.close();
    wp(`foreach (["aio_inquiry","aio_card","aio_pad","aio_order"] as $t) foreach (get_posts(["post_type"=>$t,"numberposts"=>-1,"post_status"=>"any","fields"=>"ids"]) as $i) {
          $p = get_post($i); if (in_array((int) $p->post_author, [${S.lu}, ${S.cu}], true) || in_array((int) get_post_meta($i, "_aio_to_org", true), [${S.lo}, ${S.co}], true) || in_array((int) get_post_meta($i, "_aio_org_id", true), [${S.lo}, ${S.co}], true)) wp_delete_post($i, true); }
        if (function_exists("aio_mk_org_extra")) foreach ((array) aio_meta(${S.co}, "documents", []) as $d) if (!empty($d["file"])) @unlink(aio_mk_private_dir() . "/" . basename($d["file"]));
        foreach (get_posts(["post_type"=>"attachment","author__in"=>[${S.lu}, ${S.cu}],"numberposts"=>-1,"fields"=>"ids","post_status"=>"any"]) as $at) wp_delete_attachment($at, true);
        wp_delete_post(${S.pid}, true); wp_delete_post(${S.lo}, true); wp_delete_post(${S.co}, true);
        require_once ABSPATH . "wp-admin/includes/user.php"; wp_delete_user(${S.lu}); wp_delete_user(${S.cu}); do_action("aio_data_changed"); echo "ok";`);
    done();
  }
})();
