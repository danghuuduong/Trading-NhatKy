"use client";

import React, { useState } from "react";
import { Layout, Menu, Button, Drawer, Avatar, message, ConfigProvider, Tooltip } from "antd";
import type { MenuProps } from "antd";
import {
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  LogoutOutlined,
  MenuOutlined,
  CloseOutlined,
  RiseOutlined,
  BulbOutlined,
  AndroidFilled,
  TikTokOutlined,
  DiscordOutlined,
  YoutubeFilled,
  RubyOutlined,
  LinuxOutlined,
  BarChartOutlined,
} from "@ant-design/icons";
import { usePathname, useRouter } from "next/navigation";

const { Sider, Content, Header } = Layout;

type Item = { key: string; icon: React.ReactNode; label: string };

const TRADE_ITEMS: Item[] = [
  { key: "/", icon: <RiseOutlined className="text-lg" />, label: "Trader" },
  { key: "/stats", icon: <BarChartOutlined className="text-lg" />, label: "Thống Kê " },
  { key: "/methods", icon: <BulbOutlined className="text-lg" style={{ color: "#ff8800" }} />, label: "Chiến lược" },
  { key: "/accounts", icon: <AndroidFilled className="text-lg" style={{ color: "#2dd50b" }} />, label: "Tool BCR" },
  { key: "/forex", icon: <LinuxOutlined className="text-lg" style={{ color: "#000b0dff" }} />, label: "Bot Forex" },
];

const OTHER_ITEMS: Item[] = [
  { key: "/urgent-tasks", icon: <RubyOutlined className="text-lg" style={{ color: "#0b2af1ff" }} />, label: "Công việc" },
  { key: "/content", icon: <YoutubeFilled className="text-lg" style={{ color: "#FF0000" }} />, label: "Youtube" },
  { key: "/affiliate", icon: <TikTokOutlined className="text-lg" />, label: "Affiliate" },
  { key: "/game", icon: <DiscordOutlined className="text-lg" />, label: "Game" },
];

// Giữ lại để các file khác import không bị lỗi
export const MENU_ITEMS: Item[] = [...TRADE_ITEMS, ...OTHER_ITEMS];

const GROUPED_ITEMS: MenuProps["items"] = [
  { type: "group", key: "g-trade", label: "Giao dịch", children: TRADE_ITEMS },
  { type: "group", key: "g-other", label: "Khác", children: OTHER_ITEMS },
];

const css = `
/* Logo: vòng quỹ đạo xoay kiểu tương lai */
.sb-orbit { position: relative; width: 68px; height: 68px; display: grid; place-items: center; flex-shrink: 0; }
.sb-orbit i { position: absolute; border-radius: 50%; pointer-events: none; }
.sb-orbit .r1 {
  inset: 0; padding: 2px;
  background: conic-gradient(from 0deg, transparent 0 35%, #06b6d4 70%, #6366f1 100%);
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor; mask-composite: exclude;
  animation: sb-spin 3s linear infinite;
}
.sb-orbit .r2 { inset: 7px; border: 1px dashed rgba(99, 102, 241, .5); animation: sb-spin 5s linear infinite reverse; }
.sb-orbit .r2 b {
  position: absolute; top: -3px; left: 50%; width: 7px; height: 7px; margin-left: -3px;
  border-radius: 50%; background: #6366f1; box-shadow: 0 0 10px 2px rgba(99, 102, 241, .8);
}
.sb-orbit .halo {
  inset: 10px; background: radial-gradient(circle, rgba(6, 182, 212, .4), transparent 70%);
  animation: sb-halo 3s ease-in-out infinite;
}
.sb-orbit .tile {
  position: relative; width: 46px; height: 46px; border-radius: 50%; background: #fff;
  display: grid; place-items: center; box-shadow: 0 2px 8px rgba(15, 23, 42, .12);
  perspective: 200px;
}

/* bản nhỏ cho header mobile */
.sb-orbit.sm { width: 50px; height: 50px; }
.sb-orbit.sm .r2 { inset: 5px; }
.sb-orbit.sm .r2 b { top: -2.5px; width: 5px; height: 5px; margin-left: -2.5px; }
.sb-orbit.sm .halo { inset: 7px; }
.sb-orbit.sm .tile { width: 30px; height: 30px; }
.sb-orbit.sm .tile img { width: 24px; height: 24px; }

.sb-orbit .tile img { width: 36px; height: 36px; object-fit: contain; animation: sb-flip 3s ease-in-out infinite; }
@keyframes sb-spin { to { transform: rotate(360deg); } }
@keyframes sb-halo { 0%, 100% { transform: scale(.85); opacity: .6; } 50% { transform: scale(1.2); opacity: 1; } }
@keyframes sb-flip { 0%, 70% { transform: rotateY(0); } 100% { transform: rotateY(360deg); } }
`;
function Orbit({ small }: { small?: boolean }) {
  return (
    <div className={`sb-orbit ${small ? "sm" : ""}`}>
      <i className="halo" />
      <i className="r1" />
      <i className="r2"><b /></i>
      <div className="tile">
        <img src="/logoChinh.png" alt="Logo" />
      </div>
    </div>
  );
}

