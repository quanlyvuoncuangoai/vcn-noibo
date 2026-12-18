<?php
declare(strict_types=1);
// Trang phòng: gắn kiểu chung assets/phong.css (dải nâu, tab màu, ô chỉ số màu như Phòng Sale) vào trước </head>.
// Mở trong khung noibo thì thêm lớp vp-embed để ẩn tên phòng trùng (noibo đã ghi tên phòng ở trên).
function room_page(string $file): void {
    $h = (string) file_get_contents($file);
    $css = (string) @file_get_contents(__DIR__ . '/../assets/phong.css');
    $add = '<script>if(window.top!==window)document.documentElement.classList.add("vp-embed")</script><style id="vp-style">' . $css . '</style>';
    $i = stripos($h, '</head>');
    echo $i === false ? $add . $h : substr($h, 0, $i) . $add . substr($h, $i);
}
