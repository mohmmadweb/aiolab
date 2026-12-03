<?php
/* نقش‌ها و پرسوناها: کارجو، آزمایشگاه، شرکت، آموزشگاه (جریان هسته)
   - کارفرما (aio_employer) با متای aio_org_kind = lab | company؛ تأمین‌کننده‌ی قدیمی (aio_supplier) همان «شرکت» است.
   - آموزشگاه (aio_teacher) با متای aio_acct = personal | business. */
defined('ABSPATH') || exit;

/** پرسونای کاربر: seeker | lab | company | teacher | admin */
function aio_persona($user = null): string
{
    $user = $user ? (is_numeric($user) ? get_userdata($user) : $user) : wp_get_current_user();
    if (!$user || !$user->ID) return '';
    $role = aio_user_role($user);
    if ($role === 'admin') return 'admin';
    if ($role === 'supplier') return 'company';
    if ($role === 'employer') return get_user_meta($user->ID, 'aio_org_kind', true) === 'company' ? 'company' : 'lab';
    if ($role === 'teacher') return 'teacher';
    return 'seeker';
}

/** خانه‌ی هر نقش بعد از ورود */
function aio_persona_home(string $role): string
{
    if ($role === 'employer' || $role === 'supplier' || $role === 'admin') return aio_page_url('employer');
    if ($role === 'teacher') return aio_page_url('teach');
    return aio_page_url('dashboard');
}

/* تأمین‌کننده‌های قدیمی یک‌بار به «کارفرما + شرکت» تبدیل می‌شوند تا پنل شرکت داشته باشند */
add_action('init', function () {
    if (get_option('aio_personas_migrated')) return;
    if (function_exists('aio_register_roles')) aio_register_roles();
    foreach (get_users(['role' => 'aio_supplier', 'fields' => 'ID', 'number' => 500]) as $uid) {
        $u = new WP_User($uid);
        $u->set_role('aio_employer');
        update_user_meta($uid, 'aio_org_kind', 'company');
    }
    update_option('aio_personas_migrated', 1, false);
}, 5);

/* AIO_ME: پرسونا، نوع سازمان، نوع حساب آموزشگاه، مرحله‌ی کارجو */
add_filter('aio_me', function ($me, $uid) {
    if (!is_array($me) || !$uid) return $me;
    $p = aio_persona($uid);
    $me['persona'] = $p === 'admin' ? 'lab' : $p;
    if (in_array($p, ['lab', 'company', 'admin'], true)) $me['org'] = $p === 'company' ? 'company' : 'lab';
    if ($p === 'teacher') $me['acct'] = get_user_meta($uid, 'aio_acct', true) === 'business' ? 'business' : 'personal';
    if ($p === 'seeker') $me['stage'] = aio_user_role($uid) === 'volunteer' ? 'student' : 'pro';
    if ($p === 'company') $me['companyTypes'] = array_values((array) get_user_meta($uid, 'aio_company_types', true) ?: []);
    if (($me['role'] ?? '') === 'supplier') $me['role'] = 'employer';
    return $me;
}, 5, 2);

/* نوع حساب آموزشگاه (شخصی / سازمانی) */
add_action('rest_api_init', function () {
    register_rest_route(AIO_NS, '/me/acct', ['methods' => 'POST', 'permission_callback' => fn() => aio_user_role() === 'teacher',
        'callback' => function (WP_REST_Request $r) {
            update_user_meta(get_current_user_id(), 'aio_acct', $r->get_param('acct') === 'business' ? 'business' : 'personal');
            return aio_ok([], true);
        }]);
});

/* ---------- همگام‌سازی منوی بالا و ستون‌های فوتر با data/menus.json ----------
   هر منو فقط وقتی بازسازی می‌شود که مدیر آن را دستی ویرایش نکرده باشد (هش آخرین نسخه‌ی نصب‌شده). */
function aio_menu_hash(int $menu_id): string
{
    $items = wp_get_nav_menu_items($menu_id) ?: [];
    return md5(wp_json_encode(array_map(fn($i) => [$i->title, $i->url, (int) $i->menu_item_parent > 0, (string) $i->description], $items)));
}
function aio_sync_menus(): array
{
    $data = json_decode((string) @file_get_contents(AIO_DIR . 'data/menus.json'), true) ?: [];
    $locations = get_theme_mod('nav_menu_locations', []);
    $hashes = (array) get_option('aio_menu_hashes', []);
    $out = ['updated' => [], 'skipped' => []];
    foreach ($data as $loc => $m) {
        $mid = (int) ($locations[$loc] ?? 0);
        if (!$mid || !wp_get_nav_menu_object($mid)) continue;
        $cur = aio_menu_hash($mid);
        /* بار اول (بدون هش ثبت‌شده) فرض بر ویرایش‌نشده است؛ سایت هنوز رسماً باز نشده و منوها دست‌نخورده‌اند */
        if (isset($hashes[$loc]) && $hashes[$loc] !== $cur) { $out['skipped'][] = $loc; continue; }
        foreach (wp_get_nav_menu_items($mid) ?: [] as $it) wp_delete_post($it->ID, true);
        $pos = 1;
        foreach ($m['items'] as $it) {
            $pid = aio_menu_item($mid, $it['label'], home_url($it['href'] ?? '#'), 0, $it['desc'] ?? '', $it['icon'] ?? '', $pos++);
            foreach ($it['children'] ?? [] as $ch) aio_menu_item($mid, $ch['label'], home_url($ch['href']), $pid, $ch['desc'] ?? '', $ch['icon'] ?? '', $pos++);
        }
        if (!empty($m['name'])) wp_update_term($mid, 'nav_menu', ['name' => $m['name']]);
        $hashes[$loc] = aio_menu_hash($mid);
        $out['updated'][] = $loc;
    }
    update_option('aio_menu_hashes', $hashes, false);
    return $out;
}

