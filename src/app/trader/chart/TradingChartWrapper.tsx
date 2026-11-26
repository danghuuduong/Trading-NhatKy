// src/app/trader/chart/TradingChartWrapper.tsx
// Wrapper dùng dynamic import, ssr:false để tránh lỗi "window is not defined"

"use client";

import React, { useMemo } from "react";
import dynamic from "next/dynamic";
import { LoadingOutlined } from "@ant-design/icons";
import type { TradingChartProps } from "./TradingChart";
import type { Candle, Timeframe } from "../data/sampleData";

// Dynamic import – chỉ load ở phía client
const TradingChart = dynamic(() => import("./TradingChart"), {
  ssr: false,
  loading: () => (
    <div
      style={{ width: "100%", height: "100%", background: "#131722" }}
      className="flex items-center justify-center"
    >
      <div className="flex flex-col items-center gap-3 text-gray-400">
        <LoadingOutlined style={{ fontSize: 32, color: "#26a69a" }} spin />
        <span className="text-sm font-mono">Đang tải biểu đồ...</span>
      </div>
    </div>
  ),
});

export { TradingChart };
export type { TradingChartProps };
