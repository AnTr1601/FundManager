import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // App chạy hoàn toàn động (cookie phiên thủ quỹ, dữ liệu theo người dùng) nên
  // tắt Cache Components/PPR — tránh ép prerender các route vốn luôn động.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
