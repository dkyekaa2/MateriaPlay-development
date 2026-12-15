import type { NextConfig } from "next";

const useExternalApi = process.env.USE_EXTERNAL_API === "true" && Boolean(process.env.API_BACKEND_URL);

const nextConfig: NextConfig = {
  experimental: {
    agentFeedback: true,
    proxyClientMaxBodySize: "15mb",
  },
  serverExternalPackages: ["pdfjs-dist", "mammoth"],
  outputFileTracingIncludes: {
    "/api/materials/extract": ["./node_modules/pdfjs-dist/legacy/build/**/*"],
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async rewrites() {
    if (!useExternalApi) return [];
    const apiTarget = process.env.API_BACKEND_URL!;
    return [
      {
        source: "/api/:path*",
        destination: `${apiTarget}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
