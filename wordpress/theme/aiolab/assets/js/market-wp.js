/* ==========================================
   آیولب (وردپرس) — آداپتور «بازار» برای اجزای مشترک دمو
   marketplace.js (استعلام، کارت ویزیت، آگهی محصول، مشتریان، معرفی محصول) و employer-talent.js (پروفایل گسترده و محصول)
   داده‌ی عمومی: AIO_LABS / AIO_PRODUCTS / AIO_PRODUCT_ADS — داده‌ی شخصی: AIO_ME.market — نوشتن: REST (market/…)
   اطلاعات تماس سازمان‌ها در داده‌ی عمومی نیست؛ فقط برای خود سازمان و سازمان‌های دارای کارت ویزیت پذیرفته‌شده.
   ========================================== */
(function () {
  const MKD = () => (ME() && ME().market) || {};
  const myLabs = () => (ME() && ME().labs) || [];

  /* سازمان: نسخه‌ی شخصی (کامل، با اطلاعات تماس و مدارک) بر نسخه‌ی عمومی مقدم است */
  window.orgFull = function (id) {
    id = Number(id);
    return myLabs().find(l => l.id === id) || AIO_LABS.find(l => l.id === id) || null;
  };
  /* محصولات: عمومی + محصولات خود سازمان (حتی در انتظار تأیید) */
  window.aioProducts = function () {
    const pub = typeof AIO_PRODUCTS !== "undefined" ? AIO_PRODUCTS : [];
    const mine = (ME() && ME().products) || [];
    if (!mine.length) return pub;
    const ids = new Set(mine.map(p => p.id));
    return [...mine, ...pub.filter(p => !ids.has(p.id))];
  };
  if (typeof window.orgCompanyTypes !== "function") window.orgCompanyTypes = function (o) {
    if (o && o.companyTypes && o.companyTypes.length) return o.companyTypes;
    return ({ manufacturer: ["manufacturer"], importer: ["importer"], distributor: ["distributor"] })[(o || {}).orgKind] || [];
  };
  if (typeof window.aioRepairs !== "function") window.aioRepairs = function () {
    return AIO_LABS.filter(o => o.orgType === "company").flatMap(o => (o.repairs || []).map(r => Object.assign({ org: o }, r)));
  };
  /* پرسنل هر سازمان: در وردپرس فقط تعداد و نقش (بدون نام) عمومی است */
  if (typeof window.orgPeople !== "function") window.orgPeople = function (orgId) {
    const o = orgFull(orgId) || {}, rows = o.people || [];
    const mk = x => ({ c: { name: "", color: "#0d9488" }, x: { role: x.role, end: x.cur ? null : "past" } });
    return { cur: rows.filter(x => x.cur).map(mk), past: rows.filter(x => !x.cur).map(mk) };
  };

  /* ---------- پنل سازمان: پروفایل گسترده، فایل‌ها و محصول ---------- */
  if (window.EMP_ADAPTER) {
    const A = window.EMP_ADAPTER, baseSaveOrg = A.saveOrg, baseSaveProduct = A.saveProduct;
    const persona = () => (typeof Auth !== "undefined" && ["lab", "company"].includes(Auth.persona)) ? Auth.persona : "";
    const isAdmin = () => !!(ME() && ME().realRole === "admin");
    /* شرکت و آزمایشگاه جدا هستند: فقط سازمان‌های هم‌نوع با حساب */
    const mineOfType = () => myLabs().filter(l => isAdmin() || !persona() || (l.orgType || "lab") === persona());
    A.orgs = () => mineOfType().map(l => [l.id, l.name + (l.status !== "publish" ? " (در انتظار تأیید)" : "")]);
    A.orgId = () => { const labs = mineOfType(); const s = Store.get("emp_org", 0); return labs.some(l => l.id === s) ? s : (labs[0] || {}).id || 0; };
    A.persona = () => persona();
    A.saveOrg = async (id, data) => {
      await baseSaveOrg(id, data);
      const c = data.ceo || {};
      return API.post("market/org/" + id, { org: {
        companyTypes: data.companyTypes || [], labType: data.labType || "", groups: data.groups || [], represents: data.represents || [],
        repairs: data.repairs || [], equipment: data.equipment || [],
        ceo: { name: c.name || "", title: c.title || "", bio: c.bio || "", linkedin: c.linkedin || "", att: c.att || 0, img: c.img ? 1 : 0 },
        catalogs: (data.catalogs || []).map(x => ({ att: x.att || 0, name: x.name || "", size: x.size || "" })),
        documents: (data.documents || []).map(x => ({ id: x.id || "" }))
      } });
    };
    /* کاتالوگ (عمومی) و مدرک (خصوصی) — مدرک همان لحظه روی سرور ثبت و برای بررسی مدیر فرستاده می‌شود */
    A.file = async (file, purpose, extra) => {
      const [k, org] = String(purpose || "").split(":");
      if (!/^(application\/pdf|image\/(jpeg|png|webp))$/.test(file.type)) throw new Error("فقط فایل PDF یا تصویر (JPG، PNG، WebP)");
      if (file.size > 10 * 1024 * 1024) throw new Error("حداکثر حجم هر فایل ۱۰ مگابایت است");
      const f = new FormData();
      f.append("file", file); f.append("purpose", k === "documents" ? "document" : "catalog"); f.append("org", org || "");
      if (extra && extra.kind) f.append("kind", extra.kind);
      const r = await API.req("POST", "market/file", f, true);
      return r.file;
    };
    A.saveProduct = async p => {
      const r = await baseSaveProduct(p);
      const id = (r.product || {}).id || p.id;
      if (id) await API.post("market/product/" + id, { extra: { group: p.group || "", item: p.item || "", attrs: p.attrs || {}, isNew: !!p.isNew } });
      return r;
    };
  }

  /* ---------- آداپتور marketplace.js ---------- */
  const byId = (list, id) => list.filter(x => +x === +id).length > 0;
  const Inquiries = {
    all: () => MKD().inquiries || [],
    add: x => API.post("market/inquiry", x),
    update: (id, p) => API.post("market/inquiry/" + id, p),
    to: orgId => Inquiries.all().filter(x => +x.toOrg === +orgId),
    from: orgId => Inquiries.all().filter(x => +x.fromOrg === +orgId)
  };
  const Cards = {
    all: () => MKD().cards || [],
    add: c => API.post("market/card", c),
    update: (id, p) => API.post("market/card/" + id, p),
    to: id => Cards.all().filter(c => +c.toOrg === +id),
    from: id => Cards.all().filter(c => +c.fromOrg === +id),
    between: (a, b) => Cards.all().filter(c => (+c.fromOrg === +a && +c.toOrg === +b) || (+c.fromOrg === +b && +c.toOrg === +a))
  };
  const ProductAds = {
    all() {
      const mine = MKD().ads || [], ids = new Set(mine.map(a => a.id));
      const pub = typeof AIO_PRODUCT_ADS !== "undefined" ? AIO_PRODUCT_ADS : [];
      return [...mine, ...pub.filter(a => !ids.has(a.id))];
    },
    active: () => (typeof AIO_PRODUCT_ADS !== "undefined" ? AIO_PRODUCT_ADS : []).filter(a => a.status === "active"),
    save: a => API.post("market/ad", { ad: a }),
    remove: id => API.del("market/ad/" + id)
  };
  const Customers = {
    of: orgId => (MKD().customers || {})[orgId] || [],
    set: (orgId, list) => API.post("market/customers/" + orgId, { list }),
    find: (orgId, labId) => Customers.of(orgId).find(c => +c.labId === +labId)
  };
  window.MK_ADAPTER = {
    url: {
      lab: id => (orgFull(id) || {}).url || P.labs,
      product: id => (aioProducts().find(p => +p.id === +id) || {}).url || P.products,
      products: q => P.products + (q ? "?" + q : ""),
      ads: () => P.ads,
      employer: sec => P.employer + (sec ? "#" + sec : "")
    },
    login(role) { setTimeout(() => location.href = loginUrl(role), 900); },
    myOrg: () => window.EMP_ADAPTER ? Number(EMP_ADAPTER.orgId()) : 0,
    viewerOrg() {
      const u = Auth.user;
      if (!u || u.role !== "employer") return null;
      return window.EMP_ADAPTER ? Number(EMP_ADAPTER.orgId()) || null : ((MKD().orgIds || [])[0] || null);
    },
    contactOf(o) {
      if (!o) return {};
      const own = myLabs().find(l => l.id === o.id);
      if (own) return Object.assign({}, o, { phone: own.phone, email: own.email, website: own.website, socials: own.socials });
      return Object.assign({}, o, (MKD().contacts || {})[o.id] || {});
    },
    canSee: orgId => byId(MKD().orgIds || [], orgId) || !!(MKD().contacts || {})[orgId] || !!(ME() && ME().realRole === "admin"),
    Inquiries, Cards, ProductAds, Customers,
    Launches: { all: () => MKD().launches || [], add: () => null },
    launch: (p, o) => API.post("market/launch", { productId: p.id, channels: o.channels, webinar: o.webinar || "", msg: o.msg || "" })
  };
})();
