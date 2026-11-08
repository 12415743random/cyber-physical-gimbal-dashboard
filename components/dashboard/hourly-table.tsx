import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { compassDirection } from '@/lib/solar-position'
import { REGIME_LABEL } from '@/lib/diffuse-model'
import type { AdaptivePoint } from '@/lib/dashboard-types'

export function HourlyTable({ data }: { data: AdaptivePoint[] }) {
  const daylight = data.filter((point) => point.optimalTilt !== null && point.hour < 24)

  return (
    <Card>
      <CardHeader>
        <CardTitle>Daylight Hourly Servo Schedule</CardTitle>
        <CardDescription>
          Clear-sky tilt vs. weather-adaptive servo angle, with cloud cover and irradiance for each daylight hour.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {daylight.length === 0 ? (
          <p className="text-sm text-muted-foreground">No daylight hours on this date at this location.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-xs text-muted-foreground">
                  <th scope="col" className="py-2 pr-4 font-medium">Hour</th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">Elevation</th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">Azimuth</th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">Cloud</th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">DNI</th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">DHI</th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">Clear-sky tilt</th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">Servo angle</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Mode</th>
                  <th scope="col" className="py-2 font-medium">Face</th>
                </tr>
              </thead>
              <tbody className="font-mono tabular-nums">
                {daylight.map((point) => (
                  <tr key={point.hour} className="border-b last:border-0">
                    <td className="py-2 pr-4">{point.label}</td>
                    <td className="py-2 pr-4 text-right">{point.elevation.toFixed(2)}°</td>
                    <td className="py-2 pr-4 text-right">{point.azimuth.toFixed(2)}°</td>
                    <td className="py-2 pr-4 text-right">{point.cloudCover.toFixed(0)}%</td>
                    <td className="py-2 pr-4 text-right">{point.dni.toFixed(0)}</td>
                    <td className="py-2 pr-4 text-right">{point.dhi.toFixed(0)}</td>
                    <td className="py-2 pr-4 text-right">{point.optimalTilt?.toFixed(2)}°</td>
                    <td className="py-2 pr-4 text-right font-semibold">
                      {point.servoAngle === null ? '—' : `${point.servoAngle.toFixed(2)}°`}
                    </td>
                    <td className="whitespace-nowrap py-2 pr-4 font-sans text-xs">{REGIME_LABEL[point.regime]}</td>
                    <td className="py-2">{compassDirection(point.azimuth)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
