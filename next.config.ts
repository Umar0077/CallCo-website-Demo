import type { NextConfig } from 'next'

const tag = ' https://www.googletagmanager.com'
const analytics = tag + ' https://*.google-analytics.com'
const policy = (publicPage = false) => [
  "default-src 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "img-src 'self' data: blob:" + (publicPage ? analytics : ''),
  "style-src 'self' 'unsafe-inline'",
  "script-src 'self' 'unsafe-inline'" + (publicPage ? tag : '') +
    (process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : ''),
  'frame-src https://www.google.com https://maps.google.com',
  "connect-src 'self'" +
    (publicPage ? analytics + ' https://analytics.google.com https://*.analytics.google.com https://www.google.com https://api.web3forms.com' : '') +
    (process.env.NODE_ENV === 'development' ? ' ws: wss:' : ''),
].join('; ')
const config: NextConfig = {
  outputFileTracingRoot: process.cwd(),
  outputFileTracingIncludes: {
    '/api/apply': [
      './backend/check-pdf.mjs',
      './node_modules/pdf-lib/**/*',
      './node_modules/@pdf-lib/**/*',
      './node_modules/pako/**/*',
      './node_modules/tslib/**/*',
    ],
  },
  devIndicators: false,
  poweredByHeader: false,
  experimental: { cpus: 3 },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: policy() },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
        ],
      },
      {
        source: '/((?!admin|api|_next).*)',
        headers: [{ key: 'Content-Security-Policy', value: policy(true) }],
      },
      // Keep the OAuth code and state out of the same-site callback handoff.
      {
        source: '/api/admin/google/callback',
        headers: [{ key: 'Referrer-Policy', value: 'no-referrer' }],
      },
    ]
  },
}
export default config
