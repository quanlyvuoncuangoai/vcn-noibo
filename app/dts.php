<?php
declare(strict_types=1);
/**
 * Đào tạo Sale (chị dặn 22/12): trang học có clip, bài tập, tập báo giá bằng mã trường riêng.
 * Kho mã GitHub đang công khai mà nội dung có mức giảm giá, hoa hồng, nên app/dts/*.bin là bản khoá (AES-256-GCM).
 * Khoá chỉ nằm ở data/dts_key.json trên máy chủ, chị dán một lần khi mở trang. Đóng gói: tools/dao-tao-sale/pack.php.
 * Bài của từng người: data/dts.json {bai:{mã:{...}}, duyet:{mã:{...}}, ten:{mã:tên}}.
 */
const DTS_DIR = __DIR__ . '/dts';
const DTS_TYPES = ['html' => 'text/html; charset=utf-8', 'mp4' => 'video/mp4', 'jpg' => 'image/jpeg'];

function dts_open(string $name, ?string $hex = null): ?string
{
    $hex ??= (string) (jload('dts_key', [])['key'] ?? '');
    if (!preg_match('/^[a-f0-9]{64}$/', $hex) || !preg_match('/^[a-z0-9-]+\.(html|mp4|jpg)$/', $name)) return null;
    $b = @file_get_contents(DTS_DIR . "/$name.bin");
    if ($b === false || strlen($b) < 29) return null;
    $t = openssl_decrypt(substr($b, 28), 'aes-256-gcm', hex2bin($hex), OPENSSL_RAW_DATA, substr($b, 0, 12), substr($b, 12, 16), $name);
    return $t === false ? null : $t;
}

function dts_learn(array $u): bool { return can($u, 'phong_sale') || dts_admin($u); }
/** Người chấm bài: chị và người có quyền Phòng Vận hành. */
function dts_admin(array $u): bool { return ($u['role'] ?? '') === 'chi' || can($u, 'phong_vanhanh'); }
/** Mã người học, không lộ số điện thoại ra trang. */
function dts_uid(array $u): string { return substr(hash('sha256', 'dts|' . $u['phone']), 0, 16); }

function dts_put(string $col, string $id, array $v, string $name = ''): void
{
    if (!is_dir(DATA)) mkdir(DATA, 0750, true);
    $lk = fopen(DATA . '/dts.lock', 'c');
    if (!$lk || !flock($lk, LOCK_EX)) throw new RuntimeException('Máy chủ đang bận, thử lại nha');
    try {
        $d = jload('dts', []);
        $d[$col][$id] = $v;
        if ($name !== '') $d['ten'][$id] = $name;
        jsave('dts', $d);
    } finally { flock($lk, LOCK_UN); fclose($lk); }
}
