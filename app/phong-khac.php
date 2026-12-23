<?php
declare(strict_types=1);
/**
 * Thu chi, Sự cố, Góp ý lưu trên web trước (hàng chờ chung app/outbox.php).
 * Kiểm như Apps Script để báo lỗi ngay; web cấp mã theo giờ giống Apps Script; Apps Script nhận mã đó lúc gửi đợt.
 */

/* ---------- Thu chi (Financial OS · Nhập nhanh, YeuCauChi) ---------- */

const QT_REQ_TYPES = ['Đề nghị chi' => 'YC', 'Tạm ứng' => 'TU', 'Sửa phiếu' => 'SUA'];

/** Mỗi khoản, phiếu nhận tối đa 20 ảnh một lần gửi (22/12). Apps Script lưu tối đa 10 file một lệnh, nên phần dư chia thành lệnh thêm ảnh gửi tiếp theo. */
const QT_FILES = 20;
const QT_FILES_CALL = 10;

/** Gửi ảnh chứng từ theo từng lệnh 10 file. $list: quick | requests; $proof: chữ hiện ở cột Chứng từ tới khi gửi xong. */
function qt_push_proof(string $list, string $code, array $files, string $proof, string $by): void
{
    [$act, $key] = $list === 'quick' ? ['quickProof', 'Mã nhập'] : ['reqProof', 'Mã yêu cầu'];
    foreach (array_chunk($files, QT_FILES_CALL) as $part)
        ob_push('thuchi', ['action' => $act, 'code' => $code, 'by' => $by, 'files' => $part], [['op' => 'set', 'list' => $list, 'key' => $key, 'id' => $code, 'cols' => ['Chứng từ' => $proof]]], $by);
}

function qt_amount($v): int { return (int) preg_replace('/\D/', '', (string) $v); }

function qt_quick(array $a, string $by): array
{
    if (!in_array($a['type'] ?? '', ['Thu', 'Chi'], true)) throw new RuntimeException('Chọn Thu hoặc Chi');
    $amount = qt_amount($a['amount'] ?? '');
    if (!$amount) throw new RuntimeException('Thiếu số tiền');
    if (trim((string) ($a['content'] ?? '')) === '') throw new RuntimeException('Thiếu nội dung');
    // 19/12: chống ghi 2 lần: cùng người, cùng Thu/Chi, cùng số tiền, cùng nội dung, ghi trong 7 ngày gần đây → báo, bấm Gửi lần nữa mới ghi
    if (empty($a['force'])) {
        $fold = fn($t) => mb_strtolower(preg_replace('/\s+/u', ' ', trim((string) $t)));
        $since = (int) ob_now()->modify('-7 days')->format('ymd');
        foreach ((sheet_data(false)['quick'] ?? []) as $r) {
            if (preg_match('/^loại/iu', (string) ($r['Trạng thái'] ?? ''))) continue;
            if (!preg_match('/^NN-(\d{6})-/', (string) ($r['Mã nhập'] ?? ''), $m) || (int) $m[1] < $since) continue;
            if (($r['Người nhập'] ?? '') === $by && ($r['Thu / Chi'] ?? '') === $a['type'] && qt_amount($r['Số tiền'] ?? '') === $amount
                && $fold($r['Nội dung'] ?? '') === $fold($a['content']))
                throw new RuntimeException('Bạn đã ghi khoản này rồi (ngày ' . ($r['Ngày giao dịch'] ?? '') . ', mã ' . ($r['Mã nhập'] ?? '') . '). Nếu đúng là một khoản khác, bấm Gửi lần nữa.');
        }
    }
    unset($a['force']);
    $code = ob_time_code('NN-', 'ymd-His', 'quick', 'Mã nhập');
    $row = ['Mã nhập' => $code, 'Thời điểm nhập' => ob_stamp(), 'Ngày giao dịch' => ($a['date'] ?? '') ?: ob_now()->format('d/m/Y'),
        'Thu / Chi' => $a['type'], 'Số tiền' => number_format($amount, 0, ',', '.'), 'Nội dung' => mb_substr((string) $a['content'], 0, 500),
        'Mã dự án' => $a['project'] ?? '', 'Hình thức / tài khoản' => $a['method'] ?? '', 'Người nhập' => $by, 'Trạng thái' => 'Chờ đối soát',
        'Chứng từ' => ($nf = count($a['files'] ?? [])) ? $nf . ' ảnh chờ gửi lên Drive' : ''];
    $more = array_slice($a['files'] ?? [], QT_FILES_CALL);
    $a['files'] = array_slice($a['files'] ?? [], 0, QT_FILES_CALL);
    ob_push('thuchi', $a + ['code' => $code], [['op' => 'add', 'list' => 'quick', 'key' => 'Mã nhập', 'id' => $code, 'row' => $row, 'end' => 1]], $by);
    qt_push_proof('quick', $code, $more, $row['Chứng từ'], $by);
    return ['code' => $code, 'queued' => true];
}

