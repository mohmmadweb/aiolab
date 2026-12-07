<?php
/* پنل آموزشگاه: دوره، نوبت حضوری، طراحی آزمون (جریان آموزشگاه)
 * - ساخت دوره و طراحی آزمون فقط با نقش «آموزشگاه» (aio_teacher) یا مدیر سایت
 * - نوبت‌های برگزاری (sessions) و درس «اسلاید / پاورپوینت» روی دوره
 * - پروفایل مدرس/آموزشگاه، اطلاعات تسویه، پیشنهاد آموزش سازمانی
 * مسیرهای REST هسته بازنویسی نمی‌شوند؛ با register_rest_route(..., override) پیچیده می‌شوند.
 */
defined('ABSPATH') || exit;

const AIO_TEACH_VER = 2;
const AIO_EXAM_BADGES = ['drop' => 'خون و هماتولوژی', 'shield' => 'ایمنی و کیفیت', 'flask' => 'بیوشیمی و معرف', 'dna' => 'ژنتیک', 'scope' => 'میکروب‌شناسی و پاتولوژی', 'grad' => 'عمومی', 'star' => 'ممتاز'];

/* نشان‌های مجاز = فهرست «تنظیمات آیولب ← آزمون و گواهی» (کلید => برچسب) */
function aio_exam_badges(): array {
    $keys = function_exists('aio_exam_cfg') ? (array) (aio_exam_cfg()['badges'] ?? []) : [];
    if (!$keys) $keys = array_keys(AIO_EXAM_BADGES);
    $out = [];
    foreach ($keys as $k) { $k = sanitize_key((string) $k); if ($k !== '') $out[$k] = AIO_EXAM_BADGES[$k] ?? $k; }
    return $out ?: AIO_EXAM_BADGES;
}

/* نقش آموزشگاه (هسته هم می‌سازد؛ این‌جا فقط اگر نبود) */
add_action('init', function () {
    if (!get_role('aio_teacher')) add_role('aio_teacher', 'آموزشگاه', ['read' => true]);
}, 5);

function aio_tch_is_teacher(int $uid = 0): bool
{
    $u = $uid ? get_userdata($uid) : wp_get_current_user();
    return $u && $u->ID && in_array('aio_teacher', (array) $u->roles, true);
}
/** ساخت دوره، طراحی آزمون و تعریف چالش: فقط آموزشگاه یا مدیر سایت */
function aio_tch_can_teach(int $uid = 0): bool
{
    $uid = $uid ?: get_current_user_id();
    return $uid && (aio_tch_is_teacher($uid) || user_can($uid, 'manage_options'));
}
function aio_tch_acct(int $uid): string
{
    return get_user_meta($uid, 'aio_acct', true) === 'business' ? 'business' : 'personal';
}

