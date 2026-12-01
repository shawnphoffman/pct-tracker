/** @type {import('next').NextConfig} */
const nextConfig = {}

module.exports = nextConfig


// Injected content via Sentry wizard below

const { withSentryConfig } = require("@sentry/nextjs/config");

// For all available options, see:
// https://docs.sentry.io/platforms/javascript/guides/nextjs/configuration/build/
// Source maps are deleted from the client bundle after upload by default, so
// the old `hideSourceMaps` option is no longer needed.
module.exports = withSentryConfig(module.exports, {
  org: "shawn-hoffman",
  project: "madison-projects",

  // Suppresses source map uploading logs during build
  silent: true,

  // Upload a larger set of source maps for prettier stack traces (increases build time)
  widenClientFileUpload: true,

  // Routes browser requests to Sentry through a Next.js rewrite to circumvent ad-blockers (increases server load)
  tunnelRoute: "/monitoring",
});
