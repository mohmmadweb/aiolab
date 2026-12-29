/* بازبینی کامل ریسپانسیو (۱۴۰۵/۱۰): همه‌ی صفحه‌ها × همه‌ی بخش‌های پنل هر پرسونا × پنجره‌های سربرگ × چند عرض
   بررسی خودکار: اسکرول افقی صفحه، عنصر بیرون از صفحه، متن بریده، روی‌هم‌افتادگی، پنجره‌ی بازشو بیرون از صفحه، منوی موبایل
   اجرا:  MODE=demo|wp  BASE=...  node responsive.js [فیلتر نام]
     WIDTHS=320,360,...  SHOT=390,768 (عرض‌هایی که اسکرین‌شات می‌گیرند)  OUT=پوشه‌ی خروجی
   خروجی: $OUT/report.json + $OUT/<کلید>@<عرض>.png */
const { testPhone, browser, page, newCtx, wp } = require("./lib");
const fs = require("fs");
const MODE = process.env.MODE || "demo";
const BASE = process.env.BASE || (MODE === "demo" ? "http://127.0.0.1:8770" : "http://127.0.0.1:8841");
const OUT = process.env.OUT || "/tmp/claude-1000/resp-" + MODE;
fs.mkdirSync(OUT, { recursive: true });
const ONLY = process.argv[2] || "";
const WIDTHS = (process.env.WIDTHS || "320,360,390,414,600,768,1024,1280").split(",").map(Number);
const SHOT = (process.env.SHOT || "390,768").split(",").map(Number);
const WAIT = MODE === "demo" ? "domcontentloaded" : "networkidle";

function audit() {
  const vw = document.documentElement.clientWidth, issues = [];
  const nm = el => el.tagName.toLowerCase() + (el.id ? "#" + el.id : "") + (typeof el.className === "string" && el.className.trim() ? "." + el.className.trim().split(/\s+/).slice(0, 2).join(".") : "");
  const path = el => { const p = []; for (let x = el; x && x !== document.body && p.length < 4; x = x.parentElement) p.unshift(nm(x)); return p.join(" > "); };
  const inScroller = el => { for (let x = el.parentElement; x && x !== document.body; x = x.parentElement) { const cs = getComputedStyle(x); if (/(auto|scroll)/.test(cs.overflowX) || (cs.overflowX === "hidden" && x !== document.documentElement)) return true; } return false; };
  const vis = el => { const r = el.getBoundingClientRect(), cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && cs.display !== "none" && +cs.opacity !== 0; };
  if (document.documentElement.scrollWidth > vw + 1) issues.push({ t: "page-scroll-x", d: document.documentElement.scrollWidth + ">" + vw });
  let n = 0;
  for (const el of document.querySelectorAll("body *")) {
    if (n > 14) break;
    if (!vis(el) || el.closest(".leaflet-container,svg,.sl-track,[aria-hidden=true],.toast,#wpadminbar,.tl-backdrop:not(.open),#app-modal:not(.open)")) continue;
    const r = el.getBoundingClientRect();
    if ((r.right > vw + 1 || r.left < -1) && !inScroller(el)) { issues.push({ t: "outside", el: path(el), d: `${Math.round(r.left)}..${Math.round(r.right)}/${vw}` }); n++; continue; }
    const cs = getComputedStyle(el);
    if (el.children.length === 0 && el.textContent.trim() && /^(BUTTON|A|LABEL|SPAN|B|H1|H2|H3|H4|TD|TH|SMALL|P|STRONG|DIV)$/.test(el.tagName)
        && (cs.overflow === "hidden" || cs.textOverflow === "ellipsis" || cs.whiteSpace === "nowrap") && el.scrollWidth > el.clientWidth + 2 && !el.closest(".dash-nav,.tl-tabs,.ats-filters,.view-tabs,.chips-row,.cat-scroll,#dash-tabs"))
      { issues.push({ t: "clipped", el: path(el), d: el.textContent.trim().slice(0, 40) }); n++; }
  }
  /* متنی که به لبه‌ی صفحه چسبیده (فاصله‌ی کناری صفر) — ۱۴۰۵/۱۰ */
  let edge = 0;
  for (const el of document.querySelectorAll("main h1, main h2, main h3, main p, main label, main td, .dash-main h1, .dash-main p, .container h1, .container h2, .container p")) {
    if (edge > 3 || !vis(el) || !el.textContent.trim() || el.closest("header, footer, .site-footer, .leaflet-container, [aria-hidden=true], .toast") || inScroller(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.left < 4 || vw - r.right < 4) { issues.push({ t: "edge-text", el: path(el), d: `${Math.round(r.left)}..${Math.round(r.right)}/${vw}` }); edge++; }
  }
  /* فرزندان هم‌سطح یک سطر که روی هم افتاده‌اند */
  for (const row of document.querySelectorAll(".job-meta,.foot,.row,.rv-head,.cd-head,.syllabus-head,.tl-row,.ob-step,.order-item,.panel-head,.card-head,.job-card,.lab-card,.stat,.dash-title,.sec-head,.msg-head,.dash-user")) {
    if (!vis(row)) continue;
    const kids = [...row.children].filter(k => vis(k) && getComputedStyle(k).position !== "absolute");
    for (let i = 0; i < kids.length; i++) for (let j = i + 1; j < kids.length; j++) {
      const a = kids[i].getBoundingClientRect(), b = kids[j].getBoundingClientRect();
      const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left), oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (ox > 4 && oy > 4 && n < 18) { issues.push({ t: "overlap", el: path(row), d: nm(kids[i]) + " / " + nm(kids[j]) }); n++; }
    }
  }
  /* پنجره‌ها و منوهای بازِ شناور باید کامل داخل صفحه باشند */
  for (const pop of document.querySelectorAll(".msg-menu.open,.user-menu.open,.nav-group.open .nav-drop,.tp-pop,.modal.open .modal-box,#app-modal.open .app-box,.tl-drawer.open")) {
    if (!vis(pop)) continue;
    const r = pop.getBoundingClientRect();
    if (r.left < -1 || r.right > vw + 1) issues.push({ t: "popup-outside", el: path(pop), d: `${Math.round(r.left)}..${Math.round(r.right)}/${vw}` });
  }
  return issues;
}

