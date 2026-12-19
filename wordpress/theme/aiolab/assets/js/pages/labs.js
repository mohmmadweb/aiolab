let mapApi = null, currentList = [];
/* این صفحه فقط یک نوع سازمان را نشان می‌دهد: آزمایشگاه‌ها یا شرکت‌ها (برگه‌ی «شرکت‌ها» همین اسکریپت را دارد) */
const ORG_TYPE = (window.AIO_CFG && AIO_CFG.role === "companies") ? "company" : "lab";
const KINDS_OF = { lab: ["clinical", "research"], company: ["manufacturer", "distributor", "importer"] };

/* سازمانی که خودتان ثبت کرده‌اید تا تأیید کارشناسان روی نقشه نمی‌آید؛ این را به خود شما می‌گوییم */
document.addEventListener("DOMContentLoaded", () => {
  const me = typeof ME === "function" ? ME() : null;
  const mine = ((me && me.labs) || []).filter(l => l.status && l.status !== "publish" && ((l.orgType === "company") === (ORG_TYPE === "company")));
  const v = document.getElementById("view-map");
  if (!mine.length || !v) return;
  const n = document.createElement("div"); n.className = "pending-lab-note";
  n.innerHTML = `<span>«${esc(mine[0].name)}» ثبت شده و در انتظار تأیید کارشناسان آیولب است؛ پس از تأیید روی نقشه و در این فهرست نمایش داده می‌شود.</span> <a href="${P.employer}#addlab">مشاهده در پنل</a>`;
  v.parentNode.insertBefore(n, v);
});
document.addEventListener("DOMContentLoaded", () => {
  bindProvinceCity("f-prov", "f-city", render);
  noDataYet(AIO_LABS.filter(l => (l.orgType === "company") === (ORG_TYPE === "company")), ...(ORG_TYPE === "company"
    ? ["هنوز شرکتی ثبت نشده است", "شرکت‌ها پس از ثبت‌نام و تأیید آیولب، در این صفحه و روی نقشه دیده می‌شوند."]
    : ["هنوز آزمایشگاهی ثبت نشده است", "آزمایشگاه‌ها پس از ثبت‌نام و تأیید آیولب، در این صفحه و روی نقشه دیده می‌شوند."]));
  document.getElementById("f-sector").insertAdjacentHTML("beforeend",
    AIO_SECTORS.map(s => `<option value="${s.id}">${s.name}</option>`).join(""));
  document.getElementById("f-kind").insertAdjacentHTML("beforeend",
    AIO_ORG_KINDS.filter(s => !KINDS_OF[ORG_TYPE] || KINDS_OF[ORG_TYPE].includes(s.id)).map(s => `<option value="${s.id}">${s.name}</option>`).join(""));

  /* فیلترهای پویا: نوع شرکت/مرکز، حوزه و برند نمایندگی — از طبقه‌بندی پیشخوان (AIO_TAX) */
  const T = typeof Tax !== "undefined" ? Tax : { list: () => [] };
  const addOpts = (id, list) => { const el = document.getElementById(id); if (el) el.insertAdjacentHTML("beforeend", list.map(x => `<option value="${esc(x.id)}">${esc(x.name)}</option>`).join("")); };
  addOpts("f-type", T.list(ORG_TYPE === "company" ? "companyTypes" : "labTypes"));
  addOpts("f-group", T.list("groups"));
  addOpts("f-brand", T.list("brands"));
  const Q = new URLSearchParams(location.search);
  ["type", "group", "brand"].forEach(k => { const el = document.getElementById("f-" + k); if (el && Q.get(k)) el.value = Q.get(k); });

  document.querySelectorAll(".lab-filters input, .lab-filters select")
    .forEach(el => el.addEventListener("input", render));

  render();
  buildMap();
});

function currentFilters() {
  return {
    q: document.getElementById("f-q").value.trim(),
    prov: document.getElementById("f-prov").value,
    city: document.getElementById("f-city").value,
    sector: document.getElementById("f-sector").value,
    kind: document.getElementById("f-kind").value,
    type: (document.getElementById("f-type") || {}).value || "",
    group: (document.getElementById("f-group") || {}).value || "",
    brand: (document.getElementById("f-brand") || {}).value || "",
    verified: document.getElementById("f-verified").checked,
    sort: document.getElementById("f-sort").value
  };
}

