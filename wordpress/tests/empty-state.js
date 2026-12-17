/* سایت بدون داده‌ی نمونه: هیچ صفحه‌ای خطا، NaN، undefined یا جای خالی بی‌توضیح نداشته باشد (تصویر برای بازبینی چشمی) */
const { browser, page, check, done, BASE, SHOTS, newCtx } = require("./lib");
const U = "/,/jobs/,/labs/,/companies/,/ranking/,/exams/,/courses/,/magazine/,/community/,/products/,/products/?tab=repair,/ads/,/challenges/,/reports/,/about/,/advertise/,/services/,/faq/".split(",");
(async () => {
  const b = await browser(), c = await newCtx(b, { viewport: { width: 900, height: 900 } });
  for (const u of U) {
    const p = await page(c); await p.goto(BASE + u, { waitUntil: "networkidle" }); await p.waitForTimeout(400);
    const t = await p.evaluate(() => document.body.innerText);
    check(!p.errors.length && !/NaN|undefined|null|Infinity/.test(t), u + " " + p.errors.join(" | "));
    await p.screenshot({ path: `${SHOTS}/empty${u.replace(/[^a-z]/g, "_")}.png`, fullPage: true }); await p.close();
  }
  await b.close(); done();
})();
