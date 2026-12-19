document.addEventListener("DOMContentLoaded", () => {
  renderFaq("");
  document.getElementById("faq-q").addEventListener("input", e => renderFaq(e.target.value.trim()));
});

/* آزمایشگاه و شرکت: پرسش‌های مربوط به مراکز و کارفرمایان اول می‌آید */
const FAQ_ORG = new URLSearchParams(location.search).get("for") === "org" || (typeof Auth !== "undefined" && ["lab", "company"].includes(Auth.persona));
const faqRank = c => FAQ_ORG && /کارفرما|آزمایشگاه|مرکز|شرکت/.test(c.cat) ? 0 : 1;
function renderFaq(q) {
  const data = AIO_FAQ.slice().sort((a, b) => faqRank(a) - faqRank(b)).map(c => ({
    cat: c.cat,
    items: c.items.filter(it => !q || it.q.includes(q) || it.a.includes(q))
  })).filter(c => c.items.length);

  document.getElementById("faq-nav").innerHTML = data.map((c, i) =>
    `<a href="#cat-${i}">${c.cat} <span>${fa(c.items.length)}</span></a>`).join("");

  document.getElementById("faq-main").innerHTML = data.length ? data.map((c, i) => `
    <section class="faq-block" id="cat-${i}">
      <h2>${c.cat}</h2>
      ${c.items.map((it, k) => `
        <details class="faq-item" ${q ? "open" : (i === 0 && k === 0 ? "open" : "")}>
          <summary>${it.q}</summary>
          <div class="fa-body">${it.a}</div>
        </details>`).join("")}
    </section>`).join("")
    : `<div class="empty-state"><b>نتیجه‌ای یافت نشد</b>عبارت دیگری را جستجو کنید.</div>`;
}
