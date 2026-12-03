<?php
/* چالش علمی هفتگی/ماهانه (جریان آموزشگاه)
 * - تعریف، ویرایش و داوری: فقط آموزشگاهِ صاحب چالش (نویسنده‌ی نوشته) یا مدیر سایت
 * - شرکت در چالش: کاربر واردشده؛ ورودیه از طریق سفارش/درگاه موجود (kind=challenge) پیش از ارسال پاسخ
 * - برندگان (۳ پاسخ برتر) با نام و محل کار فعلی عمومی می‌شوند؛ پاسخ بقیه هرگز عمومی نیست
 * - اسپانسری: فقط برای چالش‌های موجود؛ تأیید با آموزشگاه صاحب چالش یا مدیر سایت
 * داده: نوشته‌ی aio_challenge + متا (_aio_*): period, status, group, question, hint, image, fee, prize, prize_amount,
 *       sponsor_org, opens, deadline, days_left, participants_base, answers {uid: {...}}, winners [...], sponsor_requests [...]
 */
defined('ABSPATH') || exit;

const AIO_CH_VER = 1;
const AIO_CH_PERIODS = ['weekly' => 'هفتگی', 'monthly' => 'ماهانه'];
const AIO_CH_STATUSES = ['open' => 'در حال برگزاری', 'judging' => 'در حال داوری', 'closed' => 'پایان‌یافته'];

add_action('init', function () {
    register_post_type('aio_challenge', [
        'labels' => aio_cpt_labels('چالش علمی', 'چالش‌های علمی'), 'public' => false, 'show_ui' => true, 'show_in_rest' => false,
        'has_archive' => false, 'rewrite' => false, 'query_var' => false, 'exclude_from_search' => true, 'publicly_queryable' => false,
        'map_meta_cap' => true, 'capability_type' => 'post', 'supports' => ['title', 'author'], 'menu_icon' => 'dashicons-awards', 'menu_position' => 27,
    ]);
}, 9);

/* ---------- کمکی‌ها ---------- */
function aio_ch_get(int $id): ?WP_Post
{
    $p = get_post($id);
    return ($p && $p->post_type === 'aio_challenge' && $p->post_status !== 'trash') ? $p : null;
}
function aio_ch_can_manage(int $cid, int $uid = 0): bool
{
    $uid = $uid ?: get_current_user_id();
    if (!$uid) return false;
    if (user_can($uid, 'manage_options')) return true;
    return aio_tch_is_teacher($uid) && (int) get_post_field('post_author', $cid) === $uid;
}
function aio_ch_owner_name(int $uid): string
{
    $u = get_userdata($uid);
    if (!$u) return 'آکادمی آیولب';
    if (user_can($u, 'manage_options')) return 'آکادمی آیولب';
    $p = (array) aio_umeta($uid, 'teacher_profile', []);
    $nm = aio_tch_acct($uid) === 'business' ? (string) ($p['centerName'] ?? '') : (string) ($p['name'] ?? '');
    return $nm !== '' ? $nm : $u->display_name;
}
/** سفارش ورودیه‌ی پرداخت‌شده‌ی کاربر برای یک چالش */
function aio_ch_paid_order(int $uid, int $cid): int
{
    foreach (get_posts(['post_type' => 'aio_order', 'author' => $uid, 'post_status' => 'publish', 'numberposts' => 50, 'meta_key' => '_aio_status', 'meta_value' => ['paid', 'done'], 'meta_compare' => 'IN']) as $o) {
        $it = ((array) aio_meta($o->ID, 'items', []))[0] ?? [];
        if (($it['kind'] ?? '') === 'challenge' && (int) ($it['ref'] ?? 0) === $cid) return $o->ID;
    }
    return 0;
}
/** محل کار فعلی کاربر (از رزومه‌ی ساخت‌یافته) برای نمایش کنار برنده */
function aio_ch_user_org(int $uid): array
{
    $cv = function_exists('aio_cv') ? (array) aio_cv($uid) : [];
    foreach ((array) ($cv['experience'] ?? []) as $x) {
        if (empty($x['end']) && !empty($x['orgName'])) {
            $oid = (int) ($x['orgId'] ?? 0);
            return ['orgName' => (string) $x['orgName'], 'orgId' => $oid ?: null, 'orgUrl' => $oid ? (string) get_permalink($oid) : ''];
        }
    }
    return [];
}
function aio_ch_item(WP_Post $p, bool $private = false): array
{
    $id = $p->ID;
    $m = fn($k, $d = '') => aio_meta($id, $k, $d);
    $answers = (array) $m('answers', []);
    $sp = (int) $m('sponsor_org', 0);
    $item = [
        'id' => $id, 'period' => (string) $m('period', 'weekly'), 'status' => (string) $m('status', 'open'), 'group' => (string) $m('group', ''),
        'title' => $p->post_title, 'question' => (string) $m('question', ''), 'hint' => (string) $m('hint', ''), 'image' => (string) $m('image', ''),
        'fee' => (int) $m('fee', 0), 'prize' => (string) $m('prize', ''), 'prizeAmount' => (int) $m('prize_amount', 0),
        'sponsorOrgId' => $sp ?: null, 'opens' => (string) $m('opens', ''), 'deadline' => (string) $m('deadline', ''), 'daysLeft' => (int) $m('days_left', 0),
        'participants' => (int) $m('participants_base', 0), 'participantsShown' => (int) $m('participants_base', 0) + count($answers),
        'owner' => aio_ch_owner_name((int) $p->post_author), 'ownerId' => (int) $p->post_author,
        'winners' => array_values(array_map(fn($w) => array_intersect_key($w, array_flip(['rank', 'name', 'answer', 'score', 'orgName', 'orgId', 'orgUrl'])), (array) $m('winners', []))),
        'sample' => (bool) get_post_meta($id, '_aio_sample', true),
    ];
    if ($private) $item['postStatus'] = $p->post_status;
    return $item;
}

