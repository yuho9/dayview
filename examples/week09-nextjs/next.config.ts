import type { NextConfig } from 'next'

const config: NextConfig = {
  cacheComponents: false,
  async headers() {
    return [{
      source: '/share/:slug',
      headers: [
        { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
        { key: 'Referrer-Policy', value: 'no-referrer' },
      ],
    }]
  },
}
export default config
