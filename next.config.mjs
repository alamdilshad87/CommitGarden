/** Headers sent with every response. */
const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), browsing-topics=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  {
    key: 'Content-Security-Policy',
    value: [
      "default-src 'self'",
      // Next.js injects small inline scripts; posters use inline styles.
      "script-src 'self' 'unsafe-inline'" + (process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : ''),
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https://res.cloudinary.com https://avatars.githubusercontent.com",
      "font-src 'self' data:",
      "connect-src 'self'",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "object-src 'none'",
    ].join('; '),
  },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    const cardCsp = "default-src 'none'; style-src 'unsafe-inline'; img-src data:; sandbox";
    return [
      // Everything except the README card gets the page policy.
      { source: '/((?!api/card/).*)', headers: securityHeaders },
      // The README card is a bare SVG: nothing may run or load inside it.
      {
        source: '/api/card/:path*',
        headers: [
          ...securityHeaders.filter((h) => h.key !== 'Content-Security-Policy'),
          { key: 'Content-Security-Policy', value: cardCsp },
        ],
      },
    ];
  },
};

export default nextConfig;
