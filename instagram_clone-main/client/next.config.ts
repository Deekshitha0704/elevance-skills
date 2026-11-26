import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    root: path.resolve(__dirname, "..", "..")
  },
  /* config options here */
  env: {
    BACKEND_URL: process.env.BACKEND_URL,
    IMGBB_API_KEY: process.env.IMGBB_API_KEY
  }
};

export default nextConfig;