/* منوی موبایل: دکمه‌ی همبرگر باز شود و منو داخل صفحه باشد */
async function checkMenu(p, shot) {
  const btn = p.locator(".menu-toggle").first();
  if (!(await btn.count()) || !(await btn.isVisible())) return { t: "menu-toggle-missing" };
  await btn.click(); await p.waitForTimeout(400);
  const r = await p.evaluate(() => {
    const nav = [...document.querySelectorAll("#main-nav, .main-nav")].find(n => n.getBoundingClientRect().height > 40 && getComputedStyle(n).display !== "none");
    if (!nav) return "no-visible-nav";
    const b = nav.getBoundingClientRect(); const vw = document.documentElement.clientWidth;
    return b.left < -1 || b.right > vw + 1 ? `nav-outside ${Math.round(b.left)}..${Math.round(b.right)}` : "";
  });
  if (shot) await p.screenshot({ path: shot });
  await btn.click().catch(() => {});
  return r ? { t: "menu", d: r } : null;
}
/* پنجره‌ی پیام‌ها/اعلان‌ها و منوی حساب در سربرگ */
async function checkHeaderPops(p, w, key) {
  const out = [];
  /* مهمان: دکمه‌ی پیام‌ها به صفحه‌ی ورود می‌رود، پنجره ندارد */
  const logged = await p.evaluate(() => typeof Auth !== "undefined" && !!Auth.user).catch(() => false);
  if (!logged) return out;
  for (const [sel, name] of [[".msg-wrap .icon-btn", "msgs"], [".user-chip > button", "user"]]) {
    const btn = p.locator(sel).first();
    if (!(await btn.count()) || !(await btn.isVisible())) continue;
    await p.evaluate(() => scrollTo(0, 0));
    await btn.click(); await p.waitForTimeout(350);
    const iss = (await p.evaluate(audit)).filter(i => i.t === "popup-outside" || i.t === "page-scroll-x");
    iss.forEach(i => out.push(Object.assign({ pop: name }, i)));
    if (SHOT.includes(w)) await p.screenshot({ path: `${OUT}/${key}~${name}@${w}.png` });
    await p.mouse.click(5, 300).catch(() => {}); await p.keyboard.press("Escape"); await p.waitForTimeout(150);
  }
  return out;
}

