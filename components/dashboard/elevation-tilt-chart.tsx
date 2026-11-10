'use client'

import { useState } from 'react'
import { Area, CartesianGrid, ComposedChart, Line, ReferenceLine, XAxis, YAxis } from 'recharts'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart'
import type { HourlyPoint } from '@/lib/solar-position'
import { cn } from '@/lib/utils'

type ChartPoint = HourlyPoint & { servoAngle?: number | null }

const chartConfig = {
  elevation: { label: 'Sun Elevation', color: 'var(--chart-1)' },
  optimalTilt: { label: 'Optimal Tilt', color: 'var(--chart-2)' },
  servoAngle: { label: 'Servo Angle', color: 'var(--chart-3)' },
} satisfies ChartConfig

type SeriesKey = keyof typeof chartConfig

const HOUR_TICKS = [0, 3, 6, 9, 12, 15, 18, 21, 24]
const formatHour = (hour: number) => Math.floor(hour) === 24 ? '24:00' : `${String(Math.floor(hour) % 24).padStart(2, '0')}:00`

interface ElevationTiltChartProps {
  data: ChartPoint[]
  currentHour: number
  date: string
}

export function ElevationTiltChart({ data, currentHour, date }: ElevationTiltChartProps) {
  const [visible, setVisible] = useState<Record<SeriesKey, boolean>>({
    elevation: true,
    optimalTilt: true,
    servoAngle: true,
  })

  const toggle = (key: SeriesKey) => setVisible((prev) => ({ ...prev, [key]: !prev[key] }))

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-1">
          <CardTitle>24-Hour Sun Elevation vs. Optimal Tilt</CardTitle>
          <CardDescription>
            Hourly profile for <span className="font-mono">{date}</span>. Tilt is only defined while the
            sun is above the horizon.
          </CardDescription>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Toggle chart series">
          {(Object.keys(chartConfig) as SeriesKey[]).map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={visible[key]}
              onClick={() => toggle(key)}
              className={cn(
                'inline-flex items-center gap-2 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                visible[key] ? 'bg-background' : 'bg-muted text-muted-foreground line-through',
              )}
            >
              <span
                className="size-2.5 rounded-full"
                style={{ backgroundColor: chartConfig[key].color }}
                aria-hidden="true"
              />
              {chartConfig[key].label}
            </button>
          ))}
        </div>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="aspect-auto h-80 w-full">
          <ComposedChart data={data} margin={{ top: 20, right: 12, left: -12, bottom: 0 }}>
            <defs>
              <linearGradient id="fillElevation" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--color-elevation)" stopOpacity={0.4} />
                <stop offset="95%" stopColor="var(--color-elevation)" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="hour"
              type="number"
              domain={[0, 24]}
              ticks={HOUR_TICKS}
              tickFormatter={formatHour}
              tickLine={false}
              axisLine={false}
              tickMargin={8}
            />
            <YAxis
              domain={[-90, 90]}
              ticks={[-90, -60, -30, 0, 30, 60, 90]}
              tickFormatter={(value: number) => `${value}°`}
              tickLine={false}
              axisLine={false}
              width={48}
            />
            <ReferenceLine
              y={0}
              stroke="var(--muted-foreground)"
              strokeDasharray="4 4"
              label={{ value: 'Horizon', position: 'insideBottomLeft', fill: 'var(--muted-foreground)', fontSize: 11 }}
            />
            <ReferenceLine
              x={currentHour}
              stroke="var(--chart-3)"
              strokeWidth={1.5}
              label={{ value: 'Now', position: 'top', fill: 'var(--chart-3)', fontSize: 11, fontWeight: 600 }}
            />
            <ChartTooltip
              cursor={{ stroke: 'var(--border)' }}
              content={
                <ChartTooltipContent
                  labelFormatter={(_, payload) => payload?.[0]?.payload?.label ?? ''}
                  formatter={(value, name, item) => (
                    <div className="flex w-full items-center justify-between gap-4">
                      <span className="flex items-center gap-2 text-muted-foreground">
                        <span
                          className="size-2.5 rounded-[2px]"
                          style={{ backgroundColor: item.color }}
                          aria-hidden="true"
                        />
                        {chartConfig[name as SeriesKey]?.label ?? name}
                      </span>
                      <span className="font-mono font-medium tabular-nums text-foreground">
                        {Number(value).toFixed(2)}°
                      </span>
                    </div>
                  )}
                />
              }
            />
            {visible.elevation && (
              <Area
                dataKey="elevation"
                type="monotone"
                stroke="var(--color-elevation)"
                strokeWidth={2.5}
                fill="url(#fillElevation)"
                activeDot={{ r: 5 }}
              />
            )}
            {visible.optimalTilt && (
              <Line
                dataKey="optimalTilt"
                type="monotone"
                stroke="var(--color-optimalTilt)"
                strokeWidth={2.5}
                dot={{ r: 2.5, fill: 'var(--color-optimalTilt)' }}
                activeDot={{ r: 5 }}
                connectNulls={false}
              />
            )}
            {visible.servoAngle && (
              <Line
                dataKey="servoAngle"
                type="stepAfter"
                stroke="var(--color-servoAngle)"
                strokeWidth={2.5}
                strokeDasharray="6 3"
                dot={false}
                activeDot={{ r: 5 }}
                connectNulls={false}
              />
            )}
          </ComposedChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