/* صفحه‌ی اول: پیش‌نمایش چالش علمی، آگهی محصولات و کلاس پیش‌رو از فایل‌های مشترک همان جریان‌ها */
add_filter('aio_page_scripts', function ($list, $role) {
    if ($role === 'home') foreach (['challenges', 'marketplace', 'academy-extra'] as $f) if (!in_array($f, $list, true)) $list[] = $f;
    return $list;
}, 20, 2);

/* ---------- ظاهر رسمی: پاک‌سازی یک‌باره‌ی ایموجی از داده‌های ذخیره‌شده (۱۴۰۵/۰۹) ----------
   اعلان‌های کاربران، نشان آزمون/گواهی (به کلید آیکن)، انواع درس، نشان‌های قابل انتخاب، و متن محتوای ثبت‌شده. */
function aio_formal_cleanup(): array
{
    $map = ["\u{1FA78}" => 'drop', "\u{1F6E1}" => 'shield', "\u{1F9E4}" => 'flask', "\u{1F9EC}" => 'dna', "\u{1F52C}" => 'scope',
            "\u{1F396}" => 'shield', "\u{1F3C5}" => 'star', "\u{1F393}" => 'grad', "\u{1F3C6}" => 'star'];
    $badge = function ($v) use ($map) { $k = str_replace("\u{FE0F}", '', (string) $v); return $map[$k] ?? ($k === '' || preg_match('/^[a-z-]+$/', $k) ? $k : 'shield'); };
    $n = ['notices' => 0, 'badges' => 0, 'posts' => 0];
    global $wpdb;
    /* اعلان‌ها */
    foreach ($wpdb->get_col("SELECT user_id FROM {$wpdb->usermeta} WHERE meta_key = 'aio_notices'") as $uid) {
        $list = (array) aio_umeta((int) $uid, 'notices', []);
        foreach ($list as &$x) { $x['text'] = aio_no_emoji((string) ($x['text'] ?? '')); $x['icon'] = ''; }
        unset($x);
        aio_set_umeta((int) $uid, 'notices', $list); $n['notices']++;
    }
    /* نشان آزمون‌ها و گواهی‌ها */
    foreach ($wpdb->get_results("SELECT post_id, meta_value FROM {$wpdb->postmeta} WHERE meta_key = '_aio_badge'") as $r) {
        $nv = $badge($r->meta_value);
        if ($nv !== $r->meta_value) { update_post_meta((int) $r->post_id, '_aio_badge', $nv); $n['badges']++; }
    }
    /* تنظیمات: نشان‌های قابل انتخاب و نماد انواع درس */
    $s = (array) get_option('aio_settings', []);
    if (!empty($s['exam_badges'])) { $s['exam_badges'] = array_values(array_unique(array_map($badge, (array) $s['exam_badges']))); update_option('aio_settings', $s); }
    $glyph = ['reading' => '≡', 'quiz' => '✓', 'lab' => '△', 'project' => '◎', 'slides' => '▭', 'video' => '▶'];
    $lists = get_option('aio_lists');
    if (is_array($lists) && !empty($lists['lesson_types'])) {
        foreach ($lists['lesson_types'] as &$t) if (isset($glyph[$t['id'] ?? ''])) $t['icon'] = $glyph[$t['id']];
        unset($t);
        update_option('aio_lists', $lists);
    }
    /* متن و عنوان محتوا — مستقیم در پایگاه داده (بدون فیلتر kses که برای کاربر غیرمدیر فرم‌ها را حذف می‌کند).
       برگه‌های سیستمی (_aio_page) دست نمی‌خورند؛ آن‌ها از pages.json بدون ایموجی همگام می‌شوند. */
    $re = '/[\x{1F000}-\x{1FAFF}\x{2600}-\x{27BF}]/u';
    foreach ($wpdb->get_results("SELECT ID, post_title, post_content FROM {$wpdb->posts} WHERE post_type IN ('post','aio_community','aio_faq','aio_job','aio_course','aio_lab','aio_exam','aio_product') AND post_status NOT IN ('auto-draft','inherit')") as $p) {
        if (!preg_match($re, $p->post_title . $p->post_content)) continue;
        $t = aio_no_emoji($p->post_title);
        $c = preg_replace_callback('/>([^<]*)</u', fn($m) => preg_match($re, $m[1]) ? '>' . aio_no_emoji($m[1]) . (preg_match('/\s$/u', $m[1]) ? ' ' : '') . '<' : $m[0], '>' . $p->post_content . '<');
        $c = substr($c, 1, -1);
        if (strpos($p->post_content, '<') === false) $c = aio_no_emoji($p->post_content);
        $wpdb->update($wpdb->posts, ['post_title' => $t, 'post_content' => $c], ['ID' => $p->ID]);
        clean_post_cache((int) $p->ID);
        $n['posts']++;
    }
    do_action('aio_data_changed');
    return $n;
}
add_action('init', function () {
    if (get_option('aio_formal_v1')) return;
    update_option('aio_formal_v1', 1, false);
    aio_formal_cleanup();
}, 30);