/** Thêm ảnh chứng từ cho khoản Nhập nhanh đã ghi (21/12: khoản nào cũng phải có ảnh, thiếu thì tô đỏ). */
function qt_quick_proof(array $a, string $by, bool $fin): array
{
    $code = (string) ($a['code'] ?? '');
    $q = ob_find('quick', 'Mã nhập', $code);
    if (!$q) throw new RuntimeException('Không tìm thấy khoản ' . $code);
    if (!$fin && ($q['Người nhập'] ?? '') !== $by) throw new RuntimeException('Chỉ người nhập khoản này hoặc Tài chính thêm chứng từ được');
    $nf = count($a['files'] ?? []);
    if (!$nf) throw new RuntimeException('Chọn ảnh chứng từ');
    $cur = trim((string) ($q['Chứng từ'] ?? ''));
    qt_push_proof('quick', $code, $a['files'], trim($cur . "\n" . $nf . ' ảnh chờ gửi lên Drive'), $by);
    return ['code' => $code, 'queued' => true];
}

function qt_request(array $a, string $by): array
{
    // 21/12 chị dặn: lập phiếu chọn được "Chờ chi" (khoản vượt mức quản lý được chi): ghi là Đề nghị chi, Quyết định "Chờ chi"
    if (($a['type'] ?? '') === 'Chờ chi') { $a['type'] = 'Đề nghị chi'; $a['hold'] = 1; }
    // 21/12: không lập phiếu "Sửa phiếu" nữa; sửa bấm ✏️ trên phiếu, thành yêu cầu sửa riêng (app/suathuchi.php)
    if (($a['type'] ?? '') === 'Sửa phiếu') throw new RuntimeException('Muốn sửa phiếu thì mở phiếu đó, bấm ✏️ Sửa. Yêu cầu sửa gửi chị duyệt riêng.');
    $prefix = QT_REQ_TYPES[$a['type'] ?? ''] ?? null;
    if (!$prefix) throw new RuntimeException('Chọn loại phiếu');
    $amount = qt_amount($a['amount'] ?? '');
    if (!$amount) throw new RuntimeException('Thiếu số tiền');
    if (mb_strlen(trim((string) ($a['content'] ?? ''))) < 3) throw new RuntimeException('Thiếu nội dung');
    if ($a['type'] === 'Sửa phiếu' && ($a['original'] ?? '') === '') throw new RuntimeException('Thiếu phiếu gốc cần sửa');
    $code = ob_time_code($prefix . '_', 'Ymd_His', 'requests', 'Mã yêu cầu');
    $content = mb_substr((string) $a['content'], 0, 1500);
    if ($a['type'] === 'Sửa phiếu') $content = 'Đề nghị sửa ' . $a['original'] . ': ' . $content;
    $nf = count($a['files'] ?? []);
    $row = ['Mã yêu cầu' => $code, 'Ngày yêu cầu' => ob_now()->format('d/m/Y'), 'Người yêu cầu' => $by, 'Nội dung' => $content,
        'Số tiền đề nghị' => number_format($amount, 0, ',', '.'), 'Hạn chi' => $a['due'] ?? '', 'Mã booking / mua hàng' => $a['ref'] ?? '',
        'Chứng từ' => $nf ? $nf . ' file chờ gửi lên Drive' : '', 'Quyết định' => empty($a['hold']) ? 'Chờ duyệt' : 'Chờ chi', 'Ngày quyết định' => '', 'Mã dòng tiền đã chi' => '',
        'Kiểm tra' => '', 'Mã dự án' => $a['project'] ?? '', 'Loại phiếu' => $a['type'], 'Thanh toán' => '', 'Ngày thanh toán' => '', 'Phiếu gốc' => $a['original'] ?? ''];
    $more = array_slice($a['files'] ?? [], QT_FILES_CALL);
    $a['files'] = array_slice($a['files'] ?? [], 0, QT_FILES_CALL);
    ob_push('thuchi', $a + ['code' => $code], [['op' => 'add', 'list' => 'requests', 'key' => 'Mã yêu cầu', 'id' => $code, 'row' => $row, 'end' => 1]], $by);
    qt_push_proof('requests', $code, $more, $row['Chứng từ'], $by);
    return ['code' => $code, 'queued' => true];
}

