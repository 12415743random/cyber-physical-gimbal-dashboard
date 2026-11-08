import { Card } from '@/components/ui/card'
import { formatLocalMinutes, type SolarPosition, type SunEvents } from '@/lib/solar-position'

export function SunEventsStrip({ events, position }: { events: SunEvents; position: SolarPosition }) {
  const daylightHours = Math.floor(events.daylightMinutes / 60)
  const daylightMinutes = Math.round(events.daylightMinutes % 60)

  const items = [
    { label: 'Sunrise', value: formatLocalMinutes(events.sunrise) },
    { label: 'Solar noon', value: formatLocalMinutes(events.solarNoon) },
    { label: 'Sunset', value: formatLocalMinutes(events.sunset) },
    { label: 'Daylight', value: `${daylightHours}h ${String(daylightMinutes).padStart(2, '0')}m` },
    { label: 'Peak elevation', value: `${events.maxElevation.toFixed(1)}°` },
    { label: 'Declination δ', value: `${position.declination.toFixed(2)}°` },
    { label: 'Equation of time', value: `${position.equationOfTime.toFixed(2)} min` },
    { label: 'Hour angle', value: `${position.hourAngle.toFixed(2)}°` },
  ]

  return (
    <Card className="py-0">
      <dl className="grid grid-cols-2 divide-border sm:grid-cols-4 lg:grid-cols-8 [&>div]:border-b [&>div]:border-r sm:[&>div:nth-child(4n)]:border-r-0 lg:[&>div]:border-b-0 lg:[&>div:nth-child(4n)]:border-r lg:[&>div:last-child]:border-r-0">
        {items.map((item) => (
          <div key={item.label} className="flex flex-col gap-1 px-4 py-3">
            <dt className="text-xs text-muted-foreground">{item.label}</dt>
            <dd className="font-mono text-sm font-medium tabular-nums">{item.value}</dd>
          </div>
        ))}
      </dl>
    </Card>
  )
}
