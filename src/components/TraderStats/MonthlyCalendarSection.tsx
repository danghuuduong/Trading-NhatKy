
"use client";

import React, { useState } from "react";
import type { MonthSummaryStat } from "./types";
import { formatMoney } from "./utils";
import dynamic from "next/dynamic";

const CompoundGrowthPanel = dynamic(() => import("./CompoundGrowthPanel"), { ssr: false });

import { Card } from "antd";

interface MonthlyCalendarSectionProps {
  months: MonthSummaryStat[];
}

const WEEKDAYS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

export default function MonthlyCalendarSection({ months }: MonthlyCalendarSectionProps) {
  const defaultKey = months.length > 0 ? months[months.length - 1].key : "";
  const [selectedKey, setSelectedKey] = useState<string>(defaultKey);

  const selectedMonth =
    months.find((m) => m.key === selectedKey) || months[months.length - 1];

  if (!selectedMonth) return null;

  const emptyCells = Array.from({ length: selectedMonth.firstDayIndex });
  const dayNumbers = Array.from(
    { length: selectedMonth.daysInMonth },
    (_, i) => i + 1
  );

  return (
    <div className="p-4 sm:p-5 bg-white rounded-2xl border border-gray-100 shadow-sm space-y-3.5">
      <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider m-0">
        Lãi/lỗ theo tháng
      </h3>

      {/* Dải 6 tháng gần nhất */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 mt-2">
        {months.map((m) => {
          const isSelected = m.key === selectedMonth.key;
          const isPositive = m.netProfit >= 0;

          return (
            <button
              key={m.key}
              type="button"
              onClick={() => setSelectedKey(m.key)}
              className={`text-left p-2.5 rounded-xl transition-all cursor-pointer ${isSelected
                ? "border-2 border-emerald-500 bg-emerald-50/30 shadow-sm"
                : "border border-gray-200 bg-white hover:border-gray-300"
                }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-gray-500">{m.label}</span>
                <span
                  className={`text-[11px] font-black mt-0.5 ${m.trades === 0
                    ? "text-gray-400"
                    : isPositive
                      ? "text-emerald-600"
                      : "text-rose-600"
                    }`}
                >
                  {m.trades === 0 ? "$0" : formatMoney(m.netProfit)}
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-gray-100 mt-1.5 overflow-hidden">
                <div
                  className={`h-full rounded-full ${m.trades === 0
                    ? "bg-transparent"
                    : isPositive
                      ? "bg-emerald-500"
                      : "bg-rose-500"
                    }`}
                  style={{ width: `${m.barRatio}%` }}
                />
              </div>
            </button>
          );
        })}
      </div>

      {/* Lịch + Compound Growth */}
      <div className="pt-3 border-t border-gray-100 grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <Card className="shadow-sm">
          <div className="w-full">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[13px] font-bold text-gray-800">
                {selectedMonth.fullLabel}
              </span>
              <span
                className={`text-[13px] font-black ${selectedMonth.trades === 0
                  ? "text-gray-400"
                  : selectedMonth.netProfit >= 0
                    ? "text-emerald-600"
                    : "text-rose-600"
                  }`}
              >
                {selectedMonth.trades === 0 ? "$0" : formatMoney(selectedMonth.netProfit)}
              </span>
            </div>

            {/* Header thứ trong tuần */}
            <div className="grid grid-cols-7 gap-1.5 mb-1">
              {WEEKDAYS.map((wd) => (
                <div
                  key={wd}
                  className={`text-center text-[11px] font-bold py-0.5 ${wd === "T7" || wd === "CN" ? "text-gray-500" : "text-gray-400"
                    }`}
                >
                  {wd}
                </div>
              ))}
            </div>

            {/* Các ngày trong tháng */}
            <div className="grid grid-cols-7 gap-1.5">
              {emptyCells.map((_, idx) => (
                <div key={`empty-${idx}`} className="h-12 sm:h-14 rounded-xl" />
              ))}

              {dayNumbers.map((day) => {
                const cell = selectedMonth.daysMap[day];
                const hasTrades = Boolean(cell && cell.trades > 0);
                const profit = cell?.profit ?? 0;

                // Thứ trong tuần: 0 = T2, 5 = T7, 6 = CN
                const weekday = (selectedMonth.firstDayIndex + day - 1) % 7;
                const isWeekend = weekday >= 5;

                let cardStyle = isWeekend
                  ? "bg-gray-100 border border-gray-200"
                  : "bg-white border border-gray-200/80";

                let pnlColor = "text-gray-400";

                if (hasTrades) {
                  if (profit > 0) {
                    cardStyle = "bg-emerald-50 border border-emerald-200";
                    pnlColor = "text-emerald-700";
                  } else if (profit < 0) {
                    cardStyle = "bg-rose-50 border border-rose-200";
                    pnlColor = "text-rose-700";
                  } else {
                    cardStyle = isWeekend
                      ? "bg-gray-100 border border-gray-200"
                      : "bg-white border border-gray-200/80";
                    pnlColor = "text-gray-400";
                  }
                }

                return (
                  <div
                    key={day}
                    className={`h-12 sm:h-14 p-1.5 rounded-xl flex flex-col justify-between ${cardStyle}`}
                  >
                    <span className="text-[11px] font-bold text-gray-500 leading-none">
                      {day}
                    </span>

                    {hasTrades ? (
                      <span
                        className={`text-[10px] sm:text-[11px] font-black leading-tight truncate ${pnlColor}`}
                      >
                        {formatMoney(profit)}
                      </span>
                    ) : (
                      <span />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </Card>

        <Card className="shadow-sm">
          <CompoundGrowthPanel selectedMonth={selectedMonth} />
        </Card>
      </div>
    </div>
  );
}
