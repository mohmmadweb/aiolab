<?php
/**
 * داده‌ی نمونه‌ی «بازار» (همان نمونه‌های دمو) — یک‌بار، فقط وقتی سایت داده‌ی نمونه دارد.
 * همه با _aio_sample=1 علامت می‌خورند و از «تنظیمات آیولب ← ابزارها ← حذف داده‌های نمونه» یکجا حذف می‌شوند.
 */
defined('ABSPATH') || exit;

const AIO_MARKET_SEED_VER = 1;

add_action('init', function () {
    if ((int) get_option('aio_market_seed', 0) >= AIO_MARKET_SEED_VER) return;
    if (!function_exists('aio_post_by_demo') || !aio_post_by_demo('aio_lab', 'lab-5')) { update_option('aio_market_seed', AIO_MARKET_SEED_VER, false); return; }
    update_option('aio_market_seed', AIO_MARKET_SEED_VER, false);
    aio_market_seed();
}, 40);

function aio_market_seed(): array
{
    $L = fn($n) => aio_post_by_demo('aio_lab', 'lab-' . $n);
    $Pr = fn($n) => aio_post_by_demo('aio_product', 'product-' . $n);
    $r = [];

    /* ---------- شرکت خدماتی نمونه «آچار طب» ---------- */
    if (!$L(14)) {
        $id = aio_insert_sample(['post_type' => 'aio_lab', 'post_title' => 'شرکت فنی‌مهندسی آچار طب',
            'post_content' => 'آچار طب در تعمیر، سرویس دوره‌ای و کالیبراسیون دستگاه‌های بیوشیمی، هماتولوژی و تجهیزات عمومی آزمایشگاه تخصص دارد؛ با تیم سیار در تهران و البرز و قطعات یدکی اصل.'], 'lab-14', [
            'vertical' => 'lab', 'city' => 'تهران', 'province' => 'tehran', 'type' => 'شرکت خدمات فنی', 'sector' => 'private', 'org_kind' => 'distributor', 'org_type' => 'company',
            'size' => '۱۰ تا ۵۰ نفر', 'color' => '#ea580c', 'lat' => 35.6890, 'lng' => 51.3890, 'address' => 'تهران، خیابان انقلاب، نبش خیابان فلسطین، پلاک ۴۱۲',
            'perks' => ['ماشین شرکتی', 'آموزش رایگان', 'پورسانت'], 'staff' => 22, 'founded' => 1394, 'verified' => 1, 'avg_salary' => 21.5, 'avg_salary_updated' => '۱۴۰۵/۰۷/۱۰',
            'tagline' => 'تعمیر و کالیبراسیون دستگاه‌های آزمایشگاهی', 'services' => ['کالیبراسیون تجهیزات', 'خدمات پس از فروش'], 'accreditations' => ['ISO 9001'],
            'hours_days' => [0, 1, 2, 3, 4, 5], 'hours_from' => 8, 'hours_to' => 18, 'phone' => '02166400000', 'email' => 'info@acharteb.example',
            'gallery' => [['att' => 0, 't' => 'کارگاه تعمیرات', 'c' => '#ea580c']]]);
        $r['شرکت آچار طب'] = $id > 0 ? 1 : 0;
    }

    /* ---------- پروفایل گسترده‌ی شرکت‌ها ---------- */
    $orgs = [
        5 => ['company_types' => ['importer', 'service'], 'groups' => ['hematology', 'biochemistry', 'hormone'], 'represents' => ['sysmex', 'mindray'],
            'repairs' => [['group' => 'hematology', 'item' => 'cell-counter', 'brand' => 'sysmex', 'models' => 'XN-350, XN-550, XS-1000i'],
                          ['group' => 'biochemistry', 'item' => 'auto-chem', 'brand' => 'mindray', 'models' => 'BS-200, BS-240, BS-380']],
            'ceo' => ['name' => 'مهندس کامران صالحی', 'title' => 'مدیرعامل', 'bio' => '۲۲ سال سابقه در واردات و پشتیبانی تجهیزات تشخیص آزمایشگاهی؛ فارغ‌التحصیل مهندسی پزشکی دانشگاه امیرکبیر.'],
            'catalogs' => [['att' => 0, 'name' => 'کاتالوگ محصولات زیست‌تجهیز ۱۴۰۵.pdf', 'size' => '۲٫۴ مگابایت', 'sample' => 1]],
            'documents' => [['id' => 's51', 'kind' => 'مجوز تجهیزات پزشکی (IMED)', 'name' => 'IMED-1405.pdf', 'size' => '', 'status' => 'verified', 'date' => '۱۴۰۵/۰۷/۰۱'],
                            ['id' => 's52', 'kind' => 'گواهی نمایندگی رسمی', 'name' => 'Sysmex-Authorization.pdf', 'size' => '', 'status' => 'verified', 'date' => '۱۴۰۵/۰۷/۰۱']],
            'customers' => [['lab' => 1, 'tag' => 'customer', 'note' => 'قرارداد سرویس سالانه XN-550'], ['lab' => 6, 'tag' => 'lead', 'note' => '']]],
        10 => ['company_types' => ['manufacturer'], 'groups' => ['hormone', 'biochemistry'],
            'ceo' => ['name' => 'دکتر نسرین فرهمند', 'title' => 'مدیرعامل و بنیان‌گذار', 'bio' => 'دکترای بیوشیمی بالینی؛ بنیان‌گذار پارس‌بیوتک و مجری ۴ طرح فناوری کیت‌های تشخیصی.'],
            'catalogs' => [['att' => 0, 'name' => 'کاتالوگ کیت‌های پارس‌بیوتک.pdf', 'size' => '۳٫۲ مگابایت', 'sample' => 1]],
            'documents' => [['id' => 's101', 'kind' => 'گواهی ISO', 'name' => 'ISO13485.pdf', 'size' => '', 'status' => 'verified', 'date' => '۱۴۰۵/۰۶/۱۵'],
                            ['id' => 's102', 'kind' => 'گواهی دانش‌بنیان', 'name' => 'knowledge-based.pdf', 'size' => '', 'status' => 'verified', 'date' => '۱۴۰۵/۰۶/۱۵']]],
        11 => ['company_types' => ['distributor'], 'groups' => ['general', 'biochemistry', 'urinalysis'], 'represents' => ['pishtaz', 'parsazmoon', 'diasys', 'hettich'],
            'catalogs' => [['att' => 0, 'name' => 'لیست قیمت و محصولات آریامد.pdf', 'size' => '۸۵۰ کیلوبایت', 'sample' => 1]],
            'documents' => [['id' => 's111', 'kind' => 'روزنامه رسمی / پروانه ثبت', 'name' => 'registration.pdf', 'size' => '', 'status' => 'pending', 'date' => '۱۴۰۵/۰۸/۰۲']]],
        14 => ['company_types' => ['service'], 'groups' => ['biochemistry', 'hematology', 'general'],
            'repairs' => [['group' => 'biochemistry', 'item' => 'auto-chem', 'brand' => 'hitachi', 'models' => '912, 917, 902'],
                          ['group' => 'biochemistry', 'item' => 'auto-chem', 'brand' => 'mindray', 'models' => 'BS-200, BS-380'],
                          ['group' => 'hematology', 'item' => 'cell-counter', 'brand' => 'sysmex', 'models' => 'KX-21, XP-300'],
                          ['group' => 'general', 'item' => 'centrifuge', 'brand' => 'hettich', 'models' => 'EBA 200, Rotofix 32']],
            'ceo' => ['name' => 'مهندس رضا کیانی', 'title' => 'مدیرعامل', 'bio' => 'متخصص تعمیر اتوآنالایزرهای ژاپنی با ۱۵ سال سابقه‌ی کار در شرکت‌های نمایندگی.'],
            'documents' => [['id' => 's141', 'kind' => 'گواهی ISO', 'name' => 'ISO9001.pdf', 'size' => '', 'status' => 'verified', 'date' => '۱۴۰۵/۰۵/۲۰']]],
    ];
    foreach ($orgs as $n => $x) {
        if (!($id = $L($n)) || aio_meta($id, 'company_types')) continue;
        foreach ($x as $k => $v) {
            if ($k === 'customers') { $v = array_values(array_filter(array_map(fn($c) => ($lab = $L($c['lab'])) ? ['labId' => $lab, 'tag' => $c['tag'], 'note' => $c['note']] : null, $v))); }
            aio_set_meta($id, $k, $v);
        }
    }

    /* ---------- بخش‌ها و تجهیزات آزمایشگاه‌ها ---------- */
    $groups = [1 => ['biochemistry', 'hormone', 'hematology', 'microbiology', 'pathology'], 2 => ['genetics'], 3 => ['biochemistry', 'hematology', 'coagulation'],
        4 => ['biochemistry', 'hematology', 'urinalysis'], 6 => ['biochemistry', 'hormone', 'microbiology'], 7 => ['genetics', 'hematology'], 8 => ['biochemistry', 'hematology'],
        9 => ['biochemistry', 'hormone', 'hematology'], 12 => ['microbiology', 'pathology'], 13 => ['biochemistry', 'hormone']];
    $labtypes = [1 => 'clinical', 2 => 'genetics', 3 => 'hospital', 4 => 'clinical', 6 => 'clinical', 7 => 'research', 8 => 'clinical', 9 => 'reference', 12 => 'university', 13 => 'clinical'];
    $equip = [
        1 => [['biochemistry', 'auto-chem', 'hitachi', '912', 1], ['hematology', 'cell-counter', 'sysmex', 'XN-550', 2], ['hormone', 'clia-analyzer', 'snibe', 'Maglumi 800', 1], ['general', 'centrifuge', 'hettich', 'EBA 200', 3]],
        2 => [['genetics', 'rt-pcr', 'qiagen', 'Rotor-Gene Q', 1], ['genetics', 'extractor', 'qiagen', 'QIAcube', 1]],
        3 => [['biochemistry', 'auto-chem', 'mindray', 'BS-240', 1], ['hematology', 'cell-counter', 'sysmex', 'XN-350', 1], ['coagulation', 'coag-analyzer', 'stago', 'STart Max', 1]],
        4 => [['hematology', 'cell-counter', 'mindray', 'BC-5000', 1], ['urinalysis', 'urine-analyzer', 'dirui', 'H-500', 1]],
        6 => [['biochemistry', 'auto-chem', 'hitachi', '917', 1], ['hormone', 'elisa-reader', 'biorad', 'PR 4100', 1]],
        7 => [['genetics', 'rt-pcr', 'biorad', 'CFX96', 1], ['hematology', 'cell-counter', 'beckman', 'DxH 520', 1]],
        8 => [['biochemistry', 'photometer', 'erba', 'Chem-7', 1], ['hematology', 'cell-counter', 'sysmex', 'KX-21', 1]],
        9 => [['biochemistry', 'auto-chem', 'roche', 'cobas c311', 1], ['hormone', 'clia-analyzer', 'roche', 'cobas e411', 1]],
        12 => [['microbiology', 'incubator', 'hettich', 'HettCube 200', 2]],
        13 => [['biochemistry', 'auto-chem', 'mindray', 'BS-200', 1], ['hormone', 'elisa-reader', 'biorad', 'PR 3100', 1]],
    ];
    foreach ($groups as $n => $g) {
        if (!($id = $L($n))) continue;
        if (!aio_meta($id, 'groups')) aio_set_meta($id, 'groups', $g);
        if (!aio_meta($id, 'lab_type') && isset($labtypes[$n])) aio_set_meta($id, 'lab_type', $labtypes[$n]);
        if (!aio_meta($id, 'equipment') && isset($equip[$n])) aio_set_meta($id, 'equipment', array_map(fn($e) => ['group' => $e[0], 'item' => $e[1], 'brand' => $e[2], 'model' => $e[3], 'count' => $e[4]], $equip[$n]));
    }

    /* ---------- محصولات: ویژگی‌های پارامتریک و محصولات تازه ---------- */
    $px = [
        1 => ['group' => 'hematology', 'item' => 'cell-counter', 'attrs' => ['method' => 'فلوسایتومتری فلورسنت', 'throughput' => 60, 'automation' => 'تمام‌خودکار', 'sample' => 'خون کامل']],
        2 => ['group' => 'biochemistry', 'item' => 'auto-chem', 'attrs' => ['method' => 'فتومتری (آنزیمی)', 'throughput' => 240, 'automation' => 'تمام‌خودکار', 'sample' => 'سرم / پلاسما'], 'is_new' => 1, 'launched' => '۱۴۰۵/۰۸/۰۱'],
        3 => ['group' => 'hematology', 'item' => 'cell-counter', 'attrs' => ['response' => 24, 'coverage' => 'تهران و البرز']],
        4 => ['group' => 'hormone', 'item' => 'tsh', 'attrs' => ['method' => 'الایزا', 'tests' => 96, 'sample' => 'سرم / پلاسما', 'storage' => '۲ تا ۸ درجه']],
        5 => ['group' => 'biochemistry', 'item' => 'glucose', 'attrs' => ['method' => 'فتومتری (آنزیمی)', 'tests' => 200, 'sample' => 'سرم / پلاسما', 'compat' => 'اغلب اتوآنالایزرهای باز', 'storage' => '۲ تا ۸ درجه']],
        6 => ['group' => 'general', 'item' => 'vacuum-tube', 'attrs' => ['material' => 'PET', 'volume' => '۳ میلی‌لیتر', 'pack' => 100]],
        7 => ['group' => 'general', 'item' => 'centrifuge', 'attrs' => ['capacity' => '۱۲ لوله ۱۵ میلی‌لیتری', 'power' => '۲۲۰ ولت']],
        8 => ['group' => 'genetics', 'item' => 'ngs-panel', 'attrs' => ['response' => 504, 'coverage' => 'سراسری (ارسال نمونه)']],
    ];
    foreach ($px as $n => $x) {
        if (!($id = $Pr($n)) || aio_meta($id, 'group')) continue;
        foreach ($x as $k => $v) aio_set_meta($id, $k, $v);
    }
    $newp = [
        9 => [5, 'analyzer', 'آنالایزر ایمونواسی Mindray CL-1000i', 'Mindray', 'CL-1000i', '', 'آنالایزر کمی‌لومینسانس تمام‌خودکار برای هورمون‌ها، مارکرهای توموری و عفونی؛ تازه وارد بازار ایران شده است.',
            [['منوی تست', 'بیش از ۱۰۰ تست']], ['group' => 'hormone', 'item' => 'clia-analyzer', 'attrs' => ['method' => 'کمی‌لومینسانس (CLIA)', 'throughput' => 180, 'automation' => 'تمام‌خودکار', 'sample' => 'سرم / پلاسما'], 'is_new' => 1, 'launched' => '۱۴۰۵/۰۸/۱۵']],
        10 => [11, 'reagent', 'کیت کلسترول پیشتاز طب', 'پیشتاز طب', 'CHOL-CHOD', 690000, 'معرف آنزیمی کلسترول تام؛ پخش سراسری با زنجیره‌ی سرد.',
            [['حجم', '۲×۱۰۰ میلی‌لیتر']], ['group' => 'biochemistry', 'item' => 'cholesterol', 'attrs' => ['method' => 'فتومتری (آنزیمی)', 'tests' => 400, 'sample' => 'سرم / پلاسما', 'storage' => '۲ تا ۸ درجه']]],
        11 => [10, 'reagent', 'کیت الایزا ویتامین D', 'پارس‌بیوتک', 'PB-VITD96', 4100000, 'کیت الایزای ۲۵-هیدروکسی ویتامین D با کالیبراتور قابل ردیابی.',
            [['تعداد تست', '۹۶']], ['group' => 'hormone', 'item' => 'vitd', 'attrs' => ['method' => 'الایزا', 'tests' => 96, 'sample' => 'سرم / پلاسما', 'storage' => '۲ تا ۸ درجه'], 'is_new' => 1, 'launched' => '۱۴۰۵/۰۷/۲۰']],
        12 => [14, 'service', 'تعمیر و سرویس اتوآنالایزر Hitachi 912/917', 'Hitachi', '912 / 917', '', 'عیب‌یابی، تعویض لامپ و سرنگ، کالیبراسیون و سرویس دوره‌ای با قطعات اصل؛ اعزام تکنسین در تهران و البرز.',
            [['گارانتی تعمیر', '۳ ماه']], ['group' => 'biochemistry', 'item' => 'auto-chem', 'attrs' => ['response' => 24, 'coverage' => 'تهران و البرز']]],
    ];
    foreach ($newp as $n => [$org, $cat, $name, $brand, $model, $price, $desc, $specs, $x]) {
        if (!($lab = $L($org))) continue;
        $id = aio_insert_sample(['post_type' => 'aio_product', 'post_title' => $name, 'post_content' => $desc], 'product-' . $n,
            ['lab_id' => $lab, 'brand' => $brand, 'model' => $model, 'price' => $price, 'specs' => array_map(fn($s) => ['k' => $s[0], 'v' => $s[1]], $specs)] + $x);
        if ($id > 0) wp_set_object_terms($id, $cat, 'aio_product_cat');
    }

    /* ---------- کارت ویزیت، استعلام و آگهی نمونه ---------- */
    $ins = function (string $type, string $title, string $content, string $demo, array $meta) {
        return aio_insert_sample(['post_type' => $type, 'post_title' => $title, 'post_content' => $content], $demo, $meta);
    };
    foreach ([
        ['c1', 5, 1, 'نماینده‌ی رسمی Sysmex هستیم؛ برای سل‌کانتر XN-550 شما قرارداد سرویس سالانه با ۱۵٪ تخفیف پیشنهاد می‌دهیم.', 'accepted'],
        ['c2', 14, 1, 'تعمیر و کالیبراسیون اتوآنالایزر Hitachi 912 با قطعه‌ی اصل و اعزام فوری در تهران.', 'pending'],
        ['c3', 3, 5, 'برای خرید یک آنالایزر ایمونواسی دنبال پیش‌فاکتور و دمو هستیم؛ لطفاً تماس بگیرید.', 'pending'],
    ] as [$d, $f, $t, $offer, $st]) {
        if (($fo = $L($f)) && ($to = $L($t))) $ins('aio_card', 'کارت ویزیت ' . get_the_title($fo) . ' به ' . get_the_title($to), $offer, 'card-' . $d, ['from_org' => $fo, 'to_org' => $to, 'status' => $st, 'product_id' => 0]);
    }
    foreach ([
        ['i1', 'quote', 1, 5, 1, 'برای دو دستگاه XN-550 با قرارداد سرویس دو ساله پیش‌فاکتور بفرستید.', 'new', '', null],
        ['i2', 'demo', 3, 5, 9, 'امکان دموی حضوری CL-1000i در شیراز هست؟', 'new', '', null],
        ['i3', 'repair', 6, 5, 0, 'خطای فلو در شمارش WBC؛ دستگاه از دیروز متوقف است.', 'answered', 'تکنسین ما فردا صبح اعزام می‌شود.', ['group' => 'hematology', 'item' => 'cell-counter', 'brand' => 'sysmex', 'model' => 'XN-350']],
        ['i4', 'repair', 1, 14, 0, 'لامپ دستگاه نیاز به تعویض و کالیبراسیون دارد.', 'new', '', ['group' => 'biochemistry', 'item' => 'auto-chem', 'brand' => 'hitachi', 'model' => '912']],
    ] as [$d, $kind, $f, $t, $pn, $msg, $st, $reply, $rep]) {
        if (!($fo = $L($f)) || !($to = $L($t))) continue;
        $ins('aio_inquiry', 'درخواست ' . get_the_title($fo) . ' به ' . get_the_title($to), $msg, 'inq-' . $d,
            ['kind' => $kind, 'from_org' => $fo, 'to_org' => $to, 'from_name' => get_the_title($fo), 'product_id' => $pn ? $Pr($pn) : 0, 'status' => $st, 'reply' => $reply, 'repair' => $rep]);
    }
    foreach ([
        ['a1', 5, 9, 'آنالایزر ایمونواسی CL-1000i — حالا در ایران', 'بیش از ۱۰۰ تست هورمون و مارکر؛ نصب، آموزش و ۲ سال گارانتی. دموی رایگان در محل آزمایشگاه شما.', 'دموی رایگان تا پایان آذر', '۱۴۰۵/۰۹/۳۰', 'featured'],
        ['a2', 10, 11, 'کیت الایزا ویتامین D پارس‌بیوتک', 'تولید داخل با کالیبراتور قابل ردیابی؛ پایداری ۱۸ ماهه و ارسال زنجیره‌ی سرد.', '۱۰٪ تخفیف خرید ۱۰ کیت', '۱۴۰۵/۰۹/۱۵', 'normal'],
        ['a3', 14, 12, 'تعمیر فوری اتوآنالایزرهای Hitachi', 'عیب‌یابی، تعویض لامپ و سرنگ و کالیبراسیون با قطعه‌ی اصل؛ اعزام تکنسین در کمتر از ۲۴ ساعت.', 'بازدید اول رایگان', '۱۴۰۵/۱۰/۱۵', 'normal'],
        ['a4', 11, 10, 'معرف‌های بیوشیمی پیشتاز طب با پخش سراسری', 'تحویل ۴۸ ساعته در کل کشور؛ قرارداد سالانه با قیمت ثابت.', '', '۱۴۰۵/۱۰/۳۰', 'normal'],
    ] as [$d, $o, $pn, $title, $text, $offer, $until, $plan]) {
        if (($org = $L($o)) && ($pid = $Pr($pn))) $ins('aio_pad', $title, $text, 'pad-' . $d, ['org_id' => $org, 'product_id' => $pid, 'offer' => $offer, 'until' => $until, 'plan' => $plan, 'status' => 'active']);
    }
    do_action('aio_data_changed');
    return $r;
}
