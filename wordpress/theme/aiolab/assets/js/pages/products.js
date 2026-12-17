/* محصولات و تجهیزات (وردپرس) — جستجوی پارامتریک (گروه ← دسته ← تعریف محصول، برند، ویژگی‌ها، فقط جدید) و «یافتن تعمیرکار»
   داده: AIO_PRODUCTS / AIO_LABS (تعمیرات شرکت‌ها) / AIO_TAX — منطق جستجو در marketplace.js (مشترک با دمو) */
if (typeof Tax === "undefined") window.Tax = { list: () => [], find: () => null, name: (k, id) => id || "", brandName: v => v || "", itemName: v => v || "", itemsOf: () => [], catFields: () => [] };
const $ = id => document.getElementById(id);
const opts = (list, sel) => list.map(x => `<option value="${TUI.e(x[0])}" ${String(x[0]) === String(sel || "") ? "selected" : ""}>${TUI.e(x[1])}</option>`).join("");
const Q = new URLSearchParams(location.search);
const REQ = []; /* زمینه‌ی دکمه‌های «درخواست تعمیر» */
document.addEventListener("click", ev => { const b = ev.target.closest("[data-ri]"); if (b) inquiryDialog(REQ[+b.dataset.ri]); });

document.addEventListener("DOMContentLoaded", () => {
  const groups = Tax.list("groups").map(g => [g.id, g.name]);
  $("p-group").insertAdjacentHTML("beforeend", opts(groups, Q.get("group")));
  $("r-group").insertAdjacentHTML("beforeend", opts(groups, Q.get("rgroup")));
  $("p-cat").insertAdjacentHTML("beforeend", opts(AIO_PRODUCT_CATS.map(c => [c.id, c.name]), Q.get("cat")));
  /* برندها: فهرست مدیر + برندهای ثبت‌شده روی محصولات */
  const brands = [...Tax.list("brands").map(b => [b.id, b.name])];
  aioProducts().forEach(p => { if (p.brand && !brands.some(b => b[1].toLowerCase() === p.brand.toLowerCase())) brands.push([p.brand, p.brand]); });
  $("p-brand").insertAdjacentHTML("beforeend", opts(brands, Q.get("brand")));
  $("r-brand").insertAdjacentHTML("beforeend", opts(Tax.list("brands").map(b => [b.id, b.name]), Q.get("rbrand")));
  $("p-ctype").insertAdjacentHTML("beforeend", opts(Tax.list("companyTypes").map(t => [t.id, t.name]), Q.get("ctype")));
  const orgIds = [...new Set(aioProducts().map(p => p.orgId))];
  $("p-org").insertAdjacentHTML("beforeend", opts(orgIds.map(id => orgFull(id)).filter(Boolean).map(o => [o.id, o.name]), Q.get("org")));
  if (Q.get("q")) $("p-q").value = Q.get("q");
  if (Q.get("new")) $("p-new").checked = true;
  if (Q.get("model")) $("r-model").value = Q.get("model");
  fillItems("p", Q.get("item")); fillItems("r", Q.get("ritem"));
  drawAttrs();

  document.querySelectorAll("#tab-products .lab-filters input, #tab-products .lab-filters select").forEach(el => el.addEventListener("input", ev => {
    if (ev.target.id === "p-group") fillItems("p");
    if (ev.target.id === "p-cat") drawAttrs();
    render();
  }));
  document.querySelectorAll("#tab-repair input, #tab-repair select").forEach(el => el.addEventListener("input", ev => {
    if (ev.target.id === "r-group") fillItems("r");
    renderRepair();
  }));
  document.querySelectorAll(".mk-tabs button").forEach(b => b.onclick = () => setTab(b.dataset.tab));
  setTab(Q.get("tab") === "repair" ? "repair" : "products");
});