/* ================================================================
   داده‌ی عمومی
   ================================================================ */
add_filter('aio_public_data', function (array $d) {
    $d['AIO_CHALLENGES'] = array_map('aio_ch_item', get_posts(['post_type' => 'aio_challenge', 'post_status' => 'publish', 'numberposts' => 60, 'orderby' => 'date', 'order' => 'DESC']));
    $d['AIO_CH_PERIODS'] = AIO_CH_PERIODS;
    return $d;
});

/* ================================================================
   AIO_ME: ورودی‌های من، درخواست‌های اسپانسری من، چالش‌های آموزشگاه من (پاسخ‌ها برای داوری)
   ================================================================ */
add_filter('aio_me', function ($me, $uid) {
    if (!is_array($me) || !$uid) return $me;
    $entries = [];
    $mine = (array) aio_umeta($uid, 'challenge_entries', []);
    foreach ($mine as $cid => $e) {
        $cid = (int) $cid;
        if (!aio_ch_get($cid)) continue;
        $ans = ((array) aio_meta($cid, 'answers', []))[$uid] ?? null;
        $entries[$cid] = ['paid' => (bool) aio_ch_paid_order($uid, $cid), 'paidAt' => (string) ($e['paidAt'] ?? ''), 'orderId' => (int) ($e['orderId'] ?? 0),
            'text' => (string) ($ans['text'] ?? ''), 'submittedAt' => (string) ($ans['date'] ?? ''), 'name' => (string) ($ans['name'] ?? '')];
    }
    $me['chEntries'] = (object) $entries;
    /* درخواست‌های اسپانسری که این کاربر (شرکت/آزمایشگاه) فرستاده */
    $reqs = [];
    foreach (get_posts(['post_type' => 'aio_challenge', 'post_status' => 'publish', 'numberposts' => -1, 'fields' => 'ids']) as $cid) {
        foreach ((array) aio_meta($cid, 'sponsor_requests', []) as $q) if ((int) ($q['uid'] ?? 0) === $uid) $reqs[] = $q;
    }
    $me['chSponsorReqs'] = $reqs;
    /* آموزشگاه (یا مدیر): چالش‌های خودش + پاسخ‌ها + درخواست‌های اسپانسری */
    if (aio_tch_can_teach($uid)) {
        $q = ['post_type' => 'aio_challenge', 'post_status' => ['publish', 'draft', 'pending'], 'numberposts' => -1];
        if (!user_can($uid, 'manage_options')) $q['author'] = $uid;
        $own = [];
        foreach (get_posts($q) as $p) {
            $subs = [];
            foreach ((array) aio_meta($p->ID, 'answers', []) as $auid => $a) {
                $subs[] = ['key' => 'u' . $auid, 'uid' => (int) $auid, 'name' => (string) ($a['name'] ?? ''), 'answer' => (string) ($a['text'] ?? ''), 'date' => (string) ($a['date'] ?? ''), 'sample' => !empty($a['sample'])];
            }
            $own[] = aio_ch_item($p, true) + ['submissions' => $subs, 'sponsorRequests' => array_values((array) aio_meta($p->ID, 'sponsor_requests', []))];
        }
        $me['chOwned'] = $own;
    }
    return $me;
}, 20, 2);

/* ================================================================
   REST
   ================================================================ */
