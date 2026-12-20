"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  Table,
  Button,
  Tag,
  Modal,
  Form,
  Input,
  InputNumber,
  Select,
  Popconfirm,
  App,
  Space,
  Tooltip,
} from "antd";
import type { TableProps } from "antd";
import {
  UserAddOutlined,
  DeleteOutlined,
  EditOutlined,
  UserOutlined,
  KeyOutlined,
  CheckCircleOutlined,
  CalendarOutlined,
  PercentageOutlined,
  DollarCircleOutlined,
  AndroidFilled,
  UndoOutlined,
  HolderOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import { AccountItem, AccountFormValues, ToolStat } from "./types";
import AnimatedProfitCell, { formatMoney } from "./AnimatedProfitCell";
import { getTableLoadingConfig } from "../common/PageLoading";
import { createTablePagination } from "../common/tablePagination";

const PHAN_TRAM_OPTIONS = [
  { label: "0%", value: 0 },
  { label: "10%", value: 10 },
  { label: "20%", value: 20 },
  { label: "30%", value: 30 },
  { label: "40%", value: 40 },
  { label: "50% (Mặc định)", value: 50 },
  { label: "60%", value: 60 },
  { label: "70%", value: 70 },
  { label: "80%", value: 80 },
  { label: "90%", value: 90 },
  { label: "100%", value: 100 },
];

// Hàm sắp xếp mảng theo số đằng trước (VD: 01, 05-tool abc, 06-tool qư, 08-qưqweqew...)
const sortByLeadingNumber = <T,>(items: T[], getLabel: (item: T) => string): T[] => {
  return [...items].sort((a, b) => {
    const strA = String(getLabel(a) || "").trim();
    const strB = String(getLabel(b) || "").trim();

    const matchA = strA.match(/^(\d+)/);
    const matchB = strB.match(/^(\d+)/);

    const numA = matchA ? parseInt(matchA[1], 10) : Infinity;
    const numB = matchB ? parseInt(matchB[1], 10) : Infinity;

    if (numA !== numB) {
      return numA - numB;
    }

    return strA.localeCompare(strB, undefined, { numeric: true, sensitivity: "base" });
  });
};

export default function AccountManagement() {
  const { message } = App.useApp();
  const [accounts, setAccounts] = useState<AccountItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Modal thêm / sửa account
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingAccount, setEditingAccount] = useState<AccountItem | null>(null);
  const [form] = Form.useForm<AccountFormValues>();

  // Modal sửa thông tin Tool
  const [isToolModalOpen, setIsToolModalOpen] = useState<boolean>(false);
  const [editingToolTarget, setEditingToolTarget] = useState<{
    account: AccountItem;
    tool: ToolStat;
  } | null>(null);
  const [toolForm] = Form.useForm<ToolStat>();

  // State kéo thả sắp xếp tool con (Pointer Events - tránh ghost image vỡ của HTML5 drag trên <tr>)
  const [dragToolState, setDragToolState] = useState<{
    account: AccountItem;
    fromIndex: number;
    overIndex: number;
    toolName: string;
  } | null>(null);
  const [dragCursor, setDragCursor] = useState<{ x: number; y: number } | null>(null);
  const dragToolStateRef = useRef(dragToolState);
  dragToolStateRef.current = dragToolState;
  const isDraggingTool = Boolean(dragToolState);

  // Danh sách tài khoản đã sắp xếp theo số đằng trước
  const sortedAccounts = useMemo(() => {
    return sortByLeadingNumber(accounts, (acc: AccountItem) => acc.taiKhoan);
  }, [accounts]);

  // Fetch accounts
  const fetchAccounts = async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    try {
      const res = await fetch("/api/accounts");
      if (!res.ok) throw new Error("Không thể tải danh sách tài khoản");
      const data = await res.json();
      setAccounts(data);
    } catch (error: any) {
      if (!isSilent) {
        message.error("Lỗi: " + error.message);
      } else {
        console.error("Lỗi tự động tải danh sách tài khoản:", error);
      }
    } finally {
      if (!isSilent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchAccounts();

    // Tự động tải lại mỗi 5 giây khi đang đứng ở trang này (bỏ qua nếu đang kéo thả)
    const interval = setInterval(() => {
      if (!dragToolStateRef.current) {
        fetchAccounts(true);
      }
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  // Lắng nghe pointermove / pointerup toàn cục khi đang kéo thả tool
  useEffect(() => {
    if (!isDraggingTool) return;

    const prevUserSelect = document.body.style.userSelect;
    const prevCursor = document.body.style.cursor;
    document.body.style.userSelect = "none";
    document.body.style.cursor = "grabbing";

    const handlePointerMove = (e: PointerEvent) => {
      setDragCursor({ x: e.clientX, y: e.clientY });
      const current = dragToolStateRef.current;
      if (!current) return;

      const rowEl = document
        .elementFromPoint(e.clientX, e.clientY)
        ?.closest("[data-tool-row]") as HTMLElement | null;
      if (!rowEl) return;

      const attr = rowEl.getAttribute("data-tool-row");
      if (!attr) return;
      const splitIdx = attr.lastIndexOf(":");
      if (splitIdx === -1) return;
      const rowAccountId = attr.slice(0, splitIdx);
      const rowIdx = Number(attr.slice(splitIdx + 1));

      if (
        rowAccountId === current.account.id &&
        Number.isInteger(rowIdx) &&
        rowIdx >= 0 &&
        rowIdx !== current.overIndex
      ) {
        setDragToolState((prev) => (prev ? { ...prev, overIndex: rowIdx } : null));
      }
    };

    const handlePointerUp = () => {
      const current = dragToolStateRef.current;
      if (current && current.overIndex !== current.fromIndex) {
        handleReorderTools(current.account, current.fromIndex, current.overIndex);
      }
      setDragToolState(null);
      setDragCursor(null);
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerUp);

    return () => {
      document.body.style.userSelect = prevUserSelect;
      document.body.style.cursor = prevCursor;
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
    };
  }, [isDraggingTool]);

  // Tính toán metrics cho từng account
  const getAccountMetrics = (record: AccountItem) => {
    const tools = record.tools || [];
    let totalProfit = 0;
    let totalHoaHongHienTai = 0;
    let totalHoaHongDaThu = 0;

    tools.forEach((t) => {
      totalProfit += Number(t.profit) || 0;
      totalHoaHongHienTai += Number(t.hoaHongHienTai) || 0;
      totalHoaHongDaThu += Number(t.tongHoaHongDaThu) || 0;
    });

    return {
      totalProfit: Math.round(totalProfit * 100) / 100,
      totalHoaHongHienTai: Math.round(totalHoaHongHienTai * 100) / 100,
      totalHoaHongDaThu: Math.round(totalHoaHongDaThu * 100) / 100,
    };
  };


  // Đồng bộ dữ liệu Form khi Modal mở
  useEffect(() => {
    if (isModalOpen) {
      if (editingAccount) {
        form.setFieldsValue({
          taiKhoan: editingAccount.taiKhoan,
          pass: editingAccount.pass,
          phanTramChiuThue: editingAccount.phanTramChiuThue ?? 50,
        });
      } else {
        form.resetFields();
        form.setFieldsValue({
          phanTramChiuThue: 50,
        });
      }
    }
  }, [isModalOpen, editingAccount, form]);

  // Mở modal Thêm
  const handleOpenAdd = () => {
    setEditingAccount(null);
    setIsModalOpen(true);
  };

  // Mở modal Sửa
  const handleOpenEdit = (record: AccountItem) => {
    setEditingAccount(record);
    setIsModalOpen(true);
  };

  // Submit Form Thêm / Sửa
  const handleSubmitForm = async () => {
    try {
      const values = await form.validateFields();
      const payload = {
        ...values,
        name: editingAccount ? (editingAccount.name || values.taiKhoan.trim()) : values.taiKhoan.trim(),
      };

      if (editingAccount) {
        // Cập nhật
        const res = await fetch(`/api/accounts?id=${editingAccount.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) {
          const err = await res.json();
          throw new Error(err.error || "Không thể cập nhật");
        }
        message.success("Cập nhật thông tin tài khoản thành công!");
      } else {
        // Tạo mới
        const res = await fetch("/api/accounts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) {
          const err = await res.json();
          throw new Error(err.error || "Không thể tạo tài khoản");
        }
        message.success("Thêm tài khoản mới thành công!");
      }

      setIsModalOpen(false);
      fetchAccounts();
    } catch (error: any) {
      message.error(error.message);
    }
  };

  // Thu hoa hồng (bấm nút "ĐÃ NHẬN")
  const handleSettleCommission = async (id: string, taiKhoan: string, amount: number) => {
    try {
      const res = await fetch("/api/accounts/settle-commission", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Không thể thu hoa hồng");
      }
      message.success(
        `Đã thu ${amount > 0 ? `+${amount}` : amount}K hoa hồng của tài khoản ${taiKhoan}!`
      );
      fetchAccounts();
    } catch (error: any) {
      message.error(error.message);
    }
  };

  // Xoá account
  const handleDeleteAccount = async (id: string) => {
    try {
      const res = await fetch(`/api/accounts?id=${id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Không thể xóa");
      }
      message.success("Đã xóa tài khoản!");
      fetchAccounts();
    } catch (error: any) {
      message.error(error.message);
    }
  };

  // Xoá tool khỏi mảng tools của account
  const handleDeleteTool = async (account: AccountItem, toolName: string) => {
    try {
      const updatedTools = account.tools.filter((t) => t.toolName !== toolName);
      const res = await fetch(`/api/accounts?id=${account.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tools: updatedTools }),
      });
      if (!res.ok) throw new Error("Không thể xoá tool");
      message.success(`Đã xoá tool ${toolName}`);
      fetchAccounts();
    } catch (error: any) {
      message.error(error.message);
    }
  };

  // Đổi vị trí tool trong mảng tools và lưu lên DB
  const handleReorderTools = async (
    account: AccountItem,
    fromIndex: number,
    toIndex: number
  ) => {
    if (fromIndex === toIndex) return;
    const prevTools = account.tools || [];
    const updatedTools = [...prevTools];
    const [moved] = updatedTools.splice(fromIndex, 1);
    if (!moved) return;
    updatedTools.splice(toIndex, 0, moved);

    // Cập nhật UI ngay lập tức (optimistic update)
    setAccounts((prev) =>
      prev.map((acc) =>
        acc.id === account.id ? { ...acc, tools: updatedTools } : acc
      )
    );

    try {
      const res = await fetch(`/api/accounts?id=${account.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tools: updatedTools }),
      });
      if (!res.ok) throw new Error("Không thể cập nhật vị trí tool");
      message.success("Đã cập nhật vị trí tool");
    } catch (error: any) {
      message.error(error.message || "Lỗi cập nhật vị trí");
      fetchAccounts(true);
    }
  };

  // Reset chuỗi thắng/thua cao nhất về 0 trong DB với 1 request duy nhất ($[])
  const handleResetStreaks = async (accountId: string, toolName?: string) => {
    try {
      const res = await fetch("/api/accounts/reset-streaks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accountId, ...(toolName ? { toolName } : {}) }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Không thể reset chuỗi");
      }
      message.success(toolName ? `Đã reset chuỗi cho ${toolName}` : "Đã reset chuỗi dài về 0");
      setAccounts((prev) =>
        prev.map((acc) => {
          if (acc.id === accountId) {
            return {
              ...acc,
              tools: acc.tools.map((t) => {
                if (!toolName || t.toolName === toolName) {
                  return {
                    ...t,
                    chuoiThangLienTiepCaoNhat: 0,
                    chuoiThuaLienTiepCaoNhat: 0,
                  };
                }
                return t;
              }),
            };
          }
          return acc;
        })
      );
    } catch (error: any) {
      message.error(error.message);
    }
  };

  // Mở modal Sửa Tool
  const handleOpenEditTool = (account: AccountItem, tool: ToolStat) => {
    setEditingToolTarget({ account, tool });
    toolForm.setFieldsValue({
      toolName: tool.toolName || "",
      profit: tool.profit ?? 0,
      win: tool.win ?? 0,
      Thua: tool.Thua ?? 0,
      tut: tool.tut ?? 0,
      tiSo: tool.tiSo ?? 0,
      khungB: tool.khungB ?? -4,
      khungA: tool.khungA ?? 4,
      botN: tool.botN ?? 1,
      cycleProfit: tool.cycleProfit ?? 0,
      KhoiluongVaoLenh: tool.KhoiluongVaoLenh ?? 0,
      PhiGiaodich: tool.PhiGiaodich ?? 0,
      currentWinStreak: tool.currentWinStreak ?? 0,
      chuoiThangLienTiepCaoNhat: tool.chuoiThangLienTiepCaoNhat ?? 0,
      currentLossStreak: tool.currentLossStreak ?? 0,
      chuoiThuaLienTiepCaoNhat: tool.chuoiThuaLienTiepCaoNhat ?? 0,
      hoaHongHienTai: tool.hoaHongHienTai ?? 0,
      tongHoaHongDaThu: tool.tongHoaHongDaThu ?? 0,
    });
    setIsToolModalOpen(true);
  };

  // Submit Form Sửa Tool
  const handleSubmitToolForm = async () => {
    if (!editingToolTarget) return;
    try {
      const values = await toolForm.validateFields();
      const { account, tool: originalTool } = editingToolTarget;

      const updatedTools = account.tools.map((t) =>
        t.toolName === originalTool.toolName
          ? {
            ...t,
            ...values,
            toolName: String(values.toolName || "").trim(),
            profit: Number(values.profit) || 0,
            win: Number(values.win) || 0,
            Thua: Number(values.Thua) || 0,
            tut: Number(values.tut) || 0,
            tiSo: values.tiSo !== undefined && values.tiSo !== null ? Number(values.tiSo) : t.tiSo,
            khungB: values.khungB !== undefined && values.khungB !== null ? Number(values.khungB) : t.khungB,
            khungA: values.khungA !== undefined && values.khungA !== null ? Number(values.khungA) : t.khungA,
            botN: values.botN !== undefined && values.botN !== null ? Number(values.botN) : t.botN,
            cycleProfit: values.cycleProfit !== undefined && values.cycleProfit !== null ? Number(values.cycleProfit) : t.cycleProfit,
            KhoiluongVaoLenh: Number(values.KhoiluongVaoLenh) || 0,
            PhiGiaodich: Number(values.PhiGiaodich) || 0,
            currentWinStreak: Number(values.currentWinStreak) || 0,
            chuoiThangLienTiepCaoNhat: Number(values.chuoiThangLienTiepCaoNhat) || 0,
            currentLossStreak: Number(values.currentLossStreak) || 0,
            chuoiThuaLienTiepCaoNhat: Number(values.chuoiThuaLienTiepCaoNhat) || 0,
            hoaHongHienTai: Number(values.hoaHongHienTai) || 0,
            tongHoaHongDaThu: Number(values.tongHoaHongDaThu) || 0,
          }
          : t
      );

      const res = await fetch(`/api/accounts?id=${account.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tools: updatedTools }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Không thể cập nhật thông tin tool");
      }

      message.success(`Cập nhật thông tin tool "${values.toolName}" thành công!`);
      setIsToolModalOpen(false);
      fetchAccounts();
    } catch (error: any) {
      message.error(error.message);
    }
  };

  // ================= BẢNG CHÍNH (MAIN TABLE) =================
  const columns: TableProps<AccountItem>["columns"] = [
    // Cột 1: Tài khoản
    {
      title: "Tài khoản",
      dataIndex: "taiKhoan",
      key: "taiKhoan",
      width: 111,
      render: (taiKhoan: string, record: AccountItem) => (
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-sm shadow-sm">
            <UserOutlined />
          </div>
          <div className="flex flex-col">
            <span className="font-mono font-bold text-blue-700 bg-blue-50/80 px- py-0.5 rounded border border-blue-200/60 inline-block text-xs">
              {taiKhoan}
            </span>
          </div>
        </div>
      ),
    },

    // Cột 3: Tổng profit
    {
      title: "Tổng Lãi",
      key: "tongProfit",
      width: 150,
      render: (_, record: AccountItem) => {
        const { totalProfit } = getAccountMetrics(record);
        return (
          <AnimatedProfitCell
            value={totalProfit}
            showPlus
            size="md"
          />
        );
      },
    },
    // Cột 2: Ngày tham gia
    {
      title: "Ngày tham gia",
      dataIndex: "ngayThamGia",
      key: "ngayThamGia",
      width: 140,
      render: (dateStr: string) => {
        const d = dayjs(dateStr);
        return (
          <div className="flex items-center gap-1.5 text-gray-600 text-xs">
            <CalendarOutlined className="text-gray-400" />
            <span>{d.isValid() ? d.format("DD/MM/YYYY") : "—"}</span>
          </div>
        );
      },
    },
    // Cột 4: Hoa hồng Đã thu
    // {
    //   title: "Đã thu",
    //   key: "tongHoaHongDaThu",
    //   width: 170,
    //   render: (_, record: AccountItem) => {
    //     const { totalHoaHongDaThu } = getAccountMetrics(record);
    //     return (
    //       <span className="font-bold text-green-700 px-2.5 py-1 rounded text-sm inline-block">
    //         +{formatMoney(totalHoaHongDaThu).fullStr}
    //       </span>
    //     );
    //   },
    // },
    // Cột 5: Hoa Hồng hiện tại + Nút [ĐÃ NHẬN]
    {
      title: "Hoa Hồng",
      key: "hoaHongHienTai",
      width: 250,
      render: (_, record: AccountItem) => {
        const { totalHoaHongHienTai } = getAccountMetrics(record);
        const isPos = totalHoaHongHienTai >= 0;
        const hasCommission = totalHoaHongHienTai !== 0;
        const formatted = formatMoney(totalHoaHongHienTai);

        return (
          <div className="flex items-center gap-2">
            <span
              className={`font-black text-sm px-2.5 py-1  inline-block ${isPos
                ? "text-emerald-700 border-emerald-200"
                : "text-rose-700  border-rose-200"
                }`}
            >
              {isPos ? `+${formatted.fullStr}` : `-${formatted.fullStr}`}
            </span>

            <Popconfirm
              title="Xác nhận thu hoa hồng?"
              description={`Xác nhận đã nhận ${isPos ? `+${formatted.fullStr}` : `-${formatted.fullStr}`} hoa hồng từ tài khoản ${record.taiKhoan}?`}
              onConfirm={() => handleSettleCommission(record.id, record.taiKhoan, totalHoaHongHienTai)}
              okText="Nhận"
              cancelText="Hủy"
              disabled={!hasCommission}
            >
              <Button
                type="primary"
                size="small"
                disabled={!hasCommission}
                icon={<CheckCircleOutlined />}
                className={hasCommission ? "bg-emerald-600 hover:bg-emerald-500 font-bold" : ""}
              >
                NHẬN
              </Button>
            </Popconfirm>
          </div>
        );
      },
    },
    // Cột 6: Thao tác
    {
      title: "Thao tác",
      key: "action",
      width: 100,
      align: "center",
      render: (_, record: AccountItem) => (
        <Space size="small">
          <Tooltip title="Xem chi tiết & Sửa">
            <Button
              type="text"
              size="small"
              icon={<EditOutlined className="text-blue-600 hover:text-blue-700 text-base" />}
              onClick={() => handleOpenEdit(record)}
            />
          </Tooltip>
          <Tooltip title="Xoá account">
            <Popconfirm
              title="Xoá tài khoản này?"
              description={`Bạn có chắc muốn xoá tài khoản ${record.taiKhoan}?`}
              onConfirm={() => handleDeleteAccount(record.id)}
              okText="Xoá"
              cancelText="Huỷ"
              okButtonProps={{ danger: true }}
            >
              <Button
                type="text"
                size="small"
                danger
                icon={<DeleteOutlined className="text-base" />}
              />
            </Popconfirm>
          </Tooltip>
        </Space>
      ),
    },
  ];

  // ================= BẢNG MỞ RỘNG (EXPANDED ROW - CHI TIẾT TỪNG TOOL) =================
  const expandedRowRender = (record: AccountItem) => {
    const list = record.tools || [];

    const subColumns: TableProps<ToolStat>["columns"] = [
      {
        title: "",
        key: "drag",
        width: 34,
        align: "center",
        render: (_: any, t: ToolStat, index: number) => {
          const isActiveHandle =
            dragToolState?.account.id === record.id &&
            dragToolState?.fromIndex === index;
          return (
            <span
              onPointerDown={(e) => {
                if (e.button !== 0) return;
                e.preventDefault();
                setDragCursor({ x: e.clientX, y: e.clientY });
                setDragToolState({
                  account: record,
                  fromIndex: index,
                  overIndex: index,
                  toolName: t.toolName,
                });
              }}
              className={`inline-flex items-center justify-center touch-none cursor-grab active:cursor-grabbing w-6 h-6 rounded-md transition-colors ${isActiveHandle
                ? "bg-green-100 text-green-600"
                : "text-slate-300 hover:text-green-600 hover:bg-green-50"
                }`}
              title="Kéo để đổi vị trí"
            >
              <HolderOutlined className="text-xs" />
            </span>
          );
        },
      },
      {
        title: "Bot",
        dataIndex: "toolName",
        key: "toolName",
        width: 200,
        render: (toolName: string) => (
          <span className="font-mono text-sm px-2 py-0.5">
            {toolName.length > 14 ? toolName.slice(0, 14) + "" : toolName}
          </span>
        ),
      },
      {
        title: "Lãi",
        dataIndex: "profit",
        key: "profit",
        align: "center",
        render: (profit: number) => (
          <AnimatedProfitCell
            value={Number(profit) || 0}
            showPlus
            size="xs"
          />
        ),
      },
      {
        title: "Win/Thua",
        key: "win_loss",
        align: "center",
        render: (_: any, t: ToolStat) => (
          <div className="flex items-center justify-center gap-1 text-xs text-center">
            <span className="">{t.win ?? 0}</span>
            <span className="text-gray-400 font-semibold">/</span>
            <span className="">{t.Thua ?? 0}</span>
          </div>
        ),
      },

      {
        title: "%",
        key: "winrate",
        render: (_: any, t: ToolStat) => {
          const total = (t.win || 0) + (t.Thua || 0);
          const rate = total > 0 ? (((t.win || 0) / total) * 100).toFixed(1) : "0.0";
          return (
            <span className="text-gray-500 text-xs">
              {rate}%
            </span>
          );
        },
      },

      {
        title: "Khối lượng",
        dataIndex: "KhoiluongVaoLenh",
        key: "KhoiluongVaoLenh",
        render: (val: number) => {
          const num = Number(val) || 0;
          if (num === 0) return null

          return (
            <span className="text-xs px-2 py-0.5">
              {formatMoney(num).fullStr}
            </span>
          );
        },
      },
      {
        title: "Phí GD",
        dataIndex: "PhiGiaodich",
        key: "PhiGiaodich",
        render: (val: number) => {
          const num = Number(val) || 0;
          if (num === 0) return null

          return (
            <span className=" text-xs px-2 py-0.5">
              {formatMoney(num).fullStr}
            </span>
          );
        },
      },

      {
        title: (
          <div className="flex items-center gap-1">
            <span>Chuỗi dài</span>
            <Button
              type="text"
              size="small"
              onClick={() => handleResetStreaks(record.id)}
              className="p-0 h-4 w-4 min-w-0 flex items-center justify-center text-gray-400 hover:text-red-500 rounded"
              icon={<UndoOutlined style={{ fontSize: 11 }} />}
            />
          </div>
        ),
        key: "max_streaks",
        width: 115,
        align: 'center',
        render: (_: any, t: ToolStat) => {
          const maxWin = t.chuoiThangLienTiepCaoNhat ?? 0;
          const currentWin = t.currentWinStreak ?? 0;
          const maxLoss = t.chuoiThuaLienTiepCaoNhat ?? 0;
          const currentLoss = t.currentLossStreak ?? 0;
          return (
            <div className="flex items-center gap-1 text-xs justify-center">
              <Tooltip title={`Chuỗi thắng hiện tại: ${currentWin} ván`}>
                {maxWin}
              </Tooltip>
              <span className="text-gray-400 ">/</span>
              <Tooltip title={`Chuỗi thua hiện tại: ${currentLoss} ván`}>
                {maxLoss}
              </Tooltip>
              {/* {(maxWin > 0 || maxLoss > 0) && (
                <Popconfirm
                  title="Reset chuỗi tool này về 0?"
                  onConfirm={() => handleResetStreaks(record.id, t.toolName)}
                  okText="Reset"
                  cancelText="Huỷ"
                  okButtonProps={{ danger: true, size: "small" }}
                  cancelButtonProps={{ size: "small" }}
                >
                  <Tooltip title="Reset tool này">
                    <Button
                      type="text"
                      size="small"
                      className="p-0 h-3.5 w-3.5 min-w-0 flex items-center justify-center text-gray-300 hover:text-red-500 ml-0.5"
                      icon={<UndoOutlined style={{ fontSize: 9 }} />}
                    />
                  </Tooltip>
                </Popconfirm>
              )} */}
            </div>
          );
        },
      },

      {
        title: "Tụt",
        dataIndex: "tut",
        key: "tut",
        align: 'center',
        width: 100,
        render: (val: number) => {
          const num = Number(val) || 0;
          if (num === 0) return null
          return (
            <span color={num > 0 ? "volcano" : "default"} className="px-2 py-0.5 text-xs m-0">
              {num > 0 ? `-${formatMoney(num).fullStr}` : "0 K"}
            </span>
          );
        },
      },
      // Cột Lãi Chu Kỳ (Cycle Profit): hiển thị lãi/lỗ ròng của chu kỳ hiện tại
      {
        title: "Lãi Chu Kỳ",
        key: "cycleProfit",
        render: (_: any, t: ToolStat) => {
          if (t.cycleProfit === undefined || t.cycleProfit === null || t.cycleProfit === 0) {
            return <span className="text-gray-400 text-xs"></span>;
          }
          const cp = Number(t.cycleProfit) || 0;

          const isPos = cp > 0;
          const isNeg = cp < 0;
          const color = isPos ? "cyan" : isNeg ? "volcano" : "default";
          const text = `${isPos ? "+" : ""}${cp} K`;

          return (
            <Tooltip title={`Lãi chu kỳ hiện tại: ${text} | Target: +10K | Gỡ: -100K`}>
              <span className="font-mono font-bold text-xs">
                <Tag color={color} className="font-bold px-1.5 py-0.5 text-xs m-0">
                  {text}
                </Tag>
              </span>
            </Tooltip>
          );
        },
      },
      // Cột Tỉ số / Khung: hiển thị trạng thái nội tại bot — snapshot từ API
      // Bot TíSố (1/3/4/5): "tiSo / [khungB, khungA]"  VD: 1 / [-4, 4]
      // Bot 2K: "n / [n]"  VD: 3 / [3]



      {
        title: "Tỉ số / Khung",
        key: "tiSo_khung",
        align: "center",
        render: (_: any, t: ToolStat) => {
          const isSW = t.toolName?.includes("SW");

          // Nhóm bot sử dụng botN
          if ((t.botN !== undefined && t.tiSo === undefined) || isSW) {
            const n = Number(t.botN) || 1;

            return (
              <span
                className={`inline-flex items-center rounded-md border px-1 py-1 ${isSW
                  ? "border-purple-200 bg-purple-50 text-purple-800"
                  : "border-orange-200 bg-orange-50 text-orange-800"
                  }`}
              >
                <span className="text-[10px] font-bold">
                  {isSW ? "SW" : "Bot"} {n}
                </span>
              </span>
            );
          }

          // Bot Tỉ Số
          const tiSo = t.tiSo ?? "—";
          const kB = t.khungB;
          const kA = t.khungA;

          if (kB === undefined || kA === undefined) {
            return <span className="text-xs text-gray-400">—</span>;
          }

          const value = Number(tiSo);
          const lower = Number(kB);
          const upper = Number(kA);

          const valueStyle =
            value <= lower
              ? "border border-rose-200 bg-gradient-to-br from-rose-400 to-red-500 text-white"
              : value >= upper
                ? "border border-emerald-200 bg-gradient-to-br from-emerald-400 to-green-400 text-white"
                : "border border-gray-200 bg-gray-100 text-gray-500";

          return (
            <span className="inline-flex items-center overflow-hidden rounded-xs border border-gray-300 bg-gray-50/60">
              <span className="min-w-5 px-1.5 text-center font-mono text-[11px] font-semibold text-gray-500">
                {kB}
              </span>

              <span
                className={`min-w-6 rounded-xs px-1.5 py-0.5 text-center font-mono text-[11px] font-extrabold shadow-sm ${valueStyle}`}
              >
                {tiSo}
              </span>

              <span className="min-w-5 px-1.5 text-center font-mono text-[11px] font-semibold text-gray-500">
                {kA}
              </span>
            </span>
          );
        },
      },
      // Cột MỚI 1: Hoa Hồng hiện tại của Tool
      // {
      //   title: "Hoa Hồng",
      //   dataIndex: "hoaHongHienTai",
      //   key: "hoaHongHienTai",
      //   render: (val: number) => {
      //     const num = Number(val) || 0;
      //     const isPos = num >= 0;
      //     const formatted = formatMoney(num);
      //     return (
      //       <span className={`px-2 py-0.5 text-xs font-semibold ${isPos ? "text-green-600" : "text-red-600"}`}>
      //         {isPos ? `+${num}` : num} K
      //       </span>
      //     );
      //   },
      // },
      // // Cột MỚI 2: Tổng hoa hồng đã thu của Tool
      // {
      //   title: "Đã thu",
      //   dataIndex: "tongHoaHongDaThu",
      //   key: "tongHoaHongDaThu",
      //   render: (val: number) => {
      //     const num = Number(val) || 0;
      //     return (
      //       <span className="px-2 py-0.5 text-xs text-yellow-600 font-semibold">
      //         +{formatMoney(num).fullStr}
      //       </span>
      //     );
      //   },
      // },
      {
        title: "Thao tác",
        key: "action",
        width: 100,
        align: "center",
        render: (_: any, t: ToolStat) => (
          <Space size="small">
            <Tooltip title="Chỉnh sửa thông tin Tool">
              <Button
                type="text"
                size="small"
                icon={<EditOutlined className="text-blue-600 hover:text-blue-700 text-base" />}
                onClick={() => handleOpenEditTool(record, t)}
              />
            </Tooltip>
            <Tooltip title="Xoá tool này">
              <Popconfirm
                title="Xoá tool này?"
                description={`Bạn có chắc muốn xoá tool ${t.toolName}?`}
                onConfirm={() => handleDeleteTool(record, t.toolName)}
                okText="Xoá"
                cancelText="Huỷ"
                okButtonProps={{
                  danger: true,
                  autoFocus: true,
                }}
              >
                <Button size="small" type="text" danger icon={<DeleteOutlined className="text-base" />} />
              </Popconfirm>
            </Tooltip>
          </Space>
        ),
      },
    ];

    return (
      <div className="bg-slate-50/80 p-3 rounded-xl border border-slate-200/70">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <span className="font-bold text-xs uppercase text-slate-600 tracking-wider">
              Tool Sử dụng
            </span>
            <Tag color="cyan" className="font-semibold text-xs">
              Thuế: {record.phanTramChiuThue ?? 50}%
            </Tag>
          </div>
        </div>
        <Table
          className={
            dragToolState?.account.id === record.id ? "tool-drag-table" : undefined
          }
          columns={subColumns}
          // dataSource={list.map((t, idx) => ({ ...t, key: t.toolName || idx }))}
          dataSource={list
            // .filter((t) => Number(t.KhoiluongVaoLenh) !== 0)
            .map((t, idx) => ({ ...t, key: t.toolName || idx }))}
          pagination={false}
          size="small"
          scroll={{ x: "max-content" }}
          locale={{ emptyText: "Chưa có thông số tool nào được ghi nhận" }}
          onRow={(_, index) => {
            const isSameAccount = dragToolState?.account.id === record.id;
            const isSource = isSameAccount && dragToolState?.fromIndex === index;
            const isTarget =
              isSameAccount &&
              dragToolState?.overIndex === index &&
              dragToolState?.fromIndex !== index;
            const dropClass = isTarget
              ? dragToolState!.fromIndex > index!
                ? "tool-drag-over-top"
                : "tool-drag-over-bottom"
              : "";

            return {
              "data-tool-row": `${record.id}:${index ?? -1}`,
              className:
                [isSource ? "tool-drag-source" : "", dropClass]
                  .filter(Boolean)
                  .join(" ") || undefined,
            } as React.HTMLAttributes<HTMLElement>;
          }}
        />
      </div>
    );
  };

  const editingMetrics = editingAccount ? getAccountMetrics(editingAccount) : null;

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-green-600 to-lime-400 flex items-center justify-center text-white shadow-md shadow-green-500/20">
            <AndroidFilled className="text-xl" style={{ color: "#ffffff" }} />
          </div>
          <div>
            <h1 className="text-xl font-black text-gray-800 tracking-tight">
              Tool BCR
            </h1>
            <p className="text-xs text-gray-500 mt-0.5">
              Quản lý Bot, Giám sát
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="primary"
            icon={<UserAddOutlined />}
            onClick={handleOpenAdd}
            className="bg-blue-600 hover:bg-blue-500 shadow-md shadow-blue-500/20 font-semibold"
          >
            Thêm account
          </Button>
        </div>
      </div>


      {/* Main Table Card */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-x-auto">
        <Table
          columns={columns}
          dataSource={sortedAccounts.map((acc: AccountItem) => ({ ...acc, key: acc.id }))}
          loading={getTableLoadingConfig(loading)}
          expandable={{
            expandedRowRender,
            rowExpandable: () => true,
          }}
          pagination={createTablePagination({
            pageSize: 10,
            itemLabel: "tài khoản",
          })}
          scroll={{ x: "max-content" }}
          className="account-custom-table"
        />
      </div>

      {/* Modal Thêm / Sửa Account */}
      <Modal
        title={
          <div className="flex items-center gap-2 text-lg font-bold">
            <UserAddOutlined className="text-blue-600" />
            <span>{editingAccount ? "Thông tin chi tiết & Sửa tài khoản" : "Tạo tài khoản mới"}</span>
          </div>
        }
        open={isModalOpen}
        onOk={handleSubmitForm}
        onCancel={() => setIsModalOpen(false)}
        okText={editingAccount ? "Lưu thay đổi" : "Tạo tài khoản"}
        cancelText="Hủy"
        destroyOnHidden
        centered
        width="min(520px, 95vw)"
      >
        <Form
          form={form}
          layout="vertical"
          initialValues={{ phanTramChiuThue: 50 }}
          className="mt-4"
        >
          <Form.Item
            label="Tài khoản"
            name="taiKhoan"
            rules={[{ required: true, message: "Vui lòng nhập tài khoản đăng nhập!" }]}
          >
            <Input
              placeholder="VD: user01, botbaccarat01..."
              prefix={<UserOutlined className="text-gray-400" />}
              disabled={!!editingAccount}
            />
          </Form.Item>

          <Form.Item
            label="Mật khẩu"
            name="pass"
            rules={[{ required: true, message: "Vui lòng nhập mật khẩu!" }]}
          >
            <Input.Password
              placeholder="Nhập mật khẩu..."
              prefix={<KeyOutlined className="text-gray-400" />}
            />
          </Form.Item>

          <Form.Item
            label="Mức hoa hồng chịu"
            name="phanTramChiuThue"
            rules={[{ required: true, message: "Vui lòng chọn mức hoa hồng phải chịu!" }]}
            tooltip="Tỷ lệ % hoa hồng tính trên số tiền thắng/thua của bot"
          >
            <Select
              options={PHAN_TRAM_OPTIONS}
              placeholder="Chọn tỷ lệ %..."
              suffixIcon={<PercentageOutlined className="text-blue-500" />}
            />
          </Form.Item>



          {/* Khi Edit: Hiển thị thêm các thông tin tài chính của account */}
          {editingAccount && editingMetrics && (
            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 mt-2 space-y-2">
              <div className="text-xs font-bold uppercase text-slate-500 tracking-wider mb-2">
                Thông số tài chính hiện tại
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="bg-white p-2.5 rounded-lg border border-slate-100">
                  <div className="text-gray-500">Hoa hồng hiện tại:</div>
                  <div
                    className={`font-black text-sm mt-0.5 ${editingMetrics.totalHoaHongHienTai >= 0 ? "text-emerald-600" : "text-rose-600"
                      }`}
                  >
                    {editingMetrics.totalHoaHongHienTai >= 0
                      ? `+${formatMoney(editingMetrics.totalHoaHongHienTai).fullStr}`
                      : `-${formatMoney(editingMetrics.totalHoaHongHienTai).fullStr}`}
                  </div>
                </div>
                <div className="bg-white p-2.5 rounded-lg border border-slate-100">
                  <div className="text-gray-500">Hoa hồng đã thu:</div>
                  <div className="font-black text-sm text-amber-600 mt-0.5">
                    +{formatMoney(editingMetrics.totalHoaHongDaThu).fullStr}
                  </div>
                </div>
              </div>
            </div>
          )}
        </Form>
      </Modal>

      {/* Modal Chỉnh Sửa Tool */}
      <Modal
        title={
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-lg shadow-sm border border-blue-100">
              <EditOutlined />
            </div>
            <div>
              <h3 className="text-lg font-black text-gray-800 leading-tight">
                Chỉnh sửa thông số Tool
              </h3>
              <p className="text-xs text-gray-400 font-medium mt-0.5">
                Tài khoản: <span className="font-bold text-blue-600 font-mono">{editingToolTarget?.account.taiKhoan}</span> • Tool: <span className="font-bold text-gray-500 font-mono">{editingToolTarget?.tool.toolName}</span>
              </p>
            </div>
          </div>
        }
        open={isToolModalOpen}
        onCancel={() => setIsToolModalOpen(false)}
        footer={null}
        centered
        destroyOnHidden
        width="min(700px, 75vw)"
        styles={{ body: { padding: "5px 4px 4px", maxHeight: "80vh", overflowY: "auto" } }}
      >
        <Form
          form={toolForm}
          layout="vertical"
          onFinish={handleSubmitToolForm}
          className="tool-edit-form mt-2"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
            {/* Hàng 1 */}
            <Form.Item
              label={<span className="font-bold text-gray-500 text-xs">Tên Tool</span>}
              name="toolName"
              rules={[{ required: true, message: "Vui lòng nhập tên Tool!" }]}
              className="mb-0"
            >
              <Input
                placeholder="VD: 05-tool abc..."
                style={{ width: "100%", height: 42 }}
                className="!w-full !rounded-xl text-sm font-mono font-bold"
              />
            </Form.Item>

            <Form.Item
              label={<span className="font-bold text-gray-500 text-xs">Tổng Lãi</span>}
              name="profit"
              className="mb-0"
            >
              <InputNumber
                placeholder="VD: 150, -50..."
                step={0.1}
                style={{ width: "100%", height: 42 }}
                className="!w-full !rounded-xl text-sm font-bold"
              />
            </Form.Item>

            {/* Hàng Cấu hình Tỉ số & Khung (Bot Tí số & Bot 2K) */}
            <div className="col-span-1 sm:col-span-2 bg-blue-50/70 p-3.5 rounded-2xl border border-blue-200/80">
              <div className="text-xs font-black uppercase text-blue-700 tracking-wider mb-2.5 flex items-center gap-1.5">
                <span>🎯</span> Cấu hình Tỉ số, Khung & Chu Kỳ
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                <Form.Item
                  label={<span className="font-bold text-gray-600 text-xs">Lãi chu kỳ</span>}
                  name="cycleProfit"
                  className="mb-0"
                  tooltip="Lãi/lỗ ròng chu kỳ hiện tại của bot (Target: +10K, Ngưỡng gỡ: -100K)"
                >
                  <InputNumber
                    step={1}
                    placeholder="0"
                    style={{ width: "100%", height: 38 }}
                    className="!w-full !rounded-xl text-sm font-bold text-cyan-700"
                  />
                </Form.Item>

                <Form.Item
                  label={<span className="font-bold text-gray-600 text-xs">Tỉ số</span>}
                  name="tiSo"
                  className="mb-0"
                  tooltip="Tỉ số hiện tại của bot (Xanh ra -1/-2, Đỏ ra +1/+2)"
                >
                  <InputNumber
                    step={1}
                    placeholder="0"
                    style={{ width: "100%", height: 38 }}
                    className="!w-full !rounded-xl text-sm font-bold"
                  />
                </Form.Item>

                <Form.Item
                  label={<span className="font-bold text-gray-600 text-xs">Khung (B)</span>}
                  name="khungB"
                  className="mb-0"
                  tooltip="Biên dưới (âm), VD: -4, -8, -13, -18. Khi tỉ số <= khung dưới thì đánh Đỏ."
                >
                  <InputNumber
                    step={1}
                    placeholder="-4"
                    style={{ width: "100%", height: 38 }}
                    className="!w-full !rounded-xl text-sm font-bold text-rose-600"
                  />
                </Form.Item>

                <Form.Item
                  label={<span className="font-bold text-gray-600 text-xs">Khung (A)</span>}
                  name="khungA"
                  className="mb-0"
                  tooltip="Biên trên (dương), VD: 4, 8, 13, 18. Khi tỉ số >= khung trên thì đánh Xanh."
                >
                  <InputNumber
                    step={1}
                    placeholder="4"
                    style={{ width: "100%", height: 38 }}
                    className="!w-full !rounded-xl text-sm font-bold text-blue-600"
                  />
                </Form.Item>

                <Form.Item
                  label={<span className="font-bold text-gray-600 text-xs">K (n)</span>}
                  name="botN"
                  className="mb-0"
                  tooltip="Chỉ dành cho bot 2K: số n nhân tiền cược (2K * n)"
                >
                  <InputNumber
                    min={1}
                    step={1}
                    placeholder="1"
                    style={{ width: "100%", height: 38 }}
                    className="!w-full !rounded-xl text-sm font-bold text-purple-600"
                  />
                </Form.Item>
              </div>
            </div>

            {/* Hàng 2 */}
            <Form.Item
              label={<span className="font-bold text-gray-500 text-xs">Thắng (Win)</span>}
              name="win"
              className="mb-0"
            >
              <InputNumber
                min={0}
                step={1}
                placeholder="0"
                style={{ width: "100%", height: 42 }}
                className="!w-full !rounded-xl text-sm font-semibold"
              />
            </Form.Item>

            <Form.Item
              label={<span className="font-bold text-gray-500 text-xs">Thua (Loss)</span>}
              name="Thua"
              className="mb-0"
            >
              <InputNumber
                min={0}
                step={1}
                placeholder="0"
                style={{ width: "100%", height: 42 }}
                className="!w-full !rounded-xl text-sm font-semibold"
              />
            </Form.Item>

            {/* Hàng 3 */}
            <Form.Item
              label={<span className="font-bold text-gray-500 text-xs">Tụt Drawdown (K)</span>}
              name="tut"
              className="mb-0"
            >
              <InputNumber
                min={0}
                step={0.1}
                placeholder="0"
                style={{ width: "100%", height: 42 }}
                className="!w-full !rounded-xl text-sm font-semibold"
              />
            </Form.Item>

            <Form.Item
              label={<span className="font-bold text-gray-500 text-xs">Khối lượng</span>}
              name="KhoiluongVaoLenh"
              className="mb-0"
            >
              <InputNumber
                min={0}
                step={1}
                placeholder="0"
                style={{ width: "100%", height: 42 }}
                className="!w-full !rounded-xl text-sm font-semibold"
              />
            </Form.Item>

            {/* Hàng 4 */}
            <Form.Item
              label={<span className="font-bold text-gray-500 text-xs">Phí giao dịch</span>}
              name="PhiGiaodich"
              className="mb-0"
            >
              <InputNumber
                min={0}
                step={0.1}
                placeholder="0"
                style={{ width: "100%", height: 42 }}
                className="!w-full !rounded-xl text-sm font-semibold"
              />
            </Form.Item>

            <Form.Item
              label={<span className="font-bold text-gray-500 text-xs">Hoa hồng hiện tại</span>}
              name="hoaHongHienTai"
              className="mb-0"
            >
              <InputNumber
                step={0.1}
                placeholder="0"
                style={{ width: "100%", height: 42 }}
                className="!w-full !rounded-xl text-sm font-semibold"
              />
            </Form.Item>

            {/* Hàng 5 */}
            <Form.Item
              label={<span className="font-bold text-gray-500 text-xs">Chuỗi thắng</span>}
              name="currentWinStreak"
              className="mb-0"
            >
              <InputNumber
                min={0}
                step={1}
                placeholder="0"
                style={{ width: "100%", height: 42 }}
                className="!w-full !rounded-xl text-sm font-semibold"
              />
            </Form.Item>

            <Form.Item
              label={<span className="font-bold text-gray-500 text-xs">Chuỗi thắng cao nhất</span>}
              name="chuoiThangLienTiepCaoNhat"
              className="mb-0"
            >
              <InputNumber
                min={0}
                step={1}
                placeholder="0"
                style={{ width: "100%", height: 42 }}
                className="!w-full !rounded-xl text-sm font-semibold"
              />
            </Form.Item>

            {/* Hàng 6 */}
            <Form.Item
              label={<span className="font-bold text-gray-500 text-xs">Chuỗi thua</span>}
              name="currentLossStreak"
              className="mb-0"
            >
              <InputNumber
                min={0}
                step={1}
                placeholder="0"
                style={{ width: "100%", height: 42 }}
                className="!w-full !rounded-xl text-sm font-semibold"
              />
            </Form.Item>

            <Form.Item
              label={<span className="font-bold text-gray-500 text-xs">Chuỗi thua cao nhất</span>}
              name="chuoiThuaLienTiepCaoNhat"
              className="mb-0"
            >
              <InputNumber
                min={0}
                step={1}
                placeholder="0"
                style={{ width: "100%", height: 42 }}
                className="!w-full !rounded-xl text-sm font-semibold"
              />
            </Form.Item>

            {/* Hàng 7 */}
            <Form.Item
              label={<span className="font-bold text-gray-500 text-xs">Tổng hoa hồng đã thu</span>}
              name="tongHoaHongDaThu"
              className="mb-0"
            >
              <InputNumber
                min={0}
                step={0.1}
                placeholder="0"
                style={{ width: "100%", height: 42 }}
                className="!w-full !rounded-xl text-sm font-semibold"
              />
            </Form.Item>

            <Form.Item
              label={<span className="font-bold text-gray-500 text-xs">Thuế (%)</span>}
              className="mb-0"
            >
              <Input
                value={`${editingToolTarget?.account.phanTramChiuThue ?? 50}%`}
                disabled
                style={{ width: "100%", height: 42 }}
                className="!w-full !rounded-xl text-sm font-bold bg-gray-50 text-gray-500"
              />
            </Form.Item>
          </div>

          {/* Action buttons */}
          <div className="flex gap-3 mt-6 pt-4 border-t border-gray-100">
            <Button
              onClick={() => setIsToolModalOpen(false)}
              className="flex-1 rounded-xl h-11 font-semibold border-gray-200 hover:border-gray-400 text-gray-600"
            >
              Hủy
            </Button>
            <Button
              type="primary"
              htmlType="submit"
              className="flex-1 rounded-xl h-11 bg-blue-600 hover:bg-blue-500 border-none text-white font-bold shadow-md shadow-blue-200"
            >
              Lưu thay đổi
            </Button>
          </div>
        </Form>
      </Modal>

      {dragToolState && dragCursor && (
        <div
          className="fixed z-50 pointer-events-none flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/95 backdrop-blur-sm border border-green-300 shadow-[0_8px_24px_rgba(22,163,74,0.18)] text-xs font-semibold text-slate-700"
          style={{ left: dragCursor.x + 14, top: dragCursor.y + 14 }}
        >
          <HolderOutlined className="text-green-600" />
          <span className="font-mono text-green-700">{dragToolState.toolName}</span>
          {dragToolState.overIndex !== dragToolState.fromIndex && (
            <span className="px-1.5 py-0.5 rounded-md bg-green-50 text-green-700 text-[11px] font-bold">
              #{dragToolState.fromIndex + 1} → #{dragToolState.overIndex + 1}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
