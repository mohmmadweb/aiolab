<?php
/* طبقه‌بندی پویا: نوع شرکت/آزمایشگاه، گروه (حوزه)، ویژگی‌های پارامتریک هر دسته‌ی محصول، تعریف محصول/دستگاه، برند، نوع مدرک
   - همه از «تنظیمات آیولب ← طبقه‌بندی» ویرایش می‌شوند (گزینه‌ی aio_tax)؛ مقدار اولیه از data/taxonomy.json (همان پیش‌فرض دمو).
   - دسته‌های محصول همان دسته‌های «محصولات ← دسته‌ها» (aio_product_cat) هستند؛ اینجا فقط ویژگی‌های هر دسته تعریف می‌شود.
   - شرکت‌ها می‌توانند برند/دستگاه تازه پیشنهاد دهند (aio_tax_proposals)؛ مدیر در همین زبانه تأیید یا رد می‌کند.
   - خروجی عمومی: AIO_TAX با همان شکل AIO_TAX_DEFAULT دمو؛ AIO_PRODUCT_CATS هم با ویژگی‌ها (fields) تکمیل می‌شود. */
defined('ABSPATH') || exit;

const AIO_TAX_ASKS = ['products' => 'محصولات', 'brands' => 'نماینده‌ی کدام برندها', 'repairs' => 'خدمات تعمیر'];
const AIO_TAX_KINDS = ['test' => 'آزمایش / کیت', 'device' => 'دستگاه', 'supply' => 'مصرفی', 'software' => 'نرم‌افزار', 'service' => 'خدمت'];

function aio_tax_defaults(): array
{
    static $d = null;
    if ($d === null) $d = json_decode((string) @file_get_contents(AIO_DIR . 'data/taxonomy.json'), true) ?: [];
    return $d;
}

/* مقدار اولیه‌ی تنظیمات از پیش‌فرض دمو (یک‌بار) */
add_action('init', function () {
    if (get_option('aio_tax') !== false) return;
    $d = aio_tax_defaults();
    $ct = array_map(fn($t) => ['id' => $t['id'], 'name' => $t['name'], 'desc' => $t['desc'] ?? '',
        'ask_products' => in_array('products', $t['asks'] ?? [], true) ? 1 : 0, 'ask_brands' => in_array('brands', $t['asks'] ?? [], true) ? 1 : 0,
        'ask_repairs' => in_array('repairs', $t['asks'] ?? [], true) ? 1 : 0], $d['companyTypes'] ?? []);
    $cf = array_map(fn($c) => ['cat' => $c['id'], 'fields' => array_map(fn($f) => ['key' => $f['key'], 'label' => $f['label'], 'type' => $f['type'],
        'unit' => $f['unit'] ?? '', 'options' => implode('، ', $f['options'] ?? [])], $c['fields'] ?? [])], $d['categories'] ?? []);
    add_option('aio_tax', [
        'company_types' => $ct, 'lab_types' => $d['labTypes'] ?? [], 'groups' => $d['groups'] ?? [], 'cat_fields' => $cf,
        'items' => $d['items'] ?? [], 'brands' => $d['brands'] ?? [], 'doc_kinds' => implode("\n", $d['docKinds'] ?? []),
    ], '', false);
}, 6);

function aio_tax_raw(): array { return (array) get_option('aio_tax', []); }

