import { Card, CardContent } from '@/components/ui/card'
import { formatLocalMinutes, type SolarPosition, type SunEvents } from '@/lib/solar-position'

export function SunEventsStrip({ events, position }: { events: SunEvents; position: SolarPosition }) {
  const totalMinutes = Math.round(events.daylightMinutes)
  const daylightHours = Math.floor(totalMinutes / 60)
  const daylightMinutes = totalMinutes % 60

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
    <Card className="shrink-0 overflow-hidden">
      <CardContent className="p-0">
        <dl className="grid grid-cols-2 gap-px bg-border sm:grid-cols-4 lg:grid-cols-8">
          {items.map((item) => (
            <div key={item.label} className="flex flex-col gap-1 bg-card px-4 py-3">
              <dt className="text-xs font-medium text-muted-foreground">{item.label}</dt>
              <dd className="font-mono text-sm font-semibold tabular-nums text-foreground">{item.value}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  )
}
