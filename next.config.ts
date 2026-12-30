import type { NextConfig } from "next";

// SAE: article ratings and comments (src/components/blog/article-engagement.tsx).
const saeOrigin = "https://sae.morenosolution.it";

const securityHeaders = [
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      "base-uri 'self'",
      "frame-ancestors 'self'",
      "object-src 'none'",
      `script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com https://connect.facebook.net ${saeOrigin}`,
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "img-src 'self' data: blob: https: https://www.facebook.com",
      "font-src 'self' data: https://fonts.gstatic.com",
      "connect-src 'self' https://www.google-analytics.com https://region1.google-analytics.com https://www.googletagmanager.com https://connect.facebook.net https://www.facebook.com https://api.brevo.com",
      `frame-src 'self' https://www.youtube.com https://www.google.com ${saeOrigin}`,
      "form-action 'self' https://4ae90352.sibforms.com",
      "upgrade-insecure-requests",
    ].join("; "),
  },
  {
    key: "X-Frame-Options",
    value: "SAMEORIGIN",
  },
  {
    key: "X-Content-Type-Options",
    value: "nosniff",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  {
    key: "Referrer-Policy",
    value: "strict-origin-when-cross-origin",
  },
  {
    key: "Permissions-Policy",
    value:
      "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
  },
];

// OCZ-01: Vercel previews must never be indexed nor feed the real GA4 property.
const deploymentEnv = process.env.VERCEL_ENV ?? "";
const previewHeaders = deploymentEnv === "preview"
  ? [{ key: "X-Robots-Tag", value: "noindex, nofollow" }]
  : [];

const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_DEPLOYMENT_ENV: deploymentEnv,
  },
  async redirects() {
    return [
      {
        source: "/percorso-pilota",
        destination: "/confronto",
        permanent: true,
      },
      {
        source: "/guida-dire-sempre-si",
        destination: "/passo",
        statusCode: 301,
      },
      {
        source: "/wa",
        destination:
          "https://wa.me/393793408630?text=Ciao%20Moreno%2C%20vorrei%20un%20CONFRONTO",
        permanent: false,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [...securityHeaders, ...previewHeaders],
      },
      {
        source: "/documents/un-passo-possibile-moreno-funari.pdf",
        headers: [
          ...securityHeaders,
          {
            key: "X-Robots-Tag",
            value: "noindex, follow",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