/** طبقه‌بندی با شکل دمو (AIO_TAX) */
function aio_tax(): array
{
    $t = aio_tax_raw();
    $cats = function_exists('aio_catalog') ? aio_catalog('aio_product_cat', ['icon', 'color', 'bg']) : [];
    $fieldsOf = [];
    foreach ((array) ($t['cat_fields'] ?? []) as $cf) {
        $fieldsOf[$cf['cat'] ?? ''] = array_values(array_filter(array_map(function ($f) {
            if (empty($f['label'])) return null;
            $o = ['key' => $f['key'] ?: sanitize_key($f['label']), 'label' => $f['label'], 'type' => in_array($f['type'] ?? '', ['text', 'number', 'select'], true) ? $f['type'] : 'text'];
            if (!empty($f['unit'])) $o['unit'] = $f['unit'];
            if ($o['type'] === 'select') $o['options'] = array_values(array_filter(array_map('trim', preg_split('/[،,\n]/u', (string) ($f['options'] ?? '')))));
            return $o;
        }, (array) ($cf['fields'] ?? []))));
    }
    foreach ($cats as &$c) $c['fields'] = $fieldsOf[$c['id']] ?? [];
    unset($c);
    $clean = fn($list, $keys) => array_values(array_filter(array_map(function ($x) use ($keys) {
        if (empty($x['id']) || empty($x['name'])) return null;
        $o = [];
        foreach ($keys as $k) if (isset($x[$k]) && $x[$k] !== '') $o[$k] = (string) $x[$k];
        return $o;
    }, (array) $list)));
    return [
        'companyTypes' => array_values(array_filter(array_map(function ($x) {
            if (empty($x['id']) || empty($x['name'])) return null;
            $asks = array_keys(array_filter(['products' => !empty($x['ask_products']), 'brands' => !empty($x['ask_brands']), 'repairs' => !empty($x['ask_repairs'])]));
            return ['id' => (string) $x['id'], 'name' => (string) $x['name'], 'desc' => (string) ($x['desc'] ?? ''), 'asks' => $asks];
        }, (array) ($t['company_types'] ?? [])))),
        'labTypes' => $clean($t['lab_types'] ?? [], ['id', 'name']),
        'groups' => $clean($t['groups'] ?? [], ['id', 'name']),
        'categories' => $cats,
        'items' => $clean($t['items'] ?? [], ['id', 'group', 'name', 'kind']),
        'brands' => $clean($t['brands'] ?? [], ['id', 'name', 'country']),
        'docKinds' => array_values(array_filter(array_map('trim', explode("\n", (string) ($t['doc_kinds'] ?? ''))))),
    ];
}

/* داده‌ی عمومی */
add_filter('aio_public_data', function ($d) {
    $tax = aio_tax();
    $d['AIO_TAX'] = $tax;
    if ($tax['categories']) $d['AIO_PRODUCT_CATS'] = $tax['categories'];
    return $d;
});
add_action('update_option_aio_tax', fn() => do_action('aio_data_changed'));
add_action('update_option_aio_tax_proposals', fn() => do_action('aio_data_changed'));

/* زبانه‌ی «طبقه‌بندی» در تنظیمات آیولب */
function aio_tax_group_options(): array
{
    $o = ['' => '—'];
    foreach ((array) (aio_tax_raw()['groups'] ?? []) as $g) if (!empty($g['id'])) $o[$g['id']] = $g['name'] ?? $g['id'];
    return $o;
}
function aio_tax_cat_options(): array
{
    $o = [];
    foreach (get_terms(['taxonomy' => 'aio_product_cat', 'hide_empty' => false]) ?: [] as $t) if (!is_wp_error($t)) $o[$t->slug] = $t->name;
    return $o;
}
add_filter('aio_settings_tabs_extra', function ($tabs) {
    $idname = ['id' => ['type' => 'text', 'label' => 'شناسه (لاتین، ثابت بماند)'], 'name' => ['type' => 'text', 'label' => 'نام']];
    $rep = fn($label, $item, $fields, $desc = '') => ['type' => 'repeater', 'label' => $label, 'item_label' => $item, 'title_key' => 'name', 'fields' => $fields, 'desc' => $desc];
    $tabs['taxonomy'] = ['title' => 'طبقه‌بندی', 'option' => 'aio_tax', 'fields' => [
        'tx_h' => ['type' => 'heading', 'label' => 'فهرست‌های پایه‌ی شرکت‌ها، آزمایشگاه‌ها و محصولات', 'desc' => 'این فهرست‌ها در فرم ثبت‌نام، پروفایل سازمان، فرم محصول و فیلترهای جستجو استفاده می‌شوند. شناسه‌ها در داده‌ها ذخیره شده‌اند؛ پس از استفاده شناسه را عوض نکنید (نام را می‌توانید). دسته‌های محصول از «محصولات ← دسته‌ها» مدیریت می‌شوند.'],
        'company_types' => $rep('نوع شرکت', 'نوع', $idname + ['desc' => ['type' => 'text', 'label' => 'توضیح کوتاه'],
            'ask_products' => ['type' => 'bool', 'label' => 'پروفایل «محصولات» را بپرسد', 'on_label' => 'بله'],
            'ask_brands' => ['type' => 'bool', 'label' => '«نماینده‌ی کدام برندها» را بپرسد', 'on_label' => 'بله'],
            'ask_repairs' => ['type' => 'bool', 'label' => '«خدمات تعمیر» را بپرسد', 'on_label' => 'بله']]),
        'lab_types' => $rep('نوع آزمایشگاه / مرکز', 'نوع', $idname),
        'groups' => $rep('گروه‌های محصول (حوزه‌ها)', 'گروه', $idname, 'شناسه‌ی هم‌نام با بخش‌های شغلی و دسته‌ی دوره‌ها، محصول را به آگهی‌ها و دوره‌های همان حوزه وصل می‌کند.'),
        'cat_fields' => ['type' => 'repeater', 'label' => 'ویژگی‌های پارامتریک هر دسته‌ی محصول', 'item_label' => 'دسته', 'title_key' => 'cat',
            'desc' => 'ویژگی‌های «انتخابی» فیلتر جستجوی آزمایشگاه‌ها هم می‌شوند.', 'fields' => [
            'cat' => ['type' => 'select', 'label' => 'دسته', 'options' => 'aio_tax_cat_options'],
            'fields' => ['type' => 'repeater', 'label' => 'ویژگی‌ها', 'item_label' => 'ویژگی', 'title_key' => 'label', 'fields' => [
                'key' => ['type' => 'text', 'label' => 'شناسه (لاتین)'], 'label' => ['type' => 'text', 'label' => 'عنوان'],
                'type' => ['type' => 'select', 'label' => 'نوع', 'options' => ['text' => 'متن', 'number' => 'عدد', 'select' => 'انتخابی (فیلترپذیر)']],
                'unit' => ['type' => 'text', 'label' => 'واحد'], 'options' => ['type' => 'text', 'label' => 'گزینه‌ها (با ، جدا کنید)']]]]],
        'items' => $rep('تعریف محصولات و دستگاه‌ها', 'مورد', $idname + ['group' => ['type' => 'select', 'label' => 'گروه', 'options' => 'aio_tax_group_options'],
            'kind' => ['type' => 'select', 'label' => 'نوع', 'options' => AIO_TAX_KINDS]], 'دستگاه‌ها در «خدمات تعمیر»، «تجهیزات آزمایشگاه» و «یافتن تعمیرکار» استفاده می‌شوند.'),
        'brands' => $rep('برندها و سازندگان', 'برند', $idname + ['country' => ['type' => 'text', 'label' => 'کشور']]),
        'doc_kinds' => ['type' => 'lines', 'label' => 'انواع مدارک سازمان‌ها (هر مورد یک خط)', 'rows' => 7, 'width' => 'half'],
        'proposals_h' => ['type' => 'heading', 'label' => 'پیشنهادهای شرکت‌ها', 'desc' => 'برند یا محصول/دستگاهی که شرکت‌ها در فرم‌ها اضافه کرده‌اند و هنوز در فهرست رسمی نیست. فهرست در پایین همین صفحه است.'],
    ]];
    return $tabs;
});