/* ---------- پاک‌سازی نوبت‌ها ---------- */
function aio_tch_clean_sessions($list): array
{
    $out = [];
    foreach (array_slice((array) $list, 0, 20) as $x) {
        if (!is_array($x)) continue;
        $online = !empty($x['online']) || trim((string) ($x['city'] ?? '')) === 'آنلاین';
        $s = [
            'city' => $online ? 'آنلاین' : aio_clean_text($x['city'] ?? '', 60), 'online' => $online,
            'venue' => aio_clean_text($x['venue'] ?? '', 150), 'address' => $online ? '' : aio_clean_text($x['address'] ?? '', 250),
            'days' => aio_clean_text($x['days'] ?? '', 80), 'time' => aio_clean_text($x['time'] ?? '', 40), 'start' => aio_clean_text($x['start'] ?? '', 20),
            'seats' => is_numeric($x['seats'] ?? null) ? max(1, (int) $x['seats']) : null,
            'price' => (isset($x['price']) && $x['price'] !== '' && $x['price'] !== null && is_numeric($x['price'])) ? max(0, (int) $x['price']) : null,
        ];
        if ($s['city'] === '' && $s['venue'] === '' && $s['start'] === '') continue;
        $out[] = $s;
    }
    return $out;
}
function aio_tch_jnum(string $s): int
{
    $n = preg_replace('/\D/', '', aio_en_digits($s));
    return $n === '' ? 99999999 : (int) $n;
}
/** نوبت‌ها + فیلدهای قدیمی «شروع بعدی / ظرفیت» از نزدیک‌ترین نوبت */
function aio_tch_save_sessions(int $cid, array $sessions): void
{
    aio_set_meta($cid, 'sessions', $sessions);
    $dated = array_values(array_filter($sessions, fn($s) => $s['start'] !== ''));
    usort($dated, fn($a, $b) => aio_tch_jnum($a['start']) <=> aio_tch_jnum($b['start']));
    if ($dated) {
        aio_set_meta($cid, 'next_start', $dated[0]['start']);
        if ($dated[0]['seats']) aio_set_meta($cid, 'seats', $dated[0]['seats']);
    }
}
/** درس اسلایدی: فایل (پیوست کاربر) + اسلایدهای متنی */
function aio_tch_clean_slides_lesson(array $l, int $uid): array
{
    $extra = [];
    $f = (array) ($l['file'] ?? []);
    $aid = (int) ($f['id'] ?? 0);
    if ($aid && get_post_type($aid) === 'attachment' && ((int) get_post_field('post_author', $aid) === $uid || user_can($uid, 'manage_options'))) {
        $extra['file'] = ['id' => $aid, 'url' => wp_get_attachment_url($aid), 'name' => aio_clean_text($f['name'] ?? basename((string) get_attached_file($aid)), 150)];
    } elseif (!empty($f['name'])) {
        $extra['file'] = ['name' => aio_clean_text($f['name'], 150)];
    }
    $sl = [];
    foreach (array_slice((array) ($l['slides'] ?? []), 0, 60) as $x) {
        $h = aio_clean_text($x['h'] ?? '', 150);
        $b = aio_clean_list($x['b'] ?? [], 12, 300);
        if ($h !== '' || $b) $sl[] = ['h' => $h, 'b' => $b];
    }
    if ($sl) $extra['slides'] = $sl;
    return $extra;
}

/* ================================================================
   REST — مسیرهای هسته با کنترل نقش پیچیده می‌شوند (اولویت ۲۰ = بعد از هسته)
   ================================================================ */
