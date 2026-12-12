<?php
// Chép file này thành config.php trên Hostinger (File Manager), điền giá trị thật.
// config.php KHÔNG đưa lên GitHub.
return [
    // Link Web app của Apps Script "VCN Nội bộ · API" (kết thúc bằng /exec). Để trống = chạy dữ liệu mẫu.
    'api_url' => '',
    // Trùng với Script property API_KEY trong Apps Script. Dãy dài ngẫu nhiên.
    'api_key' => '',
    // Mã dùng 1 lần để chị tạo tài khoản quản trị đầu tiên.
    'setup_code' => '',
    // Bao lâu lấy dữ liệu mới từ Google (giây).
    'cache_seconds' => 300,
];
