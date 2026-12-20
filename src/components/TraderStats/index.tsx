"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Spin } from "antd";
import { BarChartOutlined } from "@ant-design/icons";
import { PageLoading } from "../common/PageLoading";
import type { JournalEntry } from "../TradingJournal/types";
import { computeTraderStats } from "./utils";
import OverviewSection from "./OverviewSection";
import MethodStatsSection from "./MethodStatsSection";
import DirectionSessionSection from "./DirectionSessionSection";
import MonthlyCalendarSection from "./MonthlyCalendarSection";
import HourlyWeekdaySection from "./HourlyWeekdaySection";

export default function TraderStats() {
  const [journals, setJournals] = useState<JournalEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/journals")
      .then((res) => res.json())
      .then((data) => {
        if (active && Array.isArray(data)) {
          setJournals(data);
        }
      })
      .catch((err) => {
        console.error("Failed to fetch journals for stats:", err);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const stats = useMemo(() => computeTraderStats(journals), [journals]);

  if (loading) {
    return <PageLoading tip="Đang tải thống kê..." />;
  }

  return (
    <div className="space-y-3 sm:space-y-4">
      <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-gray-100 shadow-sm">
        {/* Hàng 1: Tiêu đề trang */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-500 to-blue-500 flex items-center justify-center shadow-md shadow-cyan-100 text-white text-base shrink-0">
              <BarChartOutlined />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-bold text-gray-800 tracking-tight m-0">
                Thống Kê Trader
              </h1>
              <p className="text-[11px] sm:text-xs text-gray-400 font-medium m-0 mt-0.5">
                Tổng hợp hiệu suất giao dịch (múi giờ Asia/Ho_Chi_Minh)
              </p>
            </div>
          </div>
        </div>

        {/* 4. Lãi/lỗ theo tháng + Lịch tháng */}
        <div className="mt-4">
          <MonthlyCalendarSection months={stats.monthlyStats} />
        </div>



      </div>

      <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-gray-100 shadow-sm">
        {/* 2 & 3. Theo phương pháp (trái) + Theo hướng và phiên (phải) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 items-stretch">
          <MethodStatsSection methods={stats.methodStats} />
          <DirectionSessionSection
            directions={stats.directionStats}
            sessions={stats.sessionStats}
          />
        </div>
      </div>
      {/* Thống kê theo giờ (trái) + Theo thứ & phiên (phải) */}
      <HourlyWeekdaySection
        hourlyStats={stats.hourlyStats}
        weekdayStats={stats.weekdayStats}
        symbolStats={stats.symbolStats}
      />

      {/* Hàng 2: Thống kê */}
      <div className="mt-3 pt-4 border-t border-gray-100">
        <OverviewSection stats={stats} />
      </div>

    </div>
  );
}
