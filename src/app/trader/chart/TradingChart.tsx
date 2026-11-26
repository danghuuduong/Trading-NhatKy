// src/app/trader/chart/TradingChart.tsx
// Component KLineCharts (v10) thuần túy – chỉ nhận props, tách biệt hoàn toàn khỏi phần dữ liệu.
// Đặt ssr: false ở wrapper bên ngoài (page.tsx dùng dynamic import).

"use client";

import React, { useEffect, useRef, useCallback } from "react";
import type { Candle, Timeframe } from "../data/sampleData";

export interface TradingChartProps {
  candles: Candle[];
  timeframe: Timeframe;
  symbol?: string;
  dataSymbol?: string;
  dataTimeframe?: Timeframe;
  precision?: number;
  resetViewTrigger?: number;
  // Mở rộng sau: truyền thêm indicators[]
}

// ─── Map Timeframe sang klinecharts Period ───────────────────
function toKlinePeriod(tf: Timeframe): { type: "minute" | "hour" | "day" | "week"; span: number } {
  switch (tf) {
    case "M5":
      return { type: "minute", span: 5 };
    case "M30":
      return { type: "minute", span: 30 };
    case "H2":
      return { type: "hour", span: 2 };
    case "H4":
      return { type: "hour", span: 4 };
    case "D1":
      return { type: "day", span: 1 };
    case "W1":
      return { type: "week", span: 1 };
    default:
      return { type: "hour", span: 4 };
  }
}

// ─── Màu sắc Dark theme chuẩn TradingView ────────────────────
const UP_COLOR = "#089981";  // xanh ngọc
const DOWN_COLOR = "#f23645";  // đỏ
const BG_COLOR = "#000000";  // Đen chuẩn TradingView
const GRID_COLOR = "#1e222d";  // Lưới mờ chìm TradingView
const AXIS_TEXT = "#787b86";  // Chữ xám TradingView
const CROSSHAIR = "#434651";
const TOOLTIP_BG = "#1e222d";
const TOOLTIP_BD = "#2a2e39";
const DEFAULT_RIGHT_OFFSET = 500; // Khoảng cách nến cuối cùng với mép phải (px)

