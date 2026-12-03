/* ==========================================
   آیولب (وردپرس) — داشبورد کارجو: «آگهی آماده به کار» (۱۴۰۵/۰۹)
   نقش‌ها، شهرها، زمان آمادگی و پیام کوتاه؛ همراه رزومه در بانک رزومه‌ی آزمایشگاه‌ها و شرکت‌ها دیده می‌شود.
   محل کار فعلی از سوابق رزومه (هر نفر می‌تواند هم‌زمان در چند جا شاغل باشد).
   ========================================== */
const OtwAd = (() => {
  function render() {
    const host = document.getElementById("otw-ad"); if (!host) return;
    const me = ME() || {}, cv = me.cv || {}, on = !!me.otw;
    const saved = me.otwAd || {};
    const ad = {
      roles: (saved.roles && saved.roles.length ? saved.roles : (cv.targetRoles || [])).slice(),
      cities: (saved.cities && saved.cities.length ? saved.cities : (cv.city ? [cv.city] : [])).slice(),
      availability: saved.availability || cv.availability || "now", note: saved.note || ""
    };
    const cur = (cv.experience || []).filter(x => !x.end);
    const orgLink = x => {
      const o = x.orgId && typeof orgFull === "function" ? orgFull(x.orgId) : null;
      return o && o.url ? `<a href="${esc(o.url)}">${esc(x.orgName || o.name)}</a>` : esc(x.orgName || "");
    };
    host.innerHTML = `<div class="panel"><div class="form-grid">
        <div class="form-field full"><label>نقش‌هایی که آماده‌ی همکاری در آن هستید *</label>${TUI.picker({ multi: true, options: TUI.O.roles(), value: ad.roles, addLabel: "نقش", onChange: v => ad.roles = v })}</div>
        <div class="form-field full"><label>شهرها</label>${TUI.picker({ multi: true, options: TUI.O.cities(), value: ad.cities, addLabel: "شهر", onChange: v => ad.cities = v })}</div>
        <div class="form-field"><label>زمان آمادگی</label>${TUI.picker({ options: TUI.O.availability(), value: ad.availability, onChange: v => ad.availability = v })}</div>
        <div class="form-field full"><label>پیام کوتاه به کارفرما</label><textarea rows="2" maxlength="200" id="otw-note" placeholder="مثلاً: ۶ سال کار مستقل با Sysmex XN؛ شیفت عصر را ترجیح می‌دهم">${esc(ad.note)}</textarea></div>
      </div>
      <p class="muted" style="font-size:13px">محل کار فعلی شما (از رزومه): ${cur.length ? cur.map(orgLink).join("، ") + " — اگر هم‌زمان در چند جا کار می‌کنید، همه را در سوابق رزومه با «تا امروز» ثبت کنید."
        : 'ثبت نشده — در <a href="#resume" onclick="showSec(\'resume\')">رزومه</a> سابقه‌ی فعلی را با «تا امروز» اضافه کنید.'}</p>
      <div class="fb-actions"><button type="button" class="btn btn-primary" id="otw-save">${on ? "به‌روزرسانی آگهی" : "انتشار آگهی آماده به کار"}</button>
        ${on ? '<button type="button" class="btn btn-ghost" id="otw-off">برداشتن آگهی</button>' : ""}
        <span class="chip ${on ? "teal" : ""}">${on ? "فعال — کارفرمایان می‌بینند" : "غیرفعال"}</span></div></div>`;
    const after = msg => { if (typeof renderOTW === "function") renderOTW(); if (typeof initOnboard === "function") initOnboard(); render(); toast(msg); };
    host.querySelector("#otw-save").onclick = async ev => {
      ad.note = host.querySelector("#otw-note").value.trim();
      if (!ad.roles.length) return toast("حداقل یک نقش انتخاب کنید");
      try { await busy(ev.currentTarget, () => API.post("hiring/otw-ad", Object.assign({ on: true }, ad))); after("آگهی آماده به کار منتشر شد؛ همراه رزومه برای آزمایشگاه‌ها و شرکت‌ها دیده می‌شود"); } catch (_) {}
    };
    const off = host.querySelector("#otw-off");
    if (off) off.onclick = async ev => {
      try { await busy(ev.currentTarget, () => API.post("hiring/otw-ad", Object.assign({ on: false }, ad))); after("آگهی برداشته شد"); } catch (_) {}
    };
  }
  return { render };
})();

window.DASH_SECTIONS = window.DASH_SECTIONS || [];
window.DASH_SECTIONS.push(() => OtwAd.render());
