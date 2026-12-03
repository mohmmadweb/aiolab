/* پنل شرکت/آزمایشگاه: «اسپانسری چالش علمی» — فقط برای چالش‌های موجود آموزشگاه‌ها */
(window.EMP_SECTIONS = window.EMP_SECTIONS || []).push(ctx => {
  const el = document.getElementById("org-sponsor");
  if (!el || typeof ChallengeSponsor === "undefined") return;
  const labs = ((ctx && ctx.me) || window.AIO_ME || {}).labs || [];
  const org = labs.find(l => l.status === "publish") || labs[0];
  if (!org) { el.innerHTML = '<div class="empty-inline">ابتدا سازمان خود را در «دفتر اصلی (لوکیشن)» ثبت کنید؛ درخواست اسپانسری به نام سازمان ثبت می‌شود.</div>'; return; }
  const draw = () => ChallengeSponsor.mount(el, org.id);
  draw();
  /* بعد از هر پاسخ سرور (AIO_ME تازه) دوباره رسم شود تا وضعیت درخواست‌ها به‌روز باشد */
  el.addEventListener("click", ev => { if (ev.target.closest("[data-sp-send]")) setTimeout(draw, 1200); });
});