export default function TradingChart({ candles, timeframe, symbol, dataSymbol, dataTimeframe, precision = 2, resetViewTrigger }: TradingChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<any>(null);
  const candlesRef = useRef<Candle[]>(candles);
  const tfRef = useRef<Timeframe>(timeframe);
  const subscribeCallbackRef = useRef<((data: any) => void) | null>(null);
  const currentLoadedSymbolRef = useRef<string | undefined>(undefined);
  const currentLoadedTfRef = useRef<Timeframe | undefined>(undefined);

  candlesRef.current = candles;
  tfRef.current = timeframe;

  // ─── Format thời gian trên trục X theo timeframe ─────────
  const formatDate = useCallback(
    (params: { dateTimeFormat: Intl.DateTimeFormat; timestamp: number; template: string; type: string }) => {
      const d = new Date(params.timestamp);
      const tf = tfRef.current;
      if (params.type === "xAxis") {
        if (tf === "W1" || tf === "D1") {
          return `${d.getDate()}/${d.getMonth() + 1}`;
        }
        const hh = d.getHours().toString().padStart(2, "0");
        const mm = d.getMinutes().toString().padStart(2, "0");
        if (tf === "H4" || tf === "H2") return `${d.getDate()}/${d.getMonth() + 1} ${hh}:${mm}`;
        return `${hh}:${mm}`;
      }
      return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()} ${d.getHours().toString().padStart(2, "0")}:${d.getMinutes().toString().padStart(2, "0")}`;
    },
    []
  );

  // ─── Khởi tạo chart một lần duy nhất khi mount ───────────
  const initChart = useCallback(async () => {
    if (!containerRef.current || chartRef.current) return;

    const klinecharts = await import("klinecharts");

    const chart = klinecharts.init(containerRef.current, {
      formatter: { formatDate: formatDate as any },
      styles: {
        grid: {
          show: true,
          horizontal: { show: true, size: 1, color: GRID_COLOR, style: "dashed", dashedValue: [4, 4] },
          vertical: { show: true, size: 1, color: GRID_COLOR, style: "dashed", dashedValue: [4, 4] },
        },
        candle: {
          type: "candle_solid" as const,
          bar: {
            upColor: UP_COLOR,
            downColor: DOWN_COLOR,
            noChangeColor: "#888888",
            upBorderColor: UP_COLOR,
            downBorderColor: DOWN_COLOR,
            noChangeBorderColor: "#888888",
            upWickColor: UP_COLOR,
            downWickColor: DOWN_COLOR,
            noChangeWickColor: "#888888",
          },
          priceMark: {
            show: true,
            high: { show: true, color: AXIS_TEXT, textOffset: 5, textSize: 10, textFamily: "monospace", textWeight: "normal" },
            low: { show: true, color: AXIS_TEXT, textOffset: 5, textSize: 10, textFamily: "monospace", textWeight: "normal" },
            last: {
              show: true,
              upColor: UP_COLOR,
              downColor: DOWN_COLOR,
              noChangeColor: "#888888",
              line: { show: true, style: "dashed" as const, dashedValue: [4, 4], size: 1 },
              text: {
                show: true, style: "fill" as const, size: 11,
                paddingLeft: 4, paddingTop: 2, paddingRight: 4, paddingBottom: 2,
                borderRadius: 2, color: "#ffffff", family: "monospace", weight: "normal" as const,
              },
            },
          },
          tooltip: {
            showRule: "always" as const,
            showType: "standard" as const,
            rect: {
              position: "fixed" as const,
              paddingLeft: 10, paddingRight: 10, paddingTop: 6, paddingBottom: 6,
              offsetLeft: 10, offsetTop: 8, offsetRight: 0, offsetBottom: 0,
              borderRadius: 6, borderSize: 1, borderColor: TOOLTIP_BD, color: TOOLTIP_BG,
            },
          } as any,
        },
        indicator: {
          ohlc: { upColor: UP_COLOR, downColor: DOWN_COLOR, noChangeColor: "#888888" },
          bars: [{ style: "fill" as const, borderStyle: "solid" as const }],
          lines: [
            { style: "solid" as const, smooth: false, size: 1, dashedValue: [2, 2], color: "#2196f3" },
            { style: "solid" as const, smooth: false, size: 1, dashedValue: [2, 2], color: DOWN_COLOR },
            { style: "solid" as const, smooth: false, size: 1, dashedValue: [2, 2], color: "#f5c842" },
            { style: "solid" as const, smooth: false, size: 1, dashedValue: [2, 2], color: UP_COLOR },
            { style: "solid" as const, smooth: false, size: 1, dashedValue: [2, 2], color: "#a855f7" },
          ],
          circles: [{ style: "fill" as const, color: AXIS_TEXT }],
        } as any,
        xAxis: {
          show: true,
          size: "auto" as const,
          axisLine: { show: true, color: "#2a3a4a", size: 1 },
          tickLine: { show: true, size: 1, length: 3, color: "#2a3a4a" },
          tickText: { show: true, color: AXIS_TEXT, marginStart: 4, marginEnd: 4, size: 11, family: "monospace", weight: "normal" as const },
        },
        yAxis: {
          show: true,
          size: "auto" as const,
          axisLine: { show: true, color: "#2a3a4a", size: 1 },
          tickLine: { show: true, size: 1, length: 3, color: "#2a3a4a" },
          tickText: { show: true, color: AXIS_TEXT, marginStart: 4, marginEnd: 4, size: 11, family: "monospace", weight: "normal" as const },
        },
        crosshair: {
          show: true,
          horizontal: {
            show: true,
            line: { show: true, style: "dashed" as const, dashedValue: [4, 4], size: 1, color: CROSSHAIR },
            text: {
              show: true, style: "fill" as const, color: "#ffffff", size: 11, family: "monospace", weight: "normal" as const,
              paddingLeft: 6, paddingRight: 6, paddingTop: 3, paddingBottom: 3,
              borderSize: 1, borderRadius: 3, borderColor: CROSSHAIR, backgroundColor: TOOLTIP_BG,
            },
          },
          vertical: {
            show: true,
            line: { show: true, style: "dashed" as const, dashedValue: [4, 4], size: 1, color: CROSSHAIR },
            text: {
              show: true, style: "fill" as const, color: "#ffffff", size: 11, family: "monospace", weight: "normal" as const,
              paddingLeft: 6, paddingRight: 6, paddingTop: 3, paddingBottom: 3,
              borderSize: 1, borderRadius: 3, borderColor: CROSSHAIR, backgroundColor: TOOLTIP_BG,
            },
          },
        },
        separator: { size: 1, color: "#2a3a4a", fill: true, activeBackgroundColor: "#1a2a3a" },
        overlay: {
          point: { color: "#2196f3", borderColor: "#ffffff", borderSize: 1, radius: 4, activeColor: "#2196f3", activeBorderColor: "#ffffff", activeBorderSize: 1, activeRadius: 5 },
          line: { style: "solid" as const, smooth: false, color: "#2196f3", size: 1, dashedValue: [2, 2] },
          rect: { style: "stroke_fill" as const, color: "rgba(33,150,243,0.1)", borderColor: "#2196f3", borderSize: 1, borderRadius: 2, borderStyle: "solid" as const, dashedValue: [2, 2] },
          polygon: { style: "stroke_fill" as const, color: "rgba(33,150,243,0.1)", borderColor: "#2196f3", borderSize: 1, borderStyle: "solid" as const, dashedValue: [2, 2] },
          circle: { style: "stroke_fill" as const, color: "rgba(33,150,243,0.1)", borderColor: "#2196f3", borderSize: 1 },
          arc: { style: "solid" as const, color: "#2196f3", size: 1, dashedValue: [2, 2] },
          text: {
            style: "fill" as const, color: AXIS_TEXT, size: 12, family: "monospace", weight: "normal" as const,
            borderColor: "transparent", borderSize: 0, borderRadius: 0, borderStyle: "solid" as const,
            dashedValue: [2, 2], paddingLeft: 2, paddingRight: 2, paddingTop: 2, paddingBottom: 2, backgroundColor: "transparent",
          },
        } as any,
      },
    });

    if (!chart) return;
    chartRef.current = chart;

    // Thiết lập DataLoader cho klinecharts v10
    chart.setSymbol({
      ticker: symbol || "SYMBOL",
      pricePrecision: precision,
      volumePrecision: 0,
    });
    chart.setPeriod(toKlinePeriod(tfRef.current));

    // 1. Dịch nến mới nhất sang trái (cách mép phải 150px giống TradingView)
    chart.setOffsetRightDistance(DEFAULT_RIGHT_OFFSET);

    // 2. Canh nến vào giữa theo trục dọc (khoảng đệm trên dưới đều nhau 20%)
    chart.overrideYAxis({
      gap: { top: 0.1, bottom: 0.4 }
    });

    chart.setDataLoader({
      getBars: ({ callback }) => {
        callback(candlesRef.current, false);
      },
      subscribeBar: ({ callback }) => {
        subscribeCallbackRef.current = callback;
      },
      unsubscribeBar: () => {
        subscribeCallbackRef.current = null;
      },
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ─── Mount / Unmount ─────────────────────────────────────
  useEffect(() => {
    initChart();
    return () => {
      if (chartRef.current && containerRef.current) {
        const el = containerRef.current;
        import("klinecharts").then((klinecharts) => {
          klinecharts.dispose(el);
          chartRef.current = null;
        });
      }
    };
  }, [initChart]);

  // ─── Cập nhật dữ liệu khi candles / timeframe / precision thay đổi ──
  useEffect(() => {
    const chart = chartRef.current;
    if (!chart || candles.length === 0) return;

    const actualSymbol = dataSymbol || symbol;
    const actualTf = dataTimeframe || timeframe;

    const isSymbolOrTfChanged =
      actualSymbol !== currentLoadedSymbolRef.current ||
      actualTf !== currentLoadedTfRef.current;

    if (isSymbolOrTfChanged) {
      // Khi dữ liệu của cặp tiền mới hoặc khung giờ mới ĐÃ VỀ tới nơi:
      currentLoadedSymbolRef.current = actualSymbol;
      currentLoadedTfRef.current = actualTf;
      candlesRef.current = candles;

      chart.setSymbol({
        ticker: actualSymbol || "SYMBOL",
        pricePrecision: precision,
        volumePrecision: 0,
      });
      chart.setPeriod(toKlinePeriod(actualTf));
      chart.setOffsetRightDistance(DEFAULT_RIGHT_OFFSET);
      chart.overrideYAxis({
        gap: { top: 0.1, bottom: 0.4 }
      });
      chart.resetData();
    } else {
      // Khi tự động cập nhật mỗi 30s (cùng symbol, cùng timeframe):
      // Dùng subscribeBar callback để cập nhật nến mượt mà, GIỮ NGUYÊN 100% ZOOM & VỊ TRÍ PAN!
      if (subscribeCallbackRef.current) {
        const existingData = typeof chart.getDataList === "function" ? chart.getDataList() : [];
        const lastExistingTime = existingData.length > 0 ? existingData[existingData.length - 1].timestamp : 0;

        const updatedOrNewCandles = candles.filter((c) => c.timestamp >= lastExistingTime);
        if (updatedOrNewCandles.length > 0) {
          for (const c of updatedOrNewCandles) {
            subscribeCallbackRef.current(c);
          }
        } else {
          const lastCandle = candles[candles.length - 1];
          if (lastCandle) subscribeCallbackRef.current(lastCandle);
        }
      }
    }
  }, [candles, timeframe, symbol, dataSymbol, dataTimeframe, precision]);

  // ─── Đưa biểu đồ về nến mới nhất khi bấm nút (Không gọi API) ─
  useEffect(() => {
    const chart = chartRef.current;
    if (!chart || !resetViewTrigger) return;

    try {
      // Reset độ rộng nến
      chart.setBarSpace(6);

      // Reset khoảng đệm và tỷ lệ trục giá
      chart.overrideYAxis({
        gap: { top: 0.1, bottom: 0.4 }
      });

      // Nạp lại dữ liệu để biểu đồ tính lại vùng giá
      chart.resetData();

      // Đưa về nến mới nhất
      chart.setOffsetRightDistance(DEFAULT_RIGHT_OFFSET);
      chart.scrollToRealTime();
    } catch {
      // Bỏ qua lỗi nếu chart đang unmount
    }
  }, [resetViewTrigger]);

  // ─── ResizeObserver: chart tự co giãn theo container ────
  useEffect(() => {
    if (!containerRef.current) return;
    const ro = new ResizeObserver(() => {
      chartRef.current?.resize();
    });
    ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, []);

  return (
    <div
      ref={containerRef}
      style={{ width: "100%", height: "100%", background: BG_COLOR, minHeight: "460px" }}
    />
  );
}
