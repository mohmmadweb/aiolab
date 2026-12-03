<?php
/* استخدام (۱۴۰۵/۰۹): مهارت روی دستگاه، گواهی دوره‌ی الزامی، دوره‌های مورد تأیید مرکز،
   آگهی «آماده به کار» کارجو، رزومه‌ی ساخت‌یافته برای جزئیات/دانلود در پنل کارفرما.
   موتور تطبیق PHP در talent.php است (aio_match_have_for و شرط course-*). */
defined('ABSPATH') || exit;

/* ---------- داده‌ی پایه ---------- */

/** شناسه‌ی مهارت‌های گروه «دستگاه» (برای اعتبارسنجی device روی مهارت‌ها) */
function aio_hiring_device_ids(): array
{
    static $ids = null;
    if ($ids === null) $ids = array_values(array_column(array_filter(aio_catalog('aio_skill', ['group']), fn($s) => $s['group'] === 'device'), 'id'));
    return $ids;
}

/** شناسه‌ی دوره‌هایی که کاربر گواهی معتبرِ پایانشان را دارد */
function aio_hiring_course_certs(int $uid): array
{
    static $cache = [];
    if (isset($cache[$uid])) return $cache[$uid];
    $ids = [];
    foreach (get_posts(['post_type' => 'aio_cert', 'post_status' => 'publish', 'author' => $uid, 'numberposts' => -1, 'fields' => 'ids']) as $cid) {
        if ((string) aio_meta($cid, 'type', 'exam') !== 'course') continue;
        $exp = (int) aio_meta($cid, 'expires', 0);
        if ($exp && $exp < time()) continue;
        if ($ref = (int) aio_meta($cid, 'ref_id', 0)) $ids[] = $ref;
    }
    return $cache[$uid] = array_values(array_unique($ids));
}

/** آگهی «آماده به کار» کارجو: نقش‌ها، شهرها، زمان آمادگی و پیام کوتاه */
function aio_hiring_otw_ad(int $uid): array
{
    $a = aio_umeta($uid, 'otw_ad', []);
    $a = is_array($a) ? $a : [];
    return ['roles' => array_values((array) ($a['roles'] ?? [])), 'cities' => array_values((array) ($a['cities'] ?? [])),
        'availability' => (string) ($a['availability'] ?? ''), 'note' => (string) ($a['note'] ?? '')];
}

/** دوره‌های مورد تأیید یک سازمان (برای «گواهی دوره‌ی الزامی» در فرم آگهی) */
function aio_hiring_org_courses(int $org_id): array
{
    return array_values(array_map('intval', (array) aio_meta($org_id, 'org_courses', [])));
}

/** کاربر می‌تواند سازمان را مدیریت کند؟ (نویسنده یا مدیر سایت) */
function aio_hiring_can_org(int $org_id, int $uid = 0): bool
{
    $uid = $uid ?: get_current_user_id();
    $p = get_post($org_id);
    return $p && $p->post_type === 'aio_lab' && ((int) $p->post_author === $uid || user_can($uid, 'edit_others_posts'));
}

/* ---------- AIO_ME ---------- */
add_filter('aio_me', function ($me, $uid) {
    if (!is_array($me) || !$uid) return $me;
    $role = $me['role'] ?? '';
    if ($role === 'employer') {
        $map = [];
        foreach ((array) ($me['labs'] ?? []) as $l) if (!empty($l['id'])) $map[(string) $l['id']] = aio_hiring_org_courses((int) $l['id']);
        $me['orgCourses'] = (object) $map;
    } else {
        $me['otwAd'] = aio_hiring_otw_ad($uid);
    }
    return $me;
}, 10, 2);

