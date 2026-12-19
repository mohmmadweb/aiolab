/* report.html → aiolab-comments-phase1-2.pdf */
const path = require("path");
const { chromium } = require(path.join(__dirname, "../../wordpress/tests/node_modules/playwright-core"));
const EXE = path.join(process.env.HOME, ".cache/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-linux64/chrome-headless-shell");
(async () => {
  const b = await chromium.launch({ executablePath: EXE, args: ["--no-sandbox", "--allow-file-access-from-files"] });
  const p = await b.newPage();
  await p.goto("file://" + path.join(__dirname, "report.html"), { waitUntil: "load" });
  await p.evaluate(() => document.fonts.ready);
  const out = path.join(__dirname, "aiolab-comments-phase1-2.pdf");
  await p.pdf({ path: out, format: "A4", printBackground: true, margin: { top: "14mm", bottom: "16mm", left: "14mm", right: "14mm" },
    displayHeaderFooter: true, headerTemplate: "<span></span>",
    footerTemplate: '<div style="width:100%;text-align:center;font-size:8px;color:#8a97a5"><span class="pageNumber"></span> / <span class="totalPages"></span></div>' });
  console.log(out); await b.close();
})();
