<?php
/* تازه‌سازی آگهی‌های نمونه (فقط _aio_sample=1): تاریخ انتشار نسبت به امروز، انقضای ۶۰ روزه، وضعیت «منتشرشده»
   و اتصال دوباره به مرکز نمونه‌ی همان آگهی. آگهی‌های واقعی کاربران دست نمی‌خورند.
   اجرا: python3 tools/wp.py php-file tools/refresh-sample-jobs.php */
$seed = [];
foreach ((array) aio_seed()['AIO_JOBS'] as $j) $seed['job-' . $j['id']] = $j;
$n = 0;
foreach (get_posts(['post_type' => 'aio_job', 'post_status' => 'any', 'numberposts' => -1, 'meta_key' => '_aio_sample', 'meta_value' => 1]) as $p) {
    $demo = (string) get_post_meta($p->ID, '_aio_demo_id', true);
    if (!isset($seed[$demo])) continue;
    $j = $seed[$demo];
    $ts = time() - (int) $j['days'] * DAY_IN_SECONDS - 3600;
    /* بدون wp_update_post تا فیلترهای محتوا (kses) به متن آگهی دست نزنند */
    $GLOBALS['wpdb']->update($GLOBALS['wpdb']->posts, ['post_status' => 'publish', 'post_date' => wp_date('Y-m-d H:i:s', $ts), 'post_date_gmt' => gmdate('Y-m-d H:i:s', $ts)], ['ID' => $p->ID]);
    clean_post_cache($p->ID);
    aio_set_meta($p->ID, 'expires', wp_date('Y-m-d', $ts + 60 * DAY_IN_SECONDS));
    $lab = aio_post_by_demo('aio_lab', 'lab-' . $j['labId']);
    if ($lab) aio_set_meta($p->ID, 'lab_id', $lab);
    $n++;
}
do_action('aio_data_changed');
return ['refreshed' => $n];