add_action('rest_api_init', function () {
    $user = fn() => is_user_logged_in();
    $teach = fn() => is_user_logged_in() && aio_tch_can_teach();
    $R = function (string $m, string $route, callable $cb, $perm, bool $override = false) {
        register_rest_route(AIO_NS, $route, ['methods' => $m, 'callback' => $cb, 'permission_callback' => $perm], $override);
    };

    /* سازنده‌ی دوره: فقط آموزشگاه؛ پس از ذخیره‌ی هسته، نوبت‌ها و درس‌های اسلایدی ذخیره می‌شوند */
    $R('POST', '/builder', function (WP_REST_Request $r) {
        if (!aio_tch_can_teach()) return aio_err('ساخت دوره فقط با حساب «آموزشگاه» ممکن است. آزمایشگاه‌ها و شرکت‌ها دوره‌های آکادمی را برای پرسنل خود انتخاب می‌کنند.', 403);
        $res = aio_api_builder_save($r);
        if (is_wp_error($res)) return $res;
        $data = $res->get_data();
        $id = (int) ($data['id'] ?? 0);
        if ($id) aio_tch_after_builder_save($id);
        return $res;
    }, $user, true);

    /* محتوای درس: + فایل و اسلایدهای درس «اسلاید / پاورپوینت» */
    $R('GET', '/courses/(?P<id>\d+)/lesson', function (WP_REST_Request $r) {
        $res = aio_api_lesson($r);
        if (is_wp_error($res)) return $res;
        $data = $res->get_data();
        $l = aio_course_lessons((int) $r['id'])[(string) aio_p($r, 'key')] ?? [];
        if (!empty($l['file'])) $data['lesson']['file'] = $l['file'];
        if (!empty($l['slides'])) $data['lesson']['slides'] = $l['slides'];
        $res->set_data($data);
        return $res;
    }, $user, true);

    /* طراحی آزمون: از پنل کارفرما برداشته شد؛ فقط آموزشگاه (و مدیر) */
    $exam = function (WP_REST_Request $r) {
        if (!aio_tch_can_teach()) return aio_err('طراحی آزمون فقط با حساب «آموزشگاه» ممکن است.', 403);
        $res = aio_api_emp_exam($r);
        if (is_wp_error($res)) return $res;
        $id = (int) ($res->get_data()['id'] ?? 0);
        $badge = sanitize_key((string) (((array) aio_p($r, 'exam', []))['badge'] ?? ''));
        if ($id) aio_set_meta($id, 'badge', isset(aio_exam_badges()[$badge]) ? $badge : (array_key_first(aio_exam_badges()) ?: 'shield'));
        if ($id && aio_tch_is_teacher()) aio_set_meta($id, 'author_teacher', get_current_user_id());
        /* «me» پاسخ هسته پیش از ثبت نشان ساخته شده بود */
        $data = $res->get_data();
        if (isset($data['me'])) { $data['me'] = aio_build_me(); $res->set_data($data); }
        return $res;
    };
    $R('POST', '/employer/exam', $exam, $user, true);
    $R('POST', '/teach/exam', $exam, $teach);

    /* آپلود فایل اسلاید یا عکس پروفایل (کتابخانه‌ی رسانه) */
    $R('POST', '/teach/upload', function (WP_REST_Request $r) {
        $f = $r->get_file_params()['file'] ?? null;
        if (!$f || !empty($f['error'])) return aio_err('فایلی دریافت نشد (حداکثر حجم مجاز هاست را بررسی کنید).');
        $kind = aio_p($r, 'kind') === 'photo' ? 'photo' : 'slides';
        $ext = strtolower(pathinfo((string) $f['name'], PATHINFO_EXTENSION));
        $ok = $kind === 'photo' ? ['jpg', 'jpeg', 'png', 'webp'] : ['pdf', 'ppt', 'pptx', 'odp', 'key'];
        if (!in_array($ext, $ok, true)) return aio_err($kind === 'photo' ? 'فقط تصویر JPG، PNG یا WebP' : 'فقط فایل PDF یا پاورپوینت (PPT، PPTX، ODP)');
        if ((int) $f['size'] > 25 * MB_IN_BYTES) return aio_err('حداکثر حجم فایل ۲۵ مگابایت است.');
        if (!aio_rate_limit('tupl' . get_current_user_id(), 40, HOUR_IN_SECONDS)) return aio_err('آپلودهای زیادی انجام داده‌اید.', 429);
        require_once ABSPATH . 'wp-admin/includes/file.php';
        require_once ABSPATH . 'wp-admin/includes/media.php';
        require_once ABSPATH . 'wp-admin/includes/image.php';
        $mimes = ['pdf' => 'application/pdf', 'ppt' => 'application/vnd.ms-powerpoint', 'pptx' => 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
            'odp' => 'application/vnd.oasis.opendocument.presentation', 'key' => 'application/vnd.apple.keynote', 'jpg|jpeg' => 'image/jpeg', 'png' => 'image/png', 'webp' => 'image/webp'];
        $_FILES['aio_upload'] = $f;
        $aid = media_handle_upload('aio_upload', 0, [], ['test_form' => false, 'mimes' => $mimes]);
        if (is_wp_error($aid)) return aio_err('آپلود ناموفق بود: ' . $aid->get_error_message());
        return aio_ok(['file' => ['id' => $aid, 'url' => wp_get_attachment_url($aid), 'name' => sanitize_file_name((string) $f['name']), 'size' => (int) $f['size']]]);
    }, $teach);

    /* پروفایل مدرس/آموزشگاه */
    $R('POST', '/teach/profile', function (WP_REST_Request $r) {
        $uid = get_current_user_id();
        $p = (array) aio_p($r, 'profile', []);
        $t = fn($k, $n = 120) => aio_clean_text($p[$k] ?? '', $n);
        $out = ['name' => $t('name', 80), 'title' => $t('title', 90), 'bio' => aio_clean_textarea($p['bio'] ?? '', 800), 'cats' => aio_clean_list($p['cats'] ?? [], 12, 40),
            'city' => $t('city', 60), 'years' => is_numeric($p['years'] ?? null) ? max(0, min(60, (int) $p['years'])) : '', 'history' => aio_clean_textarea($p['history'] ?? '', 800),
            'linkedin' => esc_url_raw((string) ($p['linkedin'] ?? '')), 'photo' => esc_url_raw((string) ($p['photo'] ?? '')),
            'centerName' => $t('centerName', 90), 'kind' => $t('kind', 60), 'licenses' => aio_tch_licenses($p['licenses'] ?? []), 'address' => $t('address', 200),
            'phone' => aio_en_digits(preg_replace('/[\s\-]/', '', (string) ($p['phone'] ?? ''))), 'website' => esc_url_raw((string) ($p['website'] ?? '')),
            'staff' => array_values(array_filter(array_map(fn($s) => ['name' => aio_clean_text($s['name'] ?? '', 80), 'title' => aio_clean_text($s['title'] ?? '', 90)], array_slice((array) ($p['staff'] ?? []), 0, 30)), fn($s) => $s['name'] !== ''))];
        $biz = aio_tch_acct($uid) === 'business';
        if ($biz) {
            if ($out['centerName'] === '' || $out['city'] === '') return aio_err('نام مرکز و شهر لازم است.');
            if (!preg_match('/^0\d{9,10}$/', $out['phone'])) return aio_err('تلفن مرکز را با پیش‌شماره وارد کنید.');
        } elseif ($out['name'] === '' || $out['title'] === '' || $out['bio'] === '') return aio_err('نام، عنوان تخصصی و بیوگرافی لازم است.');
        foreach (['linkedin', 'website'] as $k) if ($out[$k] !== '' && strpos($out[$k], 'https://') !== 0) return aio_err('لینک‌ها باید با https:// شروع شوند.');
        foreach ((array) ($p['licenses'] ?? []) as $l) if (is_array($l) && trim((string) ($l['title'] ?? '')) === '' && trim(implode('', array_map('strval', array_intersect_key($l, ['issuer' => 1, 'number' => 1, 'expires' => 1])))) !== '') return aio_err('عنوان هر مجوز لازم است.');
        aio_set_umeta($uid, 'teacher_profile', $out);
        do_action('aio_data_changed');
        return aio_ok([], true);
    }, $teach);
    $R('POST', '/teach/acct', function (WP_REST_Request $r) {
        update_user_meta(get_current_user_id(), 'aio_acct', aio_p($r, 'acct') === 'business' ? 'business' : 'personal');
        return aio_ok([], true);
    }, $teach);
    $R('POST', '/teach/payout', function (WP_REST_Request $r) {
        $iban = strtoupper(preg_replace('/\s/', '', aio_en_digits((string) aio_p($r, 'iban'))));
        if ($iban !== '' && !preg_match('/^IR\d{24}$/', $iban)) return aio_err('شماره شبا باید با IR و ۲۴ رقم باشد.');
        aio_set_umeta(get_current_user_id(), 'teacher_payout', ['owner' => aio_clean_text(aio_p($r, 'owner'), 80), 'iban' => $iban]);
        return aio_ok([], true);
    }, $teach);
    $R('POST', '/teach/org-offer', function (WP_REST_Request $r) {
        $uid = get_current_user_id();
        $list = (array) aio_umeta($uid, 'teach_org_offers', []);
        $title = aio_clean_text(aio_p($r, 'title'), 150);
        if (mb_strlen($title) < 6) return aio_err('عنوان کارگاه را بنویسید.');
        $price = aio_p($r, 'price');
        $list[] = ['id' => uniqid('o'), 'title' => $title, 'cat' => sanitize_key((string) aio_p($r, 'cat')), 'hours' => is_numeric(aio_p($r, 'hours')) ? (int) aio_p($r, 'hours') : null,
            'price' => ($price === '' || $price === null || !is_numeric($price)) ? null : (int) $price, 'cities' => aio_clean_text(aio_p($r, 'cities'), 150), 'status' => 'pending', 'date' => aio_jdate('Y/m/d')];
        aio_set_umeta($uid, 'teach_org_offers', array_slice($list, -30));
        aio_notify_admin('پیشنهاد آموزش سازمانی', '<p>«' . esc_html($title) . '» توسط ' . esc_html(wp_get_current_user()->display_name) . ' ثبت شد.</p>');
        return aio_ok([], true);
    }, $teach);
    $R('DELETE', '/teach/org-offer/(?P<oid>[A-Za-z0-9]+)', function (WP_REST_Request $r) {
        $uid = get_current_user_id();
        aio_set_umeta($uid, 'teach_org_offers', array_values(array_filter((array) aio_umeta($uid, 'teach_org_offers', []), fn($o) => ($o['id'] ?? '') !== (string) $r['oid'])));
        return aio_ok([], true);
    }, $teach);

    /* ثبت‌نام در یک نوبت مشخص (حضوری/زنده) — رزرو + همان جریان ثبت‌نام/پرداخت دوره */
    $R('POST', '/courses/(?P<id>\d+)/session', function (WP_REST_Request $r) {
        $uid = get_current_user_id();
        $cid = (int) $r['id'];
        $c = get_post($cid);
        if (!$c || $c->post_type !== 'aio_course' || $c->post_status !== 'publish') return aio_err('دوره پیدا نشد.', 404);
        $i = (int) aio_p($r, 'index', -1);
        $s = ((array) aio_meta($cid, 'sessions', []))[$i] ?? null;
        if (!$s) return aio_err('این نوبت پیدا نشد.', 404);
        $bk = (array) aio_umeta($uid, 'session_bookings', []);
        $has = false;
        foreach ($bk as $b) if ((int) ($b['courseId'] ?? 0) === $cid && (int) ($b['index'] ?? -1) === $i) $has = true;
        if (!$has) {
            $counts = (array) aio_meta($cid, 'session_counts', []);
            if (!empty($s['seats']) && (int) ($counts[$i] ?? 0) >= (int) $s['seats']) return aio_err('ظرفیت این نوبت تکمیل شده است.');
            $counts[$i] = (int) ($counts[$i] ?? 0) + 1;
            aio_set_meta($cid, 'session_counts', $counts);
            $bk[] = ['courseId' => $cid, 'index' => $i, 'title' => $c->post_title, 'place' => $s['online'] ? 'آنلاین' : trim($s['city'] . ' · ' . $s['venue'], ' ·'),
                'start' => $s['start'], 'days' => $s['days'], 'time' => $s['time'], 'date' => aio_jdate('Y/m/d')];
            aio_set_umeta($uid, 'session_bookings', array_slice($bk, -50));
        }
        $res = aio_api_enroll($r);
        if (is_wp_error($res)) return $res;
        $d = $res->get_data();
        $d['session'] = $s;
        $res->set_data($d);
        return $res;
    }, $user);
}, 20);

