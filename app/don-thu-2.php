<?php
declare(strict_types=1);
/**
 * Dọn dữ liệu thử đợt 2 (chị dặn 19/12 23:29): trường "mầm non ABC", "trung tâm anh ngữ ABC", khách rác aaa/bbb,
 * đoàn [THỬ] Hoa Sen, lượt thử Child Nature (CS-SCH-5653367907), quầy thử 19/12, chiến lược/dự án [THỬ]…
 * Chỉ bỏ mục có mã hoặc chữ trong DT2_MARK. Trường thật "Mầm non ABC - Mỹ Phước 2" (SCH-D8321BD1EB) không đụng tới.
 * Xem trước rồi mới chạy: api.php?a=donThu2 (chỉ chị). Mỗi file đổi được chép nguyên bản vào data/backup-don-1912/.
 * Google Sheets xoá riêng (đã sao lưu CSV trong thư mục dự án).
 */
const DT2_ID = 'thu-1912';
const DT2_MARK = [
    '[thử]', '(thử)', '( thử)',
    'opp-20261218-01', 'opp-20261218-02', 'opp-20261218-03', 'opp-20261218-04', 'opp-20261219-01', 'opp-20261219-02',
    'cs-sch-5653367907',
    'hd-191226-001', 'hd-191226-002', 'hd-191226-003', 'kl-191226-001',
    '2027-c17', '2027-s05', 'sc-261219-145853', 'yc_20261219_151802',
    'nn-261219-110411', 'nn-261219-155245', 'nn-261219-155247', 'nn-261219-892141',
];
// Ngày quầy chỉ có đơn thử (chốt quầy, kiểm quầy 19/12)
const DT2_KEYS = ['pos_close' => ['2026-12-19'], 'pos_kiem' => ['2026-12-19']];
/**
 * Đợt 3 (chị dặn 23/12): đoàn giả lập Trường Mầm Non ILO 19/12 (báo giá, phiếu cọc, khung chốt đoàn, biên bản, hồ sơ, hoa hồng) và
 * trường mầm non ABC (chị dặn: hai trường này không có thật, "Mầm non ABC - Mỹ Phước 2" cũng là trường thử). Giữ tên khách "Trường ILo Bình Dương". api.php?a=donThu3.
 */
const DT3 = ['id' => 'thu-2312', 'bk' => 'backup-don-2312', 'keys' => [], 'mark' => ['trường mầm non ilo', 'trường mầm non abc', 'bk-20261015-01', 'bk-20261015-02', 'bk-20261219-01', 'opp-20261204-ilo',
    // hoá đơn chạy thử ở quầy 18–23/12 (chị dặn 23/12: đồ giả hết), khách thử đi kèm
    'hd-181226-001', 'hd-201226-001', 'hd-201226-002', 'hd-221226-001', 'hd-221226-002', 'hd-221226-003', 'hd-231226-001', 'hd-231226-002', 'hd-231226-003', 'kl-201226-001', 'vcn-2112-thu',
     'bg-20261218-03', 'pc-20261218-02', 'opp-20261218-01', 'mầm non abc - mỹ phước 2', 'opp-20261214-05', 'sch-d8321bd1eb']];
const DT2_SKIP = '/^(users|users_deleted|secret|config|tries|cache|quyen|sale_perms|ai_keys|tax|vuon_info|cleanup|auto|pos_cfg|demo|lichsu-sync|outbox-log|.*cache.*)$/';

function dt2_hit($v): bool
{
    $s = is_string($v) ? $v : json_encode($v, JSON_UNESCAPED_UNICODE);
    if (!is_string($s) || $s === '') return false;
    $s = mb_strtolower($s, 'UTF-8');
    foreach ($GLOBALS['dt_mark'] ?? DT2_MARK as $m) if (strpos($s, $m) !== false) return true;
    return false;
}

/** Danh sách (list) hoặc bảng mã → bản ghi (đa số giá trị là mảng): đi vào trong. Bản ghi (đa số giá trị là chữ, số): bỏ cả bản ghi. */
function dt2_coll($v): bool
{
    if (!is_array($v) || !$v) return false;
    if (array_is_list($v)) return true;
    $n = 0; foreach ($v as $x) if (is_array($x)) $n++;
    return $n >= 0.8 * count($v);
}