/**
 * Thêm ảnh chứng từ cho phiếu đề nghị chi / tạm ứng đã lập (22/12: Vận hành lập phiếu xong không có chỗ thêm ảnh).
 * Chỉ thêm ảnh, không đổi số tiền, trạng thái nên không cần chị duyệt. Phiếu đã trả vẫn thêm được (hoá đơn có sau khi chi).
 */
function qt_req_proof(array $a, string $by): array
{
    $code = (string) ($a['code'] ?? '');
    $q = ob_find('requests', 'Mã yêu cầu', $code);
    if (!$q) throw new RuntimeException('Không tìm thấy phiếu ' . $code);
    if (($q['Quyết định'] ?? '') === 'Đã xoá') throw new RuntimeException('Phiếu này đã xoá');
    $nf = count($a['files'] ?? []);
    if (!$nf) throw new RuntimeException('Chọn ảnh chứng từ');
    $proof = trim(trim((string) ($q['Chứng từ'] ?? '')) . "\n" . $nf . ' ảnh chờ gửi lên Drive');
    qt_push_proof('requests', $code, $a['files'], $proof, $by);
    return ['code' => $code, 'queued' => true, 'proof' => $proof];
}

/** Duyệt / từ chối phiếu, hoặc báo đã thanh toán (giống decideRequest_, markPaid_). */
function qt_decide(string $action, array $a, string $by): array
{
    $code = (string) ($a['code'] ?? '');
    $q = ob_find('requests', 'Mã yêu cầu', $code);
    if (!$q) throw new RuntimeException('Không tìm thấy phiếu ' . $code);
    if ($action === 'decide') {
        if (!in_array($a['decision'] ?? '', ['Đồng ý', 'Từ chối'], true)) throw new RuntimeException('Quyết định không hợp lệ');
        $cur = (string) ($q['Quyết định'] ?? '');
        if (!in_array($cur, ['Chờ duyệt', 'Chờ chi', 'Nháp', ''], true)) throw new RuntimeException('Phiếu đã có quyết định: ' . $cur);
        $cols = ['Quyết định' => $a['decision'], 'Ngày quyết định' => ob_now()->format('d/m/Y')];
    } else {
        if (($q['Quyết định'] ?? '') !== 'Đồng ý') throw new RuntimeException('Phiếu chưa được đồng ý');
        if (($q['Thanh toán'] ?? '') === 'Đã thanh toán') throw new RuntimeException('Phiếu đã báo thanh toán rồi');
        $cols = ['Thanh toán' => 'Đã thanh toán', 'Ngày thanh toán' => ob_stamp() . ' · ' . $by . (($a['method'] ?? '') !== '' ? ' · ' . $a['method'] : '')];
    }
    ob_push('thuchi', $a, [['op' => 'set', 'list' => 'requests', 'key' => 'Mã yêu cầu', 'id' => $code, 'cols' => $cols]], $by);
    return ['code' => $code, 'queued' => true] + ($action === 'decide' ? ['decision' => $a['decision']] : ['paid' => true]);
}

