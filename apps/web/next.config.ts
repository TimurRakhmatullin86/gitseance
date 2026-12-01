import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@gitseance/core"],
  serverExternalPackages: ["sql.js"],
};

export default nextConfig;