function dt2_prune($v, string $path, array &$rm, int $depth)
{
    if (!is_array($v)) return $v;
    $list = array_is_list($v); $out = [];
    foreach ($v as $k => $x) {
        $p = $path . '/' . $k;
        if (!$list && dt2_hit((string) $k)) { $rm[] = [$p, mb_substr(json_encode($x, JSON_UNESCAPED_UNICODE), 0, 220)]; continue; }
        if (!dt2_hit($x)) { $out[$k] = $x; continue; }
        // Ở tầng đầu file: khoá dạng mã (có số) mà là bản ghi thì bỏ cả bản ghi; còn lại đi vào trong
        $top = $depth === 0 && !$list && !(preg_match('/\d/', (string) $k) && !dt2_coll($x));
        if (is_array($x) && ($top || (dt2_coll($x) && $depth < 5))) { $out[$k] = dt2_prune($x, $p, $rm, $depth + 1); continue; }
        $rm[] = [$p, mb_substr(json_encode($x, JSON_UNESCAPED_UNICODE), 0, 220)];
    }
    if ($list) return array_values($out);
    return $out ?: new stdClass();
}

/** $run = false: chỉ xem trước. $o: đợt dọn khác (DT3), để trống là đợt 2. */
function dt2_run(bool $run, array $o = []): array
{
    $o += ['id' => DT2_ID, 'bk' => 'backup-don-1912', 'keys' => DT2_KEYS, 'mark' => DT2_MARK];
    $GLOBALS['dt_mark'] = $o['mark'];
    $flag = jload('cleanup', []);
    if ($run && !empty($flag[$o['id']])) return ['done' => $flag[$o['id']]];
    $files = array_merge(glob(DATA . '/*.json') ?: [], glob(DATA . '/vhb_*.json') ?: []);
    $res = [];
    $work = function () use ($files, $run, $o, &$res) {
        foreach (array_unique($files) as $f) {
            $name = basename($f, '.json');
            if (preg_match(DT2_SKIP, $name)) continue;
            $raw = (string) @file_get_contents($f);
            $d = json_decode($raw, true);
            if (!is_array($d)) continue;
            $rm = [];
            foreach ($o['keys'][$name] ?? [] as $k) if (isset($d[$k])) { $rm[] = ["/$k", mb_substr(json_encode($d[$k], JSON_UNESCAPED_UNICODE), 0, 220)]; unset($d[$k]); }
            if (dt2_hit($d)) $d = dt2_prune($d, '', $rm, 0);
            if (!$rm) continue;
            $res[$name] = $rm;
            if (!$run) continue;
            $bk = DATA . '/' . $o['bk'];
            if (!is_dir($bk)) mkdir($bk, 0750, true);
            if (!is_file("$bk/$name.json")) file_put_contents("$bk/$name.json", $raw);
            // Tủ hồ sơ: bỏ luôn file biên bản, phiếu, ảnh của dòng đã xoá
            if ($name === 'doclinks') {
                $old = json_decode($raw, true)['rows'] ?? [];
                foreach ($old as $r) if (dt2_hit([$r['cid'] ?? '', $r['name'] ?? '', $r['code'] ?? '']) || dt2_hit($r)) {
                    $k = preg_replace('/[^0-9a-f-]/', '', (string) ($r['k'] ?? '')); $ext = ($r['ext'] ?? '') === 'png' ? 'png' : 'html';
                    if ($k !== '' && is_file(DATA . "/docs/$k.$ext")) { @copy(DATA . "/docs/$k.$ext", "$bk/docs-$k.$ext"); @unlink(DATA . "/docs/$k.$ext"); }
                }
            }
            // Kho quầy: trả lại số tồn mà đơn thử đã trừ/cộng
            if ($name === 'pos_stock') {
                $old = json_decode($raw, true)['log'] ?? [];
                foreach ($old as $l) if (dt2_hit($l)) foreach (($l['d'] ?? []) as $pc => $q) if (is_numeric($q)) $d['qty'][$pc] = ($d['qty'][$pc] ?? 0) - $q;
            }
            jsave($name, $d);
        }
    };
    if ($run) ob_locked($work); else $work();
    if ($run) {
        $flag[$o['id']] = ['at' => ob_stamp(), 'removed' => array_map('count', $res) ?: new stdClass()];
        jsave('cleanup', $flag);
        cache_stale();
    }
    return $res;
}
