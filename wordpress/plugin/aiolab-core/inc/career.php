<?php
/* عنوان‌های شغلی و بارم ۱۰۰۰ امتیازی (مسیر ارتقای شغلی) — قابل ویرایش از «تنظیمات آیولب ← مسیر شغلی و بارم».
   پیش‌فرض‌ها از data/career.json (خروجی assets/js/career.js دمو) خوانده می‌شوند. */
defined('ABSPATH') || exit;

function aio_career_defaults(): array
{
    static $d = null;
    if ($d === null) $d = json_decode((string) @file_get_contents(AIO_DIR . 'data/career.json'), true) ?: ['tables' => [], 'roles' => []];
    return $d;
}
add_filter('default_option_aio_career', fn() => aio_career_defaults());

function aio_career_cfg(): array
{
    $o = get_option('aio_career');
    $d = aio_career_defaults();
    return ['tables' => !empty($o['tables']) ? $o['tables'] : $d['tables'], 'roles' => !empty($o['roles']) ? $o['roles'] : $d['roles']];
}

function aio_career_table_options(): array
{
    $o = [];
    foreach (aio_career_cfg()['tables'] as $t) if (!empty($t['id'])) $o[$t['id']] = $t['name'] ?? $t['id'];
    return $o;
}

add_filter('aio_settings_tabs_extra', function ($tabs) {
    $sums = [];
    foreach (aio_career_cfg()['tables'] as $t) {
        $s = array_sum(array_map(fn($r) => (int) ($r['w'] ?? 0), (array) ($t['rows'] ?? [])));
        $sums[] = ($t['name'] ?? '') . ': ' . aio_fa($s) . ($s === 1000 ? '' : ' (باید ۱۰۰۰ شود)');
    }
    $text = fn($l) => ['type' => 'text', 'label' => $l];
    $tabs['career'] = ['title' => 'مسیر شغلی و بارم', 'option' => 'aio_career', 'fields' => [
        'cr_h1' => ['type' => 'heading', 'label' => 'بارم ۱۰۰۰ امتیازی هر بخش', 'desc' => 'هر ردیف سهمی از ۱۰۰۰ امتیاز دارد و با نمره‌ی آزمونی که انتخاب می‌کنید پر می‌شود. ردیف بدون آزمون با «آزمون به‌زودی» نمایش داده می‌شود. جمع فعلی — ' . implode('، ', $sums)],
        'tables' => ['type' => 'repeater', 'label' => 'جدول‌های بارم', 'item_label' => 'جدول', 'title_key' => 'name', 'fields' => [
            'id' => $text('شناسه (لاتین، ثابت بماند)'), 'name' => $text('نام جدول'),
            'rows' => ['type' => 'repeater', 'label' => 'بخش‌ها', 'item_label' => 'بخش', 'title_key' => 'name', 'fields' => [
                'name' => $text('نام بخش'), 'w' => ['type' => 'number', 'label' => 'بارم'],
                'exam' => ['type' => 'post', 'post_type' => 'aio_exam', 'label' => 'آزمونی که امتیاز را پر می‌کند'],
                'cat' => ['type' => 'select', 'label' => 'دسته‌ی دوره‌های جبرانی', 'options' => 'terms:aio_course_cat']]]]],
        'cr_h2' => ['type' => 'heading', 'label' => 'عنوان‌های شغلی', 'desc' => 'رده‌ها، بخش‌های مرتبط (برای پیشنهاد مهارت و دستگاه در رزومه‌ساز)، پست بعدی و جدول بارم هر عنوان. شناسه‌ها را از «رزومه و تطبیق» ببینید.'],
        'roles' => ['type' => 'repeater', 'label' => 'عنوان‌ها', 'item_label' => 'عنوان', 'title_key' => 'id', 'fields' => [
            'id' => ['type' => 'select', 'label' => 'عنوان شغلی', 'options' => 'terms:aio_role'],
            'table' => ['type' => 'select', 'label' => 'جدول بارم', 'options' => 'aio_career_table_options'],
            'next' => ['type' => 'select', 'label' => 'پست بعدی در مسیر ارتقا', 'options' => 'terms:aio_role'],
            'v' => ['type' => 'lines', 'label' => 'رده‌های استاندارد مجاز (عدد رده، هر خط یکی)', 'rows' => 3],
            'grades' => ['type' => 'repeater', 'label' => 'رده‌های ویژه‌ی همین عنوان (جایگزین رده‌های استاندارد)', 'item_label' => 'رده', 'title_key' => 'name', 'fields' => [
                'id' => $text('شناسه (لاتین، ثابت بماند)'), 'name' => $text('نام رده'),
                'v' => ['type' => 'number', 'label' => 'عدد رده‌ی استاندارد معادل'],
                'depts' => ['type' => 'lines', 'label' => 'بخش‌ها اگر متفاوت است (شناسه، هر خط یکی)', 'rows' => 3],
                'table' => ['type' => 'select', 'label' => 'جدول بارم اگر متفاوت است', 'options' => 'aio_career_table_options']]],
            'depts' => ['type' => 'lines', 'label' => 'بخش‌های مرتبط (شناسه، هر خط یکی)', 'rows' => 4],
            'rel' => ['type' => 'lines', 'label' => 'عنوان‌های نزدیک (شناسه، هر خط یکی)', 'rows' => 4],
            'extra' => ['type' => 'lines', 'label' => 'مهارت یا دستگاه اضافه (شناسه، هر خط یکی)', 'rows' => 3],
            'courses' => ['type' => 'lines', 'label' => 'دوره‌های پیشنهادی (شماره‌ی دوره، هر خط یکی)', 'rows' => 3]]],
    ]];
    return $tabs;
});

