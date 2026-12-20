"use client";

import React from "react";
import type { HourlyStat, MethodStat, WeekdayStat } from "./types";
import { formatMoney } from "./utils";

interface HourlyWeekdaySectionProps {
  hourlyStats: HourlyStat[];
  weekdayStats: WeekdayStat[];
  symbolStats: MethodStat[];
}

export default function HourlyWeekdaySection({
  hourlyStats,
  weekdayStats,
  symbolStats,
}: HourlyWeekdaySectionProps) {
  return (
    <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-gray-100 shadow-sm">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Bên trái: Khung giờ 7h -> 00:00 theo cột */}
        <div className="lg:col-span-4 xl:col-span-3 p-3.5 rounded-2xl bg-gray-50/70 border border-gray-100">
          <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2.5">
            Theo khung giờ (7h - 00:00)
          </h3>

          <div className="divide-y divide-gray-100 rounded-xl bg-white border border-gray-100 px-2.5">
            {hourlyStats.map((h) => {
              const hasTrades = h.total > 0;
              const isWin = h.winRate >= 50;

              return (
                <div
                  key={h.hour}
                  className="py-1.5 flex items-center justify-between gap-2 text-xs"
                >
                  <span className="font-mono font-bold text-gray-700 w-11 shrink-0">
                    {h.label}
                  </span>

                  <span
                    className={`text-[11px] font-medium shrink-0 ${
                      hasTrades ? "text-gray-600" : "text-gray-300"
                    }`}
                  >
                    {h.total} lệnh
                  </span>

                  <div className="flex-1 flex items-center justify-end gap-2 min-w-0">
                    <div className="w-14 h-1.5 rounded-full bg-gray-100 overflow-hidden hidden sm:block shrink-0">
                      <div
                        className={`h-full rounded-full ${
                          !hasTrades
                            ? "bg-transparent"
                            : isWin
                              ? "bg-emerald-500"
                              : "bg-rose-500"
                        }`}
                        style={{ width: `${hasTrades ? h.winRate : 0}%` }}
                      />
                    </div>
                    <span
                      className={`font-bold text-[11px] w-9 text-right shrink-0 ${
                        !hasTrades
                          ? "text-gray-300"
                          : isWin
                            ? "text-emerald-600"
                            : "text-rose-600"
                      }`}
                    >
                      {h.winRate}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Bên phải: Theo chiều ngang từ Thứ 2 - Thứ 6 */}
        <div className="lg:col-span-8 xl:col-span-9 p-3.5 rounded-2xl bg-gray-50/70 border border-gray-100">
          <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2.5">
            Theo thứ (Thứ 2 - Thứ 6)
          </h3>

          <div className="overflow-x-auto rounded-xl border border-gray-200/80 bg-white">
            <table className="w-full min-w-[660px] border-collapse text-xs">
              <thead>
                <tr className="bg-gray-50/90 border-b border-gray-200/80">
                  {weekdayStats.map((day, idx) => (
                    <th
                      key={day.dayIndex}
                      className={`py-2.5 px-3 text-left font-bold text-gray-800 ${
                        idx < weekdayStats.length - 1 ? "border-r border-gray-100" : ""
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span>{day.label}</span>
                        <span className="text-[10px] font-semibold text-gray-400">
                          {day.total} lệnh
                        </span>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-[11px]">
                {/* Hàng 1: Win */}
                <tr>
                  {weekdayStats.map((day, idx) => (
                    <td
                      key={day.dayIndex}
                      className={`py-2 px-3 ${
                        idx < weekdayStats.length - 1 ? "border-r border-gray-100" : ""
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-gray-500 font-medium">Win</span>
                        <span className="font-bold text-emerald-600 tabular-nums">
                          {day.wins}
                        </span>
                      </div>
                    </td>
                  ))}
                </tr>

                {/* Hàng 2: Thua */}
                <tr>
                  {weekdayStats.map((day, idx) => (
                    <td
                      key={day.dayIndex}
                      className={`py-2 px-3 ${
                        idx < weekdayStats.length - 1 ? "border-r border-gray-100" : ""
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-gray-500 font-medium">Thua</span>
                        <span className="font-bold text-rose-600 tabular-nums">
                          {day.losses}
                        </span>
                      </div>
                    </td>
                  ))}
                </tr>

                {/* Hàng 2: Tỉ lệ thắng */}
                <tr className="bg-gray-50/40">
                  {weekdayStats.map((day, idx) => {
                    const hasTrades = day.total > 0;
                    const isWinDay = day.winRate >= 50;
                    return (
                      <td
                        key={day.dayIndex}
                        className={`py-2 px-3 ${
                          idx < weekdayStats.length - 1 ? "border-r border-gray-100" : ""
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-gray-600 font-semibold">
                            Tỉ lệ thắng
                          </span>
                          <span
                            className={`font-black tabular-nums ${
                              !hasTrades
                                ? "text-gray-400"
                                : isWinDay
                                  ? "text-emerald-600"
                                  : "text-rose-600"
                            }`}
                          >
                            {day.winRate}%
                          </span>
                        </div>
                      </td>
                    );
                  })}
                </tr>

                {/* Hàng 3, 4, 5: Phiên Á, Phiên Âu, Phiên Mỹ */}
                {[
                  { key: "ASIA", label: "Phiên Á" },
                  { key: "EUROPE", label: "Phiên Âu" },
                  { key: "US", label: "Phiên Mỹ" },
                ].map((sessionDef) => (
                  <tr key={sessionDef.key}>
                    {weekdayStats.map((day, idx) => {
                      const s = day.sessions.find((item) => item.key === sessionDef.key)!;
                      const sHas = s.total > 0;
                      return (
                        <td
                          key={day.dayIndex}
                          className={`py-2 px-3 ${
                            idx < weekdayStats.length - 1 ? "border-r border-gray-100" : ""
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="text-gray-500 font-medium shrink-0">
                              {sessionDef.label}
                            </span>
                            <span className="font-semibold tabular-nums shrink-0">
                              <span className={sHas ? "text-emerald-600" : "text-gray-300"}>
                                {s.wins}
                              </span>
                              <span className={sHas ? "text-gray-400" : "text-gray-300"}>
                                /
                              </span>
                              <span className={sHas ? "text-rose-600" : "text-gray-300"}>
                                {s.losses}
                              </span>
                            </span>
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Dưới bảng Thứ 2 - Thứ 6: Thống kê theo sản phẩm / cặp tiền */}
          <div className="mt-4 pt-3.5 border-t border-gray-200/70">
            <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2.5">
              Theo cặp / sản phẩm
            </h3>

            {symbolStats.length === 0 ? (
              <div className="py-5 text-center text-xs text-gray-400 bg-white rounded-xl border border-gray-100">
                Chưa có dữ liệu sản phẩm.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5">
                {symbolStats.map((s) => {
                  const isProfit = s.netProfit >= 0;
                  return (
                    <div
                      key={s.key}
                      className="p-3 rounded-xl bg-white border border-gray-100 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-[13px] font-bold text-gray-800 truncate">
                            {s.name}
                          </span>
                          {s.isBest && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 shrink-0">
                              Tốt nhất
                            </span>
                          )}
                        </div>
                        <span
                          className={`text-[13px] font-black shrink-0 ${
                            isProfit ? "text-emerald-600" : "text-rose-600"
                          }`}
                        >
                          {formatMoney(s.netProfit)}
                        </span>
                      </div>

                      <div className="w-full h-1.5 rounded-full bg-gray-200 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            s.winRate >= 50 ? "bg-emerald-500" : "bg-rose-500"
                          }`}
                          style={{ width: `${s.winRate}%` }}
                        />
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-gray-500 font-medium">
                        <span>
                          {s.winRate}% thắng ·{" "}
                          <span className="text-emerald-600 font-semibold">{s.wins}W</span>
                          /
                          <span className="text-rose-600 font-semibold">{s.losses}L</span>
                        </span>
                        <span className="font-semibold text-gray-700">
                          {s.avgRR !== null ? `R:R 1:${s.avgRR}` : "R:R —"}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
