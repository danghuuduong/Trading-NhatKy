"use client";

import React, { useState } from "react";
import { Form, Input, Button, App, ConfigProvider, theme } from "antd";
import { UserOutlined, LockOutlined } from "@ant-design/icons";

type LoginValues = { username: string; password: string };

const css = `
@import url("https://fonts.googleapis.com/css2?family=Chakra+Petch:wght@400;500;600;700&display=swap");

.neo-root {
  --bg: #04060c;
  --cyan: #22d3ee;
  --violet: #8b5cf6;
  --line: rgba(148, 163, 184, 0.16);
  font-family: "Chakra Petch", system-ui, sans-serif;
  background:
    radial-gradient(60% 50% at 50% 0%, rgba(34, 211, 238, 0.16) 0%, transparent 70%),
    radial-gradient(50% 45% at 85% 100%, rgba(139, 92, 246, 0.18) 0%, transparent 70%),
    var(--bg);
}

/* lưới nền mờ dần ra xung quanh */
.neo-grid {
  position: absolute; inset: 0;
  background-image:
    linear-gradient(var(--line) 1px, transparent 1px),
    linear-gradient(90deg, var(--line) 1px, transparent 1px);
  background-size: 48px 48px;
  -webkit-mask-image: radial-gradient(ellipse at center, #000 20%, transparent 72%);
          mask-image: radial-gradient(ellipse at center, #000 20%, transparent 72%);
}

/* đường biểu đồ tự vẽ một lần khi vào trang */
.neo-chart path.line {
  stroke-dasharray: 1; stroke-dashoffset: 1;
  animation: neo-draw 3.2s cubic-bezier(.65,0,.35,1) .3s forwards;
}
.neo-chart path.area { opacity: 0; animation: neo-fade 1.6s ease 2.4s forwards; }
@keyframes neo-draw { to { stroke-dashoffset: 0; } }
@keyframes neo-fade { to { opacity: 1; } }

/* thẻ kính + viền gradient */
.neo-card {
  position: relative;
  background: linear-gradient(160deg, rgba(15, 23, 42, 0.78), rgba(8, 12, 24, 0.72));
  -webkit-backdrop-filter: blur(18px); backdrop-filter: blur(18px);
  border-radius: 20px;
  box-shadow: 0 0 0 1px rgba(255,255,255,0.04), 0 30px 80px -20px rgba(0,0,0,.8), 0 0 80px -30px rgba(34,211,238,.45);
}
.neo-card::before {
  content: ""; position: absolute; inset: 0; border-radius: inherit; padding: 1px;
  background: linear-gradient(140deg, rgba(34,211,238,.7), rgba(255,255,255,.05) 35%, rgba(139,92,246,.6));
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor; mask-composite: exclude;
  pointer-events: none;
}

/* khung góc kiểu HUD */
.neo-corner { position: absolute; width: 14px; height: 14px; border-color: var(--cyan); opacity: .8; }
.neo-corner.tl { top: -1px; left: -1px; border-top: 2px solid; border-left: 2px solid; border-top-left-radius: 20px; }
.neo-corner.tr { top: -1px; right: -1px; border-top: 2px solid; border-right: 2px solid; border-top-right-radius: 20px; }
.neo-corner.bl { bottom: -1px; left: -1px; border-bottom: 2px solid; border-left: 2px solid; border-bottom-left-radius: 20px; }
.neo-corner.br { bottom: -1px; right: -1px; border-bottom: 2px solid; border-right: 2px solid; border-bottom-right-radius: 20px; }

/* logo + vòng quỹ đạo */
.neo-orbit { position: relative; width: 96px; height: 96px; display: grid; place-items: center; }
.neo-orbit::before, .neo-orbit::after { content: ""; position: absolute; border-radius: 50%; }
.neo-orbit::before {
  inset: 0; border: 1px dashed rgba(34, 211, 238, .55);
  animation: neo-spin 22s linear infinite;
}
.neo-orbit::after {
  inset: 9px; border: 1px solid transparent;
  border-top-color: var(--violet); border-right-color: rgba(139,92,246,.35);
  animation: neo-spin 7s linear infinite reverse;
}
.neo-orbit img { width: 58px; height: 58px; object-fit: contain; filter: drop-shadow(0 0 14px rgba(34,211,238,.55)); }
@keyframes neo-spin { to { transform: rotate(360deg); } }

/* trạng thái hệ thống */
.neo-dot { width: 7px; height: 7px; border-radius: 50%; background: #34d399; box-shadow: 0 0 0 0 rgba(52,211,153,.6); animation: neo-pulse 2s infinite; }
@keyframes neo-pulse { 70% { box-shadow: 0 0 0 8px rgba(52,211,153,0); } 100% { box-shadow: 0 0 0 0 rgba(52,211,153,0); } }

/* ô nhập (ghi đè antd) */
.neo-root .ant-input-affix-wrapper {
  background: rgba(255,255,255,.035);
  border-color: rgba(148,163,184,.22);
  transition: border-color .2s, box-shadow .2s, background .2s;
}
.neo-root .ant-input-affix-wrapper:hover { border-color: rgba(34,211,238,.5); }
.neo-root .ant-input-affix-wrapper-focused,
.neo-root .ant-input-affix-wrapper:focus-within {
  background: rgba(34,211,238,.05);
  border-color: var(--cyan);
  box-shadow: 0 0 0 3px rgba(34,211,238,.16), 0 0 24px -6px rgba(34,211,238,.55);
}
.neo-root .ant-input { background: transparent !important; color: #e2e8f0; }
.neo-root .ant-input::placeholder { color: rgba(148,163,184,.6); }

/* nút chính */
.neo-root .neo-btn.ant-btn {
  border: 0; color: #031018; letter-spacing: .02em;
  background: linear-gradient(100deg, #22d3ee 0%, #6366f1 100%);
  box-shadow: 0 8px 28px -8px rgba(34,211,238,.7);
  transition: transform .15s, box-shadow .2s, filter .2s;
}
.neo-root .neo-btn.ant-btn:hover { filter: brightness(1.1); box-shadow: 0 10px 34px -6px rgba(99,102,241,.85); }
.neo-root .neo-btn.ant-btn:active { transform: translateY(1px); }
.neo-root .neo-btn.ant-btn:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }

@media (prefers-reduced-motion: reduce) {
  .neo-root *, .neo-root *::before, .neo-root *::after { animation: none !important; }
  .neo-chart path.line { stroke-dashoffset: 0; }
  .neo-chart path.area { opacity: 1; }
}
`;

