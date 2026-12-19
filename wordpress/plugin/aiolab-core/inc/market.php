<?php
/**
 * بازار (۱۴۰۵/۰۹) — نسخه‌ی سرور «بازار آزمایشگاه» دمو:
 * پروفایل گسترده‌ی سازمان (نوع شرکت، حوزه‌ها، نمایندگی، تعمیرات، تجهیزات، مدیرعامل، کاتالوگ، مدارک خصوصی)،
 * محصول پارامتریک (گروه، تعریف محصول، ویژگی‌ها، محصول جدید)، استعلام سازمان‌به‌سازمان، کارت ویزیت با دروازه‌ی اطلاعات تماس،
 * آگهی تبلیغاتی محصول (عادی/ویژه با سفارش R21/R22)، فهرست مشتریان شرکت و معرفی محصول جدید.
 *
 * اطلاعات تماس سازمان‌ها (تلفن، ایمیل، وب‌سایت، شبکه‌ها) در داده‌ی عمومی نیست؛ فقط برای خود سازمان، مدیر سایت
 * و سازمان‌هایی که کارت ویزیت پذیرفته‌شده با آن دارند در AIO_ME.market.contacts می‌آید.
 */
defined('ABSPATH') || exit;

const AIO_MK_INQ_KINDS = ['quote', 'demo', 'repair'];
const AIO_MK_LAUNCH_CH = ['badge' => '', 'notify' => 'R21', 'home' => 'R22', 'webinar' => ''];
const AIO_MK_AD_PLANS = ['normal' => 'R21', 'featured' => 'R22'];

require_once __DIR__ . '/market-seed.php';

/* ================================================================
   انواع نوشته: استعلام، کارت ویزیت، آگهی محصول
   ================================================================ */
add_action('init', function () {
    $private = ['public' => false, 'show_ui' => true, 'show_in_rest' => false, 'has_archive' => false, 'rewrite' => false, 'query_var' => false,
        'exclude_from_search' => true, 'publicly_queryable' => false, 'map_meta_cap' => true, 'capability_type' => 'post', 'supports' => ['title', 'editor']];
    register_post_type('aio_inquiry', $private + ['labels' => aio_cpt_labels('استعلام', 'استعلام‌ها'), 'show_in_menu' => 'edit.php?post_type=aio_lab',
        'capabilities' => ['create_posts' => 'do_not_allow']]);
    register_post_type('aio_card', $private + ['labels' => aio_cpt_labels('کارت ویزیت', 'کارت‌های ویزیت'), 'show_in_menu' => 'edit.php?post_type=aio_lab',
        'capabilities' => ['create_posts' => 'do_not_allow']]);
    register_post_type('aio_pad', $private + ['labels' => aio_cpt_labels('آگهی محصول', 'آگهی‌های محصولات'), 'show_in_menu' => 'edit.php?post_type=aio_product']);
}, 6);

/* ================================================================
   کمک‌ها
   ================================================================ */
function aio_mk_str($v, int $max = 80): string { return aio_clean_text(is_scalar($v) ? (string) $v : '', $max); }
function aio_mk_list($arr, int $max, int $len = 80): array
{
    $out = [];
    foreach ((array) $arr as $v) { $v = aio_mk_str($v, $len); if ($v !== '' && !in_array($v, $out, true)) $out[] = $v; }
    return array_slice($out, 0, $max);
}
function aio_mk_jdate(int $t = 0): string { return aio_jdate('Y/m/d', $t ?: time()); }

/** سازمان‌های متعلق به کاربر (مدیر سایت: همه) */
function aio_mk_my_orgs(int $uid): array
{
    if (!$uid) return [];
    $args = ['post_type' => 'aio_lab', 'post_status' => ['publish', 'pending', 'draft'], 'numberposts' => -1, 'fields' => 'ids'];
    if (!user_can($uid, 'edit_others_posts')) $args['author'] = $uid;
    return array_map('intval', get_posts($args));
}
function aio_mk_owns_org(int $uid, int $org): bool
{
    $p = get_post($org);
    if (!$p || $p->post_type !== 'aio_lab') return false;
    return (int) $p->post_author === $uid || user_can($uid, 'edit_others_posts');
}
function aio_mk_org_owner(int $org): int { return (int) get_post_field('post_author', $org); }
function aio_mk_org_name(int $org): string { return $org ? (string) get_the_title($org) : ''; }

/** نوع سازمان (lab|company) با همان منطق aio_lab_extra */
function aio_mk_org_type(int $id): string
{
    $t = (string) aio_meta($id, 'org_type', '');
    if ($t) return $t;
    return in_array((string) aio_meta($id, 'org_kind', ''), ['manufacturer', 'distributor', 'importer'], true) ? 'company' : 'lab';
}

/* ---------- پوشه‌ی خصوصی مدارک (دسترسی مستقیم بسته؛ دانلود فقط با REST برای صاحب و مدیر) ---------- */
function aio_mk_private_dir(): string
{
    $up = wp_upload_dir();
    $dir = trailingslashit($up['basedir']) . 'aio-private';
    if (!is_dir($dir)) {
        wp_mkdir_p($dir);
        @file_put_contents($dir . '/.htaccess', "Require all denied\nDeny from all\n");
        @file_put_contents($dir . '/index.php', "<?php // silence\n");
    }
    return $dir;
}

/* ================================================================
   داده‌ی گسترده‌ی سازمان
   ================================================================ */
function aio_mk_rows($rows, array $keys, int $max): array
{
    $out = [];
    foreach (array_slice((array) $rows, 0, $max) as $r) {
        if (!is_array($r)) continue;
        $x = [];
        foreach ($keys as $k => $len) $x[$k] = $len === 'int' ? max(1, min(99, (int) ($r[$k] ?? 1))) : aio_mk_str($r[$k] ?? '', $len);
        $out[] = $x;
    }
    return $out;
}

