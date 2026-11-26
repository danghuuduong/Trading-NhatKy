"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Select, Tooltip, ConfigProvider } from "antd";
import { LinuxOutlined, AimOutlined } from "@ant-design/icons";
import dynamic from "next/dynamic";
import {
  type SymbolKey,
  type Timeframe,
  type Candle,
  SYMBOL_CONFIGS,
} from "./data/sampleData";
import { getMarketCandles } from "./data/dataProvider";

// ─── Dynamic import chart – tắt SSR ──────────────────────────
const TradingChart = dynamic(() => import("./chart/TradingChart"), {
  ssr: false,
  loading: () => (
    <div
      style={{ background: "#131722", width: "100%", height: "100%" }}
      className="flex items-center justify-center"
    >
      <div className="flex flex-col items-center gap-3">
        <div className="w-8 h-8 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" />
        <span className="text-gray-400 text-sm font-mono">Đang tải biểu đồ...</span>
      </div>
    </div>
  ),
});

// ─── Danh sách symbol và timeframe ───────────────────────────
const SYMBOLS: { label: string; value: SymbolKey }[] = [
  { label: "🥇 XAU/USD", value: "XAUUSD" },
  { label: "🪙 BTC/USDT", value: "BTCUSDT" },
  { label: "💶 EUR/USD", value: "EURUSD" },
];

const TIMEFRAMES: { label: string; value: Timeframe }[] = [
  { label: "M5", value: "M5" },
  { label: "M30", value: "M30" },
  { label: "H2", value: "H2" },
  { label: "H4", value: "H4" },
  { label: "D1", value: "D1" },
  { label: "Tuần", value: "W1" },
];