function resetProd() {
  ["p-q", "p-group", "p-cat", "p-brand", "p-ctype", "p-org", "p-sort"].forEach(id => $(id).value = "");
  $("p-new").checked = $("p-price").checked = false; fillItems("p"); drawAttrs(); render();
}
function resetRep() { ["r-group", "r-brand", "r-model"].forEach(id => $(id).value = ""); fillItems("r"); renderRepair(); }
function setTab(t) {
  document.querySelectorAll(".mk-tabs button").forEach(b => b.classList.toggle("on", b.dataset.tab === t));
  $("tab-products").hidden = t !== "products"; $("tab-repair").hidden = t !== "repair";
  const u = new URL(location.href); if (t === "repair") u.searchParams.set("tab", "repair"); else u.searchParams.delete("tab"); history.replaceState(null, "", u);
  t === "repair" ? renderRepair() : render();
}
/* تعریف محصول وابسته به گروه؛ در تب تعمیر فقط دستگاه‌ها */
function fillItems(px, sel) {
  const g = $(px + "-group").value;
  const items = Tax.itemsOf(g).filter(i => px === "p" || i.kind === "device");
  $(px + "-item").innerHTML = `<option value="">${px === "p" ? "همه‌ی محصولات / دستگاه‌ها" : "همه‌ی دستگاه‌ها"}</option>` + opts(items.map(i => [i.id, i.name + (g ? "" : " — " + Tax.name("groups", i.group))]), sel);
}
/* فیلترهای پارامتریک همان دسته (تعریف‌شده در پنل مدیریت) */
function drawAttrs() {
  const fields = Tax.catFields($("p-cat").value).filter(f => f.type === "select");
  $("p-attrs").hidden = !fields.length;
  $("p-attrs").innerHTML = fields.map(f => `<select data-attr="${TUI.e(f.key)}" aria-label="${TUI.e(f.label)}"><option value="">${TUI.e(f.label)}: همه</option>${f.options.map(o => `<option>${TUI.e(o)}</option>`).join("")}</select>`).join("");
  $("p-attrs").querySelectorAll("select").forEach(el => el.addEventListener("input", render));
}
function render() {
  const attrs = {}; $("p-attrs").querySelectorAll("[data-attr]").forEach(s => { if (s.value) attrs[s.dataset.attr] = s.value; });
  const list = filterProducts({ q: $("p-q").value, group: $("p-group").value, item: $("p-item").value, cat: $("p-cat").value, brand: $("p-brand").value,
    ctype: $("p-ctype").value, org: $("p-org").value, isNew: $("p-new").checked, price: $("p-price").checked, attrs });
  const sort = $("p-sort").value;
  if (sort === "price") list.sort((a, b) => (a.price || 1e15) - (b.price || 1e15));
  else if (sort === "name") list.sort((a, b) => a.name.localeCompare(b.name, "fa"));
  else list.sort((a, b) => (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0) || b.id - a.id);
  $("p-count").textContent = fa(list.length) + " محصول";
  $("p-grid").innerHTML = list.map(p => TUI.productCard(p)).join("")
    || (aioProducts().length ? '<div class="empty-state" style="grid-column:1/-1"><b>محصولی پیدا نشد</b>فیلترها را تغییر دهید.</div>'
      : '<div class="empty-state" style="grid-column:1/-1"><b>هنوز محصولی معرفی نشده است</b>شرکت‌ها پس از ثبت‌نام، دستگاه‌ها و محصولات خود را از پنل شرکت در این نمایشگاه تعریف می‌کنند.<div style="margin-top:14px"><a class="btn btn-outline" href="' + P.register + '?role=company">ثبت شرکت</a></div></div>');
}
function renderRepair() {
  const f = { group: $("r-group").value, item: $("r-item").value, brand: $("r-brand").value, model: $("r-model").value };
  const { hits, services } = findRepairers(f);
  REQ.length = 0;
  const byOrg = new Map();
  hits.forEach(r => { const k = r.org.id; if (!byOrg.has(k)) byOrg.set(k, { org: r.org, rows: [] }); byOrg.get(k).rows.push(r); });
  $("r-count").textContent = fa(byOrg.size) + " شرکت تعمیرکار" + (services.length ? " · " + fa(services.length) + " خدمت ثبت‌شده" : "");
  const e = TUI.e;
  $("r-list").innerHTML = [...byOrg.values()].map(({ org, rows }) => `<div class="panel rep-card">
      <div class="rep-head"><a href="${e(org.url || "#")}" class="rep-org"><span class="job-logo" style="background:${org.color}">${e(org.name.replace("شرکت ", "").charAt(0))}</span>
        <span><b>${e(org.name)}${org.verified ? " ✓" : ""}</b><small>${e(org.city)} · ${orgCompanyTypes(org).map(t => e(Tax.name("companyTypes", t))).join("، ")}</small></span></a>
        <button type="button" class="btn btn-primary btn-sm" data-ri="${REQ.push({ kind: "repair", toOrg: org.id, repair: Object.assign({}, f, { item: f.item || rows[0].item, brand: f.brand || rows[0].brand }) }) - 1}">درخواست تعمیر</button></div>
      <div class="rep-scroll" style="overflow-x:auto;-webkit-overflow-scrolling:touch"><table class="data"><thead><tr><th>گروه</th><th>دستگاه</th><th>برند</th><th>مدل‌ها</th></tr></thead><tbody>
      ${rows.map(r => `<tr><td>${e(Tax.name("groups", r.group))}</td><td>${e(Tax.itemName(r.item))}</td><td dir="auto">${e(Tax.brandName(r.brand))}</td><td dir="ltr">${e(r.models || "")}</td></tr>`).join("")}</tbody></table></div></div>`).join("")
    + (services.length ? `<h2 style="font-size:17px;margin:18px 0 10px">خدمات فنی ثبت‌شده</h2><div class="prod-grid">${services.map(p => TUI.productCard(p)).join("")}</div>` : "")
    || '<div class="empty-state"><b>تعمیرکاری با این مشخصات ثبت نشده است</b>مدل را خالی بگذارید یا برند را تغییر دهید. شرکت‌های خدماتی می‌توانند از پنل، دستگاه‌هایی را که تعمیر می‌کنند اضافه کنند.</div>';
}
