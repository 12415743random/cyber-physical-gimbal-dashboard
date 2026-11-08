import { Cpu, CloudSun, Gauge, LayoutGrid, ShieldAlert, Users } from 'lucide-react'

export const NAV_ITEMS = [
  { href: '/', label: 'Overview & Architecture', short: 'Overview', icon: LayoutGrid, code: '01' },
  { href: '/studio', label: 'Live Gimbal Studio', short: 'Gimbal Studio', icon: Gauge, code: '02' },
  { href: '/weather', label: 'Weather & 24-Hr Trajectory', short: 'Weather', icon: CloudSun, code: '03' },
  { href: '/diagnostics', label: 'Soiling Diagnostics & Alerts', short: 'Diagnostics', icon: ShieldAlert, code: '04' },
  { href: '/hardware', label: 'Hardware Lab & Firmware', short: 'Hardware Lab', icon: Cpu, code: '05' },
  { href: '/team', label: 'Project Team & Synopsis', short: 'Team', icon: Users, code: '06' },
] as const