function BackgroundChart() {
  const d =
    "M0,250 L80,230 L150,240 L230,190 L300,205 L380,150 L460,170 L540,110 L620,130 L700,80 L780,100 L860,55 L940,75 L1020,35 L1100,50 L1200,20";
  return (
    <svg
      className="neo-chart absolute bottom-0 left-0 w-full h-[45%] pointer-events-none"
      viewBox="0 0 1200 300"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="neoArea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#22d3ee" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="neoLine" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.2" />
          <stop offset="100%" stopColor="#22d3ee" />
        </linearGradient>
      </defs>
      <path className="area" d={`${d} L1200,300 L0,300 Z`} fill="url(#neoArea)" />
      <path
        className="line"
        d={d}
        pathLength={1}
        fill="none"
        stroke="url(#neoLine)"
        strokeWidth={2}
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

function LoginForm() {
  const { message } = App.useApp();
  const [loading, setLoading] = useState(false);

  const handleLogin = async (values: LoginValues) => {
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || "Tài khoản hoặc mật khẩu không chính xác!");
      }

      message.success("Đăng nhập thành công!");
      // Dùng window.location.href để tải lại toàn bộ trạng thái cookie
      window.location.href = "/";
    } catch (err: any) {
      message.error(err.message || "Lỗi đăng nhập!");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="neo-root relative min-h-screen w-full flex items-center justify-center p-4 overflow-hidden">
      <style>{css}</style>
      <div className="neo-grid" aria-hidden="true" />
      <BackgroundChart />

      <div className="neo-card relative w-full max-w-sm px-8 py-10">
        <span className="neo-corner tl" />
        <span className="neo-corner tr" />
        <span className="neo-corner bl" />
        <span className="neo-corner br" />

        <div className="flex flex-col items-center text-center mb-8">
          <div className="neo-orbit mb-5">
            <img src="/logoChinh.png" alt="Logo" />
          </div>
          <h1 className="text-[26px] font-semibold text-white m-0 mb-1 tracking-tight">
            Đăng nhập
          </h1>
          <p className="text-slate-400 m-0 text-sm">Quản lý Trader &amp; Tool</p>
          <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/5 px-3 py-1 text-xs text-emerald-300">
            <span className="neo-dot" />
            Hệ thống đang hoạt động
          </div>
        </div>

        <Form
          name="loginForm"
          layout="vertical"
          onFinish={handleLogin}
          autoComplete="off"
          size="large"
          requiredMark={false}
        >
          <Form.Item
            name="username"
            rules={[{ required: true, message: "Vui lòng nhập tài khoản" }]}
          >
            <Input
              prefix={<UserOutlined className="text-cyan-300/70 mr-1" />}
              placeholder="Tên tài khoản"
              autoFocus
            />
          </Form.Item>

          <Form.Item
            name="password"
            rules={[{ required: true, message: "Vui lòng nhập mật khẩu" }]}
          >
            <Input.Password
              prefix={<LockOutlined className="text-cyan-300/70 mr-1" />}
              placeholder="Mật khẩu"
            />
          </Form.Item>

          <Form.Item className="!mt-6 !mb-0">
            <Button
              type="primary"
              htmlType="submit"
              loading={loading}
              block
              className="neo-btn"
            >
              Đăng nhập
            </Button>
          </Form.Item>
        </Form>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <ConfigProvider
      theme={{
        algorithm: theme.darkAlgorithm,
        token: {
          colorPrimary: "#22d3ee",
          borderRadius: 10,
          fontSize: 15,
          fontFamily: '"Chakra Petch", system-ui, sans-serif',
          colorBgElevated: "#0b1220",
        },
        components: { Button: { controlHeightLG: 48, fontWeight: 600 } },
      }}
    >
      <App>
        <LoginForm />
      </App>
    </ConfigProvider>
  );
}