# Kế Hoạch & Kiến Trúc Biểu Đồ Trader (`/trader`)

## 1. Cấu Trúc File_________________________________________________________________-
- `page.tsx`: Giao diện `/trader`, thanh công cụ & đếm ngược 30s.
- `chart/TradingChart.tsx`: Biểu đồ KLineCharts v10, cập nhật nến ngầm giữ nguyên Zoom/Pan.
- `data/dataProvider.ts`: Nạp dữ liệu TwelveData & fallback Sample Data.
- `api/market/candles/route.ts`: Proxy server bảo mật key, cache 25s, trần 8 lần/phút.

---

## 2. Cơ Chế Dữ Liệu Hiện Tại_______________________________________________________-
- **Nguồn cấp**: TwelveData API (Forex/Crypto) ➔ fallback dữ liệu mẫu nếu lỗi/thiếu key.
- **Tự động làm mới**: 30 giây/lần khi mở trang (rời trang tự ngắt).
- **Anti-Reset**: Nạp nến mới ngầm không làm mất vị trí soi chart và mức zoom.
- **Nút `⌖`**: Reset góc nhìn về nến mới nhất (không gọi API).

---

## 3. Lộ Trình Kế Tiếp_____________________________________________________________-
- **Phase 1: Bộ Chỉ Báo Sẵn Có**: Thêm dropdown bật/tắt nhanh EMA, Bollinger Bands, RSI, MACD.
- **Phase 2: Dán Code Tạo Indicator**: Khung soạn thảo cho phép dán script tính toán và vẽ chỉ báo tùy biến (kiểu Pine Script).
