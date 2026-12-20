"use client";

import React from "react";
import { Spin } from "antd";
import { LoadingOutlined } from "@ant-design/icons";

interface PageLoadingProps {
  tip?: string;
  className?: string;
}

export function PageLoading({
  tip = "Đang tải dữ liệu...",
  className = "py-20",
}: PageLoadingProps) {
  return (
    <div className={`flex flex-col items-center justify-center gap-3 ${className}`}>
      <Spin
        indicator={
          <LoadingOutlined style={{ fontSize: 28, color: "#06b6d4" }} spin />
        }
      />
      {tip && (
        <span className="text-xs text-gray-400 font-medium">{tip}</span>
      )}
    </div>
  );
}

export function getTableLoadingConfig(spinning: boolean, tip?: string) {
  return {
    spinning,
    indicator: (
      <LoadingOutlined style={{ fontSize: 24, color: "#06b6d4" }} spin />
    ),
    ...(tip ? { tip } : {}),
  };
}