export default function TraderPage() {
  const [symbol, setSymbol] = useState<SymbolKey>("XAUUSD");
  const [timeframe, setTimeframe] = useState<Timeframe>("H4");
  const [candles, setCandles] = useState<Candle[]>([]);
  const [dataSymbol, setDataSymbol] = useState<SymbolKey>("XAUUSD");
  const [dataTimeframe, setDataTimeframe] = useState<Timeframe>("H4");
  const [dataSource, setDataSource] = useState<"twelvedata" | "sample" | "other">("sample");
  const [loading, setLoading] = useState<boolean>(true);
  const [lastUpdated, setLastUpdated] = useState<string>("");
  const [countdown, setCountdown] = useState<number>(30);
  const [resetViewTrigger, setResetViewTrigger] = useState<number>(0);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);

  // ─── Tải dữ liệu qua lớp dataProvider ──────────────────────
  const loadCandles = useCallback(async (isManual: boolean = false) => {
    if (isManual) setLoading(true);
    try {
      const res = await getMarketCandles(symbol, timeframe);
      setCandles(res.candles);
      setDataSymbol(symbol);
      setDataTimeframe(timeframe);
      setDataSource(res.source);
      const now = new Date();
      setLastUpdated(now.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit", second: "2-digit" }));
    } catch {
      // Fallback tự động
    } finally {
      if (isManual) setLoading(false);
    }
  }, [symbol, timeframe]);

  // ─── Tự động cập nhật mỗi 30 giây & Đếm ngược ────────────────
  useEffect(() => {
    loadCandles(true);
    setCountdown(30);

    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          loadCandles(false);
          return 30;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [loadCandles]);

  const cfg = SYMBOL_CONFIGS[symbol];
  useEffect(() => {
    if (!contextMenu) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setContextMenu(null);
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [contextMenu]);

  // Giá nến cuối cùng
  const lastCandle = candles[candles.length - 1];
  const prevCandle = candles[candles.length - 2];
  const priceChange = lastCandle && prevCandle
    ? lastCandle.close - prevCandle.close
    : 0;
  const isUp = priceChange >= 0;

  return (
    <div className="flex flex-col h-full gap-0" style={{ minHeight: "calc(100vh - 64px)" }}>

      {/* ── TradingView Unified Dark Top Bar ─────────────────── */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-[#131722] px-3 py-2.5 border-b border-[#2a2e39]">

        {/* Bên Trái: Logo + Symbol + Giá & Thông số OHLC */}
        <div className="flex flex-wrap items-center gap-4">
          {/* Logo nhỏ */}
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center text-white text-xs font-black shadow-sm shrink-0">
              <LinuxOutlined />
            </div>
            <span className="text-sm font-black text-white tracking-wider hidden sm:inline">
              TRADER
            </span>
          </div>

          <div className="h-4 w-[1px] bg-[#2a2e39] hidden sm:block" />

          {/* Symbol Select (Đen xám, nhỏ gọn bớt 15%) */}
          <ConfigProvider
            theme={{
              token: {
                colorBgContainer: "#1e222d",
                colorText: "#d1d4dc",
                colorBorder: "#2a2e39",
                colorBgElevated: "#1e222d",
                controlItemBgHover: "#2a2e39",
                controlItemBgActive: "#2a2e39",
                colorTextDescription: "#787b86",
                borderRadius: 8,
                colorIcon: "#787b86",
              },
            }}
          >
            <Select
              value={symbol}
              onChange={setSymbol}
              options={SYMBOLS}
              style={{ width: 118, height: 32 }}
              className="font-bold text-xs"
            />
          </ConfigProvider>

          {/* Thông số Giá & OHLC kiểu TradingView */}
          {lastCandle && (
            <div className="flex flex-wrap items-center gap-3 text-xs font-mono">
              <span className={`text-sm font-bold ${isUp ? "text-[#26a69a]" : "text-[#ef5350]"}`}>
                {lastCandle.close.toFixed(cfg.precision)}
              </span>
              <span className={`text-xs ${isUp ? "text-[#26a69a]" : "text-[#ef5350]"}`}>
                {isUp ? "▲" : "▼"} {Math.abs(priceChange).toFixed(cfg.precision)}
              </span>
              <div className="h-3 w-[1px] bg-[#2a2e39] hidden md:block" />
              <span className="text-gray-400 hidden md:inline">
                O <span className="text-gray-200">{lastCandle.open.toFixed(cfg.precision)}</span>
              </span>
              <span className="text-gray-400 hidden md:inline">
                H <span className="text-gray-200">{lastCandle.high.toFixed(cfg.precision)}</span>
              </span>
              <span className="text-gray-400 hidden md:inline">
                L <span className="text-gray-200">{lastCandle.low.toFixed(cfg.precision)}</span>
              </span>
              <span className="text-gray-400 hidden md:inline">
                C <span className="text-gray-200">{lastCandle.close.toFixed(cfg.precision)}</span>
              </span>
              <span className="text-gray-500 hidden xl:inline">
                Vol: {lastCandle.volume.toLocaleString()}
              </span>
            </div>
          )}
        </div>

        {/* Bên Phải (Góc Phải TradingView): Timeframe + Countdown + Reset View */}
        <div className="flex items-center gap-2 self-end lg:self-auto">
          {/* Timeframe Buttons */}
          <div className="flex items-center bg-[#1e222d] rounded-lg p-0.5 border border-[#2a2e39]">
            {TIMEFRAMES.map((tf) => (
              <button
                key={tf.value}
                onClick={() => setTimeframe(tf.value)}
                className={`
                  px-2.5 py-1 text-xs font-bold rounded-md transition-all duration-150 cursor-pointer
                  ${timeframe === tf.value
                    ? "bg-[#2a2e39] text-cyan-400 shadow-sm"
                    : "text-gray-400 hover:text-white hover:bg-[#2a2e39]/50"
                  }
                `}
              >
                {tf.label}
              </button>
            ))}
          </div>

          {/* Đếm ngược 30s */}
          <div className="px-2 py-1 text-xs font-mono font-bold rounded-lg bg-[#1e222d] text-cyan-400 border border-[#2a2e39]">
            {countdown}s
          </div>

          {/* Nút Reset góc nhìn (Về nến mới nhất - KHÔNG gọi API) */}
          <Tooltip title="Đưa biểu đồ về nến mới nhất">
            <button
              onClick={() => setResetViewTrigger((prev) => prev + 1)}
              className="w-8 h-8 flex items-center justify-center rounded-lg bg-[#1e222d] text-gray-400 hover:text-cyan-400 hover:bg-[#2a2e39] border border-[#2a2e39] transition-all cursor-pointer"
            >
              <AimOutlined className="text-sm" />
            </button>
          </Tooltip>
        </div>

      </div>

      {/* ── Chart Area ───────────────────────────────────────── */}
      <div
        className="flex-1"
        style={{ minHeight: 460, background: "#131722" }}
        onContextMenu={(e) => {
          e.preventDefault();
          setContextMenu({ x: e.clientX, y: e.clientY });
        }}
      >
        <TradingChart
          candles={candles}
          timeframe={timeframe}
          symbol={symbol}
          dataSymbol={dataSymbol}
          dataTimeframe={dataTimeframe}
          precision={cfg.precision}
          resetViewTrigger={resetViewTrigger}
        />
      </div>

      {contextMenu && (
        <div
          className="fixed inset-0 z-[9998]"
          onClick={() => setContextMenu(null)}
          onContextMenu={(e) => e.preventDefault()}
        >
          <div
            className="fixed z-[9999] w-[204px] rounded-md border border-[#363a45] bg-[#1e222d] py-0.5 shadow-2xl"
            style={{
              left: Math.min(contextMenu.x, window.innerWidth - 214),
              top: Math.min(contextMenu.y, window.innerHeight - 85),
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="w-full px-2.5 py-1.5 text-left text-[11px] text-gray-200 hover:bg-[#2a2e39] hover:text-cyan-400"
              onClick={() => {
                setResetViewTrigger((prev) => prev + 1);
                setContextMenu(null);
              }}
            >
              Đặt lại chế độ xem biểu đồ
            </button>

            <div className="my-0.5 border-t border-[#363a45]" />

            <button
              className="w-full px-2.5 py-1.5 text-left text-[11px] text-gray-400 hover:bg-[#2a2e39] hover:text-cyan-400"
              onClick={() => setContextMenu(null)}
            >
              Thêm cảnh báo về ...
            </button>
          </div>
        </div>
      )}

    </div>
  );
}

// c:\Users\Admin\.gemini\antigravity\brain\00e86db1-cca2-4bf4-9a3f-ecc5b2f27111\trader_system_plan.md