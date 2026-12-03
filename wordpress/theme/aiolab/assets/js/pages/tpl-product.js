/* صفحه‌ی محصول (وردپرس) — گروه، تعریف محصول، برند/مدل، نوع عرضه، ویژگی‌های پارامتریک، محصول جدید، عرضه‌کنندگان دیگر،
   تعمیرکاران همین دستگاه، استعلام قیمت / درخواست دمو (marketplace.js → REST market/inquiry) */
let PR = null;
document.addEventListener("DOMContentLoaded", () => {
  const id = Number(qs("id"));
  PR = aioProducts().find(p => p.id === id) || ((ME() && ME().products) || []).find(p => p.id === id);
  if (!PR) { document.querySelector(".detail-layout").innerHTML = `<div class="panel"><h2>این محصول در دسترس نیست</h2><a class="btn btn-primary" href="${P.products}">همه‌ی محصولات</a></div>`; return; }
  const org = orgFull(PR.orgId) || {}, cat = AIO_PRODUCT_CATS.find(c => c.id === PR.cat) || {};
  document.getElementById("bc").textContent = PR.name;
  document.getElementById("pr-name").textContent = PR.name;
  document.getElementById("pr-sub").textContent = [PR.group ? Tax.name("groups", PR.group) : "", cat.name, org.name].filter(Boolean).join(" · ") + (PR.status && PR.status !== "publish" ? " · در انتظار تأیید" : "");
  document.getElementById("pr-media").innerHTML = PR.img ? `<img src="${TUI.e(PR.img)}" alt="${TUI.e(PR.name)}" style="width:100%;border-radius:14px;margin-bottom:16px">`
    : `<div class="pc-img" style="--pc:${PR.color || cat.color};--pbg:${cat.bg};border-radius:14px;margin-bottom:16px;aspect-ratio:16/7">${ICONS[cat.icon] || ICONS.flask}</div>`;
  document.getElementById("pr-desc").textContent = PR.desc || "";
  document.getElementById("pr-specs").innerHTML = (PR.specs || []).map(([k, v]) => `<tr><td>${TUI.e(k)}</td><td>${TUI.e(v)}</td></tr>`).join("") || '<tr><td colspan="2" class="muted">مشخصاتی ثبت نشده است.</td></tr>';
  document.getElementById("pr-cat").textContent = cat.name || "";
  document.getElementById("pr-price").textContent = PR.price ? fa(Number(PR.price).toLocaleString("en")).replace(/,/g, "٬") + " تومان" : "استعلام قیمت";
  document.getElementById("pr-brand").textContent = PR.brand || "—";
  document.getElementById("pr-model").textContent = PR.model || "—";
  document.getElementById("pr-group").textContent = PR.group ? Tax.name("groups", PR.group) : "—";
  document.getElementById("pr-item").textContent = PR.item ? Tax.itemName(PR.item) : "—";
  /* نوع عرضه: تولیدکننده / نماینده‌ی رسمی برند / پخش‌کننده */
  const ct = orgCompanyTypes(org), brandId = (Tax.list("brands").find(b => b.name.toLowerCase() === String(PR.brand || "").toLowerCase()) || {}).id;
  const supply = ct.includes("manufacturer") && (!brandId || brandId === "parsbiotech" || !(org.represents || []).length) ? "تولید خود شرکت"
    : (brandId && (org.represents || []).includes(brandId) ? (ct.includes("importer") ? "نماینده‌ی رسمی و واردکننده‌ی " : "پخش‌کننده‌ی رسمی ") + Tax.brandName(brandId) : (ct.length ? Tax.name("companyTypes", ct[0]) : ""));
  if (supply && org.orgType === "company") { document.getElementById("r-supply").hidden = false; document.getElementById("pr-supply").textContent = supply; }
  /* ویژگی‌های پارامتریک (تعریف مدیر برای دسته) + مشخصات آزاد */
  const attrRows = Tax.catFields(PR.cat).filter(f => (PR.attrs || {})[f.key] !== undefined && PR.attrs[f.key] !== "")
    .map(f => `<tr><td>${TUI.e(f.label)}</td><td>${TUI.e(f.type === "number" ? fa(PR.attrs[f.key]) : PR.attrs[f.key])}${f.unit ? " " + TUI.e(f.unit) : ""}</td></tr>`).join("");
  document.getElementById("pr-specs").innerHTML = attrRows + ((PR.specs || []).map(([k, v]) => `<tr><td>${TUI.e(k)}</td><td>${TUI.e(v)}</td></tr>`).join("")) || '<tr><td colspan="2" class="muted">مشخصاتی ثبت نشده است.</td></tr>';
  /* محصول جدید / روز دمو */
  if (PR.isNew) document.getElementById("pr-launch").innerHTML = `<div class="launch-band"><b>محصول جدید</b>${PR.launched ? ` · عرضه از ${TUI.e(PR.launched)}` : ""}${PR.launchMsg ? ` — ${TUI.e(PR.launchMsg)}` : ""}${PR.webinar ? `<span> · روز دمو / وبینار: ${TUI.e(PR.webinar)}</span>` : ""}</div>`;
  if (PR.cat === "service") document.getElementById("b-demo").hidden = true;
  /* همین محصول از شرکت‌های دیگر (مقایسه) */
  const same = PR.item ? aioProducts().filter(p => p.item === PR.item && p.id !== PR.id) : [];
  if (same.length) { document.getElementById("p-same").hidden = false; document.getElementById("pr-same-sub").textContent = "«" + Tax.itemName(PR.item) + "» را این شرکت‌ها هم عرضه می‌کنند — مقایسه کنید."; document.getElementById("pr-same").innerHTML = same.map(p => TUI.productCard(p)).join(""); }
  /* تعمیرکاران همین دستگاه/برند */
  if (PR.item && (Tax.find("items", PR.item) || {}).kind === "device") {
    const { hits } = findRepairers({ item: PR.item, brand: brandId || "" });
    const orgs = [...new Map(hits.map(h => [h.org.id, h])).values()];
    document.getElementById("p-repair").hidden = false;
    document.getElementById("pr-repair").innerHTML = (orgs.length ? `<ul class="org-services" style="padding:0">${orgs.map(h => `<li><a href="${TUI.e(h.org.url || "#")}">${TUI.e(h.org.name)}</a> <small class="muted">مدل‌ها: <span dir="ltr">${TUI.e(h.models || "")}</span></small></li>`).join("")}</ul>` : '<p class="muted">هنوز تعمیرکاری برای این دستگاه ثبت نشده است.</p>')
      + `<a class="btn btn-sm btn-outline" href="${P.products}?tab=repair&rgroup=${encodeURIComponent(PR.group || "")}&ritem=${encodeURIComponent(PR.item)}${brandId ? "&rbrand=" + encodeURIComponent(brandId) : ""}">جستجوی کامل تعمیرکار</a>`;
  }
  /* اتصال به بقیه‌ی سیستم: آگهی‌ها، دوره‌ها و چالش‌های همین حوزه */
  const g = PR.group, links = [];
  if (g && AIO_DEPARTMENTS.some(d => d.id === g)) links.push(`<a class="chip" href="${P.jobs}?dept=${encodeURIComponent(g)}">فرصت‌های شغلی ${TUI.e(Tax.name("groups", g))}</a>`);
  if (g && AIO_COURSE_CATS.some(c => c.id === g)) links.push(`<a class="chip" href="${P.courses}?cat=${encodeURIComponent(g)}">دوره‌های ${TUI.e(Tax.name("groups", g))}</a>`);
  links.push(`<a class="chip" href="${P.products}?group=${encodeURIComponent(g || "")}">محصولات هم‌گروه</a>`, `<a class="chip" href="${P.challenges}">چالش علمی</a>`);
  document.getElementById("pr-links").innerHTML = links.join("");
  const more = aioProducts().filter(p => p.orgId === PR.orgId && p.id !== PR.id);
  document.getElementById("pr-more").innerHTML = more.map(p => TUI.productCard(p)).join("") || '<p class="muted">محصول دیگری ثبت نشده است.</p>';
  document.getElementById("pr-org").innerHTML = !org.id ? "" : `<h2 style="font-size:16px;margin-bottom:10px">تأمین‌کننده</h2>
    <div style="display:flex;gap:10px;align-items:center"><div class="job-logo" style="background:${TUI.e(org.color || "#0d9488")}">${org.logo ? `<img src="${TUI.e(org.logo)}" alt="">` : TUI.e((org.name || "؟").replace("شرکت ", "").charAt(0))}</div>
    <div><b>${TUI.e(org.name || "")} ${org.verified ? "✓" : ""}</b><div class="muted" style="font-size:12.5px">${TUI.e(org.city || "")}${org.tagline ? " · " + TUI.e(org.tagline) : ""}</div></div></div>
    <a class="btn btn-outline btn-block" style="margin-top:12px" href="${TUI.e(org.url || "#")}">مشاهده پروفایل ${org.orgType === "company" ? "شرکت" : "مرکز"}</a>`;
});
function inquiry(kind) { inquiryDialog({ kind: kind || "quote", toOrg: PR.orgId, productId: PR.id }); }
