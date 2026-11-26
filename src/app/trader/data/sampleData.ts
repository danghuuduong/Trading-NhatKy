// src/app/trader/data/sampleData.ts
// Sinh nến M5 rồi gộp lên M30, H2, H4, D1, Tuần
// Giá khởi điểm bám sát thực tế từng cặp

export type Timeframe = "M5" | "M30" | "H2" | "H4" | "D1" | "W1";

export interface Candle {
  timestamp: number; // Unix ms
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  [key: string]: unknown;
}

// ─── Config từng cặp ─────────────────────────────────────────
export type SymbolKey = "XAUUSD" | "BTCUSDT" | "EURUSD";

interface SymbolConfig {
  basePrice: number; // Giá khởi điểm
  dailyVolatility: number; // % biến động mỗi ngày (ví dụ 0.012 = 1.2%)
  spread: number; // Spread ước tính (dùng cho volume fake)
  precision: number; // Số chữ số thập phân hiển thị
}

export const SYMBOL_CONFIGS: Record<SymbolKey, SymbolConfig> = {
  XAUUSD: { basePrice: 2685.0, dailyVolatility: 0.012, spread: 0.3, precision: 2 },
  BTCUSDT: { basePrice: 96500.0, dailyVolatility: 0.03, spread: 10, precision: 1 },
  EURUSD: { basePrice: 1.0845, dailyVolatility: 0.004, spread: 0.0001, precision: 5 },
};

// ─── Seed-based pseudo-random để cùng symbol luôn ra cùng dữ liệu ─
function seededRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    return (s >>> 0) / 0xffffffff;
  };
}

// ─── Sinh chuỗi nến M5 ───────────────────────────────────────
export function generateM5Candles(symbol: SymbolKey, count = 2000): Candle[] {
  const cfg = SYMBOL_CONFIGS[symbol];
  const rand = seededRandom(symbol.charCodeAt(0) * 31 + symbol.charCodeAt(1));

  // M5 volatility = daily * sqrt(5/(24*60))
  const m5Sigma = cfg.dailyVolatility * Math.sqrt(5 / (24 * 60));

  const now = Date.now();
  const M5_MS = 5 * 60 * 1000;

  // Bắt đầu từ `count` nến trước now, căn thẳng mốc M5
  const latestBar = Math.floor(now / M5_MS) * M5_MS;
  const startTime = latestBar - (count - 1) * M5_MS;

  const candles: Candle[] = [];
  let price = cfg.basePrice;

  // Dùng drift nhỏ để chart có xu hướng tự nhiên
  let trend = (rand() - 0.5) * 0.0003;

  for (let i = 0; i < count; i++) {
    // Thay đổi xu hướng mỗi ~40 nến
    if (i % 40 === 0) trend = (rand() - 0.5) * 0.0004;

    const pct = (rand() - 0.5 + trend) * m5Sigma * 2;
    const open = price;
    const close = open * (1 + pct);

    // High/low có râu thực tế
    const bodyHigh = Math.max(open, close);
    const bodyLow = Math.min(open, close);
    const wickUp = rand() * Math.abs(open * m5Sigma);
    const wickDown = rand() * Math.abs(open * m5Sigma);
    const high = bodyHigh + wickUp;
    const low = bodyLow - wickDown;

    // Volume tỷ lệ thuận với biến động
    const volume = Math.round((1000 + rand() * 4000) * (1 + Math.abs(pct) * 50));

    candles.push({
      timestamp: startTime + i * M5_MS,
      open: round(open, cfg.precision),
      high: round(high, cfg.precision),
      low: round(low, cfg.precision),
      close: round(close, cfg.precision),
      volume,
    });

    price = close;
  }

  return candles;
}

function round(val: number, precision: number): number {
  const factor = Math.pow(10, precision);
  return Math.round(val * factor) / factor;
}

// ─── Gộp nến M5 → khung bất kỳ ──────────────────────────────
function aggregateCandles(m5Candles: Candle[], targetMs: number): Candle[] {
  if (m5Candles.length === 0) return [];

  const result: Candle[] = [];
  let barStart = Math.floor(m5Candles[0].timestamp / targetMs) * targetMs;
  let o = 0, h = 0, l = 0, c = 0, v = 0;
  let first = true;

  for (const candle of m5Candles) {
    const barOf = Math.floor(candle.timestamp / targetMs) * targetMs;

    if (barOf !== barStart) {
      if (!first) {
        result.push({ timestamp: barStart, open: o, high: h, low: l, close: c, volume: v });
      }
      barStart = barOf;
      o = candle.open;
      h = candle.high;
      l = candle.low;
      c = candle.close;
      v = candle.volume;
      first = false;
    } else {
      if (first) {
        o = candle.open;
        h = candle.high;
        l = candle.low;
        v = 0;
        first = false;
      }
      h = Math.max(h, candle.high);
      l = Math.min(l, candle.low);
      c = candle.close;
      v += candle.volume;
    }
  }

  // Nến cuối dang dở
  if (!first) {
    result.push({ timestamp: barStart, open: o, high: h, low: l, close: c, volume: v });
  }

  return result;
}

const TF_MS: Record<Timeframe, number> = {
  M5:  5  * 60 * 1000,
  M30: 30  * 60 * 1000,
  H2:  2   * 60 * 60 * 1000,
  H4:  4   * 60 * 60 * 1000,
  D1:  24  * 60 * 60 * 1000,
  W1:  7   * 24 * 60 * 60 * 1000,
};

// Giới hạn số nến hiển thị cho mỗi khung
const TF_LIMIT: Record<Timeframe, number> = {
  M5:  500,
  M30: 400,
  H2:  350,
  H4:  300,
  D1:  250,
  W1:  150,
};

// Cache để không tính lại mỗi lần render
const cache: Partial<Record<SymbolKey, Candle[]>> = {};
const aggregatedCache: Partial<Record<string, Candle[]>> = {};

export function getCandles(symbol: SymbolKey, timeframe: Timeframe): Candle[] {
  // Lấy M5 (cache theo symbol)
  if (!cache[symbol]) {
    cache[symbol] = generateM5Candles(symbol, 2016); // 7 ngày M5
  }
  const m5 = cache[symbol]!;

  if (timeframe === "M5") {
    const lim = TF_LIMIT["M5"];
    return m5.slice(-lim);
  }

  const cacheKey = `${symbol}_${timeframe}`;
  if (!aggregatedCache[cacheKey]) {
    aggregatedCache[cacheKey] = aggregateCandles(m5, TF_MS[timeframe]);
  }

  const lim = TF_LIMIT[timeframe];
  return aggregatedCache[cacheKey]!.slice(-lim);
}