/* Sửa phiếu đề nghị chi / tạm ứng (chị dặn 21/12: Phòng Tài chính được sửa). Chỉ chị và người có quyền taichinh.
 * Quyết định "Chờ chi" = khoản vượt mức quản lý được chi, chờ chị duyệt (quản lý không duyệt được).
 * Phiếu đã trả thì không đổi số tiền, trạng thái (lập phiếu thu/chi bù ở Sổ thu chi).
 * Xoá = Quyết định "Đã xoá" (web ẩn, dòng Sheets giữ lại). Ai sửa gì ghi vào ghi chú ô Nội dung trên Sheets (cột Kiểm tra là công thức, không ghi đè). */
const QT_REQ_DEC = ['Chờ duyệt', 'Chờ chi', 'Đồng ý', 'Từ chối', 'Hủy', 'Đã xoá'];

function qt_req_edit(array $a, string $by): array
{
    $code = (string) ($a['code'] ?? '');
    $q = ob_find('requests', 'Mã yêu cầu', $code);
    if (!$q) throw new RuntimeException('Không tìm thấy phiếu ' . $code);
    $paid = ($q['Thanh toán'] ?? '') === 'Đã thanh toán' || trim((string) ($q['Mã dòng tiền đã chi'] ?? '')) !== '';
    $cols = []; $log = [];
    $set = function (string $col, string $v, string $label) use (&$cols, &$log, $q) {
        if (trim((string) ($q[$col] ?? '')) === $v) return;
        $cols[$col] = $v; $log[] = $label . ' ' . (trim((string) ($q[$col] ?? '')) === '' ? '(trống)' : mb_substr((string) $q[$col], 0, 40)) . ' → ' . ($v === '' ? '(trống)' : mb_substr($v, 0, 40));
    };
    if (isset($a['type'])) {
        if (!in_array($a['type'], ['Đề nghị chi', 'Tạm ứng'], true)) throw new RuntimeException('Loại phiếu không hợp lệ');
        $cur = (string) ($q['Loại phiếu'] ?? '') ?: (str_starts_with($code, 'TU_') ? 'Tạm ứng' : 'Đề nghị chi');
        if ($cur !== 'Sửa phiếu' && $cur !== $a['type']) { $cols['Loại phiếu'] = $a['type']; $log[] = 'loại ' . $cur . ' → ' . $a['type']; }
    }
    if (isset($a['amount'])) {
        $n = qt_amount($a['amount']);
        if (!$n) throw new RuntimeException('Thiếu số tiền');
        if ($n !== qt_amount($q['Số tiền đề nghị'] ?? '')) {
            if ($paid) throw new RuntimeException('Phiếu đã trả, không đổi số tiền được. Lập phiếu thu/chi bù ở Sổ thu chi.');
            $set('Số tiền đề nghị', number_format($n, 0, ',', '.'), 'số tiền');
        }
    }
    if (isset($a['content'])) {
        $c = mb_substr(trim((string) $a['content']), 0, 1500);
        if (mb_strlen($c) < 3) throw new RuntimeException('Thiếu nội dung');
        $set('Nội dung', $c, 'nội dung');
    }
    if (isset($a['due'])) {
        $d = trim((string) $a['due']);
        if ($d !== '' && !preg_match('#^\d{2}/\d{2}/\d{4}$#', $d)) throw new RuntimeException('Hạn chi ghi dạng ngày/tháng/năm');
        $set('Hạn chi', $d, 'hạn chi');
    }
    if (isset($a['project'])) $set('Mã dự án', mb_substr(trim((string) $a['project']), 0, 40), 'dự án');
    if (isset($a['ref'])) $set('Mã booking / mua hàng', mb_substr(trim((string) $a['ref']), 0, 80), 'mã booking');
    if (isset($a['decision'])) {
        $dec = (string) $a['decision'];
        if (!in_array($dec, QT_REQ_DEC, true)) throw new RuntimeException('Trạng thái không hợp lệ');
        $cur = (string) ($q['Quyết định'] ?? '') ?: 'Chờ duyệt';
        if ($dec !== $cur) {
            // 22/12 chị dặn: phiếu gốc đã có phiếu "Sửa phiếu" được đồng ý thay thế thì xoá được dù đã trả (khỏi tính chi 2 lần)
            $replaced = false;
            if ($dec === 'Đã xoá') foreach ((sheet_data(false)['requests'] ?? []) as $o)
                if (($o['Phiếu gốc'] ?? '') === $code && ($o['Quyết định'] ?? '') === 'Đồng ý') { $replaced = true; break; }
            // 23/12: phiếu bấm Báo đã trả nhưng sổ 06 chưa có dòng tiền thì chị xoá được (người khác xin xoá, chị đồng ý)
            $inBook = trim((string) ($q['Mã dòng tiền đã chi'] ?? '')) !== '';
            if ($paid && !$replaced && !($dec === 'Đã xoá' && !$inBook)) throw new RuntimeException($dec === 'Đã xoá' ? 'Phiếu này đã vào sổ 06 (' . $q['Mã dòng tiền đã chi'] . '), xoá ở sổ trước.' : 'Phiếu đã trả, không đổi trạng thái được.');
            if ($replaced) $log[] = 'xoá vì đã có phiếu sửa thay thế';
            $cols['Quyết định'] = $dec; $log[] = 'trạng thái ' . $cur . ' → ' . $dec;
            $cols['Ngày quyết định'] = in_array($dec, ['Đồng ý', 'Từ chối', 'Hủy', 'Đã xoá'], true) ? ob_now()->format('d/m/Y') : '';
        }
    }
    if (!$cols) throw new RuntimeException('Chưa đổi gì trên phiếu');
    $args = ['action' => 'reqEdit', 'code' => $code, 'cols' => $cols, 'log' => 'Sửa ' . ob_stamp() . ' ' . $by . ': ' . implode('; ', $log), 'by' => $by];
    if (!ob_on('thuchi')) { if (cfg('api_url')) api_call('POST', [], $args); cache_stale(); return ['code' => $code, 'cols' => $cols]; }
    ob_push('thuchi', $args, [['op' => 'set', 'list' => 'requests', 'key' => 'Mã yêu cầu', 'id' => $code, 'cols' => $cols]], $by);
    return ['code' => $code, 'cols' => $cols, 'queued' => true];
}

