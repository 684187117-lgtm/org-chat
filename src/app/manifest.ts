import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Org Chat',
    short_name: 'Org Chat',
    description: 'ระบบแชทองค์กร',
    start_url: '/chat',
    scope: '/',
    display: 'standalone',
    background_color: '#06C755',
    theme_color: '#06C755',
    icons: [
      {
        src: '/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
      },
      {
        src: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  }
}