"""وصله‌های جریان آموزشگاه و چالش علمی (۱۴۰۵/۰۹) — در page_patches.py ادغام می‌شود.
در وردپرس داده‌ی دانشجویان و درآمد واقعی است (نه نمونه) و دکمه‌ها برای نمایش حالت انتظار، خودشان را به تابع می‌دهند."""
EXTRA = {
    "teach": [
        (' <span class="chip">داده‌ی نمونه</span></p>', '</p>'),
        ('onclick="savePayout()"', 'onclick="savePayout(this)"'),
        ('onclick="saveOrgOffer()"', 'onclick="saveOrgOffer(this)"'),
    ],
}