/* ---------- Sự cố (VCN Nội bộ · Sổ sự cố) ---------- */

const QC_KINDS = ['Khách phàn nàn', 'An toàn', 'Cơ sở vật chất', 'Cây / khu vườn', 'Món / bếp', 'Nhân sự / phối hợp', 'Booking / vé', 'Khác'];
const QC_STATUS = ['Mới', 'Đang xử lý', 'Đã xong', 'Theo dõi thêm'];

function qc_incident(array $a, string $by): array
{
    $kind = in_array($a['kind'] ?? '', QC_KINDS, true) ? $a['kind'] : 'Khác';
    $text = trim((string) ($a['content'] ?? ''));
    if (mb_strlen($text) < 5) throw new RuntimeException('Ghi rõ chuyện gì xảy ra giúp nha');
    $level = in_array($a['level'] ?? '', ['Khẩn', 'Cao', 'Thường'], true) ? $a['level'] : 'Thường';
    $code = ob_time_code('SC-', 'ymd-His', 'incidents', 'Mã sự cố');
    // Ghi sang Sales OS (khiếu nại) / Operation OS (hạng mục) lúc gửi đợt
    $sent = [];
    if ($kind === 'Khách phàn nàn') $sent[] = 'Sales OS · Khiếu nại (lúc gửi đợt)';
    if (in_array($kind, ['An toàn', 'Cơ sở vật chất', 'Cây / khu vườn'], true)) $sent[] = 'Operation OS (lúc gửi đợt)';
    $nf = count($a['files'] ?? []);
    $row = ['Mã sự cố' => $code, 'Thời điểm' => ob_stamp(), 'Người ghi' => $by, 'Vai trò' => $a['role'] ?? '', 'Loại' => $kind,
        'Khu / hạng mục' => ($a['areaName'] ?? '') ?: ($a['area'] ?? ''), 'Mã booking' => $a['booking'] ?? '', 'Chuyện gì xảy ra' => $text,
        'Mức độ' => $level, 'Đã xử lý tại chỗ' => $a['done'] ?? '', 'Trạng thái' => 'Mới', 'Người xử lý' => '', 'Cách xử lý / kết quả' => '',
        'Cập nhật lúc' => ob_stamp() . ' · ' . $by, 'Đã ghi sang' => implode(' · ', $sent), 'Bằng chứng' => $nf ? $nf . ' ảnh chờ gửi lên Drive' : ''];
    ob_push('suco', $a + ['code' => $code], [['op' => 'add', 'list' => 'incidents', 'key' => 'Mã sự cố', 'id' => $code, 'row' => $row, 'end' => 1]], $by);
    return ['code' => $code, 'sent' => $sent, 'queued' => true];
}

