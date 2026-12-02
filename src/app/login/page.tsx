"use client";

import React, { useState } from "react";
import { Form, Input, Button, App, ConfigProvider, theme } from "antd";
import { UserOutlined, LockOutlined } from "@ant-design/icons";

type LoginValues = { username: string; password: string };

const css = `
@import url("https://fonts.googleapis.com/css2?family=Chakra+Petch:wght@400;500;600;700&display=swap");

@property --neo-angle {
  syntax: "<angle>";
  initial-value: 0deg;
  inherits: false;
}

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

/* ---------- Nền ---------- */
.neo-grid {
  position: absolute; inset: 0;
  background-image:
    linear-gradient(var(--line) 1px, transparent 1px),
    linear-gradient(90deg, var(--line) 1px, transparent 1px);
  background-size: 48px 48px;
  -webkit-mask-image: radial-gradient(ellipse at center, #000 20%, transparent 72%);
          mask-image: radial-gradient(ellipse at center, #000 20%, transparent 72%);
  animation: neo-grid-move 14s linear infinite;
}
@keyframes neo-grid-move { to { background-position: 48px 48px; } }

.neo-orb { position: absolute; border-radius: 50%; filter: blur(80px); pointer-events: none; animation: neo-drift 18s ease-in-out infinite alternate; }
.neo-orb.a { width: 420px; height: 420px; top: -120px; left: -100px; background: rgba(34, 211, 238, .22); }
.neo-orb.b { width: 460px; height: 460px; bottom: -160px; right: -120px; background: rgba(139, 92, 246, .26); animation-duration: 22s; animation-delay: -8s; }
.neo-orb.c { width: 260px; height: 260px; top: 45%; right: 14%; background: rgba(34, 211, 238, .14); animation-duration: 15s; animation-delay: -4s; }
@keyframes neo-drift {
  from { transform: translate(0, 0) scale(1); }
  to   { transform: translate(50px, -40px) scale(1.15); }
}

/* hạt dữ liệu bay lên */
.neo-dust {
  position: absolute; border-radius: 50%; background: var(--cyan);
  box-shadow: 0 0 10px rgba(34, 211, 238, .9);
  opacity: 0; pointer-events: none;
  animation: neo-float var(--t, 12s) ease-in-out infinite;
  animation-delay: var(--dl, 0s);
}
@keyframes neo-float {
  0%   { opacity: 0; transform: translateY(30px); }
  20%  { opacity: .9; }
  80%  { opacity: .5; }
  100% { opacity: 0; transform: translateY(-100px); }
}

/* biểu đồ: vẽ -> giữ -> mờ, lặp lại */
.neo-chart path.line { stroke-dasharray: 1; stroke-dashoffset: 1; animation: neo-draw 4s linear infinite; }
.neo-chart path.area { opacity: 0; animation: neo-area 4s ease infinite; }
@keyframes neo-draw {
  0%   { stroke-dashoffset: 1; opacity: 1; }
  55%  { stroke-dashoffset: 0; opacity: 1; }
  85%  { stroke-dashoffset: 0; opacity: 1; }
  100% { stroke-dashoffset: 0; opacity: 0; }
}
@keyframes neo-area {
  0%, 35% { opacity: 0; }
  60%, 85% { opacity: 1; }
  100% { opacity: 0; }
}

/* ---------- Thẻ ---------- */
.neo-card {
  position: relative; overflow: hidden;
  background: linear-gradient(160deg, rgba(15, 23, 42, 0.78), rgba(8, 12, 24, 0.72));
  -webkit-backdrop-filter: blur(18px); backdrop-filter: blur(18px);
  border-radius: 20px;
  box-shadow: 0 0 0 1px rgba(255,255,255,0.04), 0 30px 80px -20px rgba(0,0,0,.8), 0 0 80px -30px rgba(34,211,238,.45);
  animation: neo-card-in .9s cubic-bezier(.2, .8, .2, 1) both;
}
@keyframes neo-card-in {
  from { opacity: 0; transform: translateY(28px) scale(.97); filter: blur(8px); }
  to   { opacity: 1; transform: none; filter: blur(0); }
}

/* viền sáng chạy vòng quanh thẻ */
.neo-card::before {
  content: ""; position: absolute; inset: 0; border-radius: inherit; padding: 1.5px; z-index: 2;
  background:
    conic-gradient(from var(--neo-angle), transparent 0 55%, var(--cyan) 72%, var(--violet) 88%, transparent 100%),
    linear-gradient(rgba(148,163,184,.22), rgba(148,163,184,.22));
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor; mask-composite: exclude;
  pointer-events: none;
  animation: neo-angle 4s linear infinite;
}
@keyframes neo-angle { to { --neo-angle: 360deg; } }

/* tia quét dọc */
.neo-scan {
  position: absolute; left: 0; right: 0; top: 0; height: 90px; z-index: 1; pointer-events: none;
  background: linear-gradient(180deg, transparent, rgba(34,211,238,.10) 60%, rgba(34,211,238,.38) 99%, transparent 100%);
  border-bottom: 1px solid rgba(34,211,238,.35);
  transform: translateY(-100%);
  animation: neo-scan 4.5s cubic-bezier(.4, 0, .6, 1) 1s infinite;
}
@keyframes neo-scan {
  0%   { transform: translateY(-100%); opacity: 0; }
  10%  { opacity: 1; }
  60%  { transform: translateY(520px); opacity: 1; }
  70%, 100% { transform: translateY(560px); opacity: 0; }
}

/* khung góc HUD nhấp nháy */
.neo-corner { position: absolute; width: 14px; height: 14px; border-color: var(--cyan); z-index: 3; animation: neo-blink 3s ease-in-out infinite; }
.neo-corner.tl { top: 8px; left: 8px; border-top: 2px solid; border-left: 2px solid; }
.neo-corner.tr { top: 8px; right: 8px; border-top: 2px solid; border-right: 2px solid; animation-delay: .4s; }
.neo-corner.bl { bottom: 8px; left: 8px; border-bottom: 2px solid; border-left: 2px solid; animation-delay: .8s; }
.neo-corner.br { bottom: 8px; right: 8px; border-bottom: 2px solid; border-right: 2px solid; animation-delay: 1.2s; }
@keyframes neo-blink { 0%, 100% { opacity: .3; } 50% { opacity: 1; } }

/* nội dung vào lần lượt */
.neo-in {
  opacity: 0;
  animation: neo-rise .7s cubic-bezier(.2, .8, .2, 1) forwards;
  animation-delay: calc(var(--i, 0) * 100ms + 350ms);
}
@keyframes neo-rise {
  from { opacity: 0; transform: translateY(14px); filter: blur(4px); }
  to   { opacity: 1; transform: none; filter: blur(0); }
}

/* ---------- Logo + vòng quỹ đạo ---------- */
.neo-orbit { position: relative; width: 100px; height: 100px; display: grid; place-items: center; flex-shrink: 0; }
.neo-orbit i { position: absolute; border-radius: 50%; pointer-events: none; }
.neo-orbit .r1 {
  inset: 0; padding: 2px;
  background: conic-gradient(from 0deg, transparent 0 35%, #06b6d4 70%, #6366f1 100%);
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor; mask-composite: exclude;
  animation: neo-spin 3s linear infinite;
}
.neo-orbit .r2 { inset: 10px; border: 1px dashed rgba(99, 102, 241, .5); animation: neo-spin 14s linear infinite reverse; }
.neo-orbit .r2 b {
  position: absolute; top: -3px; left: 50%; width: 6px; height: 6px; margin-left: -3px;
  border-radius: 50%; background: #6366f1; box-shadow: 0 0 10px 2px rgba(99, 102, 241, .8);
}
.neo-orbit .halo {
  inset: 14px; background: radial-gradient(circle, rgba(6, 182, 212, .4), transparent 70%);
  animation: neo-halo 3s ease-in-out infinite;
}
.neo-orbit .tile {
  position: relative; width: 70px; height: 70px; border-radius: 50%; background: #fff;
  display: grid; place-items: center; box-shadow: 0 2px 8px rgba(15, 23, 42, .12);
  perspective: 200px;
}
.neo-orbit .tile img { width: 60px; height: 60px; object-fit: contain; animation: neo-flip 3s ease-in-out infinite; }
@keyframes neo-spin { to { transform: rotate(360deg); } }
@keyframes neo-halo { 0%, 100% { transform: scale(.85); opacity: .6; } 50% { transform: scale(1.2); opacity: 1; } }
@keyframes neo-flip { 0%, 70% { transform: rotateY(0); } 100% { transform: rotateY(360deg); } }

/* ---------- Chữ ---------- */
.neo-title {
  background: linear-gradient(100deg, #fff 0%, #fff 40%, #22d3ee 50%, #fff 60%, #fff 100%);
  background-size: 250% 100%;
  -webkit-background-clip: text; background-clip: text; color: transparent;
  animation: neo-sheen 6s ease-in-out 2s infinite;
}
@keyframes neo-sheen { 0% { background-position: 120% 0; } 60%, 100% { background-position: -120% 0; } }

.neo-type { display: inline-block; clip-path: inset(0 100% 0 0); animation: neo-type 1.4s steps(21, end) 1s forwards; }
@keyframes neo-type { to { clip-path: inset(0 0 0 0); } }

.neo-dot { width: 7px; height: 7px; border-radius: 50%; background: #34d399; box-shadow: 0 0 0 0 rgba(52,211,153,.6); animation: neo-pulse 2s infinite; }
@keyframes neo-pulse { 70% { box-shadow: 0 0 0 8px rgba(52,211,153,0); } 100% { box-shadow: 0 0 0 0 rgba(52,211,153,0); } }

/* ---------- Form (ghi đè antd) ---------- */
.neo-root .ant-input-affix-wrapper {
  background: rgba(255,255,255,.035);
  border-color: rgba(148,163,184,.22);
  transition: border-color .2s, box-shadow .2s, background .2s, transform .2s;
}
.neo-root .ant-input-affix-wrapper:hover { border-color: rgba(34,211,238,.5); }
.neo-root .ant-input-affix-wrapper-focused,
.neo-root .ant-input-affix-wrapper:focus-within {
  background: rgba(34,211,238,.05);
  border-color: var(--cyan);
  box-shadow: 0 0 0 3px rgba(34,211,238,.16), 0 0 24px -6px rgba(34,211,238,.55);
  transform: translateY(-1px);
}
.neo-root .neo-ico { color: rgba(103, 232, 249, .6); transition: color .2s, transform .2s; }
.neo-root .ant-input-affix-wrapper:focus-within .neo-ico { color: var(--cyan); transform: scale(1.15); }
.neo-root .ant-input { background: transparent !important; color: #e2e8f0; }
.neo-root .ant-input::placeholder { color: rgba(148,163,184,.6); }

/* nút chính + vệt sáng quét */
.neo-root .neo-btn.ant-btn {
  position: relative; overflow: hidden;
  border: 0; color: #031018; letter-spacing: .02em;
  background: linear-gradient(100deg, #22d3ee, #6366f1, #22d3ee);
  background-size: 200% 100%;
  box-shadow: 0 8px 28px -8px rgba(34,211,238,.7);
  transition: transform .15s, box-shadow .25s, background-position .6s;
}
.neo-root .neo-btn.ant-btn:hover { background-position: 100% 0; box-shadow: 0 10px 34px -6px rgba(99,102,241,.85); }
.neo-root .neo-btn.ant-btn:active { transform: translateY(1px); }
.neo-root .neo-btn.ant-btn:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }
.neo-root .neo-btn.ant-btn::after {
  content: ""; position: absolute; top: 0; bottom: 0; width: 40%; left: -60%;
  background: linear-gradient(100deg, transparent, rgba(255,255,255,.55), transparent);
  transform: skewX(-20deg);
  animation: neo-shimmer 4s ease-in-out 2.5s infinite;
}
@keyframes neo-shimmer { 0% { left: -60%; } 35%, 100% { left: 130%; } }

/* rung khi đăng nhập sai */
.neo-shake { animation: neo-shake .5s cubic-bezier(.36, .07, .19, .97); }
@keyframes neo-shake {
  10%, 90% { transform: translateX(-2px); }
  20%, 80% { transform: translateX(4px); }
  30%, 50%, 70% { transform: translateX(-7px); }
  40%, 60% { transform: translateX(7px); }
}

/* chỉ tắt các hiệu ứng nền nặng khi hệ điều hành bật "giảm chuyển động" */
@media (prefers-reduced-motion: reduce) {
  .neo-grid, .neo-orb, .neo-dust, .neo-scan { animation: none !important; }
  .neo-dust, .neo-scan { display: none; }
}
`;

