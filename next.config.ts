import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Lets phones on the same Wi-Fi load the dev server (npm run dev) by IP,
  // whatever local IP the PC gets from the router.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", "172.*.*.*"],
  // There is a stray package-lock.json in C:\Users\lenovo, which made
  // Turbopack treat the whole home folder as the project root.
  turbopack: {
    root: __dirname,
  },
};

export default nextConfig;
