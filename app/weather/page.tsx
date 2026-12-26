import type { Metadata } from 'next'
import { WeatherView } from '@/components/pages/weather-view'

const title = 'Weather & 24-Hr Trajectory'
const description =
  'Open-Meteo DNI/DHI hourly forecast transposed onto the panel plane via a Diffuse Sky View-Factor model — 24-hour servo trajectory and 7-day outlook for any location.'

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/weather' },
  openGraph: { title: `${title} · Solar-Step`, description, url: '/weather', type: 'website' },
  twitter: { card: 'summary_large_image', title: `${title} · Solar-Step`, description },
}

export default function Page() {
  return <WeatherView />
}