(async () => {
  const b = await browser();
  const report = {};
  const targets = []; /* [کلید، نشانی، پرسونا] */
  const ctxs = {};
  let cleanup = null;
  const mk = async (persona, init) => { const c = await newCtx(b, { isMobile: false }); if (init) await c.addInitScript(init); ctxs[persona] = c; };

  if (MODE === "demo") {
    const set = u => `localStorage.setItem("aio_user", ${JSON.stringify(JSON.stringify(u))})`;
    await mk("guest");
    await mk("seeker", set({ name: "سارا رضایی", role: "seeker" }));
    await mk("lab", set({ name: "آزمایشگاه نور", role: "employer", org: "lab" }));
    await mk("company", set({ name: "شرکت زیست‌تجهیز", role: "employer", org: "company" }));
    await mk("teacher", set({ name: "آموزشگاه پویا", role: "teacher", acct: "business" }));
    const dyn = { "job.html": "?id=1", "lab.html": "?id=5", "course.html": "?id=1", "exam.html": "?id=1", "path.html": "?id=hematology", "learn.html": "?id=1", "product.html": "?id=1" };
    const own = { dashboard: "seeker", learn: "seeker", employer: "lab", talent: "lab", teach: "teacher", "course-builder": "teacher" };
    for (const h of fs.readdirSync(__dirname + "/../..").filter(f => f.endsWith(".html")).sort()) {
      const k = h.replace(".html", "");
      targets.push([k, "/" + h + (dyn[h] || ""), own[k] || "guest"]);
    }
    targets.push(["employer-company", "/employer.html", "company"]);
    for (const k of ["index", "jobs", "labs", "courses"]) targets.push([k + "-seeker", "/" + k + ".html", "seeker"]);
    for (const k of ["index", "products"]) targets.push([k + "-lab", "/" + k + ".html", "lab"]);
  } else {
    const stamp = Date.now();
    const d = JSON.parse(wp(`$d = aio_data(); $lab = 0; $co = 0; foreach ($d["AIO_LABS"] as $l) { if (!$lab && ($l["orgType"] ?? "lab")==="lab") $lab = $l["id"]; if (!$co && ($l["orgType"] ?? "")==="company") $co = $l["id"]; }
      echo json_encode(["job"=>$d["AIO_JOBS"][0]["id"] ?? 0, "lab"=>$lab, "co"=>$co, "course"=>$d["AIO_COURSES"][0]["id"] ?? 0, "exam"=>$d["AIO_EXAMS"][0]["id"] ?? 0, "path"=>$d["AIO_LEARNING_PATHS"][0]["id"] ?? "", "product"=>$d["AIO_PRODUCTS"][0]["id"] ?? 0,
        "pages"=>array_values(array_filter(array_map(fn($p)=>["role"=>get_post_meta($p->ID,"_aio_page",true),"url"=>wp_make_link_relative(get_permalink($p))], get_posts(["post_type"=>"page","post_status"=>"publish","numberposts"=>-1])), fn($x)=>$x["role"] && strpos($x["role"],"tpl-")!==0)) ]);`));
    await mk("guest");
    /* حساب‌های تستی هر پرسونا (پس از پایان حذف می‌شوند) */
    const reg = async (persona, body) => {
      await mk(persona); const p = await page(ctxs[persona]);
      await p.goto(BASE + "/register/", { waitUntil: "networkidle" });
      await p.evaluate(x => API.post("auth/register", x), Object.assign({ email: `resp-${persona}${stamp}@example.com`, phone: "", password: "Test12345!", province: "tehran" }, body, { phone: body.phone }));
      await p.close();
    };
    await reg("seeker", { role: "seeker", name: "سارا ریسپانسیو", phone: testPhone(), job_role: "hematology-tech" });
    await reg("lab", { role: "lab", name: "آزمایشگاه ریسپانسیو", phone: testPhone(), center_types: ["clinical"] });
    await reg("company", { role: "company", name: "شرکت ریسپانسیو", phone: testPhone(), company_types: ["importer"], provinces: ["tehran", "isfahan"] });
    await reg("teacher", { role: "teacher", name: "آموزشگاه ریسپانسیو", phone: testPhone(), acct: "business" });
    const own = { dashboard: "seeker", learn: "seeker", employer: "lab", talent: "lab", teach: "teacher", "course-builder": "teacher", checkout: "seeker" };
    for (const p of d.pages) targets.push([p.role, p.url, own[p.role] || "guest"]);
    for (const [k, u] of [["job", "/job/" + d.job + "/"], ["lab", "/lab/" + d.lab + "/"], ["company", "/lab/" + d.co + "/"], ["course", "/course/" + d.course + "/"], ["exam", "/exam/" + d.exam + "/"], ["path", "/path/" + d.path + "/"], ["product", "/product/" + d.product + "/"]])
      if (!/\/0\/$|\/\/$/.test(u)) targets.push([k + "-single", u, "guest"]);
    const emp = d.pages.find(p => p.role === "employer"); if (emp) targets.push(["employer-company", emp.url, "company"]);
    for (const k of ["index", "jobs", "labs", "courses"]) { const pg = d.pages.find(p => p.role === k); if (pg) targets.push([k + "-seeker", pg.url, "seeker"]); }
    cleanup = () => wp(`require_once ABSPATH."wp-admin/includes/user.php"; foreach (["seeker","lab","company","teacher"] as $r) { $u = get_user_by("email","resp-".$r."${stamp}@example.com"); if(!$u) continue; foreach (get_posts(["author"=>$u->ID,"post_type"=>["aio_job","aio_lab","aio_application","aio_product","aio_course","attachment"],"post_status"=>"any","numberposts"=>-1,"fields"=>"ids"]) as $id) wp_delete_post($id,true); wp_delete_user($u->ID); } do_action("aio_data_changed"); echo 1;`);
  }

  for (const [key, url, persona] of targets) {
    if (ONLY && !key.includes(ONLY)) continue;
    const p = await page(ctxs[persona]);
    for (const w of WIDTHS) {
      await p.setViewportSize({ width: w, height: w < 700 ? 800 : 900 });
      try {
        const [pathq, hash] = url.split("#");
        await p.goto(BASE + pathq + (pathq.includes("?") ? "&" : "?") + "vw=" + w + (hash ? "#" + hash : ""), { waitUntil: WAIT, timeout: 90000 });
        await p.waitForTimeout(MODE === "demo" ? 1200 : 700);
        /* صفحه‌های پنل: هر بخش جداگانه */
        const secs = await p.evaluate(() => typeof showSec === "function" && document.getElementById("dash-nav")
          ? [...document.querySelectorAll(".dash-main > section[id^=sec-]")].map(s => s.id.slice(4)) : []);
        const views = secs.length ? secs : [""];
        for (const sec of views) {
          const vk = sec ? `${key}#${sec}` : key;
          if (ONLY && ONLY.includes("#") && vk !== ONLY) continue;
          if (sec) { await p.evaluate(s => { showSec(s); scrollTo(0, 0); }, sec); await p.waitForTimeout(450); }
          const issues = await p.evaluate(audit);
          report[`${vk}@${w}`] = { url: url + (sec ? "#" + sec : ""), persona, issues };
          if (SHOT.includes(w)) await p.screenshot({ path: `${OUT}/${vk.replace("#", "~")}@${w}.png`, fullPage: true });
        }
        if (w <= 414) {
          const extra = await checkHeaderPops(p, w, key);
          /* صفحه‌ی ورود و ثبت‌نام عمداً منو ندارند (فاز ۱) */
          const m = /^(login|register)/.test(key) ? null : await checkMenu(p, SHOT.includes(w) ? `${OUT}/${key}~menu@${w}.png` : null).catch(err => ({ t: "menu-error", d: err.message.slice(0, 80) }));
          if (m) extra.push(m);
          if (extra.length) report[`${key}~header@${w}`] = { url, persona, issues: extra };
        }
      } catch (err) { report[`${key}@${w}`] = { url, persona, fatal: String(err.message).slice(0, 160) }; }
    }
    report[key + "@js"] = { errors: p.errors.filter(x => !/tile\.openstreetmap|favicon|404|fonts\.g|ERR_ABORTED/.test(x)) };
    await p.close();
  }
  if (cleanup) cleanup();
  fs.writeFileSync(OUT + "/report.json", JSON.stringify(report, null, 1));
  const views = Object.keys(report).filter(k => !k.endsWith("@js") && !k.includes("~header")).length;
  const bad = Object.entries(report).filter(([, r]) => r.fatal || (r.issues || []).length || (r.errors || []).length);
  console.log(`${views} views (page/section × width) — ${bad.length} with findings`);
  for (const [k, r] of bad) console.log("•", k, r.fatal || "", JSON.stringify((r.issues || []).slice(0, 3)), (r.errors || []).slice(0, 2).join(" | "));
  await b.close();
})();
