import { HardwareView } from '@/components/pages/hardware-view'

export const metadata = {
  title: 'Hardware Lab & Firmware',
  description:
    'Arduino Uno / ESP32 wiring, pinout and reference firmware sketch for the Solar-Step gimbal: voltage divider, GL5528 LDR, SG90/MG996R servo and Web Serial JSON telemetry stream.',
  alternates: { canonical: '/hardware' },
}

export default function Page() {
  return <HardwareView />
}