/** بعد از ذخیره‌ی سازنده‌ی هسته: نوبت‌ها و درس‌های اسلایدی از پیش‌نویس به متای دوره */
function aio_tch_after_builder_save(int $id): void
{
    $uid = get_current_user_id();
    $d = (array) aio_meta($id, 'builder', []);
    $sessions = (($d['format'] ?? 'self') === 'self') ? [] : aio_tch_clean_sessions($d['sessions'] ?? []);
    aio_tch_save_sessions($id, $sessions);
    $syl = (array) aio_meta($id, 'syllabus', []);
    foreach ((array) ($d['syllabus'] ?? []) as $mi => $m) {
        foreach ((array) ($m['lessons'] ?? []) as $li => $l) {
            if (($l['type'] ?? '') !== 'slides' || !isset($syl[$mi]['lessons'][$li])) continue;
            $syl[$mi]['lessons'][$li] = array_merge($syl[$mi]['lessons'][$li], aio_tch_clean_slides_lesson((array) $l, $uid));
        }
    }
    aio_set_meta($id, 'syllabus', $syl);
}

/* ================================================================
   داده‌ی عمومی: نوبت‌ها روی دوره‌ها، نوع درس «اسلاید»، طراح آزمون آموزشگاه
   ================================================================ */
add_filter('aio_public_data', function (array $d) {
    if (isset($d['AIO_COURSES']) && is_array($d['AIO_COURSES'])) {
        foreach ($d['AIO_COURSES'] as &$c) {
            $id = (int) ($c['id'] ?? 0);
            if (!$id) continue;
            $c['sessions'] = array_values((array) aio_meta($id, 'sessions', []));
            $counts = (array) aio_meta($id, 'session_counts', []);
            foreach ($c['sessions'] as $i => &$s) { $s['booked'] = (int) ($counts[$i] ?? 0); }
            unset($s);
            /* درس اسلایدی: فقط اطلاع وجود فایل/اسلاید (محتوا پس از ثبت‌نام از API) */
            $syl = (array) aio_meta($id, 'syllabus', []);
            foreach ((array) ($c['syllabus'] ?? []) as $mi => &$m) {
                foreach ((array) ($m['lessons'] ?? []) as $li => &$l) {
                    $src = $syl[$mi]['lessons'][$li] ?? [];
                    if (!empty($src['file']) || !empty($src['slides'])) { $l['hasSlides'] = true; $l['slideCount'] = count((array) ($src['slides'] ?? [])); }
                }
                unset($l);
            }
            unset($m);
        }
        unset($c);
    }
    /* ارائه‌دهنده‌ی دوره‌ی مدرس/آموزشگاه خودِ اوست (۱۴۰۵/۰۹) — نه «آیولب»؛ نام از پروفایل */
    if (isset($d['AIO_COURSES']) && is_array($d['AIO_COURSES'])) {
        $added = [];
        foreach ($d['AIO_COURSES'] as &$c) {
            if (!in_array((string) ($c['providerId'] ?? ''), ['', 'aiolab', 'mine'], true)) continue;
            $post = get_post((int) ($c['id'] ?? 0));
            $uid = $post ? (int) $post->post_author : 0;
            if (!$uid || aio_persona($uid) !== 'teacher') continue;
            $pid = 't' . $uid;
            $c['providerId'] = $pid;
            if (isset($added[$pid])) continue;
            $u = get_userdata($uid);
            $pr = (array) aio_umeta($uid, 'teacher_profile', []);
            $biz = aio_tch_acct($uid) === 'business';
            $nm = trim((string) ($biz ? ($pr['centerName'] ?? '') : ($pr['name'] ?? '')));
            $added[$pid] = ['id' => $pid, 'name' => $nm !== '' ? $nm : ($u ? $u->display_name : ''), 'kind' => $biz ? ((string) ($pr['kind'] ?? '') ?: 'آموزشگاه') : 'مدرس',
                'color' => '#0d9488', 'labId' => null, 'about' => wp_strip_all_tags((string) ($pr['bio'] ?? ''))];
        }
        unset($c);
        if ($added) $d['AIO_PROVIDERS'] = array_merge(array_values((array) ($d['AIO_PROVIDERS'] ?? [])), array_values($added));
    }
    $lt = $d['AIO_LESSON_TYPES'] ?? null;
    if (is_object($lt) || is_array($lt)) {
        $lt = (array) $lt;
        if (!isset($lt['slides'])) $lt['slides'] = ['name' => 'اسلاید / پاورپوینت', 'icon' => '▭'];
        $d['AIO_LESSON_TYPES'] = (object) $lt;
    }
    if (isset($d['AIO_EXAMS']) && is_array($d['AIO_EXAMS'])) {
        foreach ($d['AIO_EXAMS'] as &$e) {
            $t = (int) aio_meta((int) ($e['id'] ?? 0), 'author_teacher', 0);
            if ($t && ($u = get_userdata($t))) {
                $p = (array) aio_umeta($t, 'teacher_profile', []);
                $nm = aio_tch_acct($t) === 'business' ? (string) ($p['centerName'] ?? '') : (string) ($p['name'] ?? '');
                $e['by'] = $nm !== '' ? $nm : $u->display_name;
            }
        }
        unset($e);
    }
    $d['AIO_EXAM_BADGES'] = aio_exam_badges();
    return $d;
});

