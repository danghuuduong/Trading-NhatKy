"use client";

import React from "react";
import { Tooltip } from "antd";
import type { SegmentStat } from "./types";
import { formatMoney } from "./utils";

interface DirectionSessionSectionProps {
  directions: SegmentStat[];
  sessions: SegmentStat[];
}

function SegmentCard({ item }: { item: SegmentStat }) {
  const isProfit = item.netProfit >= 0;
  const isWinBarGreen = item.winRate >= 50;

  const card = (
    <div className="p-3 rounded-xl bg-gray-100/80 border border-gray-200/70 space-y-1.5 transition-colors hover:bg-gray-100">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[13px] font-bold text-gray-800">{item.label}</span>
        <span
          className={`text-[13px] font-black ${
            item.total === 0
              ? "text-gray-400"
              : isProfit
                ? "text-emerald-600"
                : "text-rose-600"
          }`}
        >
          {formatMoney(item.netProfit)}
        </span>
      </div>

      <div className="text-[11px] text-gray-500 font-medium">
        {item.winRate}% thắng · {item.total} lệnh
      </div>

      <div className="w-full h-1.5 rounded-full bg-gray-200 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${
            isWinBarGreen ? "bg-emerald-500" : "bg-rose-500"
          }`}
          style={{ width: `${item.total > 0 ? item.winRate : 0}%` }}
        />
      </div>
    </div>
  );

  if (item.tooltip) {
    return (
      <Tooltip title={item.tooltip} placement="top">
        {card}
      </Tooltip>
    );
  }
  return card;
}

function DirectionDonutChart({ directions }: { directions: SegmentStat[] }) {
  const buy = directions.find((d) => d.key === "BUY");
  const sell = directions.find((d) => d.key === "SELL");

  const buyCount = (buy?.wins ?? 0) + (buy?.losses ?? 0);
  const sellCount = (sell?.wins ?? 0) + (sell?.losses ?? 0);
  const drawCount = (buy?.draws ?? 0) + (sell?.draws ?? 0);
  const total = buyCount + sellCount + drawCount;

  const buyPct = total > 0 ? Math.round((buyCount / total) * 100) : 0;
  const sellPct = total > 0 ? Math.round((sellCount / total) * 100) : 0;
  const drawPct = total > 0 ? Math.max(0, 100 - buyPct - sellPct) : 0;

  const r = 36;
  const cx = 48;
  const cy = 48;
  const circ = 2 * Math.PI * r;

  const buyArc = total > 0 ? (buyCount / total) * circ : 0;
  const sellArc = total > 0 ? (sellCount / total) * circ : 0;
  const drawArc = total > 0 ? (drawCount / total) * circ : 0;

  const rows = [
    {
      key: "BUY",
      label: "Buy",
      count: buyCount,
      pct: buyPct,
      profit: buy?.netProfit ?? 0,
      dotClass: "bg-emerald-500",
    },
    {
      key: "SELL",
      label: "Sell",
      count: sellCount,
      pct: sellPct,
      profit: sell?.netProfit ?? 0,
      dotClass: "bg-rose-500",
    },
    {
      key: "DRAW",
      label: "Hòa",
      count: drawCount,
      pct: drawPct,
      profit: 0,
      dotClass: "bg-gray-400",
    },
  ];

  return (
    <div className="p-3 rounded-xl bg-gray-100/80 border border-gray-200/70 flex flex-col sm:flex-row items-center gap-4">
      {/* Donut SVG */}
      <div className="relative w-24 h-24 shrink-0">
        <svg viewBox="0 0 96 96" className="w-24 h-24 -rotate-90">
          <circle
            cx={cx}
            cy={cy}
            r={r}
            fill="none"
            stroke="#e5e7eb"
            strokeWidth="12"
          />
          {total > 0 && (
            <>
              {buyArc > 0 && (
                <circle
                  cx={cx}
                  cy={cy}
                  r={r}
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="12"
                  strokeDasharray={`${buyArc} ${circ}`}
                  strokeDashoffset={0}
                />
              )}
              {sellArc > 0 && (
                <circle
                  cx={cx}
                  cy={cy}
                  r={r}
                  fill="none"
                  stroke="#f43f5e"
                  strokeWidth="12"
                  strokeDasharray={`${sellArc} ${circ}`}
                  strokeDashoffset={-buyArc}
                />
              )}
              {drawArc > 0 && (
                <circle
                  cx={cx}
                  cy={cy}
                  r={r}
                  fill="none"
                  stroke="#9ca3af"
                  strokeWidth="12"
                  strokeDasharray={`${drawArc} ${circ}`}
                  strokeDashoffset={-(buyArc + sellArc)}
                />
              )}
            </>
          )}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span className="text-sm font-black text-gray-800 leading-none">{total}</span>
          <span className="text-[10px] text-gray-500 font-semibold mt-0.5">lệnh</span>
        </div>
      </div>

      {/* Chú thích 3 màu */}
      <div className="flex-1 w-full space-y-1.5">
        {rows.map((row) => (
          <div key={row.key} className="flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${row.dotClass}`} />
              <span className="font-bold text-gray-800">{row.label}</span>
              <span className="text-[11px] text-gray-500 font-medium">
                {row.count} lệnh ({row.pct}%)
              </span>
            </div>
            <span
              className={`text-xs font-black shrink-0 ${
                row.key === "DRAW" || row.count === 0
                  ? "text-gray-500"
                  : row.profit >= 0
                    ? "text-emerald-600"
                    : "text-rose-600"
              }`}
            >
              {row.key === "DRAW" ? "$0" : formatMoney(row.profit)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function DirectionSessionSection({
  directions,
  sessions,
}: DirectionSessionSectionProps) {
  return (
    <div className="h-full p-4 bg-white rounded-2xl border border-gray-100 shadow-sm space-y-2.5">
      <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider m-0">
        Theo hướng và phiên
      </h3>

      {/* Hàng 1: Chart tròn Buy (xanh) / Sell (đỏ) / Hòa (xám) */}
      <DirectionDonutChart directions={directions} />

      {/* Hàng 2: Phiên Á, Âu, Mỹ */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {sessions.map((s) => (
          <SegmentCard key={s.key} item={s} />
        ))}
      </div>
    </div>
  );
}
