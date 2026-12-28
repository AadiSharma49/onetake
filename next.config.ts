import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Cache Components + Partial Prefetching are built for apps with real
  // static/cacheable content to shell out. Every route past the marketing
  // page here reads the Clerk session and a user's own private data, so
  // there's nothing left for them to optimize - and in dev their
  // prefetch-simulation re-renders of session-reading pages were
  // misfiring auth.protect() redirects (reported as a stray "Prefetch"
  // console error on /dashboard, and project creation bouncing to
  // /sign-in despite a valid session). Off until there's an actual
  // cacheable route that would benefit.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  experimental: {
    agentUpgrade: "security",
  },
};

export default nextConfig;
