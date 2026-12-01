import type { NextConfig } from "next";
import withSerwistInit from "@serwist/next";

// Revisión por build: fuerza a actualizar el HTML precacheado en cada deploy.
const precacheRevision =
  process.env.VERCEL_GIT_COMMIT_SHA ?? process.env.npm_package_version ?? "dev";

const withSerwist = withSerwistInit({
  swSrc: "src/app/sw.ts",
  swDest: "public/sw.js",
  disable: process.env.NODE_ENV === "development",
  additionalPrecacheEntries: [
    { url: "/~offline", revision: `offline-${precacheRevision}` },
    { url: "/launch.html", revision: `launch-${precacheRevision}` },
  ],
});

const nextConfig: NextConfig = {
  // Datos personales autenticados: sin Cache Components / partialPrefetching.
  cacheComponents: false,
  allowedDevOrigins: ["127.0.0.1", "localhost"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  headers: async () => [
    {
      source: "/(.*)",
      headers: [
        { key: "X-Frame-Options", value: "DENY" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        {
          key: "Permissions-Policy",
          value: "camera=(), microphone=(), geolocation=()",
        },
        {
          key: "Strict-Transport-Security",
          value: "max-age=63072000; includeSubDomains; preload",
        },
      ],
    },
  ],
};

export default withSerwist(nextConfig);
