"use client";

import React from "react";
import {
  AimOutlined,
  FallOutlined,
  ThunderboltOutlined,
  TrophyOutlined,
  WarningOutlined,
  SwapOutlined,
} from "@ant-design/icons";
import type { TraderStatsData } from "./types";
import { formatMoney } from "./utils";

interface OverviewSectionProps {
  stats: TraderStatsData;
}

export default function OverviewSection({ stats }: OverviewSectionProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
      <div className="col-span-2 sm:col-span-3 lg:col-span-6 grid grid-cols-2 sm:grid-cols-3 gap-3">
        <div className="p-3 bg-white rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between gap-2">
          <div className="min-w-0">
            <span className="text-[10px] font-bold t uppercase tracking-wider block">
              Tỉ lệ thắng
            </span>
            <span className="text-base sm:text-lg font-black t mt-0.5 block">
              {stats.winRate}%
            </span>
          </div>
          <div className="w-8 h-8 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-500 text-xs shrink-0">
            <AimOutlined />
          </div>
        </div>

        <div className="p-3 bg-white rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between gap-2">
          <div className="min-w-0">
            <span className="text-[10px] font-bold text-amber-600 uppercase tracking-wider block">
              Kỳ vọng/lệnh
            </span>
            <span
              className={`text-base sm:text-lg font-black mt-0.5 block truncate ${stats.expectancy >= 0 ? "text-emerald-600" : "text-rose-600"
                }`}
            >
              {formatMoney(stats.expectancy)}
            </span>
          </div>
          <div className="w-8 h-8 rounded-xl bg-amber-50 flex items-center justify-center text-amber-500 text-xs shrink-0">
            <ThunderboltOutlined />
          </div>
        </div>

        <div className="p-3 bg-white rounded-2xl border border-gray-100 shadow-sm 
        flex items-center justify-between gap-2">
          <div className="min-w-0">
            <span className="text-[10px] font-bold  uppercase tracking-wider block">
              Sụt vốn tối đa
            </span>
            <span className="text-base sm:text-lg font-black  mt-0.5 block truncate">
              {stats.maxDrawdown > 0 ? `-${formatMoney(stats.maxDrawdown, false)}` : "$0"}
            </span>
          </div>
          <div className="w-8 h-8 rounded-xl bg-rose-50 flex items-center justify-center text-rose-500 text-xs shrink-0">
            <FallOutlined />
          </div>
        </div>

        <div className="p-3 bg-white rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between gap-2">
          <div className="min-w-0">
            <span className="text-[10px] font-bold  uppercase tracking-wider block">
              Lãi/Lỗ Trung Bình
            </span>
            <div className="text-xs sm:text-sm font-black mt-0.5 flex items-center gap-1 flex-wrap">
              <span className="text-emerald-600">+{formatMoney(stats.avgWin, false)}</span>
              <span className="text-gray-300 font-normal">/</span>
              <span className="text-rose-600">-{formatMoney(stats.avgLoss, false)}</span>
            </div>
          </div>
          <div className="w-8 h-8 rounded-xl bg-cyan-50 flex items-center justify-center  text-xs shrink-0">
            <SwapOutlined />
          </div>
        </div>

        <div className="p-3 bg-white rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between gap-2">
          <div className="min-w-0">
            <span className="text-[10px] font-bold  uppercase tracking-wider block">
              Chuỗi thắng dài nhất
            </span>
            <span className="text-base sm:text-lg font-black  mt-0.5 block">
              {stats.maxWinStreak} lệnh
            </span>
          </div>
          <div className="w-8 h-8 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-500 text-xs shrink-0">
            <TrophyOutlined />
          </div>
        </div>

        <div className="p-3 bg-white rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between gap-2">
          <div className="min-w-0">
            <span className="text-[10px] font-bold  uppercase tracking-wider block">
              Chuỗi thua dài nhất
            </span>
            <span className="text-base sm:text-lg font-black mt-0.5 block">
              {stats.maxLossStreak} lệnh
            </span>
          </div>
          <div className="w-8 h-8 rounded-xl bg-rose-50 flex items-center justify-center  text-xs shrink-0">
            <WarningOutlined />
          </div>
        </div>


      </div>
    </div>
  );
}
