import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@nexera/shared"],
  output: "standalone",
};

export default nextConfig;
