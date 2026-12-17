/* خدمات: ۱) شما کدام هستید؟ ۲) دسته‌ی خدمت ۳) جزئیات و سفارش */
let activePayer = "seeker";
document.addEventListener("DOMContentLoaded", () => {
  activePayer = { lab: "lab", company: "supplier" }[Auth.persona] || "seeker";
  const g = serviceGroup(location.hash.slice(1));   /* لینک مستقیم: ‎/services/#resume */
  if (g) activePayer = g.payer;
  draw(g && g.id);
});
window.addEventListener("hashchange", () => { const g = serviceGroup(location.hash.slice(1)); if (g) { activePayer = g.payer; draw(g.id); } });

function draw(open) {
  const payers = AIO_PAYERS.filter(p => servicesFor(p.id).length);
  if (payers.length && !payers.some(p => p.id === activePayer)) activePayer = payers[0].id;
  document.getElementById("payer-tabs").innerHTML = payers.map(p => `<button class="payer-tab ${p.id === activePayer ? "on" : ""}" onclick="activePayer='${p.id}';draw()">
      ${ICONS[p.icon] || ICONS.flask}<span>${p.short || p.name}</span></button>`).join("");
  serviceMenu(document.getElementById("svc-groups"), groupsFor(activePayer), open);
}