/** فیلدهای تازه‌ی سازمان؛ $full = برای صاحب/مدیر (مدارک با جزئیات) */
function aio_mk_org_extra(int $id, bool $full = false): array
{
    $ceo = (array) aio_meta($id, 'ceo', []);
    $att = (int) ($ceo['att'] ?? 0);
    $ceo_out = ['name' => (string) ($ceo['name'] ?? ''), 'title' => (string) ($ceo['title'] ?? ''), 'bio' => (string) ($ceo['bio'] ?? ''), 'linkedin' => (string) ($ceo['linkedin'] ?? '')];
    if ($att && ($u = wp_get_attachment_image_url($att, 'medium'))) { $ceo_out['img'] = $u; $ceo_out['att'] = $att; }
    $cats = [];
    foreach ((array) aio_meta($id, 'catalogs', []) as $c) {
        $a = (int) ($c['att'] ?? 0);
        $url = $a ? wp_get_attachment_url($a) : '';
        if (!$url && empty($c['sample'])) continue;
        $cats[] = ['name' => (string) ($c['name'] ?? ''), 'size' => (string) ($c['size'] ?? ''), 'url' => $url ?: null, 'att' => $a];
    }
    $docs = [];
    foreach ((array) aio_meta($id, 'documents', []) as $d) {
        $row = ['kind' => (string) ($d['kind'] ?? ''), 'status' => (string) ($d['status'] ?? 'pending')];
        if ($full) $row += ['id' => (string) ($d['id'] ?? ''), 'name' => (string) ($d['name'] ?? ''), 'size' => (string) ($d['size'] ?? ''), 'date' => (string) ($d['date'] ?? ''),
            'dl' => !empty($d['file']) ? 'market/doc/' . $id . '/' . ($d['id'] ?? '') : ''];
        $docs[] = $row;
    }
    $types = array_values((array) aio_meta($id, 'company_types', []));
    if (!$types) $types = ['manufacturer' => ['manufacturer'], 'importer' => ['importer'], 'distributor' => ['distributor']][(string) aio_meta($id, 'org_kind', '')] ?? [];
    return [
        'companyTypes' => $types, 'labType' => (string) aio_meta($id, 'lab_type', ''),
        'labTypes' => array_values(array_filter((array) aio_meta($id, 'lab_types', []))) ?: array_values(array_filter([(string) aio_meta($id, 'lab_type', '')])),
        'provinces' => array_values(array_filter((array) aio_meta($id, 'provinces', []))),
        'groups' => array_values((array) aio_meta($id, 'groups', [])), 'represents' => array_values((array) aio_meta($id, 'represents', [])),
        'repairs' => array_values((array) aio_meta($id, 'repairs', [])), 'equipment' => array_values((array) aio_meta($id, 'equipment', [])),
        'ceo' => (object) array_filter($ceo_out, fn($v) => $v !== ''), 'catalogs' => $cats, 'documents' => $docs,
    ];
}

/** اطلاعات تماس سازمان */
function aio_mk_contact(int $id): array
{
    $soc = [];
    foreach (['instagram', 'linkedin', 'telegram', 'aparat'] as $k) if ($v = (string) aio_meta($id, 'social_' . $k, '')) $soc[$k] = $v;
    return ['phone' => (string) aio_meta($id, 'phone', ''), 'email' => (string) aio_meta($id, 'email', ''), 'website' => (string) aio_meta($id, 'website', ''), 'socials' => (object) $soc];
}

/** سازمان‌هایی که کاربر اجازه‌ی دیدن اطلاعات تماسشان را دارد (کارت ویزیت پذیرفته‌شده) */
function aio_mk_contact_orgs(int $uid): array
{
    $mine = aio_mk_my_orgs($uid);
    if (!$mine) return [];
    $ids = [];
    foreach (aio_mk_cards_of($mine) as $c) {
        if ($c['status'] !== 'accepted') continue;
        $other = in_array($c['fromOrg'], $mine, true) ? $c['toOrg'] : $c['fromOrg'];
        if ($other && !in_array($other, $mine, true)) $ids[$other] = 1;
    }
    return array_keys($ids);
}
function aio_mk_can_see_contact(int $uid, int $org): bool
{
    if (!$uid) return false;
    if (user_can($uid, 'edit_others_posts') || aio_mk_owns_org($uid, $org)) return true;
    return in_array($org, aio_mk_contact_orgs($uid), true);
}

/* ================================================================
   محصول: فیلدهای پارامتریک و معرفی
   ================================================================ */
function aio_mk_product_extra(int $id): array
{
    $attrs = (array) aio_meta($id, 'attrs', []);
    return [
        'group' => (string) aio_meta($id, 'group', ''), 'item' => (string) aio_meta($id, 'item', ''), 'attrs' => (object) $attrs,
        'isNew' => (bool) aio_meta($id, 'is_new', 0), 'launched' => (string) aio_meta($id, 'launched', ''),
        'launchMsg' => (string) aio_meta($id, 'launch_msg', ''), 'webinar' => (string) aio_meta($id, 'webinar', ''),
    ];
}
function aio_mk_save_product_extra(int $id, array $d): void
{
    if (array_key_exists('group', $d)) aio_set_meta($id, 'group', aio_mk_str($d['group'], 60));
    if (array_key_exists('item', $d)) aio_set_meta($id, 'item', aio_mk_str($d['item'], 80));
    if (array_key_exists('attrs', $d)) {
        $a = [];
        foreach (array_slice((array) $d['attrs'], 0, 20, true) as $k => $v) {
            $k = preg_replace('/[^A-Za-z0-9_-]/', '', (string) $k);
            if ($k === '' || !is_scalar($v) || (string) $v === '') continue;
            $a[$k] = is_numeric($v) ? $v + 0 : aio_mk_str($v, 80);
        }
        aio_set_meta($id, 'attrs', $a);
    }
    if (array_key_exists('isNew', $d)) {
        aio_set_meta($id, 'is_new', !empty($d['isNew']) ? 1 : 0);
        if (!empty($d['isNew']) && !aio_meta($id, 'launched')) aio_set_meta($id, 'launched', aio_mk_jdate());
    }
}

/* ================================================================
   استعلام، کارت ویزیت، آگهی — قالب خروجی هم‌شکل دمو
   ================================================================ */
