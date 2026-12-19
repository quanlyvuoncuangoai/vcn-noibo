<?php
declare(strict_types=1);
/**
 * Hoa hồng Sale (chị dặn 19/12): có chỗ CHI hoa hồng và TẠM ỨNG hoa hồng, nối Finance OS theo dạng thu chi.
 * - Hoa hồng được hưởng lấy từ khung chốt đoàn (data/close_flow.json, phần com: chốt lúc Tài chính xác nhận thu đủ).
 * - Mỗi lần chi hoặc tạm ứng lưu ở data/hoahong.json, đồng thời lập phiếu chi PC (data/vouchers.json)
 *   và ghi một dòng Chi vào Nhập nhanh (Financial OS), danh mục "Hoa hồng Sale", như nút Lập phiếu ở Phòng Tài chính.
 * - Sale xin tạm ứng: lưu dạng chờ, tạo 1 việc cho chị. Chị duyệt thì mới lập phiếu chi.
 * - Chỉ chị chi, duyệt, huỷ. Sale chỉ thấy phần của mình.
 */
require_once __DIR__ . '/chotdoan.php';
require_once __DIR__ . '/taichinh.php';

const HH_CAT = 'Hoa hồng Sale';

function hh_is_chi(array $u): bool { return ($u['role'] ?? '') === 'chi'; }
function hh_same(string $a, string $b): bool { return trim($a) !== '' && person_key($a) === person_key($b); }

/** Hoa hồng từng đoàn: đã chốt (đoàn thu đủ) và sắp có (đã cọc, chưa thu đủ, tính tạm theo tổng báo giá). */
function hh_earned(): array
{
    $d = jload('close_flow', []);
    $out = [];
    $add = function (string $cid, array $r, int $round) use (&$out) {
        $m = $r['meta'] ?? []; $c = $r['com'] ?? [];
        if (!empty($r['cancel'])) return;
        $owner = trim((string) ($m['owner'] ?? ''));
        $rate = isset($c['adj']) && $c['adj'] !== null && $c['adj'] !== '' ? (float) $c['adj'] : (float) (CD_RATES[$c['src'] ?? $m['src'] ?? 'tu'] ?? 4);
        $row = ['k' => $cid . '#' . $round, 'cid' => $cid, 'round' => $round, 'name' => (string) ($m['name'] ?? $cid), 'owner' => $owner,
            'date' => (string) ($m['date'] ?? ''), 'rate' => $rate];
        if (isset($c['amt']) && (float) $c['amt'] > 0) {
            $out[] = $row + ['st' => 'chot', 'rev' => (float) ($c['rev'] ?? 0), 'amt' => (float) $c['amt'], 'at' => (string) ($c['at'] ?? '')];
        } elseif (cd_done($r, 'coc') && (float) ($m['total'] ?? 0) > 0) {
            $rev = (float) $m['total'];
            $out[] = $row + ['st' => 'sap', 'rev' => $rev, 'amt' => round($rev * $rate / 100), 'at' => ''];
        }
    };
    foreach ($d['arch'] ?? [] as $cid => $rounds) foreach ((array) $rounds as $i => $r) if (is_array($r)) $add((string) $cid, $r, (int) ($r['lock']['round'] ?? $i + 1));
    foreach ($d['rows'] ?? [] as $cid => $r) if (is_array($r)) $add((string) $cid, $r, count($d['arch'][$cid] ?? []) + 1);
    return $out;
}

function hh_list(array $u): array
{
    $all = hh_is_chi($u);
    $me = (string) $u['name'];
    $earned = array_values(array_filter(hh_earned(), fn($e) => $all || hh_same($e['owner'], $me)));
    $pays = array_values(array_filter(jload('hoahong', [])['list'] ?? [], fn($p) => $all || hh_same((string) ($p['who'] ?? ''), $me)));
    return ['earned' => $earned, 'pays' => $pays, 'boss' => $all, 'me' => $me, 'fin' => ob_on('thuchi')];
}