add_action('rest_api_init', function () {
    $user = fn() => is_user_logged_in();
    $R = function (string $m, string $route, callable $cb, $perm) {
        register_rest_route(AIO_NS, $route, ['methods' => $m, 'callback' => $cb, 'permission_callback' => $perm]);
    };

    /* ساخت/ویرایش چالش (آموزشگاه صاحب یا مدیر) */
    $R('POST', '/challenges', function (WP_REST_Request $r) {
        $uid = get_current_user_id();
        if (!aio_tch_can_teach($uid)) return aio_err('تعریف چالش علمی فقط با حساب «آموزشگاه» ممکن است.', 403);
        $c = (array) aio_p($r, 'challenge', []);
        $id = (int) ($c['id'] ?? 0);
        if ($id && (!aio_ch_get($id) || !aio_ch_can_manage($id, $uid))) $id = 0;
        if (!empty($c['isNew'])) $id = 0;
        $title = aio_clean_text($c['title'] ?? '', 150);
        $question = aio_clean_textarea($c['question'] ?? '', 3000);
        $prize = aio_clean_text($c['prize'] ?? '', 150);
        if ($title === '' || $question === '' || $prize === '') return aio_err('عنوان، متن سؤال و متن جایزه لازم است.');
        if (!$id && !aio_rate_limit('chnew' . $uid, 20, DAY_IN_SECONDS)) return aio_err('امروز چالش‌های زیادی ساخته‌اید.', 429);
        $arr = ['post_type' => 'aio_challenge', 'post_title' => $title, 'post_status' => 'publish'];
        if ($id) { $arr['ID'] = $id; $id = wp_update_post($arr, true); }
        else { $arr['post_author'] = $uid; $id = wp_insert_post($arr, true); }
        if (is_wp_error($id)) return aio_err('ذخیره ناموفق بود.');
        aio_set_meta($id, 'period', isset(AIO_CH_PERIODS[$c['period'] ?? '']) ? $c['period'] : 'weekly');
        aio_set_meta($id, 'status', isset(AIO_CH_STATUSES[$c['status'] ?? '']) ? $c['status'] : 'open');
        aio_set_meta($id, 'group', sanitize_key($c['group'] ?? ''));
        aio_set_meta($id, 'question', $question);
        aio_set_meta($id, 'hint', aio_clean_text($c['hint'] ?? '', 200));
        aio_set_meta($id, 'image', aio_clean_text($c['image'] ?? '', 120));
        aio_set_meta($id, 'fee', max(0, (int) ($c['fee'] ?? 0)));
        aio_set_meta($id, 'prize', $prize);
        aio_set_meta($id, 'prize_amount', max(0, (int) ($c['prizeAmount'] ?? 0)));
        foreach (['opens', 'deadline'] as $k) aio_set_meta($id, $k, aio_clean_text($c[$k] ?? '', 20));
        aio_set_meta($id, 'days_left', max(0, (int) ($c['daysLeft'] ?? 0)));
        aio_set_meta($id, 'participants_base', max(0, (int) ($c['participants'] ?? 0)));
        /* اسپانسر را فقط مدیر سایت مستقیم تعیین می‌کند؛ آموزشگاه از راه تأیید درخواست اسپانسری */
        if (current_user_can('manage_options') && array_key_exists('sponsorOrgId', $c)) aio_set_meta($id, 'sponsor_org', (int) $c['sponsorOrgId']);
        do_action('aio_data_changed');
        return aio_ok(['id' => $id], true);
    }, $user);

    /* انتشار برندگان (حداکثر ۳ رتبه) */
    $R('POST', '/challenges/(?P<id>\d+)/winners', function (WP_REST_Request $r) {
        $cid = (int) $r['id'];
        if (!aio_ch_get($cid) || !aio_ch_can_manage($cid)) return aio_err('چالش پیدا نشد.', 404);
        $answers = (array) aio_meta($cid, 'answers', []);
        $wins = []; $ranks = [];
        foreach (array_slice((array) aio_p($r, 'winners', []), 0, 3) as $w) {
            $rank = max(1, min(3, (int) ($w['rank'] ?? 0)));
            if (in_array($rank, $ranks, true)) return aio_err('هر رتبه فقط به یک پاسخ داده شود.');
            $ranks[] = $rank;
            $key = (string) ($w['key'] ?? '');
            $auid = (int) preg_replace('/\D/', '', $key);
            $a = $answers[$auid] ?? null;
            if (!$a) return aio_err('پاسخ انتخاب‌شده پیدا نشد.');
            $org = !empty($a['sample']) ? array_intersect_key($a, array_flip(['orgName', 'orgId', 'orgUrl'])) : aio_ch_user_org($auid);
            $wins[] = ['rank' => $rank, 'uid' => $auid, 'name' => (string) $a['name'], 'answer' => (string) $a['text'], 'score' => is_numeric($w['score'] ?? null) ? max(0, min(100, (int) $w['score'])) : null] + $org;
        }
        if (!$wins) return aio_err('حداقل یک پاسخ را رتبه‌بندی کنید.');
        usort($wins, fn($a, $b) => $a['rank'] <=> $b['rank']);
        aio_set_meta($cid, 'winners', $wins);
        aio_set_meta($cid, 'status', 'closed');
        foreach ($wins as $w) {
            if (!empty($w['uid']) && get_userdata($w['uid'])) aio_notify((int) $w['uid'], 'پاسخ شما در چالش «' . get_the_title($cid) . '» رتبه‌ی ' . aio_fa($w['rank']) . ' را گرفت.', aio_page_url('challenges', '#ch-' . $cid), 'چالش علمی آیولب', true);
        }
        do_action('aio_data_changed');
        return aio_ok([], true);
    }, $user);

    /* پرداخت ورودیه: سفارش kind=challenge؛ رایگان = فوراً پرداخت‌شده */
    $R('POST', '/challenges/(?P<id>\d+)/pay', function (WP_REST_Request $r) {
        $uid = get_current_user_id();
        $cid = (int) $r['id'];
        $p = aio_ch_get($cid);
        if (!$p || $p->post_status !== 'publish') return aio_err('چالش پیدا نشد.', 404);
        if (aio_meta($cid, 'status', 'open') !== 'open') return aio_err('مهلت شرکت در این چالش تمام شده است.');
        if (aio_user_role($uid) === 'employer' || aio_user_role($uid) === 'supplier') return aio_err('شرکت در چالش برای اشخاص است؛ سازمان‌ها می‌توانند اسپانسر شوند.', 403);
        $ent = (array) aio_umeta($uid, 'challenge_entries', []);
        $paid = aio_ch_paid_order($uid, $cid);
        if ($paid) return aio_ok(['paid' => true], true);
        $fee = (int) aio_meta($cid, 'fee', 0);
        $oid = aio_find_pending_order($uid, 'challenge', $cid) ?: aio_create_order($uid, ['kind' => 'challenge', 'ref' => $cid, 'code' => 'CH' . $cid,
            'title' => 'ورودیه چالش «' . $p->post_title . '»', 'price' => $fee, 'unit' => 'چالش ' . (AIO_CH_PERIODS[aio_meta($cid, 'period', 'weekly')] ?? '')]);
        if (!$oid) return aio_err('ثبت سفارش ناموفق بود.');
        $ent[$cid] = ['orderId' => $oid, 'paidAt' => aio_jdate('Y/m/d')];
        aio_set_umeta($uid, 'challenge_entries', $ent);
        $st = (string) aio_meta($oid, 'status');
        if (in_array($st, ['paid', 'done'], true)) return aio_ok(['paid' => true], true);
        return aio_ok(['paid' => false, 'order' => $oid, 'checkout' => aio_checkout_url($oid)], true);
    }, $user);

    /* ارسال پاسخ (پس از پرداخت؛ یک بار) */
    $R('POST', '/challenges/(?P<id>\d+)/answer', function (WP_REST_Request $r) {
        $uid = get_current_user_id();
        $cid = (int) $r['id'];
        $p = aio_ch_get($cid);
        if (!$p || $p->post_status !== 'publish') return aio_err('چالش پیدا نشد.', 404);
        if (aio_meta($cid, 'status', 'open') !== 'open') return aio_err('مهلت ارسال پاسخ تمام شده است.');
        if (!aio_ch_paid_order($uid, $cid)) return aio_err('ابتدا ورودیه را پرداخت کنید.', 402);
        $text = aio_clean_textarea(aio_p($r, 'text'), 4000);
        if (mb_strlen($text) < 20) return aio_err('پاسخ خیلی کوتاه است (حداقل ۲۰ نویسه).');
        $answers = (array) aio_meta($cid, 'answers', []);
        if (isset($answers[$uid])) return aio_err('پاسخ شما قبلاً ثبت شده است.');
        $answers[$uid] = ['name' => wp_get_current_user()->display_name, 'text' => $text, 'date' => aio_jdate('Y/m/d')];
        aio_set_meta($cid, 'answers', $answers);
        $ent = (array) aio_umeta($uid, 'challenge_entries', []);
        $ent[$cid] = ($ent[$cid] ?? []) + ['paidAt' => aio_jdate('Y/m/d')];
        aio_set_umeta($uid, 'challenge_entries', $ent);
        do_action('aio_data_changed');
        return aio_ok([], true);
    }, $user);

    /* درخواست اسپانسری از سوی شرکت/آزمایشگاه — فقط برای چالش موجود و باز */
    $R('POST', '/challenges/(?P<id>\d+)/sponsor', function (WP_REST_Request $r) {
        $uid = get_current_user_id();
        $cid = (int) $r['id'];
        $p = aio_ch_get($cid);
        if (!$p || $p->post_status !== 'publish' || aio_meta($cid, 'status', 'open') !== 'open') return aio_err('چالشی را که می‌خواهید اسپانسرش شوید انتخاب کنید (تعریف چالش فقط با آموزشگاه‌هاست).');
        if (!in_array(aio_user_role($uid), ['employer', 'supplier', 'admin'], true)) return aio_err('اسپانسری مخصوص حساب شرکت یا آزمایشگاه است.', 403);
        if (aio_meta($cid, 'sponsor_org', 0)) return aio_err('این چالش اسپانسر دارد.');
        $org = (int) aio_p($r, 'orgId');
        if (!$org || get_post_type($org) !== 'aio_lab' || ((int) get_post_field('post_author', $org) !== $uid && !current_user_can('manage_options'))) return aio_err('ابتدا سازمان خود را ثبت کنید.');
        $amount = (int) aio_p($r, 'amount');
        if ($amount < 500000) return aio_err('مبلغ جایزه را وارد کنید (حداقل ۵۰۰ هزار تومان).');
        if (!aio_rate_limit('chsp' . $uid, 15, DAY_IN_SECONDS)) return aio_err('درخواست‌های زیادی ثبت کرده‌اید.', 429);
        $list = (array) aio_meta($cid, 'sponsor_requests', []);
        $q = ['id' => (int) (microtime(true) * 1000), 'challengeId' => $cid, 'uid' => $uid, 'orgId' => $org, 'orgName' => get_the_title($org), 'amount' => $amount,
            'group' => sanitize_key((string) aio_p($r, 'group')), 'prizeText' => aio_clean_text(aio_p($r, 'prizeText'), 100), 'note' => aio_clean_textarea(aio_p($r, 'note'), 500),
            'status' => 'pending', 'date' => aio_jdate('Y/m/d')];
        $list[] = $q;
        aio_set_meta($cid, 'sponsor_requests', $list);
        $owner = (int) $p->post_author;
        if ($owner && !user_can($owner, 'manage_options')) aio_notify($owner, 'درخواست اسپانسری تازه برای چالش «' . $p->post_title . '» از ' . get_the_title($org), aio_page_url('teach', '#challenges'), 'چالش علمی آیولب', true);
        aio_notify_admin('درخواست اسپانسری چالش', '<p>' . esc_html(get_the_title($org)) . ' برای «' . esc_html($p->post_title) . '» ' . esc_html(aio_fa($amount)) . ' تومان پیشنهاد داد.</p>');
        return aio_ok(['request' => $q], true);
    }, $user);

    /* تأیید/رد درخواست اسپانسری (صاحب چالش یا مدیر) */
    $R('POST', '/challenges/(?P<id>\d+)/sponsor/(?P<rid>\d+)', function (WP_REST_Request $r) {
        $cid = (int) $r['id'];
        if (!aio_ch_get($cid) || !aio_ch_can_manage($cid)) return aio_err('چالش پیدا نشد.', 404);
        $approve = aio_bool(aio_p($r, 'approve', false));
        $list = (array) aio_meta($cid, 'sponsor_requests', []);
        $found = null;
        foreach ($list as &$q) {
            if ((string) ($q['id'] ?? '') !== (string) $r['rid']) continue;
            if ($approve && aio_meta($cid, 'sponsor_org', 0)) return aio_err('این چالش اسپانسر دارد.');
            $q['status'] = $approve ? 'approved' : 'rejected';
            $found = $q;
        }
        unset($q);
        if (!$found) return aio_err('درخواست پیدا نشد.', 404);
        aio_set_meta($cid, 'sponsor_requests', $list);
        if ($approve) {
            aio_set_meta($cid, 'sponsor_org', (int) $found['orgId']);
            aio_set_meta($cid, 'prize_amount', max((int) aio_meta($cid, 'prize_amount', 0), (int) $found['amount']));
            aio_set_meta($cid, 'prize', aio_fa(number_format((int) $found['amount'])) . ' تومان' . ($found['prizeText'] ? ' + ' . $found['prizeText'] : ''));
        }
        if (!empty($found['uid'])) aio_notify((int) $found['uid'], 'درخواست اسپانسری شما برای چالش «' . get_the_title($cid) . '» ' . ($approve ? 'تأیید شد.' : 'پذیرفته نشد.'), aio_page_url('employer', '#sponsor'), 'چالش علمی آیولب', true);
        do_action('aio_data_changed');
        return aio_ok([], true);
    }, $user);
});

