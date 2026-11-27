"use client";

import React, { useState } from "react";
import { Layout, Menu, Button, Drawer, message } from "antd";
import {
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  LogoutOutlined,
  MenuOutlined,
  CloseOutlined,
  StarFilled,
  AndroidFilled,
  SlackCircleFilled,
  EuroCircleFilled,
} from "@ant-design/icons";
import { usePathname, useRouter } from "next/navigation";

const { Sider, Content, Header } = Layout;

export const MENU_ITEMS = [
  {
    key: "/",
    icon: <EuroCircleFilled className="text-lg" />,
    label: "Trader",
  },
  {
    key: "/methods",
    icon: <SlackCircleFilled className="text-lg" />,
    label: "Chiến lược",
  },
  {
    key: "/accounts",
    icon: <AndroidFilled className="text-lg" />,
    label: "Tool BCR",
  },
  {
    key: "/urgent-tasks",
    icon: <StarFilled />,
    label: "Công Việc",
  },
];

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

  // Nội dung Sidebar / Drawer dùng chung
  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="flex-1">
        {/* Logo */}
        <div className="p-5 flex flex-col gap-3 border-b border-gray-100">
          <div className="flex items-center justify-between w-full">

            {!collapsed &&

              <div className="flex items-center gap-2 p-2 rounded-xl hover:bg-gray-50 transition-colors duration-200 cursor-pointer">
                <div className="w-11 h-11 rounded-2xl bg-white flex items-center justify-center border border-gray-100 shadow-sm p-1.5 shrink-0">
                  <img
                    src="/logoChinh.png"
                    alt="Logo"
                    className="w-full h-full object-contain"
                  />
                </div>

                <div className="flex flex-col">
                  {/* Tên chính - Đã điều chỉnh font weight và size để dễ đọc hơn */}
                  <span className="font-extrabold text-md tracking-tight text-gray-900">
                    Công Việc
                  </span>
                  {/* Subtitle - Thêm một dòng mô tả nhỏ để chuyên nghiệp hơn */}
                  <span className="text-xs text-gray-500 -mt-0.5 font-medium">
                    Hệ thống quản lý
                  </span>
                </div>
              </div>
            }
            {/* Desktop: nút fold/unfold */}
            <div className="hidden md:block">
              {!collapsed ? (
                <Button
                  type="text"
                  icon={<MenuFoldOutlined className="text-gray-500 hover:text-cyan-500" />}
                  onClick={() => setCollapsed(true)}
                  className="flex items-center justify-center h-8 w-8 rounded-lg hover:bg-gray-100"
                />
              ) : (
                <Button
                  type="text"
                  icon={<MenuUnfoldOutlined className="text-gray-500 hover:text-cyan-500" />}
                  onClick={() => setCollapsed(false)}
                  className="flex items-center justify-center h-8 w-8 rounded-lg hover:bg-gray-100"
                />
              )}
            </div>
          </div>
        </div>

        {/* Menu */}
        <Menu
          mode="inline"
          selectedKeys={[selectedKey]}
          className="pt-4 border-none font-medium"
          onClick={({ key }) => navigate(key)}
          items={MENU_ITEMS}
        />
      </div>

      {/* Đăng xuất */}
      <div className="p-3 border-t border-gray-100">
        <Button
          type="text"
          danger
          icon={<LogoutOutlined />}
          onClick={handleLogout}
          className="w-full flex items-center justify-start text-xs font-semibold rounded-lg hover:bg-red-50"
        >
          {!collapsed && "Đăng xuất"}
        </Button>
      </div>
    </div>
  );

  return (
    <Layout className="min-h-screen bg-gray-50">
      {/* ── Desktop Sidebar ── */}
      <div className="hidden md:flex">
        <Sider
          collapsible
          collapsed={collapsed}
          theme="light"
          width={222}
          className="shadow-md border-r border-gray-100 min-h-screen flex flex-col"
          trigger={null}
        >
          <SidebarContent />
        </Sider>
      </div>

      <Layout className="flex-1 flex flex-col min-w-0">
        {/* ── Mobile Header ── */}
        <Header
          className="md:hidden flex items-center justify-between shadow-md px-4 h-14 sticky top-0 z-30 border-b border-cyan-400/30"
          style={{
            background: "linear-gradient(135deg, #06b6d4 0%, #0284c7 100%)",
            padding: "0 16px",
            height: "56px",
            lineHeight: "56px",
          }}
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-white flex items-center justify-center shadow-md overflow-hidden p-1">
              <img src="/logoChinh.png" alt="Logo" className="w-full h-full object-contain" />
            </div>
            <span className="font-black text-base tracking-wider text-white drop-shadow-sm">
              NHẬT KÝ
            </span>
          </div>
          <Button
            type="text"
            icon={<MenuOutlined className="text-white text-xl" />}
            onClick={() => setMobileDrawerOpen(true)}
            className="flex items-center justify-center h-10 w-10 rounded-xl bg-white/20 hover:bg-white/30 active:bg-white/40 border border-white/30 text-white shadow-sm transition-all"
          />
        </Header>

        {/* ── Mobile Drawer ── */}
        <Drawer
          open={mobileDrawerOpen}
          onClose={() => setMobileDrawerOpen(false)}
          placement="left"
          width={260}
          className="md:hidden"
          styles={{ body: { padding: 0 } }}
          closeIcon={<CloseOutlined />}
          title={null}
        >
          <SidebarContent />
        </Drawer>

        {/* ── Content ── */}
        <Content className="flex-1 w-full min-w-0 overflow-hidden p-2 md:p-5">
          {children}
        </Content>
      </Layout>
    </Layout>
  );
}
