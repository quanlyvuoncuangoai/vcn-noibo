<?php
declare(strict_types=1);
// Phòng Sản phẩm: chỗ lưu thay đổi trên web (data/sanpham.json) và gửi từng đợt lên Drive qua Apps Script (spSync).
// state: bản hiện tại để trang hiển thị; queue: các thay đổi chưa gửi. Gửi xong thì xoá queue, giữ state.

const SP_COLS = ['dev', 'newprod', 'tasks', 'edits', 'prices', 'incidents', 'mkt', 'approve', 'projects', 'sopstate', 'psop', 'folders', 'plinks'];

function sp_load(): array
{
    $d = jload('sanpham', []);
    return ['state' => $d['state'] ?? [], 'queue' => $d['queue'] ?? [], 'last' => $d['last'] ?? null];
}

/** Chạy $fn dưới khoá file để 2 người lưu cùng lúc không đè nhau. */
function sp_locked(callable $fn)
{
    if (!is_dir(DATA)) mkdir(DATA, 0750, true);
    $fp = fopen(DATA . '/sanpham.lock', 'c');
    flock($fp, LOCK_EX);
    try { return $fn(); } finally { flock($fp, LOCK_UN); fclose($fp); }
}

function sp_write(string $col, string $id, ?array $data, string $by): void
{
    sp_locked(function () use ($col, $id, $data, $by) {
        $d = sp_load();
        if ($data === null) unset($d['state'][$col][$id]);
        else $d['state'][$col][$id] = $data;
        if (count($d['queue']) >= 5000) throw new RuntimeException('Hàng chờ đã đầy, chị gửi đợt lên Drive trước');
        $d['queue'][] = ['t' => time(), 'by' => $by, 'op' => $data === null ? 'del' : 'set', 'col' => $col, 'id' => $id, 'data' => $data];
        jsave('sanpham', $d);
    });
}

/** Gửi hàng chờ lên Drive (một file JSON mỗi đợt), gửi được thì xoá những dòng đã gửi. */
function sp_sync(string $by): array
{
    $items = sp_load()['queue'];
    $n = count($items);
    if (!$n) return ['n' => 0];
    if (!cfg('api_url')) throw new RuntimeException('Chưa nối Apps Script');
    $r = api_call('POST', [], ['action' => 'spSync', 'by' => $by, 'items' => $items]);
    return sp_locked(function () use ($n, $r, $by) {
        $d = sp_load();
        $d['queue'] = array_slice($d['queue'], $n);
        $d['last'] = ['at' => time(), 'n' => $n, 'url' => (string) ($r['url'] ?? ''), 'by' => $by];
        jsave('sanpham', $d);
        return $d['last'];
    });
}
