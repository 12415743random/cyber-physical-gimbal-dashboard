import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Solar-Step: Edge-Intelligent Angle & Efficiency Optimizer',
    short_name: 'Solar-Step',
    description:
      'Cyber-physical solar monitoring, NOAA sun vectors, Open-Meteo DNI/DHI tilt optimization, dust soiling diagnostics, and ESP32 Web Serial control.',
    start_url: '/',
    display: 'standalone',
    background_color: '#090e1c',
    theme_color: '#f59e0b',
    icons: [
      { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' },
      { src: '/apple-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  }
}
