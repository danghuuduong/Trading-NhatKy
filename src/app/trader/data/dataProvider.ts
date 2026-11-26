// src/app/trader/data/dataProvider.ts
// Lớp Data Provider tách biệt hoàn toàn giữa nguồn cấp dữ liệu và biểu đồ
// Hỗ trợ đổi nguồn dữ liệu linh hoạt (Twelve Data, Sample Data, MT5, v.v.) mà không cần sửa Chart!

import { getCandles as getSampleCandles, type Candle, type SymbolKey, type Timeframe } from "./sampleData";

export interface CandleFetchResult {
  candles: Candle[];
  source: "twelvedata" | "sample" | "other";
  message?: string;
}

export interface IDataProvider {
  fetchCandles(symbol: SymbolKey, timeframe: Timeframe): Promise<CandleFetchResult>;
}

/**
 * 1. Twelve Data Server Provider
 * Gọi qua server route /api/market/candles (bảo mật API key)
 * Tự động fallback về Sample Data nếu chưa có key hoặc API gặp sự cố
 */
export class TwelveDataServerProvider implements IDataProvider {
  async fetchCandles(symbol: SymbolKey, timeframe: Timeframe): Promise<CandleFetchResult> {
    try {
      const res = await fetch(`/api/market/candles?symbol=${symbol}&timeframe=${timeframe}&limit=300`);
      if (res.ok) {
        const json = await res.json();
        if (json.success && Array.isArray(json.candles) && json.candles.length > 0) {
          return {
            candles: json.candles,
            source: "twelvedata",
            message: "Dữ liệu thời gian thực từ TwelveData",
          };
        }
      }
    } catch {
      // Bỏ qua lỗi mạng và rơi vào fallback
    }

    // Tự động dùng dữ liệu mẫu (Sample Data) khi không lấy được dữ liệu thật
    return {
      candles: getSampleCandles(symbol, timeframe),
      source: "sample",
      message: "Dữ liệu mẫu mô phỏng (Sample Data)",
    };
  }
}

/**
 * 2. Sample Data Provider (Chỉ lấy dữ liệu sinh nến mẫu)
 */
export class SampleDataProvider implements IDataProvider {
  async fetchCandles(symbol: SymbolKey, timeframe: Timeframe): Promise<CandleFetchResult> {
    return {
      candles: getSampleCandles(symbol, timeframe),
      source: "sample",
      message: "Dữ liệu mẫu mô phỏng",
    };
  }
}

// ─── Instance Provider mặc định ───────────────────────────────
// Sau này nếu có MT5 Provider, chỉ cần thay: defaultProvider = new MT5DataProvider()
let activeProvider: IDataProvider = new TwelveDataServerProvider();

/**
 * Thiết lập Data Provider đang hoạt động
 */
export function setDataProvider(provider: IDataProvider) {
  activeProvider = provider;
}

/**
 * Hàm lấy nến chuẩn dùng cho giao diện
 */
export async function getMarketCandles(symbol: SymbolKey, timeframe: Timeframe): Promise<CandleFetchResult> {
  return activeProvider.fetchCandles(symbol, timeframe);
}
