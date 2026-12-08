import type { NextConfig } from "next";

/**
 * Normal build  -> `next build`                       (server / preview)
 * Static build  -> `node scripts/build-static.mjs`    (offline bundle used by the Windows
 *                  desktop app and the Android APK; output goes to ./out; run `npm run build` again afterwards
 * if you also want to start the normal server)
 */
const isStatic = process.env.STATIC_EXPORT === "1";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  ...(isStatic
    ? {
        output: "export" as const,
        images: { unoptimized: true },
        trailingSlash: false,
      }
    : {}),
};

export default nextConfig;