export default function MainLayout({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState<boolean>(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState<boolean>(false);
  const router = useRouter();
  const pathname = usePathname();

  if (pathname === "/login") {
    return <>{children}</>;
  }

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      message.success("Đã đăng xuất");
      window.location.href = "/login";
    } catch {
      window.location.href = "/login";
    }
  };

  const selectedKey =
    MENU_ITEMS.find((item) =>
      item.key === "/" ? pathname === "/" : pathname.startsWith(item.key)
    )?.key || "/";

  const navigate = (key: string) => {
    router.push(key);
    setMobileDrawerOpen(false);
  };

  // Nội dung Sidebar / Drawer dùng chung (gọi như hàm để không bị remount mỗi lần render)
  const renderSidebar = (isCollapsed: boolean) => (
    <ConfigProvider
      theme={{
        components: {
          Menu: {
            itemBg: "transparent",
            itemColor: "#475569",
            itemHoverBg: "#f4f6fb",
            itemHoverColor: "#0b1220",
            itemSelectedBg: "#eef0ff",
            itemSelectedColor: "#4f46e5",
            itemBorderRadius: 12,
            itemHeight: 44,
            itemMarginInline: 12,
            itemMarginBlock: 3,
            groupTitleColor: "#94a3b8",
            groupTitleFontSize: 12,
            fontSize: 15,
          },
        },
      }}
    >
      <div className="flex flex-col h-full">
        {/* Logo */}
        <div className="p-3 border-b border-gray-100">
          <div
            className={`flex w-full items-center ${isCollapsed ? "flex-col gap-2" : "justify-between"
              }`}
          >
            {isCollapsed ? (
              <Orbit />
            ) : (
              <div className="flex items-center gap-2 p-0">
                <Orbit />
                <div className="flex flex-col">
                  <span className="font-bold text-[13px] tracking-tight text-gray-900">System Trader</span>
                  <span className="text-xs text-gray-500 -mt-0.5">Hệ thống quản lý</span>
                </div>
              </div>
            )}
            <div className="hidden md:block">
              <Button
                type="text"
                icon={isCollapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
                onClick={() => setCollapsed(!isCollapsed)}
                aria-label={isCollapsed ? "Mở rộng menu" : "Thu gọn menu"}
                className="!text-gray-500 hover:!text-indigo-600"
              />
            </div>
          </div>
        </div>

        {/* Menu: thu gọn thì hiện danh sách phẳng, mở rộng thì chia nhóm */}
        <Menu
          mode="inline"
          inlineCollapsed={isCollapsed}
          selectedKeys={[selectedKey]}
          onClick={({ key }) => navigate(key)}
          items={isCollapsed ? MENU_ITEMS : GROUPED_ITEMS}
          className="!border-none !pt-3"
        />

        {/* Avatar + Đăng xuất (ngay dưới menu như cũ) */}
        <div className="p-3 mt-6 border-t border-gray-100">
          <div
            className={`flex items-center gap-3 rounded-2xl border border-gray-100 bg-gradient-to-br from-gray-50 to-white p-2 shadow-sm ${isCollapsed ? "flex-col" : ""
              }`}
          >
            <div className="relative shrink-0">
              <Avatar
                size={30}
                style={{ background: "linear-gradient(135deg, #06b6d4, #6366f1)", fontWeight: 700 }}
              >
                A
              </Avatar>
              <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-emerald-500" />
            </div>

            {!isCollapsed && (
              <div className="min-w-0 flex-1 leading-tight">
                <div className="truncate text-sm font-semibold text-gray-900">Admin</div>
                <div className="text-xs text-gray-500">Đang hoạt động</div>
              </div>
            )}

            <Tooltip title="Đăng xuất">
              <Button
                type="text"
                shape="circle"
                icon={<LogoutOutlined />}
                onClick={handleLogout}
                aria-label="Đăng xuất"
                className="!text-slate-500 hover:!bg-red-50 hover:!text-red-600"
              />
            </Tooltip>
          </div>
        </div>
      </div>
    </ConfigProvider>
  );

  return (
    <Layout className="min-h-screen bg-gray-50">
      <style>{css}</style>

      {/* ── Desktop Sidebar ── */}
      <div className="hidden md:flex">
        <Sider
          collapsible
          collapsed={collapsed}
          theme="light"
          width={232}
          className="border-r border-gray-100 min-h-screen"
          trigger={null}
        >
          {renderSidebar(collapsed)}
        </Sider>
      </div>

      <Layout className="flex-1 flex flex-col min-w-0">
        {/* ── Mobile Header ── */}
        <Header
          className="md:hidden flex items-center justify-between sticky top-0 z-30 border-b border-gray-100 shadow-sm"
          style={{ background: "#fff", padding: "0 12px", height: "60px", lineHeight: "normal" }}
        >
          <div className="flex items-center gap-2">
            <Orbit small />
            <div className="flex flex-col leading-tight">
              <span className="font-bold text-[15px] tracking-tight text-gray-900">System Trader</span>
              <span className="text-[11px] text-gray-500">Hệ thống quản lý</span>
            </div>
          </div>
          <Button
            type="text"
            icon={<MenuOutlined className="text-lg" />}
            onClick={() => setMobileDrawerOpen(true)}
            aria-label="Mở menu"
            className="!h-10 !w-10 !rounded-xl !border !border-gray-200 !text-slate-600 hover:!border-indigo-300 hover:!text-indigo-600"
          />
        </Header>

        {/* ── Mobile Drawer ── */}
        <Drawer
          open={mobileDrawerOpen}
          onClose={() => setMobileDrawerOpen(false)}
          placement="left"
          size={250}
          className="md:hidden"
          styles={{ body: { padding: 0 } }}
          closeIcon={<CloseOutlined />}
          title={null}
        >
          {renderSidebar(false)}
        </Drawer>

        {/* ── Content ── */}
        <Content className="flex-1 w-full min-w-0 overflow-hidden p-2 md:p-5">
          {children}
        </Content>
      </Layout>
    </Layout>
  );
}