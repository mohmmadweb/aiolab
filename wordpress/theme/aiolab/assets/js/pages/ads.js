/* ==========================================
   آیولب (وردپرس) — صفحه‌ی «آگهی محصولات و خدمات» (/ads/)
   منبع: AIO_PRODUCT_ADS (داده‌ی عمومی، فقط آگهی‌های فعال) از طریق ProductAds در marketplace.js
   render سراسری است چون دکمه‌ی «حذف فیلترها» در محتوای صفحه آن را صدا می‌زند.
   ========================================== */
document.addEventListener("DOMContentLoaded", () => {
  const T = typeof Tax !== "undefined" ? Tax : { list: () => [] };
  const add = (id, list) => { const el = document.getElementById(id); if (el) el.insertAdjacentHTML("beforeend", list.map(x => `<option value="${TUI.e(x.id)}">${TUI.e(x.name)}</option>`).join("")); };
  add("a-group", T.list("groups")); add("a-ctype", T.list("companyTypes"));
  const g = qs("group"); if (g && document.getElementById("a-group")) document.getElementById("a-group").value = g;
  const t = qs("type"); if (t && document.getElementById("a-ctype")) document.getElementById("a-ctype").value = t;
  document.querySelectorAll(".lab-filters input, .lab-filters select").forEach(el => el.addEventListener("input", render));
  render();
});
function render() {
  const grid = document.getElementById("a-grid");
  if (!grid || typeof ProductAds === "undefined") return;
  const v = id => (document.getElementById(id) || {}).value || "";
  const q = v("a-q").trim(), g = v("a-group"), t = v("a-ctype"), off = !!(document.getElementById("a-offer") || {}).checked;
  const list = ProductAds.active().filter(a => {
    const p = aioProducts().find(x => x.id === +a.productId) || {}, o = orgFull(a.orgId) || {};
    return (!q || [a.title, a.text, p.name, o.name].some(x => String(x || "").includes(q))) && (!g || p.group === g) && (!t || orgCompanyTypes(o).includes(t)) && (!off || a.offer);
  });
  const c = document.getElementById("a-count"); if (c) c.textContent = fa(list.length) + " آگهی";
  grid.innerHTML = list.map(adCardHTML).join("") || '<div class="empty-state" style="grid-column:1/-1"><b>آگهی فعالی با این مشخصات نیست</b>شرکت‌ها آگهی محصول و خدمات خود را از پنل شرکت ثبت می‌کنند.</div>';
}
