import { HardwareView } from '@/components/pages/hardware-view'

export const metadata = {
  title: 'Hardware Lab & Firmware',
  description:
    'ESP32 30-pin wiring, pinout, and firmware sketch for the Solar-Step gimbal: dual INA219 current sensors, clean reference cell, BH1750 lux sensor, 0–25V divider, MG996R servo, and Web Serial JSON telemetry.',
  alternates: { canonical: '/hardware' },
}

export default function Page() {
  return <HardwareView />
}