function aio_mk_inquiry_item(WP_Post $p): array
{
    $id = $p->ID;
    $from = (int) aio_meta($id, 'from_org', 0);
    return ['id' => $id, 'kind' => (string) aio_meta($id, 'kind', 'quote'), 'productId' => ((int) aio_meta($id, 'product_id', 0)) ?: null,
        'toOrg' => (int) aio_meta($id, 'to_org', 0), 'fromOrg' => $from ?: null, 'fromName' => (string) aio_meta($id, 'from_name', ''),
        'repair' => aio_meta($id, 'repair', null) ?: null, 'msg' => (string) $p->post_content, 'date' => aio_mk_jdate(get_post_time('U', true, $p)),
        'status' => (string) aio_meta($id, 'status', 'new'), 'reply' => (string) aio_meta($id, 'reply', '')];
}
function aio_mk_card_item(WP_Post $p): array
{
    $id = $p->ID;
    return ['id' => $id, 'fromOrg' => (int) aio_meta($id, 'from_org', 0), 'toOrg' => (int) aio_meta($id, 'to_org', 0), 'offer' => (string) $p->post_content,
        'productId' => ((int) aio_meta($id, 'product_id', 0)) ?: null, 'status' => (string) aio_meta($id, 'status', 'pending'),
        'date' => aio_mk_jdate(get_post_time('U', true, $p))];
}
function aio_mk_ad_item(WP_Post $p): array
{
    $id = $p->ID;
    return ['id' => $id, 'orgId' => (int) aio_meta($id, 'org_id', 0), 'productId' => (int) aio_meta($id, 'product_id', 0), 'title' => $p->post_title,
        'text' => (string) $p->post_content, 'offer' => (string) aio_meta($id, 'offer', ''), 'until' => (string) aio_meta($id, 'until', ''),
        'plan' => (string) aio_meta($id, 'plan', 'normal'), 'status' => $p->post_status === 'publish' ? (string) aio_meta($id, 'status', 'active') : 'inactive'];
}
function aio_mk_meta_in(string $type, string $key, array $vals, array $extra = []): array
{
    if (!$vals) return [];
    return get_posts(['post_type' => $type, 'post_status' => 'publish', 'numberposts' => 300, 'orderby' => 'date', 'order' => 'ASC',
        'meta_query' => [['key' => '_aio_' . $key, 'value' => array_map('strval', $vals), 'compare' => 'IN']]] + $extra);
}
function aio_mk_cards_of(array $orgs): array
{
    $seen = [];
    foreach (array_merge(aio_mk_meta_in('aio_card', 'from_org', $orgs), aio_mk_meta_in('aio_card', 'to_org', $orgs)) as $p) $seen[$p->ID] = aio_mk_card_item($p);
    ksort($seen);
    return array_values($seen);
}

/** آگهی‌های فعال عمومی (ویژه‌ها اول) */
function aio_mk_public_ads(): array
{
    $out = [];
    foreach (get_posts(['post_type' => 'aio_pad', 'post_status' => 'publish', 'numberposts' => 200, 'orderby' => 'date', 'order' => 'DESC']) as $p) {
        $a = aio_mk_ad_item($p);
        if ($a['status'] !== 'active' || get_post_status($a['productId']) !== 'publish' || get_post_status($a['orgId']) !== 'publish') continue;
        $out[] = $a;
    }
    usort($out, fn($a, $b) => (($b['plan'] === 'featured') <=> ($a['plan'] === 'featured')) ?: ($b['id'] <=> $a['id']));
    return $out;
}

/* ================================================================
   داده‌ی عمومی و AIO_ME
   ================================================================ */
/** پرسنل هر سازمان از روی سوابق رزومه‌ها (مثل لینکدین) — عمومی فقط نقش و فعلی/سابق، بدون نام */
function aio_mk_people_index(): array
{
    $idx = [];
    foreach (get_users(['role__in' => ['aio_seeker', 'aio_volunteer'], 'number' => 2000, 'fields' => 'ID', 'meta_query' => [['key' => 'aio_cv', 'compare' => 'EXISTS']]]) as $uid) {
        $cv = aio_umeta((int) $uid, 'cv', []);
        foreach ((array) ($cv['experience'] ?? []) as $x) {
            $o = (int) ($x['orgId'] ?? 0);
            if ($o) $idx[$o][] = ['role' => (string) ($x['role'] ?? ''), 'cur' => empty($x['end'])];
        }
    }
    return $idx;
}

add_filter('aio_public_data', function (array $d) {
    if (isset($d['AIO_LABS']) && is_array($d['AIO_LABS'])) {
        $people = aio_mk_people_index();
        foreach ($d['AIO_LABS'] as &$l) {
            if (empty($l['id'])) continue;
            $l = array_merge($l, aio_mk_org_extra((int) $l['id']));
            $l['people'] = array_slice($people[(int) $l['id']] ?? [], 0, 60);
            /* دروازه‌ی اطلاعات تماس: در داده‌ی عمومی نیست */
            $l['phone'] = ''; $l['email'] = ''; $l['website'] = ''; $l['socials'] = (object) [];
            $l['contactLocked'] = true;
        }
        unset($l);
    }
    if (isset($d['AIO_PRODUCTS']) && is_array($d['AIO_PRODUCTS'])) {
        foreach ($d['AIO_PRODUCTS'] as &$p) if (!empty($p['id'])) $p = array_merge($p, aio_mk_product_extra((int) $p['id']));
        unset($p);
    }
    $d['AIO_PRODUCT_ADS'] = aio_mk_public_ads();
    return $d;
});

add_filter('aio_me', function ($me, $uid) {
    if (!is_array($me) || !$uid) return $me;
    if (!empty($me['labs'])) foreach ($me['labs'] as &$l) if (!empty($l['id'])) $l = array_merge($l, aio_mk_org_extra((int) $l['id'], true));
    unset($l);
    if (!empty($me['products'])) foreach ($me['products'] as &$p) if (!empty($p['id'])) $p = array_merge($p, aio_mk_product_extra((int) $p['id']));
    unset($p);
    $mine = aio_mk_my_orgs($uid);
    $inq = [];
    foreach (array_merge(aio_mk_meta_in('aio_inquiry', 'to_org', $mine), aio_mk_meta_in('aio_inquiry', 'from_org', $mine),
        get_posts(['post_type' => 'aio_inquiry', 'post_status' => 'publish', 'numberposts' => 100, 'author' => $uid])) as $p) $inq[$p->ID] = aio_mk_inquiry_item($p);
    ksort($inq);
    $contacts = [];
    foreach (aio_mk_contact_orgs($uid) as $o) $contacts[$o] = aio_mk_contact($o);
    $cust = $launches = [];
    foreach ($mine as $o) {
        $c = (array) aio_meta($o, 'customers', []);
        if ($c) $cust[$o] = array_values($c);
        foreach (get_posts(['post_type' => 'aio_product', 'post_status' => ['publish', 'pending', 'draft'], 'numberposts' => -1, 'fields' => 'ids', 'meta_key' => '_aio_lab_id', 'meta_value' => (string) $o]) as $pid) {
            foreach ((array) aio_meta($pid, 'launches', []) as $ln) $launches[] = ['productId' => (int) $pid] + (array) $ln;
        }
    }
    $me['market'] = [
        'orgIds' => $mine, 'inquiries' => array_values($inq), 'cards' => $mine ? aio_mk_cards_of($mine) : [], 'contacts' => (object) $contacts,
        'ads' => $mine ? array_map('aio_mk_ad_item', get_posts(['post_type' => 'aio_pad', 'post_status' => ['publish', 'draft'], 'numberposts' => 100,
            'meta_query' => [['key' => '_aio_org_id', 'value' => array_map('strval', $mine), 'compare' => 'IN']]])) : [],
        'customers' => (object) $cust, 'launches' => $launches,
    ];
    return $me;
}, 10, 2);


