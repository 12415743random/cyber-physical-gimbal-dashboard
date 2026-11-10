import { WeatherView } from '@/components/pages/weather-view'

export const metadata = {
  title: 'Weather & 24-Hr Trajectory',
  description:
    'Open-Meteo DNI/DHI hourly forecast transposed onto the panel plane via a Diffuse Sky View-Factor model — 24-hour servo trajectory and 7-day outlook for any location.',
  alternates: { canonical: '/weather' },
}

export default function Page() {
  return <WeatherView />
}