// Vị trí cố định (không dùng Math.random) để tránh lệch hydration của Next.js
const DUST = Array.from({ length: 18 }, (_, i) => ({
  left: `${(i * 53 + 11) % 100}%`,
  top: `${(i * 29 + 23) % 90}%`,
  size: 2 + (i % 3),
  t: `${10 + (i % 5) * 3}s`,
  dl: `${-(i * 1.7).toFixed(1)}s`,
}));

const CHART_D =
  "M0,250 L80,230 L150,240 L230,190 L300,205 L380,150 L460,170 L540,110 L620,130 L700,80 L780,100 L860,55 L940,75 L1020,35 L1100,50 L1200,20";

function BackgroundChart() {
  return (
    <svg
      className="neo-chart absolute bottom-0 left-0 w-full h-[45%] pointer-events-none"
      viewBox="0 0 1200 300"
      preserveAspectRatio="xMidYMax slice"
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
      <path className="area" d={`${CHART_D} L1200,300 L0,300 Z`} fill="url(#neoArea)" />
      <path
        id="neoPath"
        className="line"
        d={CHART_D}
        pathLength={1}
        fill="none"
        stroke="url(#neoLine)"
        strokeWidth={2}
        vectorEffect="non-scaling-stroke"
      />
      {/* chấm sáng chạy theo đường biểu đồ */}
      <g>
        <circle r="12" fill="#22d3ee" opacity="0.25" />
        <circle r="4.5" fill="#22d3ee" />
        <animateMotion dur="7s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.55;1">
          <mpath href="#neoPath" />
        </animateMotion>
        <animate attributeName="opacity" dur="7s" repeatCount="indefinite" values="1;1;0;0" keyTimes="0;0.55;0.85;1" />
      </g>
    </svg>
  );
}