/* ================================================================
   REST
   ================================================================ */
add_action('rest_api_init', function () {
    $user = fn() => is_user_logged_in();
    $emp = fn() => is_user_logged_in() && in_array(aio_user_role(), ['employer', 'admin'], true);
    $R = fn($m, $route, $cb, $perm) => register_rest_route(AIO_NS, $route, ['methods' => $m, 'callback' => $cb, 'permission_callback' => $perm]);

    $R('POST', '/market/org/(?P<id>\d+)', 'aio_mk_api_org', $emp);
    $R('POST', '/market/file', 'aio_mk_api_file', $emp);
    $R('GET', '/market/doc/(?P<org>\d+)/(?P<doc>[A-Za-z0-9]+)', 'aio_mk_api_doc', $user);
    $R('POST', '/market/product/(?P<id>\d+)', 'aio_mk_api_product', $emp);
    $R('POST', '/market/inquiry', 'aio_mk_api_inquiry', $user);
    $R('POST', '/market/inquiry/(?P<id>\d+)', 'aio_mk_api_inquiry_reply', $emp);
    $R('POST', '/market/card', 'aio_mk_api_card', $emp);
    $R('POST', '/market/card/(?P<id>\d+)', 'aio_mk_api_card_status', $emp);
    $R('GET', '/market/contact/(?P<id>\d+)', function ($r) {
        $id = (int) $r['id'];
        if (get_post_type($id) !== 'aio_lab') return aio_err('سازمان پیدا نشد.', 404);
        if (!aio_mk_can_see_contact(get_current_user_id(), $id)) return aio_err('اطلاعات تماس پس از پذیرش کارت ویزیت نمایش داده می‌شود.', 403);
        return aio_ok(['contact' => aio_mk_contact($id)]);
    }, $user);
    $R('POST', '/market/ad', 'aio_mk_api_ad', $emp);
    $R('DELETE', '/market/ad/(?P<id>\d+)', function ($r) {
        $p = get_post((int) $r['id']);
        if (!$p || $p->post_type !== 'aio_pad' || !aio_mk_owns_org(get_current_user_id(), (int) aio_meta($p->ID, 'org_id', 0))) return aio_err('آگهی پیدا نشد.', 404);
        wp_trash_post($p->ID);
        do_action('aio_data_changed');
        return aio_ok([], true);
    }, $emp);
    $R('POST', '/market/customers/(?P<org>\d+)', 'aio_mk_api_customers', $emp);
    $R('POST', '/market/launch', 'aio_mk_api_launch', $emp);
}, 20);

/** ذخیره‌ی فیلدهای تازه‌ی سازمان (پس از ذخیره‌ی پایه با /employer/org) */
function aio_mk_api_org(WP_REST_Request $r)
{
    $id = (int) $r['id'];
    $uid = get_current_user_id();
    if (!aio_mk_owns_org($uid, $id)) return aio_err('سازمان پیدا نشد.', 404);
    $d = (array) aio_p($r, 'org', []);
    if (array_key_exists('companyTypes', $d)) aio_set_meta($id, 'company_types', aio_mk_list($d['companyTypes'], 6, 60));
    if (array_key_exists('labTypes', $d)) { $lt = aio_mk_list($d['labTypes'], 10, 60); if ($lt) { aio_set_meta($id, 'lab_types', $lt); aio_set_meta($id, 'lab_type', $lt[0]); } }
    elseif (array_key_exists('labType', $d)) aio_set_meta($id, 'lab_type', aio_mk_str($d['labType'], 60));
    if (array_key_exists('groups', $d)) aio_set_meta($id, 'groups', aio_mk_list($d['groups'], 20, 60));
    if (array_key_exists('represents', $d)) aio_set_meta($id, 'represents', aio_mk_list($d['represents'], 30, 60));
    if (array_key_exists('repairs', $d)) aio_set_meta($id, 'repairs', array_values(array_filter(aio_mk_rows($d['repairs'], ['group' => 60, 'item' => 80, 'brand' => 60, 'models' => 120], 30), fn($x) => $x['item'] && $x['brand'])));
    if (array_key_exists('equipment', $d)) aio_set_meta($id, 'equipment', array_values(array_filter(aio_mk_rows($d['equipment'], ['group' => 60, 'item' => 80, 'brand' => 60, 'model' => 60, 'count' => 'int'], 50), fn($x) => $x['item'])));
    if (array_key_exists('ceo', $d)) {
        $c = (array) $d['ceo'];
        $ln = trim((string) ($c['linkedin'] ?? ''));
        if ($ln !== '' && !preg_match('#^https://[^\s<>"\']+$#', $ln)) return aio_err('لینک لینکدین باید با https:// شروع شود.', 422);
        $att = (int) ($c['att'] ?? 0);
        if ($att && !(get_post_type($att) === 'attachment' && ((int) get_post_field('post_author', $att) === $uid || current_user_can('edit_post', $att)))) $att = 0;
        if (!$att && !empty($c['img'])) $att = (int) (((array) aio_meta($id, 'ceo', []))['att'] ?? 0);
        aio_set_meta($id, 'ceo', array_filter(['name' => aio_mk_str($c['name'] ?? '', 80), 'title' => aio_mk_str($c['title'] ?? '', 60),
            'bio' => aio_clean_textarea($c['bio'] ?? '', 400), 'linkedin' => $ln ? esc_url_raw($ln) : '', 'att' => $att]));
    }
    if (array_key_exists('catalogs', $d)) {
        $old = [];
        foreach ((array) aio_meta($id, 'catalogs', []) as $c) $old[(int) ($c['att'] ?? 0) ?: ('s' . ($c['name'] ?? ''))] = $c;
        $out = [];
        foreach (array_slice((array) $d['catalogs'], 0, 10) as $c) {
            $a = (int) ($c['att'] ?? 0);
            if ($a && get_post_type($a) === 'attachment' && ((int) get_post_field('post_author', $a) === $uid || current_user_can('edit_post', $a))) {
                $out[] = ['att' => $a, 'name' => aio_mk_str($c['name'] ?? '', 120), 'size' => aio_mk_str($c['size'] ?? '', 30)];
            } elseif (!$a && isset($old['s' . ($c['name'] ?? '')])) $out[] = $old['s' . $c['name']];   /* کاتالوگ نمونه */
        }
        aio_set_meta($id, 'catalogs', $out);
    }
    if (array_key_exists('documents', $d)) {
        /* فقط حذف/نگه‌داشتن مدارک موجود؛ مدرک تازه از /market/file می‌آید و وضعیت را فقط مدیر سایت تغییر می‌دهد */
        $keep = array_filter(array_map(fn($x) => (string) ($x['id'] ?? ''), (array) $d['documents']));
        $docs = [];
        foreach ((array) aio_meta($id, 'documents', []) as $doc) {
            if (in_array((string) ($doc['id'] ?? ''), $keep, true)) $docs[] = $doc;
            elseif (!empty($doc['file'])) @unlink(aio_mk_private_dir() . '/' . basename((string) $doc['file']));
        }
        aio_set_meta($id, 'documents', $docs);
    }
    do_action('aio_data_changed');
    return aio_ok([], true);
}