/* ---------- پیشنهادهای شرکت‌ها ---------- */
function aio_tax_proposals(): array { return array_values((array) get_option('aio_tax_proposals', [])); }

add_action('rest_api_init', function () {
    register_rest_route(AIO_NS, '/tax/propose', ['methods' => 'POST', 'permission_callback' => fn() => is_user_logged_in(),
        'callback' => function (WP_REST_Request $r) {
            if (!aio_rate_limit('taxp' . get_current_user_id(), 30, HOUR_IN_SECONDS)) return aio_err('درخواست‌ها زیاد است؛ کمی بعد تلاش کنید.', 429);
            $kind = sanitize_key((string) $r->get_param('kind'));
            if (!in_array($kind, ['brands', 'items'], true)) return aio_err('نوع پیشنهاد نامعتبر است.');
            $it = (array) $r->get_param('item');
            $name = aio_clean_text((string) ($it['name'] ?? ''), 80);
            if (mb_strlen($name) < 2) return aio_err('نام را کامل بنویسید.');
            $all = aio_tax_proposals();
            foreach ($all as $p) if ($p['kind'] === $kind && $p['item']['name'] === $name) return aio_ok(['dup' => true]);
            $item = ['name' => $name];
            if ($kind === 'items') { $item['group'] = sanitize_key((string) ($it['group'] ?? '')); $item['kind'] = isset(AIO_TAX_KINDS[$it['kind'] ?? '']) ? $it['kind'] : 'device'; }
            $u = wp_get_current_user();
            $all[] = ['id' => (int) (microtime(true) * 1000), 'kind' => $kind, 'item' => $item, 'by' => $u->display_name, 'uid' => $u->ID, 'status' => 'pending', 'date' => current_time('mysql')];
            update_option('aio_tax_proposals', array_slice($all, -300), false);
            return aio_ok(['queued' => true]);
        }]);
});

/** شناسه‌ی لاتین برای مورد تازه */
function aio_tax_new_id(string $name, array $list): string
{
    $b = sanitize_title(preg_replace('/[^A-Za-z0-9\- ]+/', '', $name)) ?: 'x' . substr(md5($name), 0, 6);
    $ids = array_column($list, 'id');
    $id = $b; $i = 2;
    while (in_array($id, $ids, true)) $id = $b . '-' . $i++;
    return $id;
}