/* ================================================================
   پیشخوان (مدیر سایت): ستون‌ها و جعبه‌ی جزئیات، داوری و اسپانسری
   ================================================================ */
add_filter('manage_aio_challenge_posts_columns', function ($cols) {
    return ['cb' => $cols['cb'] ?? '', 'title' => 'عنوان', 'aio_ch_period' => 'دوره', 'aio_ch_status' => 'وضعیت', 'aio_ch_answers' => 'پاسخ‌ها', 'aio_ch_sponsor' => 'اسپانسر', 'author' => 'طراح', 'date' => $cols['date'] ?? 'تاریخ'];
});
add_action('manage_aio_challenge_posts_custom_column', function ($col, $id) {
    if ($col === 'aio_ch_period') echo esc_html(AIO_CH_PERIODS[aio_meta($id, 'period', 'weekly')] ?? '');
    if ($col === 'aio_ch_status') echo esc_html(AIO_CH_STATUSES[aio_meta($id, 'status', 'open')] ?? '');
    if ($col === 'aio_ch_answers') echo esc_html(aio_fa(count((array) aio_meta($id, 'answers', []))));
    if ($col === 'aio_ch_sponsor') { $s = (int) aio_meta($id, 'sponsor_org', 0); $pend = count(array_filter((array) aio_meta($id, 'sponsor_requests', []), fn($q) => ($q['status'] ?? '') === 'pending'));
        echo $s ? esc_html(get_the_title($s)) : '—'; if ($pend) echo ' <span style="color:#b45309">(' . esc_html(aio_fa($pend)) . ' درخواست در انتظار)</span>'; }
}, 10, 2);