/** بارگذاری کاتالوگ (عمومی) یا مدرک (خصوصی) */
function aio_mk_api_file(WP_REST_Request $r)
{
    $uid = get_current_user_id();
    if (!aio_rate_limit('mkfile' . $uid, 40, HOUR_IN_SECONDS)) return aio_err('تعداد بارگذاری‌ها زیاد است؛ کمی بعد دوباره تلاش کنید.', 429);
    $purpose = (string) aio_p($r, 'purpose', 'catalog');
    $org = (int) aio_p($r, 'org', 0);
    if (empty($_FILES['file']['name'])) return aio_err('فایلی انتخاب نشده است.');
    $size = (int) $_FILES['file']['size'];
    $sz = $size >= 1048576 ? aio_fa(number_format($size / 1048576, 1)) . ' مگابایت' : aio_fa((string) max(1, round($size / 1024))) . ' کیلوبایت';
    $name = aio_mk_str(wp_basename((string) $_FILES['file']['name']), 120);
    $mimes = ['pdf' => 'application/pdf', 'jpg|jpeg' => 'image/jpeg', 'png' => 'image/png', 'webp' => 'image/webp'];
    if ($purpose === 'document') {
        if (!aio_mk_owns_org($uid, $org)) return aio_err('سازمان پیدا نشد.', 404);
        if ($size > 10 * 1048576) return aio_err('حداکثر حجم هر فایل ۱۰ مگابایت است.');
        $ft = wp_check_filetype_and_ext($_FILES['file']['tmp_name'], $_FILES['file']['name'], $mimes);
        if (empty($ft['ext'])) return aio_err('فقط فایل PDF یا تصویر (JPG، PNG، WebP)');
        $docs = (array) aio_meta($org, 'documents', []);
        if (count($docs) >= 15) return aio_err('حداکثر ۱۵ مدرک.');
        $fid = wp_generate_password(16, false);
        $fname = $fid . '.' . $ft['ext'];
        if (!@move_uploaded_file($_FILES['file']['tmp_name'], aio_mk_private_dir() . '/' . $fname)) return aio_err('ذخیره‌ی فایل ناموفق بود.');
        $kinds = function_exists('aio_tax_list') ? array_column((array) aio_tax_list('docKinds'), 'name') : [];
        $kind = aio_mk_str(aio_p($r, 'kind', ''), 80) ?: 'سایر';
        $docs[] = ['id' => $fid, 'file' => $fname, 'name' => $name, 'size' => $sz, 'kind' => $kind, 'status' => 'pending', 'date' => aio_mk_jdate(), 'by' => $uid];
        aio_set_meta($org, 'documents', $docs);
        aio_notify_admin('مدرک تازه برای بررسی', '<p>«' . esc_html(get_the_title($org)) . '» مدرک «' . esc_html($kind) . '» را بارگذاری کرد.</p><p><a class="btn" href="' . esc_url(admin_url('edit.php?post_type=aio_lab&page=aio-org-docs')) . '">بررسی مدارک</a></p>');
        return aio_ok(['file' => ['id' => $fid, 'name' => $name, 'size' => $sz, 'kind' => $kind, 'status' => 'pending', 'date' => aio_mk_jdate(), 'dl' => 'market/doc/' . $org . '/' . $fid]], true);
    }
    $att = aio_handle_upload('file', $mimes, 10, $uid);
    if (is_wp_error($att)) return $att;
    return aio_ok(['file' => ['att' => $att, 'name' => $name, 'size' => $sz, 'url' => wp_get_attachment_url($att)]]);
}

/** دانلود مدرک خصوصی — فقط صاحب سازمان و مدیر سایت */
function aio_mk_api_doc(WP_REST_Request $r)
{
    $org = (int) $r['org'];
    $uid = get_current_user_id();
    if (!aio_mk_owns_org($uid, $org) && !current_user_can('edit_others_posts')) return aio_err('دسترسی ندارید.', 403);
    foreach ((array) aio_meta($org, 'documents', []) as $d) {
        if ((string) ($d['id'] ?? '') !== (string) $r['doc'] || empty($d['file'])) continue;
        $path = aio_mk_private_dir() . '/' . basename((string) $d['file']);
        if (!is_readable($path)) break;
        $ft = wp_check_filetype($path);
        nocache_headers();
        header('Content-Type: ' . ($ft['type'] ?: 'application/octet-stream'));
        header('Content-Disposition: attachment; filename="' . rawurlencode((string) $d['name']) . '"; filename*=UTF-8\'\'' . rawurlencode((string) $d['name']));
        header('Content-Length: ' . filesize($path));
        readfile($path);
        exit;
    }
    return aio_err('مدرک پیدا نشد.', 404);
}

