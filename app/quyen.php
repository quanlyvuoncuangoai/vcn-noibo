<?php
declare(strict_types=1);
/**
 * Trao quyền (Phòng Nhân sự, chỉ chị): quyền tạm có hạn tự tắt, hạn mức duyệt chi, mẫu quyền theo vị trí, sổ ghi mọi thay đổi.
 * Lưu data/quyen.json: {grants:[{id,phone,name,perms,until,why,by,at,off?}], limit:{phone:đồng}, pos:{VTxx:[quyền]}, log:[{at,by,t}]}
 * Quản trị vẫn giữ việc tạo tài khoản, đặt PIN.
 */

function qy_today(): string { return (new DateTimeImmutable('now', new DateTimeZone('Asia/Ho_Chi_Minh')))->format('Y-m-d'); }

function qy_data(bool $fresh = false): array
{
    static $d = null;
    if ($d === null || $fresh) {
        $d = jload('quyen', []);
        foreach (['grants' => [], 'limit' => [], 'pos' => [], 'log' => []] as $k => $v) if (!isset($d[$k]) || !is_array($d[$k])) $d[$k] = $v;
    }
    return $d;
}

function qy_save(array $d): void { jsave('quyen', $d); qy_data(true); }

/** Quyền tạm còn hạn của một số điện thoại (hết hạn thì tự tắt, không cần ai bấm). */
function qy_grants_of(string $phone): array
{
    if ($phone === '') return [];
    $t = qy_today();
    $out = [];
    foreach (qy_data()['grants'] as $g) {
        if (($g['phone'] ?? '') !== $phone || !empty($g['off']) || (string) ($g['until'] ?? '') < $t) continue;
        foreach ((array) ($g['perms'] ?? []) as $p) $out[] = (string) $p;
    }
    return $out;
}

/** Hạn mức duyệt chi (đồng). null = không giới hạn (như trước). */
function qy_limit(string $phone): ?int
{
    $v = qy_data()['limit'][$phone] ?? null;
    return $v === null || $v === '' ? null : (int) $v;
}

/** Mức chi lớn nhất mà quản lý (người được đặt hạn mức) tự duyệt được. Khoản đề nghị lớn hơn = "Chờ chi" (chị duyệt).
 *  null = chưa đặt hạn mức cho ai. */
function qy_spend_limit(): ?int
{
    $all = users(); $m = null;
    foreach (qy_data()['limit'] as $ph => $v) {
        $x = $all[$ph] ?? null;
        if ($v === null || $v === '' || !$x || empty($x['active']) || ($x['role'] ?? '') === 'chi') continue;
        $m = max($m ?? 0, (int) $v);
    }
    return $m;
}

function qy_log(array &$d, string $by, string $t): void
{
    $d['log'][] = ['at' => (new DateTimeImmutable('now', new DateTimeZone('Asia/Ho_Chi_Minh')))->format('d/m/Y H:i'), 'by' => $by, 't' => $t];
    $d['log'] = array_slice($d['log'], -500);
}

function qy_perm_names(array $ps): string
{
    return implode(', ', array_map(fn($p) => explode('|', PERMS[$p] ?? $p)[1] ?? $p, $ps));
}