/* ================================================================
   AIO_ME: پروفایل آموزشگاه، آزمون‌ها، دانشجویان، درآمد، رزروهای نوبت
   ================================================================ */
add_filter('aio_me', function ($me, $uid) {
    if (!is_array($me) || !$uid) return $me;
    $me['sessionBookings'] = array_values((array) aio_umeta($uid, 'session_bookings', []));
    if (!aio_tch_is_teacher($uid)) return $me;
    if (empty($me['acct'])) $me['acct'] = aio_tch_acct($uid);
    $me['teacherProfile'] = aio_umeta($uid, 'teacher_profile', null) ?: null;
    if (is_array($me['teacherProfile'])) $me['teacherProfile']['licenses'] = aio_tch_licenses($me['teacherProfile']['licenses'] ?? []);
    $me['teacherPayout'] = (object) aio_umeta($uid, 'teacher_payout', []);
    $me['teachOrgOffers'] = array_values((array) aio_umeta($uid, 'teach_org_offers', []));
    $me['myExams'] = array_map(fn($p) => aio_exam_item($p), get_posts(['post_type' => 'aio_exam', 'post_status' => ['publish', 'pending', 'draft'], 'author' => $uid, 'numberposts' => -1]));
    $courses = get_posts(['post_type' => 'aio_course', 'post_status' => ['publish', 'pending', 'draft'], 'author' => $uid, 'numberposts' => -1]);
    $share = (int) aio_opt('teacher_share', 80);
    $students = []; $earn = [];
    foreach ($courses as $c) {
        $total_l = count(aio_course_lessons($c->ID));
        $book = [];
        foreach (get_users(['meta_key' => '_aio_enr_' . $c->ID, 'fields' => ['ID', 'display_name'], 'number' => 300]) as $su) {
            $e = aio_course_enrollment((int) $su->ID, $c->ID) ?: [];
            $sess = '';
            foreach ((array) aio_umeta((int) $su->ID, 'session_bookings', []) as $b) if ((int) ($b['courseId'] ?? 0) === $c->ID) $sess = trim(($b['place'] ?? '') . ' · ' . ($b['start'] ?? ''), ' ·');
            $students[] = ['name' => $su->display_name, 'course' => $c->post_title, 'courseId' => $c->ID, 'session' => $sess ?: (aio_meta($c->ID, 'format', 'self') === 'self' ? 'خودآموز' : '—'),
                'date' => (string) ($e['date'] ?? ''), 'pct' => $total_l ? (int) round(count((array) ($e['done'] ?? [])) / $total_l * 100) : 0, 'cert' => !empty($e['certId'])];
        }
        $n = 0; $total = 0;
        foreach (get_posts(['post_type' => 'aio_order', 'post_status' => 'publish', 'numberposts' => -1, 'meta_key' => '_aio_status', 'meta_value' => ['paid', 'done'], 'meta_compare' => 'IN']) as $o) {
            foreach ((array) aio_meta($o->ID, 'items', []) as $it) {
                if (($it['kind'] ?? '') === 'course' && (int) ($it['ref'] ?? 0) === $c->ID) { $n++; $total += (int) ($it['price'] ?? 0); }
            }
        }
        if ($n) $earn[] = ['title' => $c->post_title, 'n' => $n, 'total' => $total, 'fee' => (int) round($total * (100 - $share) / 100), 'mine' => (int) round($total * $share / 100)];
    }
    $me['teachStudents'] = $students;
    $me['teachEarnings'] = $earn;
    $me['teacherShare'] = $share;
    return $me;
}, 20, 2);