function aio_mk_api_product(WP_REST_Request $r)
{
    $p = get_post((int) $r['id']);
    if (!$p || $p->post_type !== 'aio_product' || !aio_mk_owns_org(get_current_user_id(), (int) aio_meta($p->ID, 'lab_id', 0))) return aio_err('محصول پیدا نشد.', 404);
    aio_mk_save_product_extra($p->ID, (array) aio_p($r, 'extra', []));
    do_action('aio_data_changed');
    return aio_ok(['product' => array_merge(aio_product_item(get_post($p->ID)), aio_mk_product_extra($p->ID))], true);
}

function aio_mk_api_inquiry(WP_REST_Request $r)
{
    $uid = get_current_user_id();
    if (!aio_rate_limit('mkinq' . $uid, 30, HOUR_IN_SECONDS)) return aio_err('درخواست‌های زیادی فرستاده‌اید؛ کمی بعد دوباره تلاش کنید.', 429);
    $kind = (string) aio_p($r, 'kind', 'quote');
    if (!in_array($kind, AIO_MK_INQ_KINDS, true)) return aio_err('نوع درخواست نامعتبر است.');
    $to = (int) aio_p($r, 'toOrg', 0);
    if (get_post_type($to) !== 'aio_lab' || get_post_status($to) !== 'publish') return aio_err('سازمان مقصد پیدا نشد.', 404);
    $msg = aio_clean_textarea(aio_p($r, 'msg', ''), 800);
    if (mb_strlen(trim($msg)) < 5) return aio_err('چند کلمه توضیح بنویسید.', 422);
    $from = (int) aio_p($r, 'fromOrg', 0);
    if ($from && !aio_mk_owns_org($uid, $from)) $from = 0;
    if (!$from && in_array(aio_user_role(), ['employer'], true)) $from = (aio_mk_my_orgs($uid)[0] ?? 0);
    if ($from === $to) return aio_err('این سازمان خودتان است.');
    $pid = (int) aio_p($r, 'productId', 0);
    if ($pid && (get_post_type($pid) !== 'aio_product' || (int) aio_meta($pid, 'lab_id', 0) !== $to)) $pid = 0;
    $rep = aio_p($r, 'repair', null);
    $repair = is_array($rep) ? ['group' => aio_mk_str($rep['group'] ?? '', 60), 'item' => aio_mk_str($rep['item'] ?? '', 80), 'brand' => aio_mk_str($rep['brand'] ?? '', 60), 'model' => aio_mk_str($rep['model'] ?? '', 60)] : null;
    $fromName = $from ? aio_mk_org_name($from) : (string) wp_get_current_user()->display_name;
    $id = wp_insert_post(['post_type' => 'aio_inquiry', 'post_status' => 'publish', 'post_author' => $uid,
        'post_title' => (['quote' => 'استعلام قیمت', 'demo' => 'درخواست دمو', 'repair' => 'درخواست تعمیر'][$kind]) . ' — ' . $fromName . ' به ' . aio_mk_org_name($to), 'post_content' => $msg]);
    if (is_wp_error($id)) return aio_err('ثبت درخواست ناموفق بود.');
    foreach (['kind' => $kind, 'to_org' => $to, 'from_org' => $from, 'from_name' => $fromName, 'product_id' => $pid, 'repair' => $repair, 'status' => 'new'] as $k => $v) aio_set_meta($id, $k, $v);
    if ($owner = aio_mk_org_owner($to)) aio_notify($owner, '«' . $fromName . '» برای «' . aio_mk_org_name($to) . '» درخواست فرستاد.', aio_page_url('employer', '#inquiries'), 'آیولب', false, '');
    return aio_ok(['inquiry' => aio_mk_inquiry_item(get_post($id))], true);
}

function aio_mk_api_inquiry_reply(WP_REST_Request $r)
{
    $p = get_post((int) $r['id']);
    if (!$p || $p->post_type !== 'aio_inquiry' || !aio_mk_owns_org(get_current_user_id(), (int) aio_meta($p->ID, 'to_org', 0))) return aio_err('درخواست پیدا نشد.', 404);
    $reply = aio_clean_text(aio_p($r, 'reply', ''), 300);
    if ($reply === '') return aio_err('متن پاسخ را بنویسید.', 422);
    aio_set_meta($p->ID, 'reply', $reply);
    aio_set_meta($p->ID, 'status', 'answered');
    aio_notify((int) $p->post_author, '«' . aio_mk_org_name((int) aio_meta($p->ID, 'to_org', 0)) . '» به درخواست شما پاسخ داد.', aio_page_url('employer', '#inquiries'), 'آیولب', false, '');
    return aio_ok([], true);
}

function aio_mk_api_card(WP_REST_Request $r)
{
    $uid = get_current_user_id();
    if (!aio_rate_limit('mkcard' . $uid, 30, HOUR_IN_SECONDS)) return aio_err('کارت‌های زیادی فرستاده‌اید؛ کمی بعد دوباره تلاش کنید.', 429);
    $from = (int) aio_p($r, 'fromOrg', 0);
    if (!$from || !aio_mk_owns_org($uid, $from)) $from = (aio_mk_my_orgs($uid)[0] ?? 0);
    if (!$from) return aio_err('اول سازمان خود را ثبت کنید.', 422);
    $to = (int) aio_p($r, 'toOrg', 0);
    if (get_post_type($to) !== 'aio_lab' || get_post_status($to) !== 'publish') return aio_err('سازمان مقصد پیدا نشد.', 404);
    if ($to === $from) return aio_err('این سازمان خودتان است.');
    $offer = aio_clean_textarea(aio_p($r, 'offer', ''), 400);
    if (mb_strlen(trim($offer)) < 10) return aio_err('پیشنهادتان را در یک جمله بنویسید.', 422);
    $pid = (int) aio_p($r, 'productId', 0);
    if ($pid && (int) aio_meta($pid, 'lab_id', 0) !== $from) $pid = 0;
    $id = wp_insert_post(['post_type' => 'aio_card', 'post_status' => 'publish', 'post_author' => $uid, 'post_title' => 'کارت ویزیت ' . aio_mk_org_name($from) . ' به ' . aio_mk_org_name($to), 'post_content' => $offer]);
    if (is_wp_error($id)) return aio_err('ارسال کارت ناموفق بود.');
    foreach (['from_org' => $from, 'to_org' => $to, 'product_id' => $pid, 'status' => 'pending'] as $k => $v) aio_set_meta($id, $k, $v);
    if ($owner = aio_mk_org_owner($to)) aio_notify($owner, '«' . aio_mk_org_name($from) . '» برای شما کارت ویزیت فرستاد.', aio_page_url('employer', '#cards'), 'آیولب', false, '');
    return aio_ok(['card' => aio_mk_card_item(get_post($id))], true);
}

