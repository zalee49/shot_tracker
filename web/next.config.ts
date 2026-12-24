import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [{ source: "/insights", destination: "/beans", permanent: true }];
  },
};

export default nextConfig;
