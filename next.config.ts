import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        // Google Drive thumbnails
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
      },
      {
        // Google Drive direct content
        protocol: "https",
        hostname: "drive.google.com",
      },
    ],
  },
};

export default nextConfig;
