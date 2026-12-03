#!/usr/bin/env bash
# اجرای PHP داخل وردپرس محلی (داکر، پورت 8841) با بارگذاری کامل وردپرس
#   tools/lphp.sh 'return aio_sync_pages();'        → خروجی JSON
#   tools/lphp.sh -f path/to/file.php                → اجرای فایل (متغیر $out را برگرداند)
set -e
C=aiolab-local-wp-1
if [ "$1" = "-f" ]; then CODE=$(cat "$2"); else CODE="$1"; fi
docker exec -i "$C" php -d display_errors=stderr -r '
$_SERVER["HTTP_HOST"]="127.0.0.1:8841"; $_SERVER["REQUEST_URI"]="/";
require "/var/www/html/wp-load.php"; wp_set_current_user(1);
$__f = function () { '"$CODE"' ; };
$r = $__f(); echo json_encode($r, JSON_UNESCAPED_UNICODE|JSON_PRETTY_PRINT), "\n";'
