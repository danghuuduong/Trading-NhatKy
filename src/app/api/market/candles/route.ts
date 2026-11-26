import { NextResponse } from "next/server";

// Mapping Symbol giữa hệ thống và Twelve Data
const SYMBOL_MAP: Record<string, string> = {
  XAUUSD: "XAU/USD",
  BTCUSDT: "BTC/USD",
  EURUSD: "EUR/USD",
};

// Mapping Timeframe sang interval của Twelve Data
const INTERVAL_MAP: Record<string, string> = {
  M5: "5min",
  M30: "30min",
  H2: "2h",
  H4: "4h",
  D1: "1day",
  W1: "1week",
};

// =========================================================================
// BỘ ĐỆM CACHE & BẢO VỆ RATE LIMIT (Tối đa 8 lần / 60 giây của gói Free)
// =========================================================================
interface CacheEntry {
  savedAt: number;
  candles: any[];
}
const cacheStore = new Map<string, CacheEntry>();
const callTimestamps: number[] = [];
const MAX_CALLS_PER_MINUTE = 8; // Giới hạn an toàn tuyệt đối tránh bị khóa API

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const rawSymbol = searchParams.get("symbol") || "XAUUSD";
    const rawTimeframe = searchParams.get("timeframe") || "H4";
    const limit = Math.min(parseInt(searchParams.get("limit") || "300", 10), 500);

    const cacheKey = `${rawSymbol}_${rawTimeframe}_${limit}`;
    const now = Date.now();

    // 1. Kiểm tra cache còn hạn (trong vòng 25 giây) -> Trả về ngay, không tốn credit
    const cached = cacheStore.get(cacheKey);
    if (cached && now - cached.savedAt < 25_000) {
      return NextResponse.json({
        success: true,
        source: "twelvedata",
        fromCache: true,
        symbol: rawSymbol,
        timeframe: rawTimeframe,
        count: cached.candles.length,
        candles: cached.candles,
      });
    }

    // 2. Lấy API key
    const apiKey = process.env.TWELVEDATA_API_KEY || process.env.TWELVE_DATA_API_KEY;
    if (!apiKey || apiKey.trim() === "") {
      return NextResponse.json({
        success: false,
        reason: "NO_API_KEY",
        message: "Chưa cấu hình TWELVEDATA_API_KEY trong file .env",
      });
    }

    // 3. Kiểm tra Rate Limit (chỉ cho phép tối đa 8 lần gọi thật trong 60 giây)
    while (callTimestamps.length > 0 && now - callTimestamps[0] > 60_000) {
      callTimestamps.shift();
    }

    if (callTimestamps.length >= MAX_CALLS_PER_MINUTE) {
      // Nếu đã đạt trần 8 lần/phút mà có cache cũ -> Dùng tạm cache cũ để không bị lỗi
      if (cached) {
        return NextResponse.json({
          success: true,
          source: "twelvedata",
          fromCache: true,
          rateLimitShield: true,
          symbol: rawSymbol,
          timeframe: rawTimeframe,
          count: cached.candles.length,
          candles: cached.candles,
        });
      }

      return NextResponse.json({
        success: false,
        reason: "RATE_LIMIT",
        message: "Đã đạt giới hạn 8 lượt gọi/phút của gói miễn phí. Vui lòng chờ ít giây rồi tải lại.",
      });
    }

    // Ghi nhận 1 lượt gọi
    callTimestamps.push(now);

    const symbol = SYMBOL_MAP[rawSymbol] || rawSymbol;
    const interval = INTERVAL_MAP[rawTimeframe] || "4h";

    const apiUrl = `https://api.twelvedata.com/time_series?symbol=${encodeURIComponent(
      symbol
    )}&interval=${interval}&outputsize=${limit}&apikey=${apiKey.trim()}`;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000); // 6s timeout

    const res = await fetch(apiUrl, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });
    clearTimeout(timeout);

    if (!res.ok) {
      return NextResponse.json({
        success: false,
        reason: "HTTP_ERROR",
        status: res.status,
        message: `Twelve Data HTTP Error ${res.status}`,
      });
    }

    const data = await res.json();

    if (data.status === "error" || !Array.isArray(data.values) || data.values.length === 0) {
      return NextResponse.json({
        success: false,
        reason: "TWELVEDATA_ERROR",
        message: data.message || "Không có dữ liệu nến từ Twelve Data",
      });
    }

    // Parse và sắp xếp nến từ cũ đến mới (KLineCharts yêu cầu thứ tự tăng dần theo thời gian)
    const candles = data.values
      .map((item: any) => {
        const timeStr = item.datetime.includes(" ") ? item.datetime.replace(" ", "T") + "Z" : item.datetime + "T00:00:00Z";
        const timestamp = new Date(timeStr).getTime() || Date.parse(item.datetime);

        return {
          timestamp,
          open: parseFloat(item.open),
          high: parseFloat(item.high),
          low: parseFloat(item.low),
          close: parseFloat(item.close),
          volume: parseFloat(item.volume || "0"),
        };
      })
      .filter((c: any) => !isNaN(c.timestamp) && !isNaN(c.open) && !isNaN(c.close))
      .sort((a: any, b: any) => a.timestamp - b.timestamp);

    // Lưu vào bộ nhớ cache (60s)
    cacheStore.set(cacheKey, {
      savedAt: now,
      candles,
    });

    return NextResponse.json({
      success: true,
      source: "twelvedata",
      fromCache: false,
      symbol: rawSymbol,
      timeframe: rawTimeframe,
      count: candles.length,
      candles,
    });
  } catch (err: any) {
    return NextResponse.json({
      success: false,
      reason: "EXCEPTION",
      message: err.message || "Lỗi khi gọi Twelve Data API",
    });
  }
}
