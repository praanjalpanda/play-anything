import type { NextConfig } from "next";

// The Android app carries the whole site as plain files, which these caching modes don't support yet
const nextConfig: NextConfig = process.env.APK
  ? { output: "export", trailingSlash: true, images: { unoptimized: true } }
  : { cacheComponents: true, partialPrefetching: true };

export default nextConfig;
