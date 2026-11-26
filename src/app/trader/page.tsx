
"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
    Table,
    Button,
    Tag,
    Modal,
    Form,
    Input,
    Select,
    DatePicker,
    Popconfirm,
    App,
    Card,
    Space,
    Tooltip,
    Badge,
} from "antd";
import type { TableProps } from "antd";
import {
    PlusOutlined,
    DeleteOutlined,
    EditOutlined,
    CheckCircleFilled,
    FireOutlined,
    ClockCircleOutlined,
    CalendarOutlined,
    SearchOutlined,
    ExclamationCircleOutlined,
    CheckOutlined,
    SyncOutlined,
    ApartmentOutlined,
    LinuxOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import VividFireIcon from "@/components/UrgentTasks/VividFireIcon";

export default function UrgentTasks() {
    const { message } = App.useApp();

    // Open modal create
    const handleCreateClick = () => {

    };
    return (
        <div className="space-y-6 bg-red">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-rose-500 to-amber-500 flex items-center justify-center shadow-md shadow-rose-200 text-white text-lg shrink-0">
                        <LinuxOutlined />
                    </div>
                    <div>
                        <h2 className="text-xl font-bold text-gray-800 tracking-tight m-0">Cố Vấn AI</h2>
                        <p className="text-xs sm:text-sm text-gray-500 m-0 mt-0.5">
                            Quản lý các chiến lược, liên kết chỉ báo kỹ thuật và thiết lập quy trình từng bước
                        </p>
                    </div>
                </div>
                <Button
                    type="primary"
                    icon={<PlusOutlined />}
                    // onClick={handleAddClick}
                    className="h-11 px-5 rounded-xl bg-gradient-to-r from-cyan-400 to-cyan-500 hover:from-cyan-500 hover:to-cyan-600 border-none text-gray-900 font-bold shadow-md shadow-cyan-100/50 transition-all duration-200 self-start sm:self-auto"
                >
                    Chưa nghĩ ra
                </Button>
            </div>


        </div>
    );
}
