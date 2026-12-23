<?php
// Khoá nội dung Đào tạo Sale: php tools/dao-tao-sale/pack.php <thư mục có index.html, clips/> <file chứa khoá 64 ký tự hex>
// Khoá không để trong kho mã. Đổi nội dung thì dùng lại đúng khoá cũ, web tự hiện bản mới.
// Đào tạo Vườn (nguồn ở thư mục dự án dao-tao-quay): thêm tham số thứ ba là dtv
[, $src, $kf] = $argv;
$key = hex2bin(trim(file_get_contents($kf)));
$out = __DIR__ . '/../../app/' . ($argv[3] ?? 'dts');
if (!is_dir($out)) mkdir($out);
foreach (array_merge(["$src/index.html"], glob("$src/clips/*.{mp4,jpg}", GLOB_BRACE)) as $f) {
    $n = basename($f); $p = file_get_contents($f);
    $iv = substr(hash_hmac('sha256', $n . "\0" . $p, $key, true), 0, 12); // nội dung không đổi thì file khoá không đổi
    $c = openssl_encrypt($p, 'aes-256-gcm', $key, OPENSSL_RAW_DATA, $iv, $tag, $n);
    file_put_contents("$out/$n.bin", $iv . $tag . $c);
}
echo count(glob("$out/*.bin")), " file\n";
