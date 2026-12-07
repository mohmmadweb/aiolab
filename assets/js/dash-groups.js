/* منوی گروه‌بندی‌شده‌ی پنل آزمایشگاه و شرکت (مشترک دمو و سایت اصلی)
   هر گروه یک آیتم منو است؛ بخش‌های مرتبط هر گروه به‌صورت زبانه بالای محتوا نمایش داده می‌شوند.
   بخش‌ها (section#sec-…) و نشانی‌های قبلی (#orgprofile، #jobs، …) همان می‌مانند.
   ساختار: [شناسه‌ی گروه، عنوان، آیکن، [[بخش، عنوان زبانه، فقط برای lab|company]…]، فقط برای] */
const EMP_GROUPS = [
  ["overview", "پیشخوان", "home", [["overview", "پیشخوان"]]],
  ["org", "سازمان من", "doc", [["orgprofile", "پروفایل و مدارک"], ["addlab", "دفتر اصلی (لوکیشن)"], ["branding", "برند کارفرمایی"]]],
  ["products", "محصولات", "machine", [["products", "محصولات من"], ["launch", "معرفی محصول جدید"], ["ads", "آگهی تبلیغاتی"]], "company"],
  ["market", "بازار و ارتباطات", "comment", [["market", "یافتن محصول و تعمیرکار", "lab"], ["market", "آزمایشگاه‌ها و مشتریان", "company"],
    ["inquiries", "استعلام‌ها و درخواست‌ها"], ["cards", "کارت‌های ویزیت"]]],
  ["hire", "استخدام", "briefcase", [["jobs", "آگهی‌ها و متقاضیان"], ["post", "ثبت آگهی جدید"], ["resumes", "بانک رزومه"], ["matching", "تطبیق هوشمند"]]],
  ["learn", "آموزش و چالش علمی", "grad", [["training", "آموزش پرسنل و مدارک الزامی"], ["sponsor", "اسپانسری چالش علمی"]]],
  ["services", "خدمات و سفارش‌ها", "bookmark", [["orders", "سفارش‌های من"], ["pricing", "تعرفه و اشتراک"], ["hiring", "خدمات استخدام کامل"], ["reports", "گزارش بازار کار"]]]
];

const DashGroups = (() => {
  let groups = [], nav = null, tabs = null, go = null;
  const last = {};
  const has = sec => !!document.getElementById("sec-" + sec);
  const members = g => g.items.filter(([sec]) => has(sec));
  const groupOf = sec => groups.find(g => g.items.some(([s]) => s === sec));

  /* nav: عنصر منو؛ persona: lab | company؛ onGo(sec): نمایش بخش (همان showSec صفحه) */
  function mount(navEl, persona, onGo) {
    nav = navEl; go = onGo;
    groups = EMP_GROUPS.filter(g => !g[4] || g[4] === persona)
      .map(([id, label, icon, items]) => ({ id, label, icon, items: items.filter(it => !it[2] || it[2] === persona) }));
    nav.querySelectorAll("a").forEach(a => a.remove());
    nav.insertAdjacentHTML("afterbegin", groups.map(g =>
      `<a href="#${g.items[0][0]}" data-group="${g.id}" data-sec="${g.items[0][0]}">${(typeof ICONS !== "undefined" && ICONS[g.icon]) || ""} ${g.label}</a>`).join(""));
    nav.querySelectorAll("a[data-group]").forEach(a => {
      a.onclick = e => {
        e.preventDefault();
        const g = groups.find(x => x.id === a.dataset.group), list = members(g);
        const sec = (last[g.id] && list.some(([s]) => s === last[g.id])) ? last[g.id] : (list[0] || g.items[0])[0];
        go(sec); history.replaceState(null, "", "#" + sec);
      };
    });
    const main = document.querySelector(".dash-main");
    tabs = document.getElementById("dash-tabs");
    if (!tabs && main) {
      tabs = document.createElement("div"); tabs.id = "dash-tabs"; tabs.className = "dash-tabs"; tabs.hidden = true;
      tabs.setAttribute("role", "tablist");
      const first = main.querySelector(":scope > section");
      main.insertBefore(tabs, first || null);
    }
    if (tabs) tabs.onclick = e => {
      const b = e.target.closest("button[data-sec]"); if (!b) return;
      go(b.dataset.sec); history.replaceState(null, "", "#" + b.dataset.sec);
    };
  }

  /* در نوار افقی (موبایل) آیتم فعال را بدون جابه‌جایی عمودی صفحه در دید نگه می‌دارد */
  function reveal(box, el) {
    if (!box || !el || box.scrollWidth <= box.clientWidth + 1) return;
    const r = el.getBoundingClientRect(), b = box.getBoundingClientRect();
    if (r.left < b.left || r.right > b.right) box.scrollLeft += (r.left + r.width / 2) - (b.left + b.width / 2);
  }

  /* بعد از هر نمایش بخش: گروه فعال در منو و زبانه‌های همان گروه */
  function sync(sec) {
    if (!nav) return;
    const g = groupOf(sec);
    nav.querySelectorAll("a[data-group]").forEach(a => a.classList.toggle("active", !!g && a.dataset.group === g.id));
    reveal(nav, nav.querySelector("a[data-group].active"));
    if (!tabs) return;
    const list = g ? members(g) : [];
    if (g) last[g.id] = sec;
    tabs.hidden = list.length < 2;
    tabs.innerHTML = list.length < 2 ? "" : list.map(([s, label]) =>
      `<button type="button" role="tab" data-sec="${s}" class="${s === sec ? "on" : ""}" aria-selected="${s === sec}">${label}</button>`).join("");
    reveal(tabs, tabs.querySelector("button.on"));
  }
  return { mount, sync, groupOf: sec => (groupOf(sec) || {}).id || "" };
})();
