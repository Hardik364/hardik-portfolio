import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: { formats: ["image/avif", "image/webp"] },
  // The previous site served the resume here; keep old links working.
  async redirects() {
    return [{ source: "/resume.pdf", destination: "/Hardik_Bajaj_Resume.pdf", permanent: true }];
  },
};

export default nextConfig;