/* اسکریپت‌های صفحه: آداپتور سرور (teach-wp) و افزوده‌های آکادمی */
add_filter('aio_page_scripts', function ($list, $role) {
    if (in_array($role, ['courses', 'tpl-course', 'teach', 'home', 'course-builder', 'tpl-learn', 'dashboard'], true)) {
        $list[] = 'teach-wp';
        $list[] = 'academy-extra';
    }
    if (in_array($role, ['teach', 'challenges', 'dashboard', 'employer', 'home', 'tpl-lab'], true)) { /* tpl-lab: بخش «اسپانسر چالش علمی» در صفحه‌ی مرکز */
        if (!in_array('teach-wp', $list, true)) $list[] = 'teach-wp';
        $list[] = 'challenges';
    }
    if ($role === 'dashboard') $list[] = 'teach-dashboard';
    if ($role === 'employer') $list[] = 'teach-employer';
    return $list;
}, 10, 2);

/* ================================================================
   ارتقا: نوع درس اسلاید، آیکن‌های رسمی، نوبت‌ها و اسلایدهای نمونه، نشان آزمون‌ها
   ================================================================ */
add_action('init', function () {
    if ((int) get_option('aio_teach_ver', 0) >= AIO_TEACH_VER) return;
    if (!post_type_exists('aio_course')) return;
    aio_tch_upgrade();
    update_option('aio_teach_ver', AIO_TEACH_VER);
}, 30);

