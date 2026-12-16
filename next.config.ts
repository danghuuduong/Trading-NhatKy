import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    optimizePackageImports: ["antd", "@ant-design/icons", "recharts"],
  },
};

export default nextConfig;
