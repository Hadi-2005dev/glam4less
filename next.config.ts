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
  // The site may be shown in a frame only by itself (the live preview of the
  // visual editor), never embedded by another website.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
    ];
  },
};

export default nextConfig;
