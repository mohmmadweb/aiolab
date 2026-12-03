/* آداپتورهای سرور پرسونای آموزشگاه (وردپرس) — پیش از challenges.js و academy-extra.js بارگذاری می‌شود
   CH_ADAPTER:   چالش علمی (داده‌ی عمومی AIO_CHALLENGES + AIO_ME.chEntries / chOwned / chSponsorReqs)
   ACAD_ADAPTER: رزرو نوبت‌های حضوری، پروفایل مدرس/آموزشگاه */
(function () {
  const me = () => window.AIO_ME || {};
  const pub = () => (typeof AIO_CHALLENGES !== "undefined" ? AIO_CHALLENGES : []);
  const ownOf = id => (me().chOwned || []).find(c => String(c.id) === String(id)) || null;

  window.CH_ADAPTER = {
    /* فهرست عمومی + چالش‌های خود آموزشگاه (پیش‌نویس، آخرین ویرایش، برندگان تازه) */
    list() {
      const map = new Map(pub().map(c => [String(c.id), Object.assign({}, c)]));
      (me().chOwned || []).forEach(c => map.set(String(c.id), Object.assign({}, map.get(String(c.id)) || {}, c)));
      return [...map.values()].sort((a, b) => b.id - a.id);
    },
    entries: () => me().chEntries || {},
    /* ورودیه: سفارش و درگاه؛ رایگان یا قبلاً پرداخت‌شده = بی‌درنگ */
    async pay(id) {
      const r = await API.post("challenges/" + id + "/pay");
      if (!r.paid && r.checkout) {
        toast("برای ارسال پاسخ، ورودیه را پرداخت کنید");
        setTimeout(() => { location.href = r.checkout; }, 900);
        return null;
      }
      return (me().chEntries || {})[id] || { paid: true };
    },
    async submit(id, text) {
      const t = String(text || "").trim();
      if (t.length < 20) throw new Error("پاسخ خیلی کوتاه است (حداقل ۲۰ نویسه)");
      await API.post("challenges/" + id + "/answer", { text: t });
      return (me().chEntries || {})[id];
    },
    submissions: id => (ownOf(id) || {}).submissions || [],
    saveChallenge: c => API.post("challenges", { challenge: c }),
    publishWinners: (id, wins) => API.post("challenges/" + id + "/winners", { winners: wins.map(w => ({ key: w.key, rank: w.rank, score: w.score })) }),
    sponsorAll() {
      const seen = new Set(), out = [];
      [...(me().chSponsorReqs || []), ...(me().chOwned || []).flatMap(c => c.sponsorRequests || [])].forEach(q => { if (!seen.has(String(q.id))) { seen.add(String(q.id)); out.push(q); } });
      return out;
    },
    sponsorAdd(r) {
      if (!r.challengeId) return Promise.reject(new Error("چالشی را که می‌خواهید اسپانسرش شوید انتخاب کنید (تعریف چالش فقط با آموزشگاه‌هاست)"));
      return API.post("challenges/" + r.challengeId + "/sponsor", r);
    },
    sponsorSet: () => null,
    sponsorDecide(rid, chId, approve) {
      const q = window.CH_ADAPTER.sponsorAll().find(x => String(x.id) === String(rid));
      const cid = (q && q.challengeId) || chId;
      return API.post("challenges/" + cid + "/sponsor/" + rid, { approve: !!approve });
    },
    ownerOf: c => c.owner || "آکادمی آیولب",
    url: (page, hash) => (P[page] || "/" + page + "/") + (hash ? "#" + hash : "")
  };

  window.ACAD_ADAPTER = {
    bookings: () => me().sessionBookings || [],
    addBooking: () => Promise.resolve(),
    async enrollSession(c, i, s) {
      const btn = window.event && window.event.target && window.event.target.closest ? window.event.target.closest("button") : null;
      const r = await busy(btn, () => API.post("courses/" + c.id + "/session", { index: i }));
      if (r.needPay) {
        toast("جای شما در این نوبت نگه داشته شد؛ برای قطعی شدن، پرداخت را تکمیل کنید");
        setTimeout(() => { location.href = r.checkout; }, 1100);
        return r;
      }
      const place = s.online ? "آنلاین" : [s.city, s.venue].filter(Boolean).join(" · ");
      toast(`جای شما در نوبت ${s.start || ""} (${place}) رزرو شد ✓`);
      return r;
    },
    profileGet: () => me().teacherProfile || null,
    profileSet: p => API.post("teach/profile", { profile: p }),
    loginUrl: () => (typeof loginUrl === "function" ? loginUrl() : P.login),
    courseUrl: (c, s) => (c.url || "/course/" + c.id + "/") + (s ? "#sessions" : "")
  };
})();