function aio_mk_api_card_status(WP_REST_Request $r)
{
    $p = get_post((int) $r['id']);
    if (!$p || $p->post_type !== 'aio_card' || !aio_mk_owns_org(get_current_user_id(), (int) aio_meta($p->ID, 'to_org', 0))) return aio_err('کارت پیدا نشد.', 404);
    $st = (string) aio_p($r, 'status', '');
    if (!in_array($st, ['accepted', 'declined'], true)) return aio_err('وضعیت نامعتبر است.');
    aio_set_meta($p->ID, 'status', $st);
    $from = (int) aio_meta($p->ID, 'from_org', 0);
    if ($st === 'accepted' && ($owner = aio_mk_org_owner($from))) aio_notify($owner, '«' . aio_mk_org_name((int) aio_meta($p->ID, 'to_org', 0)) . '» کارت ویزیت شما را پذیرفت؛ اطلاعات تماس باز شد.', aio_page_url('employer', '#cards'), 'آیولب', false, '');
    return aio_ok([], true);
}

/** سفارش خدمت (R21/R22) برای آگهی یا معرفی محصول */
function aio_mk_service_order(int $uid, string $code, string $title_suffix, array $ref = []): int
{
    $s = get_posts(['post_type' => 'aio_service', 'post_status' => 'publish', 'meta_key' => '_aio_code', 'meta_value' => $code, 'numberposts' => 1]);
    if (!$s) return 0;
    $price = aio_meta($s[0]->ID, 'price', null);
    return aio_create_order($uid, ['kind' => 'service', 'ref' => $code, 'wp_id' => $s[0]->ID, 'code' => $code, 'title' => $s[0]->post_title . ' — ' . $title_suffix,
        'price' => ($price === null || $price === '') ? null : (int) $price, 'unit' => (string) aio_meta($s[0]->ID, 'unit', '')] + $ref);
}

function aio_mk_api_ad(WP_REST_Request $r)
{
    $uid = get_current_user_id();
    $a = (array) aio_p($r, 'ad', []);
    $org = (int) ($a['orgId'] ?? 0);
    if (!aio_mk_owns_org($uid, $org) || aio_mk_org_type($org) !== 'company') return aio_err('آگهی محصول ویژه‌ی شرکت‌هاست؛ سازمان پیدا نشد.', 404);
    $pid = (int) ($a['productId'] ?? 0);
    if (get_post_type($pid) !== 'aio_product' || (int) aio_meta($pid, 'lab_id', 0) !== $org) return aio_err('محصول را انتخاب کنید.', 422);
    $title = aio_mk_str($a['title'] ?? '', 90);
    if (mb_strlen($title) < 3) return aio_err('عنوان آگهی لازم است.', 422);
    $plan = isset(AIO_MK_AD_PLANS[$a['plan'] ?? '']) ? $a['plan'] : 'normal';
    $id = (int) ($a['id'] ?? 0);
    if ($id && (get_post_type($id) !== 'aio_pad' || (int) aio_meta($id, 'org_id', 0) !== $org)) $id = 0;
    $is_new = !$id;
    $postarr = ['post_type' => 'aio_pad', 'post_status' => 'publish', 'post_title' => $title, 'post_content' => aio_clean_textarea($a['text'] ?? '', 240)];
    if ($id) { $postarr['ID'] = $id; wp_update_post($postarr); } else { $postarr['post_author'] = $uid; $id = wp_insert_post($postarr); }
    if (is_wp_error($id) || !$id) return aio_err('ذخیره‌ی آگهی ناموفق بود.');
    foreach (['org_id' => $org, 'product_id' => $pid, 'offer' => aio_mk_str($a['offer'] ?? '', 60), 'until' => aio_mk_str($a['until'] ?? '', 12), 'plan' => $plan, 'status' => 'active'] as $k => $v) aio_set_meta($id, $k, $v);
    $order = 0;
    if ($is_new) { $order = aio_mk_service_order($uid, AIO_MK_AD_PLANS[$plan], 'آگهی «' . $title . '»', ['ad' => $id]); aio_set_meta($id, 'order_id', $order); }
    do_action('aio_data_changed');
    return aio_ok(['ad' => aio_mk_ad_item(get_post($id)), 'order' => $order], true);
}

function aio_mk_api_customers(WP_REST_Request $r)
{
    $org = (int) $r['org'];
    if (!aio_mk_owns_org(get_current_user_id(), $org)) return aio_err('سازمان پیدا نشد.', 404);
    $out = [];
    foreach (array_slice((array) aio_p($r, 'list', []), 0, 500) as $c) {
        $lab = (int) ($c['labId'] ?? 0);
        $tag = in_array($c['tag'] ?? '', ['customer', 'lead'], true) ? $c['tag'] : '';
        if (!$lab || !$tag || get_post_type($lab) !== 'aio_lab' || $lab === $org) continue;
        $out[$lab] = ['labId' => $lab, 'tag' => $tag, 'note' => aio_mk_str($c['note'] ?? '', 160)];
    }
    aio_set_meta($org, 'customers', array_values($out));
    return aio_ok([], true);
}

function aio_mk_api_launch(WP_REST_Request $r)
{
    $uid = get_current_user_id();
    $pid = (int) aio_p($r, 'productId', 0);
    $org = (int) aio_meta($pid, 'lab_id', 0);
    if (get_post_type($pid) !== 'aio_product' || !aio_mk_owns_org($uid, $org)) return aio_err('محصول پیدا نشد.', 404);
    $ch = array_values(array_intersect(array_map('strval', (array) aio_p($r, 'channels', [])), array_keys(AIO_MK_LAUNCH_CH)));
    if (!$ch) return aio_err('حداقل یک کانال را انتخاب کنید.', 422);
    aio_set_meta($pid, 'is_new', 1);
    if (!aio_meta($pid, 'launched')) aio_set_meta($pid, 'launched', aio_mk_jdate());
    if ($m = aio_mk_str(aio_p($r, 'msg', ''), 140)) aio_set_meta($pid, 'launch_msg', $m);
    if (in_array('webinar', $ch, true)) aio_set_meta($pid, 'webinar', aio_mk_str(aio_p($r, 'webinar', ''), 60) ?: 'به‌زودی');
    $orders = [];
    foreach ($ch as $c) if (AIO_MK_LAUNCH_CH[$c]) $orders[] = aio_mk_service_order($uid, AIO_MK_LAUNCH_CH[$c], 'معرفی «' . get_the_title($pid) . '»', ['launch' => $pid]);
    $log = (array) aio_meta($pid, 'launches', []);
    $log[] = ['channels' => $ch, 'date' => aio_mk_jdate()];
    aio_set_meta($pid, 'launches', array_slice($log, -20));
    do_action('aio_data_changed');
    return aio_ok(['orders' => array_values(array_filter($orders))], true);
}