function qc_incident_update(array $a, string $by): array
{
    if (!in_array($a['status'] ?? '', QC_STATUS, true)) throw new RuntimeException('Trạng thái không hợp lệ');
    $code = (string) ($a['code'] ?? '');
    $i = ob_find('incidents', 'Mã sự cố', $code);
    if (!$i) throw new RuntimeException('Không tìm thấy sự cố ' . $code);
    $cols = ['Trạng thái' => $a['status'], 'Cập nhật lúc' => ob_stamp() . ' · ' . $by];
    if (($a['result'] ?? '') !== '') $cols['Cách xử lý / kết quả'] = trim(((string) ($i['Cách xử lý / kết quả'] ?? '')) . "\n" . ob_stamp() . ' ' . $by . ': ' . $a['result']);
    if (($i['Người xử lý'] ?? '') === '') $cols['Người xử lý'] = $by;
    if ($a['files'] ?? []) $cols['Bằng chứng'] = trim(((string) ($i['Bằng chứng'] ?? '')) . "\n" . count($a['files']) . ' ảnh chờ gửi lên Drive');
    ob_push('suco', $a, [['op' => 'set', 'list' => 'incidents', 'key' => 'Mã sự cố', 'id' => $code, 'cols' => $cols]], $by);
    return ['code' => $code, 'queued' => true];
}

/* ---------- Góp ý (VCN Nội bộ · Góp ý hệ thống) ---------- */

const QG_STATUS = ['Mới', 'Đã xem', 'Đang xử lý', 'Đã nghiệm thu', 'Không áp dụng'];
const QG_REWARD = [0, 10, 20, 50, 100, 150, 200];

function qg_feedback(array $a, string $by): array
{
    if (mb_strlen(trim((string) ($a['content'] ?? ''))) < 3) throw new RuntimeException('Viết nội dung góp ý giúp nha');
    $code = ob_time_code('GY-', 'ymd-His', 'feedback', 'Mã góp ý');
    $nf = count($a['files'] ?? []);
    $row = ['Mã góp ý' => $code, 'Thời điểm' => ob_stamp(), 'Người gửi' => $by, 'Vai trò' => $a['role'] ?? '',
        'Hệ thống' => mb_substr(($a['system'] ?? '') ?: 'Khác', 0, 80), 'Loại' => mb_substr(($a['kind'] ?? '') ?: 'Đề xuất', 0, 40),
        'Nội dung' => mb_substr((string) $a['content'], 0, 3000), 'Mức độ' => mb_substr(($a['level'] ?? '') ?: 'Bình thường', 0, 20),
        'File đính kèm' => $nf ? $nf . ' file chờ gửi lên Drive' : '', 'Trạng thái' => 'Mới', 'Phản hồi / cách xử lý' => '', 'Ngày xử lý' => '', 'Thưởng' => '', 'Người xử lý' => ''];
    ob_push('gopy', $a + ['code' => $code], [['op' => 'add', 'list' => 'feedback', 'key' => 'Mã góp ý', 'id' => $code, 'row' => $row, 'end' => 1]], $by);
    return ['code' => $code, 'queued' => true];
}