/* تأیید / رد پیشنهاد از پیشخوان */
add_action('admin_post_aio_tax_proposal', function () {
    if (!current_user_can('manage_options') || !check_admin_referer('aio_tax_proposal')) wp_die('دسترسی ندارید');
    $id = (int) ($_POST['pid'] ?? 0); $ok = ($_POST['act'] ?? '') === 'ok';
    $all = aio_tax_proposals();
    foreach ($all as &$p) {
        if ((int) $p['id'] !== $id || $p['status'] !== 'pending') continue;
        $p['status'] = $ok ? 'approved' : 'rejected';
        if ($ok) {
            $t = aio_tax_raw(); $k = $p['kind'];
            $list = (array) ($t[$k] ?? []);
            if (!in_array($p['item']['name'], array_column($list, 'name'), true)) {
                $row = ['id' => aio_tax_new_id($p['item']['name'], $list), 'name' => $p['item']['name']];
                if ($k === 'items') $row += ['group' => $p['item']['group'] ?? '', 'kind' => $p['item']['kind'] ?? 'device'];
                if ($k === 'brands') $row['country'] = '';
                $list[] = $row; $t[$k] = $list; update_option('aio_tax', $t);
            }
        }
    }
    unset($p);
    update_option('aio_tax_proposals', $all, false);
    wp_safe_redirect(admin_url('admin.php?page=aio-settings&tab=taxonomy&proposal=' . ($ok ? 'ok' : 'no')));
    exit;
});

/* فهرست پیشنهادها زیر فرم زبانه‌ی طبقه‌بندی */
add_action('aio_settings_after_form', function ($tab) {
    if ($tab !== 'taxonomy') return;
    $pend = array_filter(aio_tax_proposals(), fn($p) => $p['status'] === 'pending');
    echo '<div class="aio-card" style="margin-top:18px"><h2>پیشنهادهای در انتظار</h2>';
    if (!$pend) { echo '<p>پیشنهاد تازه‌ای نیست.</p></div>'; return; }
    echo '<table class="widefat striped"><thead><tr><th>نوع</th><th>مقدار</th><th>پیشنهاددهنده</th><th></th></tr></thead><tbody>';
    foreach ($pend as $p) {
        $kind = $p['kind'] === 'brands' ? 'برند' : 'محصول / دستگاه';
        $g = $p['kind'] === 'items' && !empty($p['item']['group']) ? ' (' . esc_html(aio_tax_group_options()[$p['item']['group']] ?? $p['item']['group']) . ')' : '';
        echo '<tr><td>' . esc_html($kind) . '</td><td><b>' . esc_html($p['item']['name']) . '</b>' . $g . '</td><td>' . esc_html($p['by']) . '</td><td>';
        foreach (['ok' => 'تأیید و افزودن', 'no' => 'رد'] as $a => $l) {
            echo '<form method="post" action="' . esc_url(admin_url('admin-post.php')) . '" style="display:inline">';
            wp_nonce_field('aio_tax_proposal');
            echo '<input type="hidden" name="action" value="aio_tax_proposal"><input type="hidden" name="pid" value="' . (int) $p['id'] . '"><input type="hidden" name="act" value="' . $a . '">'
                . '<button class="button' . ($a === 'ok' ? ' button-primary' : '') . '">' . esc_html($l) . '</button></form> ';
        }
        echo '</td></tr>';
    }
    echo '</tbody></table></div>';
});

/* ---------- دور ۶ (۱۴۰۵/۰۹): بخش‌های فعال تازه (سرولوژی، HPLC و…) به فهرست ذخیره‌شده اضافه می‌شود؛ ویرایش‌های مدیر دست نمی‌خورد ---------- */
add_action('init', function () {
    if ((int) get_option('aio_r6_tax', 0) >= 1) return;
    update_option('aio_r6_tax', 1);
    $t = get_option('aio_tax');
    if (!is_array($t)) return;
    $groups = array_values((array) ($t['groups'] ?? []));
    $have = array_column($groups, 'id');
    $add = array_values(array_filter(aio_tax_defaults()['groups'] ?? [], fn($g) => !in_array($g['id'], $have, true)));
    if (!$add) return;
    $at = array_search('general', $have, true);
    $at = $at === false ? count($groups) : $at;
    array_splice($groups, $at, 0, array_map(fn($g) => ['id' => $g['id'], 'name' => $g['name']], $add));
    $t['groups'] = $groups;
    update_option('aio_tax', $t);
    do_action('aio_data_changed');
}, 25);