/** Lập phiếu chi + dòng Nhập nhanh (Financial OS). Chưa nối Apps Script thì vẫn lưu trên web, Tài chính lập phiếu sau. */
function hh_voucher(array $p, string $by): array
{
    if (!ob_on('thuchi')) return [];
    $v = qf_voucher_new(['kind' => 'PC', 'amount' => $p['amt'], 'date' => $p['dmy'], 'person' => $p['who'],
        'reason' => $p['reason'], 'cat' => HH_CAT, 'acc' => $p['acc'] ?? ''], $by);
    return ['no' => (string) ($v['no'] ?? ''), 'code' => (string) ($v['code'] ?? '')];
}

/**
 * op: chi (chị chi hoa hồng), tam (chị tạm ứng ngay), xin (Sale xin tạm ứng), duyet (chị duyệt khoản xin), tuchoi, huy.
 */
function hh_save(array $u, array $in): array
{
    $op = (string) ($in['op'] ?? '');
    $by = giver_name($u);
    $chi = hh_is_chi($u);
    if (!in_array($op, ['chi', 'tam', 'xin', 'duyet', 'tuchoi', 'huy'], true)) throw new RuntimeException('Thao tác chưa đúng');
    if ($op !== 'xin' && !$chi) throw new RuntimeException('Chỉ chị chi, duyệt hoa hồng');
    $now = ob_now();
    $note = mb_substr(trim((string) ($in['note'] ?? '')), 0, 200);
    $acc = mb_substr(trim((string) ($in['acc'] ?? '')), 0, 60);

    if (in_array($op, ['duyet', 'tuchoi', 'huy'], true)) {
        $id = (string) ($in['id'] ?? '');
        $p = null;
        ob_locked(function () use ($id, &$p) { $p = null; foreach (jload('hoahong', [])['list'] ?? [] as $x) if (($x['id'] ?? '') === $id) $p = $x; });
        if (!$p) throw new RuntimeException('Không thấy khoản này');
        $set = ['upd' => $now->format('Y-m-d H:i'), 'updBy' => $by];
        if ($op === 'duyet') {
            if (($p['st'] ?? '') !== 'xin') throw new RuntimeException('Khoản này không còn chờ duyệt');
            $amt = qf_int($in['amt'] ?? $p['amt']);
            if ($amt <= 0) throw new RuntimeException('Ghi số tiền');
            $v = hh_voucher(['amt' => $amt, 'dmy' => $now->format('d/m/Y'), 'who' => $p['who'], 'acc' => $acc,
                'reason' => 'Hoa hồng Sale · tạm ứng cho ' . $p['who'] . ($p['note'] ? ' · ' . $p['note'] : '')], $by);
            $set += ['st' => 'tam', 'amt' => $amt, 'date' => $now->format('Y-m-d'), 'acc' => $acc, 'pc' => $v['no'] ?? '', 'nn' => $v['code'] ?? '', 'okBy' => $by];
        } elseif ($op === 'tuchoi') {
            if (($p['st'] ?? '') !== 'xin') throw new RuntimeException('Khoản này không còn chờ duyệt');
            $set += ['st' => 'tuchoi', 'why' => $note];
        } else {
            if (($p['st'] ?? '') === 'huy') throw new RuntimeException('Khoản này đã huỷ');
            if ($note === '') throw new RuntimeException('Ghi lý do huỷ');
            $set += ['st' => 'huy', 'why' => $note, 'was' => $p['st'] ?? ''];
            // Đã lập phiếu chi thì báo Tài chính bỏ phiếu đó trong sổ
            if (!empty($p['pc']) && ob_on('viec')) {
                try { qv_add(['Bộ phận' => 'Quản lý', 'Người làm' => 'Tài chính', 'Công việc' => 'Huỷ phiếu chi hoa hồng ' . $p['pc'] . ' (' . $p['who'] . ', ' . number_format((float) $p['amt'], 0, ',', '.') . 'đ)',
                    'Hạn' => $now->format('d/m/Y'), 'Kết quả cần đạt' => "☐ Bỏ dòng " . ($p['nn'] ?? '') . " trong Nhập nhanh hoặc sổ 06\n☐ Lý do chị ghi: " . $note], $by); } catch (Throwable $e) {}
            }
        }
        return ob_locked(function () use ($id, $set) {
            $d = jload('hoahong', []); $d['list'] = $d['list'] ?? [];
            foreach ($d['list'] as &$x) if (($x['id'] ?? '') === $id) { $x = array_merge($x, $set); $r = $x; }
            unset($x); jsave('hoahong', $d); return $r ?? [];
        });
    }

    $who = mb_substr(trim((string) ($in['who'] ?? '')), 0, 80);
    if ($op === 'xin') $who = (string) $u['name'];
    if ($who === '') throw new RuntimeException('Chọn Sale nhận tiền');
    $amt = qf_int($in['amt'] ?? '');
    if ($amt <= 0) throw new RuntimeException('Ghi số tiền');
    $keys = array_values(array_filter(array_map(fn($k) => mb_substr((string) $k, 0, 100), (array) ($in['keys'] ?? []))));
    $names = [];
    if ($keys) { foreach (hh_earned() as $e) if (in_array($e['k'], $keys, true)) $names[] = $e['name']; }
    $date = preg_match('/^\d{4}-\d\d-\d\d$/', (string) ($in['date'] ?? '')) ? (string) $in['date'] : $now->format('Y-m-d');
    $dmy = substr($date, 8, 2) . '/' . substr($date, 5, 2) . '/' . substr($date, 0, 4);
    $p = ['id' => 'HH-' . $now->format('ymd-His') . '-' . substr(bin2hex(random_bytes(2)), 0, 3), 'kind' => $op === 'chi' ? 'chi' : 'tam',
        'st' => $op === 'xin' ? 'xin' : $op, 'who' => $who, 'amt' => $amt, 'date' => $date, 'keys' => $keys, 'names' => $names,
        'ded' => max(0, qf_int($in['ded'] ?? 0)), 'acc' => $acc, 'note' => $note, 'by' => $by, 'at' => $now->format('Y-m-d H:i')];
    if ($op === 'chi') {
        $p['reason'] = 'Hoa hồng Sale · chi cho ' . $who . ($names ? ' · đoàn ' . implode(', ', array_slice($names, 0, 6)) . (count($names) > 6 ? '…' : '') : '')
            . ($p['ded'] ? ' · đã trừ tạm ứng ' . number_format($p['ded'], 0, ',', '.') . 'đ' : '') . ($note ? ' · ' . $note : '');
    } elseif ($op === 'tam') {
        $p['reason'] = 'Hoa hồng Sale · tạm ứng cho ' . $who . ($note ? ' · ' . $note : '');
    }
    if ($op !== 'xin') { $v = hh_voucher($p + ['dmy' => $dmy], $by); $p['pc'] = $v['no'] ?? ''; $p['nn'] = $v['code'] ?? ''; }
    unset($p['reason']);
    ob_locked(function () use ($p) { $d = jload('hoahong', []); $d['list'] = $d['list'] ?? []; $d['list'][] = $p; jsave('hoahong', $d); });
    if ($op === 'xin' && ob_on('viec')) {
        try { qv_add(['Bộ phận' => 'Quản lý', 'Người làm' => 'Chị Thương', 'Công việc' => 'Duyệt tạm ứng hoa hồng ' . number_format($amt, 0, ',', '.') . 'đ cho ' . $who,
            'Hạn' => $now->format('d/m/Y'), 'Kết quả cần đạt' => "☐ Vào Phòng Sale → Hoa hồng, bấm Duyệt hoặc Từ chối" . ($note ? "\nSale ghi: " . $note : '')], $by); } catch (Throwable $e) {}
    }
    return $p;
}
