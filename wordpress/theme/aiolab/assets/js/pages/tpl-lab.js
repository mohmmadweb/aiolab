const METRIC_LABELS = { salary: "حقوق و مزایا", environment: "محیط کاری", learning: "یادگیری و آموزش",
                        management: "مدیریت", worklife: "تعادل کار و زندگی" };

let LAB = null;
document.addEventListener("DOMContentLoaded", () => {
  /* orgFull (market-wp.js): نسخه‌ی کامل برای صاحب سازمان، نسخه‌ی عمومی (بدون اطلاعات تماس) برای بقیه */
  LAB = orgFull(Number(qs("id")));
  if (!LAB) { document.querySelector("main, .detail-layout, .container").insertAdjacentHTML("afterbegin", `<div class="panel"><h2>این مرکز در دسترس نیست</h2><a class="btn btn-primary" href="${P.labs}">همه‌ی مراکز</a></div>`); return; }
  const logo = document.getElementById("l-logo");
  logo.style.background = LAB.color;
  if (LAB.logo) logo.innerHTML = `<img src="${LAB.logo}" alt="">`; else logo.textContent = LAB.name.replace("آزمایشگاه ", "").replace("شرکت ", "").charAt(0);
  document.getElementById("l-name").textContent = LAB.name + (LAB.verified ? " ✓" : "");
  document.getElementById("bc-lab").textContent = LAB.name;
  document.getElementById("l-sub").textContent = [LAB.tagline || LAB.type, LAB.city, sectorName(LAB.sector)].filter(Boolean).join(" · ");
  /* پروفایل کامل: نوع سازمان، اسلایدر، اعتباربخشی، خدمات، محصولات، ساعات و شبکه‌ها (از پیشخوان یا پنل سازمان) */
  const isCo = LAB.orgType === "company";
  if (isCo) { const bl = document.getElementById("bc-list"); if (bl) { bl.href = P.companies; bl.textContent = "شرکت‌ها"; } }
  document.getElementById("l-slider").innerHTML = TUI.slider(LAB.gallery || []);
  document.getElementById("l-acc").innerHTML = `<span style="background:var(--navy-100);color:var(--navy-700);border-color:var(--navy-200)">${isCo ? "شرکت" : "آزمایشگاه / مرکز"}</span>` + (LAB.accreditations || []).map(a => `<span>${esc(a)}</span>`).join("");
  if ((LAB.services || []).length) { document.getElementById("p-services").hidden = false; document.getElementById("l-services").innerHTML = LAB.services.map(x => `<li>${esc(x)}</li>`).join(""); }
  const prods = aioProducts().filter(p => p.orgId === LAB.id);
  if (prods.length) { document.getElementById("p-products").hidden = false; document.getElementById("l-products").innerHTML = prods.map(p => TUI.productCard(p)).join(""); document.getElementById("l-allprod").href = P.products + "?org=" + LAB.id; }
  if (LAB.video && (AIO_CFG.videoHosts || []).some(h => { try { return new URL(LAB.video).hostname.replace(/^www\./, "") === h; } catch (_) { return false; } })) document.getElementById("l-video").innerHTML = `<p><a href="${esc(LAB.video)}" target="_blank" rel="noopener">▶ مشاهده ویدئوی معرفی</a></p>`;
  const showRow = (k, v) => { if (v) { document.getElementById("r-" + k).hidden = false; document.getElementById("s-" + k).textContent = v; } };
  showRow("branches", LAB.branches ? fa(LAB.branches) + " شعبه" : "");
  showRow("hours", LAB.hours || "");
  showRow("phone", LAB.phone || "");
  const soc = Object.assign({}, LAB.socials || {}, LAB.website ? { website: LAB.website } : {});
  document.getElementById("s-socials").innerHTML = AIO_SOCIALS.filter(([k]) => soc[k]).map(([k, n]) => `<a class="chip" href="${esc(soc[k])}" target="_blank" rel="noopener nofollow">${n}</a>`).join("");
  document.getElementById("l-about").textContent = LAB.about;
  document.getElementById("l-perks").innerHTML = (LAB.perks || []).map(p => `<span class="chip teal">${esc(p)}</span>`).join("");
  renderOrgExtras(LAB, isCo);
  renderFollow();

  const jobs = AIO_JOBS.filter(j => j.labId === LAB.id);
  document.getElementById("l-count").textContent = fa(jobs.length) + " آگهی";
  document.getElementById("l-jobs").innerHTML = jobs.length
    ? jobs.map(jobCardHTML).join("")
    : '<p style="color:var(--navy-400);font-size:14px">در حال حاضر آگهی فعالی ندارد.</p>';

  /* اطلاعات جانبی */
  document.getElementById("s-type").textContent = isCo ? (orgCompanyTypes(LAB).map(t => Tax.name("companyTypes", t)).join("، ") || LAB.type) : (LAB.labType ? Tax.name("labTypes", LAB.labType) : LAB.type);
  if (isCo && document.getElementById("s-type-l")) document.getElementById("s-type-l").textContent = "نوع شرکت";
  document.getElementById("s-sector").textContent = sectorName(LAB.sector);
  document.getElementById("s-kind").textContent = orgKindName(LAB.orgKind);
  document.getElementById("s-city").textContent = (provinceById(LAB.provinceId) || {}).name + " / " + LAB.city;
  document.getElementById("s-staff").textContent = LAB.staff ? fa(LAB.staff) + " نفر" : "—";
  document.getElementById("s-size").textContent = LAB.size;
  document.getElementById("s-founded").textContent = LAB.founded ? String(LAB.founded).replace(/\d/g, d => "۰۱۲۳۴۵۶۷۸۹"[d]) : "—";
  document.getElementById("s-verified").textContent = LAB.verified ? "✓ تأییدشده" : "در انتظار احراز";
  document.getElementById("s-address").textContent = LAB.address || "";

  /* میانگین حقوق */
  const withSal = AIO_LABS.filter(x => x.avgSalary);
  const market = withSal.reduce((s, x) => s + x.avgSalary, 0) / Math.max(1, withSal.length);
  const diff = market ? Math.round((LAB.avgSalary - market) / market * 100) : 0;
  document.getElementById("s-salary").textContent = fa(LAB.avgSalary);
  document.getElementById("s-salary-cmp").innerHTML = diff >= 0
    ? `<span class="up">▲ ${fa(Math.abs(diff))}٪ بالاتر از میانگین بازار</span>`
    : `<span class="down">▼ ${fa(Math.abs(diff))}٪ پایین‌تر از میانگین بازار</span>`;
  document.getElementById("s-salary-date").textContent = "ثبت‌شده توسط مرکز · به‌روزرسانی: " + LAB.avgSalaryUpdated;

  /* امتیاز و رتبه */
  const ranked = [...AIO_LABS].sort((a, b) => labScore(b) - labScore(a));
  const rank = ranked.findIndex(x => x.id === LAB.id) + 1;
  document.getElementById("r-score").textContent = fa(labScore(LAB));
  document.getElementById("r-stars").innerHTML = starsHTML(LAB.rating, "lg");
  document.getElementById("r-count").textContent = LAB.ratingCount ? `بر پایه ${fa(LAB.ratingCount)} نظر` : "هنوز امتیازی ثبت نشده";
  document.getElementById("r-rank").innerHTML = `رتبه <b>${fa(rank)}</b> از ${fa(AIO_LABS.length)} مرکز`;
  document.getElementById("r-bars").innerHTML = Object.entries(METRIC_LABELS).map(([k, label]) => {
    const v = (LAB.ratingBreakdown || {})[k] || 0;
    return `<div class="rbar"><span>${label}</span>
      <div class="rbar-track"><i style="width:${v / 5 * 100}%"></i></div>
      <b>${fa(v)}</b></div>`;
  }).join("");

  /* نظرات */
  const revs = AIO_REVIEWS.filter(r => r.labId === LAB.id);
  document.getElementById("l-reviews").innerHTML = revs.length ? revs.map(r => `
    <div class="review">
      <div class="rv-head">
        <div><b>${esc(r.author)}</b><span>${esc(r.role)} · ${r.date}</span></div>
        ${starsHTML(r.stars)}
      </div>
      <p>${esc(r.text)}</p>
      <div class="rv-tags">${r.pros ? `<span class="pro">＋ ${esc(r.pros)}</span>` : ""}${r.cons ? `<span class="con">－ ${esc(r.cons)}</span>` : ""}</div>
    </div>`).join("")
    : `<div class="empty-inline">هنوز نظری ثبت نشده است. اگر در این مرکز کار کرده‌اید، اولین نفر باشید.</div>`;

  /* نقشه */
  renderLabsMap("lab-map", [LAB]);
});
/* بخش‌های تازه‌ی صفحه‌ی سازمان (۱۴۰۵/۰۹): نوع، حوزه‌ها، مدیرعامل، نمایندگی، محصولات به تفکیک گروه، تعمیرات، تجهیزات، کاتالوگ،
   مدارک تأییدشده، آگهی‌ها، دروازه‌ی اطلاعات تماس با کارت ویزیت، دوره‌ها، چالش‌های اسپانسری، پرسنل و سازمان‌های مشابه */