function LoginForm() {
  const { message } = App.useApp();
  const [loading, setLoading] = useState(false);
  const [shake, setShake] = useState(false);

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
      setShake(true);
      setTimeout(() => setShake(false), 550);
      message.error(err.message || "Lỗi đăng nhập!");
    } finally {
      setLoading(false);
    }
  };

  const idx = (i: number) => ({ "--i": i } as React.CSSProperties);

  return (
    <div className="neo-root relative min-h-screen w-full flex items-center justify-center p-4 overflow-hidden">
      <style>{css}</style>

      <div className="neo-grid" aria-hidden="true" />
      <div className="neo-orb a" aria-hidden="true" />
      <div className="neo-orb b" aria-hidden="true" />
      <div className="neo-orb c" aria-hidden="true" />
      {DUST.map((p, i) => (
        <span
          key={i}
          className="neo-dust"
          aria-hidden="true"
          style={
            {
              left: p.left,
              top: p.top,
              width: p.size,
              height: p.size,
              "--t": p.t,
              "--dl": p.dl,
            } as React.CSSProperties
          }
        />
      ))}
      <BackgroundChart />

      <div className="neo-card relative w-full max-w-sm px-8 py-10">
        <span className="neo-scan" aria-hidden="true" />
        <span className="neo-corner tl" />
        <span className="neo-corner tr" />
        <span className="neo-corner bl" />
        <span className="neo-corner br" />

        <div className="relative z-[2] flex flex-col items-center text-center mb-6">
          <div className="neo-orbit neo-in mb-1" style={idx(0)}>
            <i className="halo" />
            <i className="r1" />
            <i className="r2"><b /></i>
            <div className="tile">
              <img src="/logoChinh.png" alt="Logo" />
            </div>
          </div>
          <h1 className="neo-title neo-in text-[26px] font-semibold m-0 mb-1 tracking-tight leading-tight" style={idx(1)}>
            Đăng nhập
          </h1>
          <p className="neo-in text-slate-400 m-0 text-sm" style={idx(2)}>
            <span className="neo-type">Quản lý Trader &amp; Tool</span>
          </p>
          <div
            className="neo-in mt-4 inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/5 px-3 py-1 text-xs text-emerald-300"
            style={idx(3)}
          >
            <span className="neo-dot" />
            Hệ thống đang hoạt động
          </div>
        </div>

        <div className={`relative z-[2] ${shake ? "neo-shake" : ""}`}>
          <Form
            name="loginForm"
            layout="vertical"
            onFinish={handleLogin}
            autoComplete="off"
            size="large"
            requiredMark={false}
          >
            <div className="neo-in" style={idx(4)}>
              <Form.Item
                name="username"
                rules={[{ required: true, message: "Vui lòng nhập tài khoản" }]}
              >
                <Input
                  prefix={<UserOutlined className="neo-ico mr-1" />}
                  placeholder="Tên tài khoản"
                  autoFocus
                />
              </Form.Item>
            </div>

            <div className="neo-in" style={idx(5)}>
              <Form.Item
                name="password"
                rules={[{ required: true, message: "Vui lòng nhập mật khẩu" }]}
              >
                <Input.Password
                  prefix={<LockOutlined className="neo-ico mr-1" />}
                  placeholder="Mật khẩu"
                />
              </Form.Item>
            </div>

            <div className="neo-in" style={idx(6)}>
              <Form.Item className="!mt-6 !mb-0">
                <Button type="primary" htmlType="submit" loading={loading} block className="neo-btn">
                  Đăng nhập
                </Button>
              </Form.Item>
            </div>
          </Form>
        </div>
      </div>
    </div >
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