"use client";

import React from "react";
import type { MethodStat } from "./types";
import { formatMoney } from "./utils";

interface MethodStatsSectionProps {
  methods: MethodStat[];
}

export default function MethodStatsSection({ methods }: MethodStatsSectionProps) {
  return (
    <div className="h-full p-4 bg-white rounded-2xl border border-gray-100 shadow-sm">
      <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2.5">
        Theo phương pháp
      </h3>

      {methods.length === 0 ? (
        <div className="py-6 text-center text-xs text-gray-400">
          Chưa có dữ liệu phương pháp.
        </div>
      ) : (
        <div className="space-y-2.5">
          {methods.map((m) => {
            const isProfit = m.netProfit >= 0;
            return (
              <div
                key={m.key}
                className="p-3 rounded-xl bg-gray-50/80 border border-gray-100 space-y-1.5"
              >
                {/* Dòng trên: Tên phương pháp (+ Tốt nhất) | Lãi/lỗ */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[13px] font-bold text-gray-800 truncate">
                      {m.name}
                    </span>
                    {m.isBest && (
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
                    {formatMoney(m.netProfit)}
                  </span>
                </div>

                {/* Giữa: Thanh tỉ lệ thắng */}
                <div className="w-full h-1.5 rounded-full bg-gray-200 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      m.winRate >= 50 ? "bg-emerald-500" : "bg-rose-500"
                    }`}
                    style={{ width: `${m.winRate}%` }}
                  />
                </div>

                {/* Dòng dưới: x% thắng · n lệnh | R:R 1:x */}
                <div className="flex items-center justify-between text-[11px] text-gray-500 font-medium">
                  <span>
                    {m.winRate}% thắng · {m.total} lệnh
                  </span>
                  <span className="font-semibold text-gray-700">
                    {m.avgRR !== null ? `R:R 1:${m.avgRR}` : "R:R —"}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