/* ================================================================
   پیشخوان: بررسی مدارک سازمان‌ها
   ================================================================ */
add_action('admin_menu', function () {
    add_submenu_page('edit.php?post_type=aio_lab', 'مدارک سازمان‌ها', 'مدارک سازمان‌ها', 'edit_others_posts', 'aio-org-docs', 'aio_mk_admin_docs');
});

function aio_mk_admin_docs(): void
{
    if (!current_user_can('edit_others_posts')) return;
    $rows = [];
    foreach (get_posts(['post_type' => 'aio_lab', 'post_status' => 'any', 'numberposts' => -1, 'meta_key' => '_aio_documents', 'meta_compare' => 'EXISTS']) as $o) {
        foreach ((array) aio_meta($o->ID, 'documents', []) as $d) $rows[] = [$o, $d];
    }
    usort($rows, fn($a, $b) => (($b[1]['status'] ?? '') === 'pending') <=> (($a[1]['status'] ?? '') === 'pending'));
    $st = ['pending' => 'در انتظار بررسی', 'verified' => 'تأییدشده', 'rejected' => 'ردشده'];
    $nonce = wp_create_nonce('wp_rest');
    echo '<div class="wrap"><h1>مدارک سازمان‌ها</h1><p>مدارکی که شرکت‌ها و آزمایشگاه‌ها از پنل خود بارگذاری کرده‌اند. فایل‌ها خصوصی‌اند و فقط برای مدیر سایت و صاحب سازمان دانلود می‌شوند. پس از تأیید، نشان «مدارک تأییدشده» روی صفحه‌ی سازمان می‌آید.</p>';
    if (isset($_GET['done'])) echo '<div class="notice notice-success"><p>وضعیت مدرک به‌روز شد.</p></div>';
    echo '<table class="widefat striped"><thead><tr><th>سازمان</th><th>نوع مدرک</th><th>فایل</th><th>تاریخ</th><th>وضعیت</th><th></th></tr></thead><tbody>';
    if (!$rows) echo '<tr><td colspan="6">مدرکی بارگذاری نشده است.</td></tr>';
    foreach ($rows as [$o, $d]) {
        $id = (string) ($d['id'] ?? '');
        $dl = !empty($d['file']) ? esc_url(rest_url(AIO_NS . '/market/doc/' . $o->ID . '/' . $id) . '?_wpnonce=' . $nonce) : '';
        echo '<tr><td><a href="' . esc_url(get_edit_post_link($o->ID)) . '">' . esc_html($o->post_title) . '</a></td><td>' . esc_html((string) ($d['kind'] ?? '')) . '</td><td>'
            . ($dl ? '<a href="' . $dl . '">' . esc_html((string) ($d['name'] ?? 'دانلود')) . '</a>' : esc_html((string) ($d['name'] ?? '')))
            . '</td><td>' . esc_html((string) ($d['date'] ?? '')) . '</td><td><strong>' . esc_html($st[$d['status'] ?? 'pending'] ?? '') . '</strong></td><td>';
        foreach (['verified' => 'تأیید', 'rejected' => 'رد'] as $k => $label) {
            if (($d['status'] ?? '') === $k) continue;
            echo '<form method="post" action="' . esc_url(admin_url('admin-post.php')) . '" style="display:inline">';
            wp_nonce_field('aio_doc_status');
            echo '<input type="hidden" name="action" value="aio_doc_status"><input type="hidden" name="org" value="' . (int) $o->ID . '"><input type="hidden" name="doc" value="' . esc_attr($id) . '"><input type="hidden" name="st" value="' . $k . '">'
                . '<button class="button' . ($k === 'verified' ? ' button-primary' : '') . '">' . $label . '</button></form> ';
        }
        echo '</td></tr>';
    }
    echo '</tbody></table></div>';
}

add_action('admin_post_aio_doc_status', function () {
    if (!current_user_can('edit_others_posts') || !check_admin_referer('aio_doc_status')) wp_die('دسترسی ندارید.');
    $org = (int) ($_POST['org'] ?? 0);
    $st = in_array($_POST['st'] ?? '', ['verified', 'rejected', 'pending'], true) ? $_POST['st'] : 'pending';
    $docs = (array) aio_meta($org, 'documents', []);
    foreach ($docs as &$d) if ((string) ($d['id'] ?? '') === (string) ($_POST['doc'] ?? '')) { $d['status'] = $st; $doc = $d; }
    unset($d);
    aio_set_meta($org, 'documents', $docs);
    if (!empty($doc) && ($owner = aio_mk_org_owner($org))) {
        aio_notify($owner, 'مدرک «' . ($doc['kind'] ?? '') . '» ' . ($st === 'verified' ? 'تأیید شد.' : 'تأیید نشد؛ لطفاً مدرک معتبر بارگذاری کنید.'), aio_page_url('employer', '#orgprofile'), 'آیولب', false, '');
    }
    do_action('aio_data_changed');
    wp_safe_redirect(admin_url('edit.php?post_type=aio_lab&page=aio-org-docs&done=1'));
    exit;
});

/* ================================================================
   اسکریپت‌ها
   ================================================================ */
add_filter('aio_adapter_scripts', function ($list, $role) {
    if (in_array($role, ['employer', 'home', 'products', 'tpl-product', 'tpl-lab', 'labs', 'companies', 'ads'], true)) $list[] = 'market-wp';
    return $list;
}, 10, 2);
add_filter('aio_page_scripts', function ($list, $role) {
    if (in_array($role, ['employer', 'home', 'products', 'tpl-product', 'tpl-lab', 'labs', 'companies', 'ads'], true)) $list[] = 'marketplace';
    if ($role === 'employer') $list[] = 'market-employer';
    return $list;
}, 10, 2);