function aio_tch_upgrade(): array
{
    $r = [];
    /* ۱) انواع درس: آیکن‌های نوشتاری (بدون ایموجی) + «اسلاید / پاورپوینت» */
    $lists = get_option('aio_lists', []);
    if (is_array($lists)) {
        $icons = ['video' => '▶', 'reading' => '≡', 'quiz' => '✓', 'lab' => '△', 'project' => '◎', 'slides' => '▭'];
        $lt = (array) ($lists['lesson_types'] ?? []);
        foreach ($lt as &$t) if (isset($icons[$t['id'] ?? ''])) $t['icon'] = $icons[$t['id']];
        unset($t);
        if (!in_array('slides', array_column($lt, 'id'), true)) $lt[] = ['id' => 'slides', 'name' => 'اسلاید / پاورپوینت', 'icon' => '▭'];
        $lists['lesson_types'] = $lt;
        update_option('aio_lists', $lists);
        $r['lesson_types'] = count($lt);
    }
    /* ۲) نوبت‌ها و درس‌های اسلایدی نمونه (همان داده‌ی دمو) روی دوره‌های نمونه */
    $seed = json_decode((string) @file_get_contents(AIO_DIR . 'data/teach-seed.json'), true) ?: [];
    $n = 0;
    foreach ((array) ($seed['sessions'] ?? []) as $demo => $list) {
        $cid = aio_post_by_demo('aio_course', 'course-' . $demo);
        if (!$cid || aio_meta($cid, 'sessions')) continue;
        aio_tch_save_sessions($cid, aio_tch_clean_sessions($list));
        $n++;
    }
    foreach ((array) ($seed['slides'] ?? []) as $demo => $rows) {
        $cid = aio_post_by_demo('aio_course', 'course-' . $demo);
        if (!$cid) continue;
        $syl = (array) aio_meta($cid, 'syllabus', []);
        foreach ($rows as $row) {
            $mi = (int) $row['mi'];
            $l = (array) $row['lesson'];
            if (!isset($syl[$mi])) continue;
            if (in_array($l['t'], array_column((array) ($syl[$mi]['lessons'] ?? []), 't'), true)) continue;
            $syl[$mi]['lessons'][] = ['t' => aio_clean_text($l['t'], 200), 'type' => 'slides', 'min' => (int) ($l['min'] ?? 10), 'video' => '', 'body' => ''] + aio_tch_clean_slides_lesson($l, 1);
        }
        aio_set_meta($cid, 'syllabus', $syl);
    }
    $r['sessions'] = $n;
    /* ۳) نشان آزمون‌ها: کلید آیکن به‌جای ایموجی */
    $map = ["\u{1FA78}" => 'drop', "\u{1F6E1}\u{FE0F}" => 'shield', "\u{1F6E1}" => 'shield', "\u{1F9E4}" => 'flask', "\u{1F9EC}" => 'dna', "\u{1F52C}" => 'scope', "\u{1F396}\u{FE0F}" => 'shield', "\u{1F396}" => 'shield', "\u{1F3C5}" => 'shield', "\u{1F393}" => 'grad'];
    foreach (get_posts(['post_type' => 'aio_exam', 'post_status' => 'any', 'numberposts' => -1, 'fields' => 'ids']) as $eid) {
        $b = (string) aio_meta($eid, 'badge', '');
        if (isset($map[$b])) aio_set_meta($eid, 'badge', $map[$b]);
        elseif (!isset(AIO_EXAM_BADGES[$b])) aio_set_meta($eid, 'badge', 'shield');
    }
    do_action('aio_data_changed');
    return $r;
}

/* مجوزهای مدرس/آموزشگاه (۱۴۰۵/۰۹): فهرست جدا از حوزه‌ها — هر مورد {title, issuer, number, expires}
   داده‌ی قدیمی (یک متن با جداکننده‌ی «،») به فهرست تبدیل می‌شود. */
function aio_tch_licenses($v): array
{
    if (!is_array($v)) $v = array_map(fn($t) => ['title' => $t], preg_split('/[،,\n]+/u', (string) $v));
    $out = [];
    foreach (array_slice($v, 0, 20) as $l) {
        if (!is_array($l)) $l = ['title' => (string) $l];
        $o = ['title' => aio_clean_text($l['title'] ?? '', 120), 'issuer' => aio_clean_text($l['issuer'] ?? '', 90),
              'number' => aio_clean_text($l['number'] ?? '', 40), 'expires' => aio_clean_text($l['expires'] ?? '', 20)];
        if ($o['title'] !== '') $out[] = $o;
    }
    return $out;
}