/* ---------- REST ---------- */
add_action('rest_api_init', function () {
    $user = fn() => is_user_logged_in();
    $emp = fn() => is_user_logged_in() && in_array(aio_user_role(), ['employer', 'admin', 'supplier'], true);

    /* دوره‌های مورد تأیید مرکز */
    register_rest_route(AIO_NS, '/hiring/org-courses', ['methods' => 'POST', 'permission_callback' => $emp, 'callback' => function (WP_REST_Request $r) {
        $org = (int) aio_p($r, 'orgId');
        if (!aio_hiring_can_org($org)) return aio_err('این سازمان متعلق به شما نیست.', 403);
        $ids = [];
        foreach (array_slice(array_map('intval', (array) aio_p($r, 'courses', [])), 0, 60) as $cid) {
            if ($cid && get_post_type($cid) === 'aio_course' && get_post_status($cid) === 'publish') $ids[] = $cid;
        }
        aio_set_meta($org, 'org_courses', array_values(array_unique($ids)));
        return aio_ok(['courses' => aio_hiring_org_courses($org)], true);
    }]);

    /* آگهی آماده به کار (همراه روشن/خاموش کردن otw) */
    register_rest_route(AIO_NS, '/hiring/otw-ad', ['methods' => 'POST', 'permission_callback' => $user, 'callback' => function (WP_REST_Request $r) {
        $uid = get_current_user_id();
        if (!in_array(aio_user_role(), ['seeker', 'volunteer', 'admin'], true)) return aio_err('آگهی آماده به کار ویژه‌ی کارجویان است.', 403);
        $on = aio_bool(aio_p($r, 'on'));
        $role_ids = aio_catalog_ids('aio_role');
        $avail_ids = array_column(aio_id_list('availability'), 'id');
        $roles = array_values(array_intersect(array_map('strval', (array) aio_p($r, 'roles', [])), $role_ids));
        $cities = array_values(array_slice(array_filter(array_map(fn($c) => aio_clean_text($c, 60), (array) aio_p($r, 'cities', []))), 0, 10));
        $avail = in_array((string) aio_p($r, 'availability'), $avail_ids, true) ? (string) aio_p($r, 'availability') : '';
        if ($on && !$roles) return aio_err('حداقل یک نقش انتخاب کنید.');
        aio_set_umeta($uid, 'otw_ad', ['roles' => array_slice($roles, 0, 8), 'cities' => $cities, 'availability' => $avail, 'note' => aio_clean_text(aio_p($r, 'note'), 200)]);
        aio_set_umeta($uid, 'otw', $on ? 1 : 0);
        /* رزومه هم با زمان آمادگی هم‌گام شود تا تطبیق و بانک رزومه یکی باشند */
        $cv = aio_umeta($uid, 'cv', []);
        if ($on && $avail && is_array($cv) && $cv) { $cv['availability'] = $avail; aio_set_umeta($uid, 'cv', $cv); }
        return aio_ok([], true);
    }]);

    /* رزومه‌ی ساخت‌یافته‌ی یک کارجو برای «مشاهده جزئیات» و «دانلود رزومه» در پنل کارفرما
       (همان قاعده‌ی دسترسی employer/resume: متقاضی آگهی‌های من، یا آماده به کار + اشتراک بانک رزومه) */
    register_rest_route(AIO_NS, '/hiring/cv/(?P<uid>\d+)', ['methods' => 'GET', 'permission_callback' => $emp, 'callback' => function (WP_REST_Request $r) {
        $uid = get_current_user_id();
        $seeker = (int) $r['uid'];
        $u = get_userdata($seeker);
        if (!$u || !in_array(aio_user_role($u), ['seeker', 'volunteer'], true)) return aio_err('رزومه پیدا نشد.', 404);
        $my_jobs = get_posts(['post_type' => 'aio_job', 'post_status' => ['publish', 'pending', 'draft', 'private', 'aio_expired', 'aio_internal'], 'author' => $uid, 'numberposts' => -1, 'fields' => 'ids']);
        $applied = $my_jobs && get_posts(['post_type' => 'aio_application', 'author' => $seeker, 'post_status' => 'publish', 'numberposts' => 1, 'fields' => 'ids',
                'meta_query' => [['key' => '_aio_job_id', 'value' => $my_jobs, 'compare' => 'IN']]]);
        if (!$applied && !current_user_can('edit_users')) {
            if (!aio_umeta($seeker, 'otw', 0)) return aio_err('این رزومه عمومی نیست.', 403);
            if (!aio_has_resume_bank($uid)) return aio_err('مشاهده‌ی رزومه‌ی کامل نیاز به اشتراک بانک رزومه دارد.', 402, ['needPlan' => true]);
        }
        $c = aio_talent_candidate($seeker);
        if (!$c) {   /* رزومه‌ی ساخت‌یافته ندارد: حداقل اطلاعات */
            $x = aio_resume_public($seeker, true);
            $c = ['id' => $seeker, 'name' => $x['name'] ?? '', 'city' => $x['city'] ?? '', 'skills' => [], 'experience' => [], 'education' => [], 'summary' => $x['summary'] ?? ''];
        }
        $pub = aio_resume_public($seeker, true);
        $c['email'] = $pub['email'] ?? ''; $c['phone'] = $pub['phone'] ?? ''; $c['file'] = $pub['file'] ?? '';
        return aio_ok(['cand' => $c]);
    }]);
});

/* ---------- اسکریپت‌ها ---------- */
add_filter('aio_adapter_scripts', function ($list, $role) {
    if (in_array($role, ['employer', 'dashboard', 'talent', 'tpl-job'], true)) $list[] = 'hiring-wp';
    return $list;
}, 10, 2);
add_filter('aio_page_scripts', function ($list, $role) {
    if ($role === 'employer') $list[] = 'hiring-employer';
    if ($role === 'dashboard') $list[] = 'hiring-dashboard';
    return $list;
}, 10, 2);
