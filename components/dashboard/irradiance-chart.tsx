'use client'

import { Bar, CartesianGrid, ComposedChart, Line, ReferenceLine, XAxis, YAxis } from 'recharts'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart'
import type { AdaptivePoint } from '@/lib/dashboard-types'

const chartConfig = {
  cloudCover: { label: 'Cloud cover (%)', color: 'var(--chart-5)' },
  dni: { label: 'DNI (W/m²)', color: 'var(--chart-1)' },
  dhi: { label: 'DHI (W/m²)', color: 'var(--chart-2)' },
} satisfies ChartConfig

const HOUR_TICKS = [0, 3, 6, 9, 12, 15, 18, 21, 23]
const formatHour = (hour: number) => `${String(Math.floor(hour)).padStart(2, '0')}:00`

interface IrradianceChartProps {
  data: AdaptivePoint[]
  currentHour: number
  isSimulation: boolean
  isFallback?: boolean
}

export function IrradianceChart({ data, currentHour, isSimulation, isFallback }: IrradianceChartProps) {
  const hourly = data.filter((point) => point.hour < 24)

  return (
    <Card>
      <CardHeader>
        <CardTitle>Hourly Cloud Cover, DNI &amp; DHI</CardTitle>
        <CardDescription>
          {isSimulation
            ? 'Simulated irradiance for the selected cloud cover.'
            : !isSimulation && isFallback
              ? 'Synthetic clear-sky/cloud fallback irradiance (live Open-Meteo forecast unavailable for this date).'
              : 'Live Open-Meteo hourly forecast (direct normal & diffuse horizontal irradiance).'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="aspect-auto h-72 w-full">
          <ComposedChart data={hourly} margin={{ top: 16, right: 4, left: -8, bottom: 0 }}>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="hour"
              type="number"
              domain={[0, 23]}
              ticks={HOUR_TICKS}
              tickFormatter={formatHour}
              tickLine={false}
              axisLine={false}
              tickMargin={8}
            />
            <YAxis
              yAxisId="irr"
              tickLine={false}
              axisLine={false}
              width={48}
              tickFormatter={(v: number) => `${v}`}
            />
            <YAxis
              yAxisId="cloud"
              orientation="right"
              domain={[0, 100]}
              tickLine={false}
              axisLine={false}
              width={40}
              tickFormatter={(v: number) => `${v}%`}
            />
            <ReferenceLine yAxisId="cloud" y={50} stroke="var(--muted-foreground)" strokeDasharray="3 3" />
            <ReferenceLine yAxisId="cloud" y={70} stroke="var(--muted-foreground)" strokeDasharray="3 3" />
            <ReferenceLine
              yAxisId="irr"
              x={Math.min(23.99, currentHour)}
              stroke="var(--chart-3)"
              strokeWidth={1.5}
              label={{ value: 'Now', position: 'top', fill: 'var(--chart-3)', fontSize: 11, fontWeight: 600 }}
            />
            <ChartTooltip
              content={
                <ChartTooltipContent
                  labelFormatter={(_, payload) => payload?.[0]?.payload?.label ?? ''}
                  formatter={(value, name, item) => (
                    <div className="flex w-full items-center justify-between gap-4">
                      <span className="flex items-center gap-2 text-muted-foreground">
                        <span className="size-2.5 rounded-[2px]" style={{ backgroundColor: item.color }} aria-hidden="true" />
                        {chartConfig[name as keyof typeof chartConfig]?.label ?? name}
                      </span>
                      <span className="font-mono font-medium tabular-nums text-foreground">
                        {Number(value).toFixed(0)}
                      </span>
                    </div>
                  )}
                />
              }
            />
            <ChartLegend content={<ChartLegendContent />} />
            <Bar yAxisId="cloud" dataKey="cloudCover" fill="var(--color-cloudCover)" radius={[3, 3, 0, 0]} />
            <Line yAxisId="irr" dataKey="dni" type="monotone" stroke="var(--color-dni)" strokeWidth={2.5} dot={false} />
            <Line yAxisId="irr" dataKey="dhi" type="monotone" stroke="var(--color-dhi)" strokeWidth={2.5} dot={false} />
          </ComposedChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