add_action('add_meta_boxes_aio_challenge', function () {
    add_meta_box('aio_ch_fields', 'جزئیات چالش', 'aio_ch_box_fields', 'aio_challenge', 'normal', 'high');
    add_meta_box('aio_ch_judge', 'پاسخ‌ها و داوری (سه پاسخ برتر)', 'aio_ch_box_judge', 'aio_challenge', 'normal');
    add_meta_box('aio_ch_sponsor', 'درخواست‌های اسپانسری', 'aio_ch_box_sponsor', 'aio_challenge', 'side');
});
function aio_ch_box_fields(WP_Post $p): void
{
    wp_nonce_field('aio_ch_save', 'aio_ch_nonce');
    $m = fn($k, $d = '') => aio_meta($p->ID, $k, $d);
    $sel = function ($name, $opts, $val) { $h = "<select name=\"$name\">"; foreach ($opts as $k => $v) $h .= '<option value="' . esc_attr($k) . '"' . selected($val, $k, false) . '>' . esc_html($v) . '</option>'; return $h . '</select>'; };
    $depts = ['' => '—'];
    foreach ((array) get_terms(['taxonomy' => 'aio_dept', 'hide_empty' => false]) as $t) if ($t instanceof WP_Term) $depts[$t->slug] = $t->name;
    $orgs = ['0' => 'بدون اسپانسر (آیولب)'];
    foreach (get_posts(['post_type' => 'aio_lab', 'post_status' => 'publish', 'numberposts' => 300]) as $o) $orgs[$o->ID] = $o->post_title;
    $in = fn($n, $v, $t = 'text') => '<input type="' . $t . '" name="' . $n . '" value="' . esc_attr((string) $v) . '" class="regular-text">';
    echo '<table class="form-table"><tbody>';
    echo '<tr><th>دوره</th><td>' . $sel('aio_ch[period]', AIO_CH_PERIODS, $m('period', 'weekly')) . ' &nbsp; وضعیت ' . $sel('aio_ch[status]', AIO_CH_STATUSES, $m('status', 'open')) . ' &nbsp; حوزه ' . $sel('aio_ch[group]', $depts, $m('group')) . '</td></tr>';
    echo '<tr><th>متن سؤال</th><td><textarea name="aio_ch[question]" rows="7" class="large-text">' . esc_textarea((string) $m('question')) . '</textarea></td></tr>';
    echo '<tr><th>راهنمای پاسخ</th><td>' . $in('aio_ch[hint]', $m('hint')) . '</td></tr>';
    echo '<tr><th>ورودیه (تومان)</th><td>' . $in('aio_ch[fee]', $m('fee', 0), 'number') . '</td></tr>';
    echo '<tr><th>جایزه</th><td>' . $in('aio_ch[prize]', $m('prize')) . ' مبلغ ' . $in('aio_ch[prize_amount]', $m('prize_amount', 0), 'number') . '</td></tr>';
    echo '<tr><th>اسپانسر</th><td>' . $sel('aio_ch[sponsor_org]', $orgs, (string) $m('sponsor_org', 0)) . '</td></tr>';
    echo '<tr><th>شروع / مهلت (شمسی)</th><td>' . $in('aio_ch[opens]', $m('opens')) . ' ' . $in('aio_ch[deadline]', $m('deadline')) . ' روز باقی‌مانده ' . $in('aio_ch[days_left]', $m('days_left', 0), 'number') . '</td></tr>';
    echo '<tr><th>شرکت‌کننده‌ی پایه</th><td>' . $in('aio_ch[participants_base]', $m('participants_base', 0), 'number') . '</td></tr>';
    echo '</tbody></table>';
}
function aio_ch_box_judge(WP_Post $p): void
{
    $answers = (array) aio_meta($p->ID, 'answers', []);
    $wins = [];
    foreach ((array) aio_meta($p->ID, 'winners', []) as $w) $wins[(int) ($w['uid'] ?? 0) . '|' . ($w['name'] ?? '')] = $w;
    if (!$answers) { echo '<p>هنوز پاسخی ارسال نشده است.</p>'; return; }
    echo '<p>برای سه پاسخ برتر رتبه‌ی ۱ تا ۳ بدهید و «به‌روزرسانی» را بزنید؛ وضعیت چالش «پایان‌یافته» و برندگان عمومی می‌شوند.</p><table class="widefat striped"><thead><tr><th>نام</th><th>پاسخ</th><th>رتبه</th><th>امتیاز</th></tr></thead><tbody>';
    foreach ($answers as $uid => $a) {
        $w = $wins[(int) $uid . '|' . ($a['name'] ?? '')] ?? null;
        echo '<tr><td>' . esc_html((string) ($a['name'] ?? '')) . '<br><small>' . esc_html((string) ($a['date'] ?? '')) . '</small></td><td style="white-space:pre-line">' . esc_html((string) ($a['text'] ?? '')) . '</td>';
        echo '<td><select name="aio_ch_rank[' . esc_attr((string) $uid) . ']"><option value="">—</option>';
        foreach ([1, 2, 3] as $rk) echo '<option value="' . $rk . '"' . selected((int) ($w['rank'] ?? 0), $rk, false) . '>' . esc_html(aio_fa($rk)) . '</option>';
        echo '</select></td><td><input type="number" min="0" max="100" style="width:70px" name="aio_ch_score[' . esc_attr((string) $uid) . ']" value="' . esc_attr((string) ($w['score'] ?? '')) . '"></td></tr>';
    }
    echo '</tbody></table>';
}
function aio_ch_box_sponsor(WP_Post $p): void
{
    $list = (array) aio_meta($p->ID, 'sponsor_requests', []);
    if (!$list) { echo '<p>درخواستی ثبت نشده است.</p>'; return; }
    foreach ($list as $q) {
        echo '<div style="border-bottom:1px solid #ddd;padding:6px 0"><b>' . esc_html((string) $q['orgName']) . '</b> — ' . esc_html(aio_fa(number_format((int) $q['amount']))) . ' تومان';
        if (!empty($q['prizeText'])) echo '<br><small>' . esc_html((string) $q['prizeText']) . '</small>';
        if (!empty($q['note'])) echo '<br><small>' . esc_html((string) $q['note']) . '</small>';
        echo '<br>وضعیت: ' . esc_html(['pending' => 'در انتظار', 'approved' => 'تأیید شد', 'rejected' => 'رد شد'][$q['status']] ?? $q['status']);
        if (($q['status'] ?? '') === 'pending') echo '<br><label><input type="radio" name="aio_ch_sp[' . esc_attr((string) $q['id']) . ']" value="1"> تأیید</label> <label><input type="radio" name="aio_ch_sp[' . esc_attr((string) $q['id']) . ']" value="0"> رد</label>';
        echo '</div>';
    }
}
add_action('save_post_aio_challenge', function ($id) {
    if (!isset($_POST['aio_ch_nonce']) || !wp_verify_nonce($_POST['aio_ch_nonce'], 'aio_ch_save') || !current_user_can('edit_post', $id)) return;
    $c = (array) wp_unslash($_POST['aio_ch'] ?? []);
    if ($c) {
        aio_set_meta($id, 'period', isset(AIO_CH_PERIODS[$c['period'] ?? '']) ? $c['period'] : 'weekly');
        aio_set_meta($id, 'status', isset(AIO_CH_STATUSES[$c['status'] ?? '']) ? $c['status'] : 'open');
        aio_set_meta($id, 'group', sanitize_key($c['group'] ?? ''));
        aio_set_meta($id, 'question', sanitize_textarea_field($c['question'] ?? ''));
        foreach (['hint', 'prize', 'opens', 'deadline'] as $k) aio_set_meta($id, $k, sanitize_text_field($c[$k] ?? ''));
        foreach (['fee', 'prize_amount', 'days_left', 'participants_base', 'sponsor_org'] as $k) aio_set_meta($id, $k, max(0, (int) ($c[$k] ?? 0)));
    }
    /* داوری از پیشخوان */
    $ranks = array_filter(array_map('intval', (array) ($_POST['aio_ch_rank'] ?? [])));
    if ($ranks) {
        $answers = (array) aio_meta($id, 'answers', []);
        $scores = (array) ($_POST['aio_ch_score'] ?? []);
        $wins = []; $used = [];
        foreach ($ranks as $uid => $rk) {
            if ($rk < 1 || $rk > 3 || in_array($rk, $used, true) || !isset($answers[$uid])) continue;
            $used[] = $rk;
            $a = $answers[$uid];
            $org = !empty($a['sample']) ? array_intersect_key($a, array_flip(['orgName', 'orgId', 'orgUrl'])) : aio_ch_user_org((int) $uid);
            $wins[] = ['rank' => $rk, 'uid' => (int) $uid, 'name' => (string) $a['name'], 'answer' => (string) $a['text'], 'score' => is_numeric($scores[$uid] ?? null) ? (int) $scores[$uid] : null] + $org;
        }
        usort($wins, fn($a, $b) => $a['rank'] <=> $b['rank']);
        if ($wins) { aio_set_meta($id, 'winners', $wins); aio_set_meta($id, 'status', 'closed'); }
    }
    /* تأیید/رد اسپانسری از پیشخوان */
    $sp = (array) ($_POST['aio_ch_sp'] ?? []);
    if ($sp) {
        $list = (array) aio_meta($id, 'sponsor_requests', []);
        foreach ($list as &$q) {
            if (!isset($sp[(string) $q['id']]) || ($q['status'] ?? '') !== 'pending') continue;
            $ok = $sp[(string) $q['id']] === '1' && !aio_meta($id, 'sponsor_org', 0);
            $q['status'] = $ok ? 'approved' : 'rejected';
            if ($ok) {
                aio_set_meta($id, 'sponsor_org', (int) $q['orgId']);
                aio_set_meta($id, 'prize_amount', max((int) aio_meta($id, 'prize_amount', 0), (int) $q['amount']));
                aio_set_meta($id, 'prize', aio_fa(number_format((int) $q['amount'])) . ' تومان' . ($q['prizeText'] ? ' + ' . $q['prizeText'] : ''));
            }
            if (!empty($q['uid'])) aio_notify((int) $q['uid'], 'درخواست اسپانسری شما برای چالش «' . get_the_title($id) . '» ' . ($ok ? 'تأیید شد.' : 'پذیرفته نشد.'), aio_page_url('employer', '#sponsor'), 'چالش علمی آیولب', true);
        }
        unset($q);
        aio_set_meta($id, 'sponsor_requests', $list);
    }
    do_action('aio_data_changed');
});

