import type { NextConfig } from 'next'

const policy = [
  "default-src 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "img-src 'self' data: blob:",
  "style-src 'self' 'unsafe-inline'",
  "script-src 'self' 'unsafe-inline'" + (process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : ''),
  'frame-src https://www.google.com https://maps.google.com',
  "connect-src 'self'" + (process.env.NODE_ENV === 'development' ? ' ws: wss:' : ''),
].join('; ')
const config: NextConfig = {
  outputFileTracingRoot: process.cwd(),
  outputFileTracingIncludes: {
    '/api/apply': [
      './scripts/check-pdf.mjs',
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
          { key: 'Content-Security-Policy', value: policy },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
        ],
      },
    ]
  },
}
export default config
