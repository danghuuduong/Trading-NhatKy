"use client";

import React, { useMemo, useState } from "react";
import { InputNumber } from "antd";
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import type { MonthSummaryStat } from "./types";
import { formatMoney } from "./utils";

interface CompoundGrowthPanelProps {
  selectedMonth: MonthSummaryStat;
}

interface ChartPoint {
  period: string;
  actual: number | null;
  simulated: number;
}

export default function CompoundGrowthPanel({ selectedMonth }: CompoundGrowthPanelProps) {
  const [initialCapital, setInitialCapital] = useState<number>(1000);
  const [ratePercent, setRatePercent] = useState<number>(2);

  const safeCapital = Math.max(1, initialCapital || 0);
  const safeRate = Number.isFinite(ratePercent) ? ratePercent : 0;
  const totalDays = selectedMonth.daysInMonth;

  // Chỉ số thực tế đồng bộ theo tháng đang chọn
  const totalProfit = selectedMonth.netProfit;
  const currentCapital = safeCapital + totalProfit;
  const growthPct = safeCapital > 0 ? (totalProfit / safeCapital) * 100 : 0;

  // Dữ liệu biểu đồ: phân biệt rõ Thực tế (theo ngày có lệnh trong tháng) vs Mô phỏng lãi kép
  const chartData = useMemo<ChartPoint[]>(() => {
    const tradedDays = Object.values(selectedMonth.daysMap)
      .filter((d) => d.trades > 0)
      .map((d) => d.day);
    const lastTradedDay = tradedDays.length > 0 ? Math.max(...tradedDays) : 0;

    const points: ChartPoint[] = [
      {
        period: "0",
        actual: safeCapital,
        simulated: safeCapital,
      },
    ];

    let runningActual = safeCapital;
    for (let i = 1; i <= totalDays; i++) {
      let actualVal: number | null = null;
      if (i <= lastTradedDay) {
        const dayStat = selectedMonth.daysMap[i];
        if (dayStat && dayStat.trades > 0) {
          runningActual += dayStat.profit;
        }
        actualVal = Number(runningActual.toFixed(2));
      }

      const simVal = Number((safeCapital * Math.pow(1 + safeRate / 100, i)).toFixed(2));

      points.push({
        period: `${i}`,
        actual: actualVal,
        simulated: simVal,
      });
    }

    return points;
  }, [selectedMonth, safeCapital, safeRate, totalDays]);

  const simulatedEnd = safeCapital * Math.pow(1 + safeRate / 100, totalDays);

  return (
    <div className="flex flex-col gap-3 bg-white">
      {/* Header đồng bộ tháng đang chọn */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-[13px] font-bold text-gray-600">
          Tăng trưởng lãi kép ·
          <span className="text-gray-300 ml-2">
            {selectedMonth.fullLabel}
          </span>
        </span>
        <span className="text-[11px] font-semibold text-cyan-600">
          Dự kiến: {formatMoney(simulatedEnd, false)}
        </span>
      </div>

      {/* 4 chỉ số */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2">
        <div className="px-2.5 py-2 rounded-xl bg-gray-50 border border-gray-100">
          <span className="text-[10px] font-bold text-gray-400 uppercase block">
            Vốn ban đầu
          </span>
          <span className="text-xs sm:text-[13px] font-black text-gray-800 mt-0.5 block truncate">
            {formatMoney(safeCapital, false)}
          </span>
        </div>

        <div className="px-2.5 py-2 rounded-xl bg-emerald-50/50 border border-emerald-100">
          <span className="text-[10px] font-bold text-emerald-600 uppercase block">
            Vốn hiện tại
          </span>
          <span
            className={`text-xs sm:text-[13px] font-black mt-0.5 block truncate ${currentCapital >= safeCapital ? "text-emerald-600" : "text-rose-600"
              }`}
          >
            {formatMoney(currentCapital, false)}
          </span>
        </div>

        <div className="px-2.5 py-2 rounded-xl bg-gray-50 border border-gray-100">
          <span className="text-[10px] font-bold text-gray-400 uppercase block">
            Tổng lợi nhuận
          </span>
          <span
            className={`text-xs sm:text-[13px] font-black mt-0.5 block truncate ${totalProfit >= 0 ? "text-emerald-600" : "text-rose-600"
              }`}
          >
            {selectedMonth.trades === 0 ? "$0" : formatMoney(totalProfit)}
          </span>
        </div>

        <div className="px-2.5 py-2 rounded-xl bg-cyan-50/60 border border-cyan-100">
          <span className="text-[10px] font-bold text-cyan-700 uppercase block">
            % Tăng trưởng
          </span>
          <span
            className={`text-xs sm:text-[13px] font-black mt-0.5 block truncate ${growthPct >= 0 ? "text-emerald-600" : "text-rose-600"
              }`}
          >
            {growthPct > 0 ? "+" : ""}
            {growthPct.toFixed(2)}%
          </span>
        </div>
      </div>

      {/* Nhập thông số mô phỏng lãi kép */}
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="text-[10px] font-bold text-gray-500 block mb-1">
            Vốn ban đầu ($)
          </label>
          <InputNumber
            size="small"
            min={1}
            step={100}
            value={initialCapital}
            onChange={(v) => setInitialCapital(Number(v) || 1)}
            className="!w-full !rounded-lg"
          />
        </div>

        <div>
          <label className="text-[10px] font-bold text-gray-500 block mb-1">
            Lợi nhuận kỳ vọng / ngày (%)
          </label>
          <InputNumber
            size="small"
            min={-50}
            max={200}
            step={0.5}
            value={ratePercent}
            onChange={(v) => setRatePercent(Number(v) ?? 0)}
            className="!w-full !rounded-lg"
          />
        </div>
      </div>

      {/* Biểu đồ đường Recharts (Area thực tế + Line mô phỏng nét đứt) */}
      <div className="h-56 w-full rounded-xl border border-gray-100 bg-white pt-3 pr-2 pb-1">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={chartData} margin={{ top: 6, right: 10, left: 0, bottom: 2 }}>
            <defs>
              <linearGradient id="actualAreaFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10b981" stopOpacity={0.22} />
                <stop offset="95%" stopColor="#10b981" stopOpacity={0.01} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
            <XAxis
              dataKey="period"
              tick={{ fontSize: 10, fill: "#94a3b8" }}
              tickLine={false}
              axisLine={{ stroke: "#e2e8f0" }}
            />
            <YAxis
              tick={{ fontSize: 10, fill: "#94a3b8" }}
              tickLine={false}
              axisLine={false}
              width={56}
              domain={["auto", "auto"]}
              tickFormatter={(v) => `$${Number(v).toLocaleString("en-US")}`}
            />
            <Tooltip
              contentStyle={{
                borderRadius: 10,
                border: "1px solid #e2e8f0",
                boxShadow: "0 4px 12px rgba(0,0,0,0.06)",
                fontSize: 12,
              }}
              formatter={(value: any, name: any) => [
                value !== null && value !== undefined ? formatMoney(Number(value), false) : "—",
                String(name),
              ]}
              labelFormatter={(label) => `Ngày ${label}`}
            />
            <Legend wrapperStyle={{ fontSize: 11, paddingTop: 4 }} />
            <Area
              type="monotone"
              dataKey="actual"
              name={`Thực tế (${selectedMonth.label})`}
              stroke="#10b981"
              strokeWidth={2.5}
              fill="url(#actualAreaFill)"
              dot={{ r: 2.5, fill: "#10b981", strokeWidth: 0 }}
              activeDot={{ r: 4.5, fill: "#10b981", stroke: "#fff", strokeWidth: 1.5 }}
              connectNulls={false}
            />
            <Line
              type="monotone"
              dataKey="simulated"
              name="Mô phỏng lãi kép"
              stroke="#06b6d4"
              strokeWidth={2}
              strokeDasharray="5 4"
              dot={false}
              activeDot={{ r: 4, fill: "#06b6d4", stroke: "#fff", strokeWidth: 1.5 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
