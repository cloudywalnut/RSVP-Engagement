import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Netlify sets URL at build time; used for the WhatsApp share preview.
  env: { SITE_URL: process.env.URL ?? "" },
};

export default nextConfig;