/* خروجی عمومی: AIO_CAREER → career-wp.js روی پیش‌فرض‌های career.js می‌نشیند */
add_filter('aio_public_data', function ($d) {
    $c = aio_career_cfg();
    $ints = fn($a) => array_values(array_filter(array_map('intval', (array) $a)));
    $strs = fn($a) => array_values(array_filter(array_map('strval', (array) $a), 'strlen'));
    $tables = [];
    foreach ($c['tables'] as $t) {
        if (empty($t['id'])) continue;
        $tables[$t['id']] = ['name' => (string) ($t['name'] ?? ''), 'rows' => array_values(array_map(fn($r) => [
            'name' => (string) ($r['name'] ?? ''), 'w' => (int) ($r['w'] ?? 0), 'exam' => ((int) ($r['exam'] ?? 0)) ?: null, 'cat' => (string) ($r['cat'] ?? '')], (array) ($t['rows'] ?? [])))];
    }
    $roles = [];
    foreach ($c['roles'] as $r) {
        if (empty($r['id'])) continue;
        $x = ['v' => $ints($r['v'] ?? []), 'rel' => $strs($r['rel'] ?? []), 'depts' => $strs($r['depts'] ?? []), 'extra' => $strs($r['extra'] ?? []),
            'courses' => $ints($r['courses'] ?? []), 'next' => (string) ($r['next'] ?? ''), 'table' => (string) ($r['table'] ?? 'clinical')];
        foreach ((array) ($r['grades'] ?? []) as $g) {
            if (empty($g['id'])) continue;
            $x['grades'][] = array_filter(['id' => (string) $g['id'], 'name' => (string) ($g['name'] ?? ''), 'v' => (int) ($g['v'] ?? 4), 'depts' => $strs($g['depts'] ?? []), 'table' => (string) ($g['table'] ?? '')]);
        }
        $roles[$r['id']] = $x;
    }
    $d['AIO_CAREER'] = ['tables' => (object) $tables, 'roles' => (object) $roles];
    $d['AIO_SEC_PER_Q'] = aio_exam_cfg()['sec']['def'];
    return $d;
});

/* شروع رزومه از اطلاعات ثبت‌نام (عنوان شغلی و استان) تا وقتی کاربر رزومه را ذخیره کند */
add_filter('aio_me', function ($me, $uid) {
    if (is_array($me) && $uid) $me['seed'] = (object) (aio_umeta((int) $uid, 'resume_seed', []) ?: []);
    return $me;
}, 10, 2);

/* ---------- مهاجرت یک‌باره‌ی دور ۵ ---------- */
const AIO_R5_VER = 1;
add_action('init', function () {
    if ((int) get_option('aio_r5_ver', 0) >= AIO_R5_VER) return;
    update_option('aio_r5_ver', AIO_R5_VER);
    /* مراحل بعد از سفارش، دکمه و لینک مستقیم خدمات کارجو (فقط فیلدهای خالی) */
    $steps = json_decode((string) @file_get_contents(AIO_DIR . 'data/service-steps.json'), true) ?: [];
    foreach (get_posts(['post_type' => 'aio_service', 'post_status' => 'any', 'numberposts' => -1]) as $s) {
        $x = $steps[(string) aio_meta($s->ID, 'code', '')] ?? null;
        if (!$x) continue;
        foreach (['how', 'cta', 'open', 'note'] as $k) if (!empty($x[$k]) && !aio_meta($s->ID, $k, '')) aio_set_meta($s->ID, $k, $x[$k]);
    }
    /* متن‌هایی که هنوز همان پیش‌فرض قدیمی‌اند */
    $s = (array) get_option('aio_settings', []);
    $old = ['footer_about' => 'آیولب، پلتفرم تخصصی کاریابی و توسعه شغلی پرسنل آزمایشگاه‌های تشخیص طبی و پژوهشی ایران. اتصال هوشمند کارجویان و آزمایشگاه‌ها.'];
    $def = aio_default_settings();
    if (($s['footer_about'] ?? '') === $old['footer_about']) $s['footer_about'] = $def['footer_about'];
    foreach (['cs_text', 'seo_description', 'footer_about'] as $k) if (!empty($s[$k]) && is_string($s[$k])) $s[$k] = str_replace('کاریابی', 'استخدام', $s[$k]);
    update_option('aio_settings', $s);
    $t = get_option('aio_tests');
    if (is_array($t) && !empty($t['mbti_types'])) {
        foreach ($t['mbti_types'] as &$m) if (is_array($m['fit'] ?? null)) $m['fit'] = array_map(fn($f) => $f === 'پرستاری آزمایشگاه' ? 'بانک خون' : $f, $m['fit']);
        unset($m);
        update_option('aio_tests', $t);
    }
    do_action('aio_data_changed');
}, 30);
