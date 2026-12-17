<?php
/* پنهان نگه‌داشتن نام کاربری حساب‌ها (مدیران و کاربران) از بازدیدکننده‌ی ناشناس:
   API کاربران، آرشیو نویسنده (‎/?author=N و ‎/author/…)، نقشه‌ی سایت کاربران، oEmbed، خوراک RSS و پیام‌های خطای ورود. */
defined('ABSPATH') || exit;

/** فقط کسی که در پیشخوان محتوا می‌نویسد به فهرست کاربران نیاز دارد */
function aio_can_see_users(): bool
{
    return current_user_can('list_users') || current_user_can('edit_posts');
}

/* ‎/wp-json/wp/v2/users و ‎/users/{id} ( ‎/users/me برای خود کاربر باز می‌ماند) */
add_filter('rest_pre_dispatch', function ($result, $server, $request) {
    $route = strtolower(untrailingslashit((string) $request->get_route()));
    if (!preg_match('#^/wp/v2/users(?:/|$)#', $route) || $route === '/wp/v2/users/me' || aio_can_see_users()) return $result;
    return new WP_Error('rest_no_route', 'مسیر پیدا نشد.', ['status' => 404]);
}, 10, 3);

/* شناسه و لینک نویسنده در خروجی نوشته‌ها */
add_action('init', function () {
    foreach (get_post_types(['show_in_rest' => true]) as $pt) {
        add_filter("rest_prepare_$pt", function ($res) {
            if ($res instanceof WP_REST_Response && !aio_can_see_users()) {
                $d = $res->get_data();
                if (is_array($d) && isset($d['author'])) { unset($d['author']); $res->set_data($d); }
                $res->remove_link('author');
            }
            return $res;
        }, 99);
    }
}, 99);

/* آرشیو نویسنده: پاسخ یکسانِ «پیدا نشد» برای شناسه‌ی موجود و ناموجود */
add_filter('request', function ($vars) {
    if (is_admin()) return $vars;
    if (isset($vars['author']) || isset($vars['author_name']) || ($vars['sitemap'] ?? '') === 'users') {
        unset($vars['author'], $vars['author_name'], $vars['sitemap'], $vars['sitemap-subtype']);
        $vars['error'] = '404';
    }
    return $vars;
});
add_filter('redirect_canonical', fn($to) => isset($_GET['author']) || isset($_GET['author_name']) ? false : $to);
add_filter('author_link', fn() => home_url('/'));

add_filter('wp_sitemaps_add_provider', fn($provider, $name) => $name === 'users' ? false : $provider, 10, 2);

add_filter('oembed_response_data', function ($data) {
    unset($data['author_name'], $data['author_url']);
    return $data;
});

/* خوراک RSS: نام سایت به‌جای نام حساب */
add_filter('the_author', fn($name) => is_feed() ? get_bloginfo('name') : $name);

/* ورود: پیام یکسان برای «نام کاربری نیست» و «رمز غلط است» */
add_filter('authenticate', function ($user) {
    if (is_wp_error($user) && array_intersect($user->get_error_codes(), ['invalid_username', 'invalid_email', 'incorrect_password', 'invalidcombo'])) {
        return new WP_Error('aio_login_failed', 'نام کاربری یا رمز عبور درست نیست.');
    }
    return $user;
}, 99);
add_filter('login_errors', function ($msg) {
    $act = isset($_REQUEST['action']) ? sanitize_key(wp_unslash($_REQUEST['action'])) : 'login';
    return in_array($act, ['lostpassword', 'retrievepassword'], true) ? 'اگر این مشخصات در سایت ثبت شده باشد، لینک بازیابی به ایمیل حساب فرستاده می‌شود.' : $msg;
});
