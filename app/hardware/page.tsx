import type { Metadata } from 'next'
import { HardwareView } from '@/components/pages/hardware-view'

const title = 'Hardware Lab & Firmware'
const description =
  'ESP32 30-pin wiring, pinout, and firmware sketch for the Solar-Step gimbal: dual INA219 current sensors, clean reference cell, BH1750 lux sensor, 0–25V divider, MG996R servo, and Web Serial JSON telemetry.'

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/hardware' },
  openGraph: { title: `${title} · Solar-Step`, description, url: '/hardware', type: 'website' },
  twitter: { card: 'summary_large_image', title: `${title} · Solar-Step`, description },
}

export default function Page() {
  return <HardwareView />
}
