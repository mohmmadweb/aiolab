/* ==========================================
   آیولب (وردپرس) — بخش‌های «بازار» در پنل شرکت/آزمایشگاه
   استعلام‌ها، معرفی محصول جدید (شرکت)، آگهی تبلیغاتی (شرکت)، یافتن محصول و تعمیرکار (آزمایشگاه) /
   آزمایشگاه‌ها و مشتریان (شرکت)، کارت‌های ویزیت و چک‌لیست پیشخوان — همه از OrgPanel در marketplace.js
   ========================================== */
(window.EMP_SECTIONS = window.EMP_SECTIONS || []).push(ctx => {
  if (typeof OrgPanel === "undefined") return;
  const mount = (id, fn) => {
    const el = document.getElementById(id);
    if (!el || el.dataset.mk) return;
    el.dataset.mk = "1";
    try { fn(el); } catch (err) { console.error(err); }
  };
  mount("ov-checklist", OrgPanel.checklist);
  mount("org-inquiries", OrgPanel.inquiries);
  mount("org-market", OrgPanel.market);
  mount("org-cards", OrgPanel.cards);
  if (ctx.isCo) {
    mount("org-launch", OrgPanel.launch);
    mount("org-ads", OrgPanel.ads);
  }
});