function qg_update(array $a, string $by): array
{
    if (!in_array($a['status'] ?? '', QG_STATUS, true)) throw new RuntimeException('Trạng thái không hợp lệ');
    if (isset($a['reward']) && !in_array((int) $a['reward'], QG_REWARD, true)) throw new RuntimeException('Mức thưởng không hợp lệ');
    $code = (string) ($a['code'] ?? '');
    if (!ob_find('feedback', 'Mã góp ý', $code)) throw new RuntimeException('Không tìm thấy góp ý ' . $code);
    $cols = ['Trạng thái' => $a['status'], 'Phản hồi / cách xử lý' => $a['reply'] ?? '', 'Ngày xử lý' => ob_now()->format('d/m/Y'), 'Người xử lý' => $by];
    if (isset($a['reward'])) $cols['Thưởng'] = (string) (int) $a['reward'];
    ob_push('gopy', $a, [['op' => 'set', 'list' => 'feedback', 'key' => 'Mã góp ý', 'id' => $code, 'cols' => $cols]], $by);
    return ['code' => $code, 'queued' => true];
}

/* ---------- Khu vườn (Operation OS · Hạng mục & sự cố) ---------- */

const QV_AREA_STATUS = ['Ổn định', 'Cần theo dõi', 'Cần xử lý', 'Khẩn cấp', 'Ngừng sử dụng'];

/** Sửa tình trạng khu, ghi vấn đề (giống updateArea_). Mã ISS cho vấn đề mới do Apps Script cấp lúc gửi đợt. */
function qa_area(array $a, string $by): array
{
    if (($a['status'] ?? '') !== '' && !in_array($a['status'], QV_AREA_STATUS, true)) throw new RuntimeException('Tình trạng không đúng');
    if (($a['pri'] ?? '') !== '' && !in_array($a['pri'], ['Thấp', 'Vừa', 'Cao', 'Khẩn cấp'], true)) throw new RuntimeException('Ưu tiên không đúng');
    $op = (string) ($a['op'] ?? '');
    $x = null;
    foreach ((sheet_data(false)['areas']['items'] ?? []) as $r) if (($r['Operation ID'] ?? '') === $op) { $x = $r; break; }
    if (!$x) throw new RuntimeException('Không tìm thấy khu ' . $op . ', tải lại trang');
    $cols = ['Lần kiểm gần nhất' => ob_now()->format('d/m/Y') . ' · ' . $by];
    if (($a['status'] ?? '') !== '') $cols['Tình trạng'] = $a['status'];
    if (($a['pri'] ?? '') !== '') $cols['Ưu tiên'] = $a['pri'];
    if (isset($a['problem'])) $cols['Vấn đề hiện tại'] = $a['problem'];
    if (isset($a['note'])) $cols['Ghi chú'] = $a['note'];
    $patch = [['op' => 'set', 'list' => 'areas.items', 'key' => 'Operation ID', 'id' => $op, 'cols' => $cols]];
    if (!empty($a['issue']) && trim((string) ($a['problem'] ?? '')) !== '')
        $patch[] = ['op' => 'add', 'list' => 'areas.issues', 'key' => 'id', 'id' => 'ISS-chờ-' . substr(md5($op . microtime()), 0, 6),
            'row' => ['op' => $op, 'text' => $a['problem'] . ' (' . ob_now()->format('d/m/Y') . ' · ' . $by . ')', 'pri' => $a['pri'] ?? ''], 'end' => 1];
    ob_push('vuon', $a, $patch, $by);
    return ['op' => $op, 'issue' => '', 'queued' => true];
}
