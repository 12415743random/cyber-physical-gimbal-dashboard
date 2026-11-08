import { ArrowUpRight, Compass, Cpu, Gauge, SunMedium } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { compassDirection, type SolarPosition } from '@/lib/solar-position'
import { REGIME_LABEL, type ServoDecision } from '@/lib/diffuse-model'

interface Kpi {
  label: string
  value: string
  unit: string
  hint: string
  icon: LucideIcon
  highlight?: boolean
}

export function KpiCards({ position, decision }: { position: SolarPosition; decision: ServoDecision | null }) {
  const kpis: Kpi[] = [
    {
      label: 'Solar Elevation',
      value: position.elevation.toFixed(2),
      unit: '°',
      hint: position.isDaylight ? 'Above horizon' : 'Below horizon',
      icon: SunMedium,
    },
    {
      label: 'Solar Azimuth',
      value: position.azimuth.toFixed(2),
      unit: '°',
      hint: `${compassDirection(position.azimuth)} · clockwise from true north`,
      icon: Compass,
    },
    {
      label: 'Clear-Sky Optimal Tilt',
      value: position.optimalTilt === null ? 'Stowed' : position.optimalTilt.toFixed(2),
      unit: position.optimalTilt === null ? '' : '°',
      hint:
        position.optimalTilt === null
          ? 'Sun below horizon — lay panel flat'
          : `90° − elevation · face ${compassDirection(position.azimuth)}`,
      icon: ArrowUpRight,
    },
    {
      label: 'Recommended Servo Angle',
      value: decision ? decision.servoAngle.toFixed(2) : '—',
      unit: decision ? '°' : '',
      hint: decision ? REGIME_LABEL[decision.regime] : 'Waiting for weather data',
      icon: Cpu,
      highlight: true,
    },
    {
      label: 'Flat-Panel Efficiency',
      value: (position.horizontalEfficiency * 100).toFixed(1),
      unit: '%',
      hint: 'Cosine gain of horizontal vs. optimally tilted panel',
      icon: Gauge,
    },
  ]

  return (
    <section
      aria-label="Current solar metrics"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
    >
      {kpis.map((kpi) => (
        <Card
          key={kpi.label}
          className={kpi.highlight ? 'bg-primary text-primary-foreground ring-primary' : undefined}
        >
          <CardContent className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <span
                className={
                  kpi.highlight ? 'text-sm font-medium' : 'text-sm font-medium text-muted-foreground'
                }
              >
                {kpi.label}
              </span>
              <kpi.icon className="size-5 shrink-0 opacity-80" aria-hidden="true" />
            </div>
            <p className="font-mono text-3xl font-semibold tracking-tight tabular-nums">
              {kpi.value}
              {kpi.unit && <span className="ml-0.5 text-2xl opacity-70">{kpi.unit}</span>}
            </p>
            <p className={kpi.highlight ? 'text-xs opacity-80' : 'text-xs text-muted-foreground'}>{kpi.hint}</p>
          </CardContent>
        </Card>
      ))}
    </section>
  )
}
