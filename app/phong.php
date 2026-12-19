<?php
declare(strict_types=1);
// Trang phòng: gắn kiểu chung assets/phong.css (dải nâu, tab màu, ô chỉ số màu như Phòng Sale) vào trước </head>.
// Mở trong khung noibo thì thêm lớp vp-embed để ẩn tên phòng trùng (noibo đã ghi tên phòng ở trên).
function room_page(string $file): void {
    $h = (string) file_get_contents($file);
    $css = (string) @file_get_contents(__DIR__ . '/../assets/phong.css');
    $add = '<script>if(window.top!==window)document.documentElement.classList.add("vp-embed")</script><style id="vp-style">' . $css . '</style>';
    $add .= gopy_chi_tag();
    // Việc trong phòng: đổi tình trạng tại chỗ, bấm việc để báo cáo (assets/vtask.js)
    $add .= '<script defer src="assets/vtask.js?v=' . (@filemtime(__DIR__ . '/../assets/vtask.js') ?: 1) . '"></script>';
    $i = stripos($h, '</head>');
    echo $i === false ? $add . $h : substr($h, 0, $i) . $add . substr($h, $i);
}

// Nút "Chỉ lỗi" (assets/gopy-chi.js): chỉ hiện khi mở phòng toàn màn hình; trong khung noibo thì trang ngoài lo.
function gopy_chi_tag(): string {
    $v = @filemtime(__DIR__ . '/../assets/gopy-chi.js') ?: 1;
    return '<script defer src="assets/gopy-chi.js?v=' . $v . '"></script>';
}