/* ================================================================
   داده‌ی نمونه: دو آموزشگاه نمونه و پنج چالش (همان دمو)، با برچسب «نمونه»
   ================================================================ */
function aio_ch_sample_teacher(string $name, string $acct, string $email): int
{
    $u = get_user_by('email', $email);
    if ($u) return (int) $u->ID;
    $uid = wp_insert_user(['user_login' => 'teach_' . substr(md5($email), 0, 8), 'user_email' => $email, 'user_pass' => wp_generate_password(24), 'display_name' => $name, 'role' => 'aio_teacher']);
    if (is_wp_error($uid)) return 0;
    update_user_meta($uid, 'aio_acct', $acct);
    update_user_meta($uid, '_aio_sample', 1);
    $p = $acct === 'business' ? ['centerName' => $name, 'kind' => 'آموزشگاه تخصصی', 'city' => 'تهران', 'bio' => 'آموزشگاه تخصصی علوم آزمایشگاهی (نمونه).', 'cats' => ['qc', 'microbiology']]
        : ['name' => $name, 'title' => 'دکترای بیوشیمی بالینی · مدرس', 'bio' => 'مدرس دوره‌های هماتولوژی و بیوشیمی (نمونه).', 'cats' => ['hematology', 'biochemistry'], 'city' => 'تهران'];
    aio_set_umeta($uid, 'teacher_profile', $p);
    return (int) $uid;
}
function aio_ch_import_samples(): int
{
    $seed = json_decode((string) @file_get_contents(AIO_DIR . 'data/teach-seed.json'), true) ?: [];
    $owners = [];
    $n = 0;
    foreach ((array) ($seed['challenges'] ?? []) as $c) {
        $demo = 'challenge-' . $c['id'];
        if (aio_post_by_demo('aio_challenge', $demo)) continue;
        $owner = (string) ($c['owner'] ?? '');
        if (!isset($owners[$owner])) $owners[$owner] = aio_ch_sample_teacher($owner ?: 'آکادمی آیولب', str_contains($owner, 'آموزشگاه') ? 'business' : 'personal', 'teacher-' . substr(md5($owner), 0, 6) . '@aiolab.invalid');
        $sp = !empty($c['sponsorOrgId']) ? aio_post_by_demo('aio_lab', 'lab-' . $c['sponsorOrgId']) : 0;
        $org = fn($x) => array_filter(['orgName' => $x['orgName'] ?? '', 'orgId' => !empty($x['orgDemo']) ? (aio_post_by_demo('aio_lab', 'lab-' . $x['orgDemo']) ?: null) : null]);
        $answers = [];
        $i = 0;
        foreach ((array) ($c['subs'] ?? []) as $s) { $answers['900' . (++$i)] = ['name' => $s['name'], 'text' => $s['answer'], 'date' => (string) ($c['opens'] ?? ''), 'sample' => 1] + $org($s); }
        $wins = [];
        foreach ((array) ($c['winners'] ?? []) as $w) {
            $key = '';
            foreach ($answers as $k => $a) if ($a['name'] === $w['name']) $key = $k;
            if (!$key) { $key = '900' . (++$i); $answers[$key] = ['name' => $w['name'], 'text' => $w['answer'], 'date' => (string) ($c['opens'] ?? ''), 'sample' => 1] + $org($w); }
            $o = $org($w);
            if (!empty($o['orgId'])) $o['orgUrl'] = (string) get_permalink($o['orgId']);
            $wins[] = ['rank' => (int) $w['rank'], 'uid' => (int) $key, 'name' => $w['name'], 'answer' => $w['answer'], 'score' => $w['score'] ?? null] + $o;
        }
        $id = aio_insert_sample(['post_type' => 'aio_challenge', 'post_title' => $c['title'], 'post_author' => $owners[$owner] ?: 1], $demo, [
            'period' => $c['period'], 'status' => $c['status'], 'group' => $c['group'], 'question' => $c['question'], 'hint' => $c['hint'] ?? '', 'image' => $c['image'] ?? '',
            'fee' => (int) $c['fee'], 'prize' => $c['prize'], 'prize_amount' => (int) ($c['prizeAmount'] ?? 0), 'sponsor_org' => $sp, 'opens' => $c['opens'] ?? '',
            'deadline' => $c['deadline'] ?? '', 'days_left' => (int) ($c['daysLeft'] ?? 0), 'participants_base' => (int) ($c['participants'] ?? 0),
            'answers' => $answers, 'winners' => $wins, 'sponsor_requests' => [],
        ]);
        if ($id > 0) $n++;
    }
    do_action('aio_data_changed');
    return $n;
}
add_filter('aio_import_all_extra', function ($r) { $r['چالش‌های علمی نمونه'] = aio_ch_import_samples(); return $r; });
add_action('init', function () {
    if ((int) get_option('aio_ch_ver', 0) >= AIO_CH_VER) return;
    if (!function_exists('aio_insert_sample')) return;
    update_option('aio_ch_ver', AIO_CH_VER);
    /* فقط وقتی سایت داده‌ی نمونه دارد (مثلاً مرکز نمونه‌ی ۵) نمونه‌ی چالش هم ساخته شود */
    if (aio_post_by_demo('aio_lab', 'lab-1')) aio_ch_import_samples();
}, 40);