function renderOrgExtras(L, isCo) {
  const e = esc, $ = id => document.getElementById(id), show = id => { const el = $(id); if (el) el.hidden = false; };
  if (typeof Tax === "undefined") return;
  const types = isCo ? orgCompanyTypes(L).map(t => Tax.name("companyTypes", t)) : (L.labType ? [Tax.name("labTypes", L.labType)] : []);
  $("l-acc").insertAdjacentHTML("afterbegin", types.map(t => `<span style="background:var(--teal-50);color:var(--teal-700);border-color:var(--teal-200)">${e(t)}</span>`).join(""));
  if ((L.groups || []).length) $("l-acc").insertAdjacentHTML("beforeend", L.groups.map(g => `<span>${e(Tax.name("groups", g))}</span>`).join(""));
  const C = L.ceo || {};
  if (C.name && $("p-ceo")) { show("p-ceo"); $("p-ceo").innerHTML = `<h2>${isCo ? "مدیرعامل" : "مدیر / مسئول فنی"}</h2><div class="ceo-card">
    ${C.img ? `<img src="${e(C.img)}" alt="${e(C.name)}">` : `<span class="avatar" style="background:${e(L.color || "#0d9488")}">${e(C.name.replace(/^(دکتر|مهندس)\s+/, "").charAt(0))}</span>`}
    <div><b>${e(C.name)}</b><small>${e(C.title || "")}</small><p>${e(C.bio || "")}</p>${C.linkedin ? `<a href="${e(C.linkedin)}" target="_blank" rel="noopener nofollow">لینکدین</a>` : ""}</div></div>`; }
  if (isCo && (L.represents || []).length && $("p-brands")) { show("p-brands"); $("l-brands").innerHTML = L.represents.map(b => { const x = Tax.find("brands", b);
    return `<a class="brand-chip" href="${P.products}?brand=${encodeURIComponent(b)}"><b dir="auto">${e(x ? x.name : b)}</b>${x && x.country ? `<small>${e(x.country)}</small>` : ""}</a>`; }).join(""); }
  const prods = aioProducts().filter(p => p.orgId === L.id);
  const pg = [...new Set(prods.map(p => p.group).filter(Boolean))];
  if (pg.length > 1 && $("l-pgroups")) $("l-pgroups").innerHTML = pg.map(g => `<a class="chip" href="${P.products}?org=${L.id}&group=${encodeURIComponent(g)}">${e(Tax.name("groups", g))} (${fa(prods.filter(p => p.group === g).length)})</a>`).join("");
  if (isCo && (L.repairs || []).length && $("p-repairs")) { show("p-repairs");
    $("l-repairs").innerHTML = L.repairs.map(r => `<tr><td>${e(Tax.name("groups", r.group))}</td><td>${e(Tax.itemName(r.item))}</td><td dir="auto">${e(Tax.brandName(r.brand))}</td><td dir="ltr">${e(r.models || "")}</td></tr>`).join("");
    $("b-repair").onclick = () => inquiryDialog({ kind: "repair", toOrg: L.id, repair: L.repairs[0] }); }
  if ((L.catalogs || []).length && $("p-files")) { show("p-files"); $("l-files").innerHTML = L.catalogs.map(f => `<li class="file-row"><span><bdi>${e(f.name)}</bdi></span><small class="muted">${e(f.size || "")}</small>
    ${f.url ? `<a class="btn btn-sm btn-outline" href="${e(f.url)}" download target="_blank" rel="noopener">دانلود</a>` : `<span class="muted" style="font-size:12.5px">به‌زودی</span>`}</li>`).join(""); }
  const docs = L.documents || [], ok = docs.filter(d => d.status === "verified");
  if (docs.length && $("r-docs")) { $("r-docs").hidden = false; $("s-docs").textContent = ok.length ? "✓ " + fa(ok.length) + " مدرک تأییدشده" : "در حال بررسی"; $("s-docs").title = ok.map(d => d.kind).join("، "); }
  if (!isCo && (L.equipment || []).length && $("p-equip")) { show("p-equip");
    $("l-equip").innerHTML = L.equipment.map(r => `<tr><td>${e(Tax.name("groups", r.group))}</td><td>${e(Tax.itemName(r.item))}</td><td dir="auto">${e(Tax.brandName(r.brand))}</td><td dir="ltr">${e(r.model || "")}</td><td>${fa(r.count || 1)}</td></tr>`).join(""); }
  const myAds = ProductAds.active().filter(a => +a.orgId === L.id);
  if (isCo && myAds.length && $("p-ads")) { show("p-ads"); $("l-ads").innerHTML = myAds.map(adCardHTML).join(""); }
  /* اطلاعات تماس: فقط برای خود سازمان، مدیر و سازمان‌های دارای کارت ویزیت پذیرفته‌شده (از سرور) */
  const see = canSeeContact(L.id), me = viewerOrg(), own = me === L.id || ((ME() && ME().market && ME().market.orgIds) || []).includes(L.id);
  if (!see) {
    $("r-phone").hidden = true; $("s-socials").innerHTML = "";
    const pend = me && Cards.between(me, L.id).find(c => c.status === "pending");
    if ($("s-contact")) $("s-contact").innerHTML = `<p class="muted bc-lock">اطلاعات تماس ${isCo ? "این شرکت" : "این مرکز"} پس از پذیرش کارت ویزیت شما نمایش داده می‌شود.${pend ? " (کارت شما در انتظار پاسخ است)" : ""}</p>`;
  } else if (!own && $("s-contact")) {
    $("r-phone").hidden = true;
    $("s-contact").innerHTML = '<p class="muted bc-lock">✓ کارت ویزیت پذیرفته شده؛ اطلاعات تماس:</p>' + contactHTML(L);
  }
  if ($("b-card")) { $("b-card").hidden = own; $("b-card").onclick = () => cardDialog({ toOrg: L.id, done: () => location.reload() }); }
  if (isCo && $("b-quote")) { $("b-quote").hidden = false; $("b-quote").onclick = () => inquiryDialog({ kind: "quote", toOrg: L.id }); if ($("b-msg")) { $("b-msg").className = "btn btn-outline btn-block"; $("b-msg").style.marginTop = "8px"; } }
  const provs = (typeof AIO_PROVIDERS !== "undefined" ? AIO_PROVIDERS : []).filter(pv => pv.labId === L.id).map(pv => pv.id);
  const cs = (typeof AIO_COURSES !== "undefined" ? AIO_COURSES : []).filter(c => provs.includes(c.providerId));
  if (cs.length && $("p-courses")) { show("p-courses"); $("l-courses").innerHTML = cs.slice(0, 3).map(c => courseCardHTML(c)).join(""); }
  if (typeof challenges === "function" && typeof challengeCardHTML === "function" && $("p-challenges")) {
    const ch = challenges().filter(c => +c.sponsorOrgId === L.id);
    if (ch.length) { show("p-challenges"); $("l-challenges").innerHTML = `<div class="ch-grid">${ch.map(challengeCardHTML).join("")}</div>`; }
  }
  /* پرسنل (مثل لینکدین): در سایت اصلی فقط نقش و تعداد، بدون نام افراد */
  const ppl = L.people || [], cur = ppl.filter(x => x.cur), past = ppl.filter(x => !x.cur);
  if (ppl.length && $("p-people")) { show("p-people");
    $("l-people-sub").textContent = `${fa(cur.length)} نفر شاغل فعلی · ${fa(past.length)} نفر سابقه‌ی کار در این مجموعه (از روی رزومه‌های آیولب)`;
    const roles = {};
    ppl.forEach(x => { const k = (x.role || "") + "|" + (x.cur ? 1 : 0); roles[k] = (roles[k] || 0) + 1; });
    $("l-people").innerHTML = Object.entries(roles).map(([k, n]) => { const [role, c] = k.split("|"); const name = (TUI.name && role ? TUI.name.role(role) : "") || "کارشناس آزمایشگاه";
      return `<div class="person"><span class="avatar" style="background:${c === "1" ? "#0d9488" : "#94a3b8"}">${e(name.charAt(0))}</span><div><b>${e(name)}</b><small>${fa(n)} نفر · ${c === "1" ? "فعلی" : "سابق"}</small></div></div>`; }).join(""); }
  const mine = isCo ? orgCompanyTypes(L) : [L.city];
  const sim = AIO_LABS.filter(o => o.id !== L.id && (o.orgType === "company") === isCo &&
    (isCo ? orgCompanyTypes(o).some(t => mine.includes(t)) || (o.groups || []).some(g => (L.groups || []).includes(g)) : o.city === L.city || (L.labType && o.labType === L.labType))).slice(0, 3);
  if (sim.length && $("p-similar")) { show("p-similar"); $("l-similar-t").textContent = isCo ? "شرکت‌های هم‌حوزه" : "آزمایشگاه‌های مشابه"; $("l-similar").innerHTML = sim.map(labCardHTML).join(""); }
}

function renderFollow() {
  const b = document.getElementById("follow-btn"); if (!b) return;
  const on = ((ME() && ME().follows) || []).includes(LAB.id);
  b.textContent = on ? "✓ دنبال می‌کنید" : "+ دنبال کردن";
  b.className = "btn " + (on ? "btn-primary" : "btn-outline");
}
async function followLab(btn) {
  if (!Auth.user) { toast("برای دنبال کردن ابتدا وارد شوید"); setTimeout(() => location.href = loginUrl(), 1100); return; }
  const r = await busy(btn, () => API.post("me/follow", { lab_id: LAB.id }));
  toast(r.on ? "دنبال شد ✓ آگهی‌های جدید این مجموعه را در اعلان‌ها می‌بینید" : "دنبال کردن لغو شد");
  renderFollow();
}
function rateThisLab() { location.href = P.ranking + "?rate=" + LAB.id; }
function msgLab() {
  if (!Auth.user) { location.href = loginUrl(); return; }
  const m = aioModal(`<h2>پیام به ${esc(LAB.name)}</h2>
    <div class="form-field"><label for="lm-text">متن پیام</label><textarea id="lm-text" rows="5" maxlength="1500" placeholder="سؤال یا درخواست خود را بنویسید…"></textarea></div>
    <p class="muted" style="font-size:12.5px">پیام همراه نام و ایمیل حساب شما برای مرکز ارسال می‌شود.</p>
    <div class="modal-actions"><button class="btn btn-ghost" data-x>انصراف</button><button class="btn btn-primary" id="lm-send">ارسال پیام</button></div>`);
  m.querySelector("[data-x]").onclick = () => m.close();
  m.querySelector("#lm-send").onclick = async e => {
    await busy(e.target, () => API.post("labs/" + LAB.id + "/message", { text: m.querySelector("#lm-text").value }));
    m.close(); toast("پیام شما برای مرکز ارسال شد ✓");
  };
}