function render() {
  const f = currentFilters();
  let list = orgsOfType(ORG_TYPE).filter(l =>
    (!f.q || l.name.includes(f.q)) &&
    (!f.prov || l.provinceId === f.prov || (l.provinces || []).includes(f.prov)) &&
    (!f.city || l.city === f.city) &&
    (!f.sector || l.sector === f.sector) &&
    (!f.kind || l.orgKind === f.kind) &&
    (!f.type || (ORG_TYPE === "company" ? orgCompanyTypes(l).includes(f.type) : orgLabTypes(l).includes(f.type))) &&
    (!f.group || (l.groups || []).includes(f.group)) &&
    (!f.brand || (l.represents || []).includes(f.brand)) &&
    (!f.verified || l.verified));

  const jobsOf = l => AIO_JOBS.filter(j => j.labId === l.id).length;
  if (f.sort === "rating") list.sort((a, b) => labScore(b) - labScore(a));
  if (f.sort === "jobs")   list.sort((a, b) => jobsOf(b) - jobsOf(a));
  if (f.sort === "name")   list.sort((a, b) => a.name.localeCompare(b.name, "fa"));

  currentList = list;
  document.getElementById("lab-count").textContent = fa(list.length);
  const prods = id => aioProducts().filter(p => p.orgId === id).length;
  document.getElementById("lab-grid").innerHTML = list.map(l => labCardHTML(l).replace('<span class="open-jobs">',
    `${(l.accreditations || []).length ? `<div class="org-badges">${l.accreditations.slice(0, 2).map(a => `<span>${esc(a)}</span>`).join("")}</div>` : ""}${ORG_TYPE === "company" && orgCompanyTypes(l).length && typeof Tax !== "undefined" ? `<div class="job-meta" style="margin-top:6px">${orgCompanyTypes(l).map(t => `<span class="chip teal">${esc(Tax.name("companyTypes", t).split(" (")[0].split(" — ")[0])}</span>`).join("")}</div>` : ""}${prods(l.id) ? `<span class="chip" style="margin-top:6px">${fa(prods(l.id))} محصول</span>` : ""}<span class="open-jobs">`)).join("");
  document.getElementById("empty").style.display = list.length ? "none" : "block";

  document.getElementById("map-side").innerHTML = list.map(l => `
    <button class="ms-item" onclick="focusLab(${l.id})">
      <span class="ms-dot" style="background:${l.color}"></span>
      <div class="ms-body">
        <b>${esc(l.name)} ${l.verified ? "✓" : ""}</b>
        <span>${esc(l.city)} · ${esc(l.tagline || sectorName(l.sector))}</span>
        <div class="ms-meta">
          ${starsHTML(l.rating)} <b>${fa(l.rating)}</b>
          <i>·</i> ${fa(AIO_JOBS.filter(j => j.labId === l.id).length)} آگهی
        </div>
      </div>
    </button>`).join("") || `<div class="ms-empty">مرکزی با این فیلترها نیست.</div>`;

  if (mapApi) buildMap();
}

function buildMap() {
  if (mapApi && mapApi.map) mapApi.map.remove();   // جلوگیری از خطای «container already initialized»
  const box = document.getElementById("labs-map");
  box.innerHTML = "";
  mapApi = renderLabsMap("labs-map", currentList);
}

function focusLab(id) { if (mapApi && mapApi.focus) mapApi.focus(id); }

function setView(v) {
  document.querySelectorAll(".vt").forEach(b => b.classList.toggle("active", b.dataset.view === v));
  document.getElementById("view-map").style.display = v === "map" ? "" : "none";
  document.getElementById("view-list").style.display = v === "list" ? "" : "none";
  if (v === "map") setTimeout(() => { if (mapApi && mapApi.map) mapApi.map.invalidateSize(); }, 60);
}

function resetLabFilters() {
  document.getElementById("f-q").value = "";
  document.getElementById("f-prov").value = "";
  document.getElementById("f-sector").value = "";
  document.getElementById("f-kind").value = "";
  ["f-type", "f-group", "f-brand"].forEach(id => { const el = document.getElementById(id); if (el) el.value = ""; });
  document.getElementById("f-verified").checked = false;
  bindProvinceCity("f-prov", "f-city", render);
  render();
}
