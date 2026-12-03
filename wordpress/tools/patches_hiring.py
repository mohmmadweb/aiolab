"""وصله‌های جریان استخدام (۱۴۰۵/۰۹) — در page_patches.py ادغام می‌شود.
نمای قیف کامل فرایند استخدام (AppUI.employer در #ats) زیر «آگهی‌های من و متقاضیان»، جمع‌شده."""
EXTRA = {
    "employer": [
        ('''      <div id="jobs-list"></div>
    </section>''',
         '''      <div id="jobs-list"></div>
      <details class="panel ats-all" id="ats-all">
        <summary><b>نمای قیف کامل همه‌ی متقاضیان</b> <small class="muted">روند روزانه، توزیع تطبیق و همه‌ی درخواست‌ها در یک جدول</small></summary>
        <div id="ats"></div>
      </details>
    </section>'''),
    ],
}
