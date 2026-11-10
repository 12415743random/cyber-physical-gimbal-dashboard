'use client'

import useSWR from 'swr'
import { RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { REGIME_LABEL, classifySky, type SkyRegime } from '@/lib/diffuse-model'
import { cn } from '@/lib/utils'

interface WeeklyResponse {
  hourly: {
    time: string[]
    cloud_cover: (number | null)[]
    direct_normal_irradiance: (number | null)[]
    diffuse_radiation: (number | null)[]
  }
  error?: boolean
  reason?: string
}

interface DayRow {
  date: string
  peakDni: number
  peakDhi: number
  meanCloud: number
  regime: SkyRegime
  counts: Record<SkyRegime, number>
}

const REGIME_TONE: Record<SkyRegime, string> = {
  clear: 'bg-primary/15 text-foreground',
  transitional: 'bg-chart-5/30 text-foreground',
  diffuse: 'bg-chart-2/15 text-foreground',
  stowed: 'bg-muted text-muted-foreground',
}

async function fetchWeekly(url: string): Promise<DayRow[]> {
  const res = await fetch(url)
  const body = (await res.json()) as WeeklyResponse
  if (!res.ok || body.error) throw new Error(body.reason ?? `Open-Meteo request failed (${res.status})`)
  const byDay = new Map<string, DayRow & { cloudSum: number; cloudN: number }>()
  body.hourly.time.forEach((stamp, i) => {
    const date = stamp.slice(0, 10)
    const dni = body.hourly.direct_normal_irradiance[i] ?? 0
    const dhi = body.hourly.diffuse_radiation[i] ?? 0
    const cloud = body.hourly.cloud_cover[i] ?? 0
    const row =
      byDay.get(date) ??
      {
        date,
        peakDni: 0,
        peakDhi: 0,
        meanCloud: 0,
        regime: 'stowed' as SkyRegime,
        counts: { clear: 0, transitional: 0, diffuse: 0, stowed: 0 },
        cloudSum: 0,
        cloudN: 0,
      }
    row.peakDni = Math.max(row.peakDni, dni)
    row.peakDhi = Math.max(row.peakDhi, dhi)
    const daylight = dni + dhi > 5
    if (daylight) {
      row.cloudSum += cloud
      row.cloudN += 1
      row.counts[classifySky({ cloudCover: cloud, dni, dhi }, true)] += 1
    }
    byDay.set(date, row)
  })
  return [...byDay.values()].map(({ cloudSum, cloudN, ...row }) => {
    const ranked = (['clear', 'transitional', 'diffuse'] as SkyRegime[]).sort((a, b) => row.counts[b] - row.counts[a])
    return {
      ...row,
      meanCloud: cloudN ? cloudSum / cloudN : 0,
      regime: cloudN ? ranked[0] : 'stowed',
    }
  })
}

function addDays(dateStr: string, n: number): string {
  const d = new Date(`${dateStr}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

function buildWeeklyUrl(latitude: number, longitude: number, date?: string | null): string | null {
  let startDate = date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : new Date().toISOString().slice(0, 10)
  // Fall back to today if the date is before 1940 or if the 7-day window ends
  // more than 15 days from now (Open-Meteo won't serve it, causing infinite skeleton).
  if (
    startDate < '1940-01-01' ||
    new Date(`${addDays(startDate, 6)}T00:00:00Z`).getTime() > Date.now() + 15 * 86_400_000
  ) {
    startDate = new Date().toISOString().slice(0, 10)
  }
  const ms = new Date(`${startDate}T00:00:00Z`).getTime()
  const endDate = addDays(startDate, 6)
  const endMs = new Date(`${endDate}T00:00:00Z`).getTime()
  if (Number.isNaN(ms) || Number.isNaN(endMs)) return null
  const baseUrl = endMs < Date.now() - 5 * 86_400_000
    ? 'https://archive-api.open-meteo.com/v1/archive'
    : 'https://api.open-meteo.com/v1/forecast'
  const params = new URLSearchParams({
    latitude: latitude.toFixed(4),
    longitude: longitude.toFixed(4),
    hourly: 'cloud_cover,direct_normal_irradiance,diffuse_radiation',
    timezone: 'auto',
    start_date: startDate,
    end_date: endDate,
  })
  return `${baseUrl}?${params}`
}

export function WeeklyForecast({ latitude, longitude, date }: { latitude: number; longitude: number; date?: string | null }) {
  const url = buildWeeklyUrl(latitude, longitude, date)
  const { data, error, isLoading, isValidating, mutate } = useSWR(url, fetchWeekly, {
    revalidateOnFocus: false,
    refreshInterval: 60 * 60_000,
  })

  return (
    <Card>
      <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-1">
          <CardTitle>7-Day Solar Radiation Outlook</CardTitle>
          <CardDescription>
            Open-Meteo hourly forecast for <span className="font-mono">{Math.abs(latitude).toFixed(3)}°{latitude >= 0 ? 'N' : 'S'}, {Math.abs(longitude).toFixed(3)}°{longitude >= 0 ? 'E' : 'W'}</span>,
            rolled up per day. Regime is the most frequent daylight classification.
          </CardDescription>
        </div>
        <Button size="sm" variant="outline" onClick={() => mutate()} className="h-8 gap-1.5 text-xs">
          <RefreshCw className={cn('size-3.5', (isLoading || isValidating) && 'animate-spin')} aria-hidden="true" />
          Refresh
        </Button>
      </CardHeader>
      <CardContent>
        {error ? (
          <p className="text-sm text-destructive">Could not load the weekly forecast: {(error as Error).message}</p>
        ) : !data ? (
          <div className="h-48 animate-pulse rounded-md bg-muted" aria-busy="true" aria-label="Loading weekly forecast" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead>
                <tr className="border-b text-left text-xs uppercase tracking-wider text-muted-foreground">
                  <th scope="col" className="py-2 pr-3 font-medium">Date</th>
                  <th scope="col" className="py-2 pr-3 text-right font-medium">Peak DNI</th>
                  <th scope="col" className="py-2 pr-3 text-right font-medium">Peak DHI</th>
                  <th scope="col" className="py-2 pr-3 text-right font-medium">Mean cloud</th>
                  <th scope="col" className="py-2 font-medium">Dominant tilt regime</th>
                </tr>
              </thead>
              <tbody>
                {data.map((d) => {
                  const day = new Date(`${d.date}T12:00:00`)
                  return (
                    <tr key={d.date} className="border-b last:border-0">
                      <td className="py-2.5 pr-3">
                        <span className="font-medium">{day.toLocaleDateString('en-IN', { weekday: 'short' })}</span>{' '}
                        <span className="font-mono text-xs text-muted-foreground">
                          {day.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3 text-right font-mono tabular-nums">{Math.round(d.peakDni)} W/m²</td>
                      <td className="py-2.5 pr-3 text-right font-mono tabular-nums">{Math.round(d.peakDhi)} W/m²</td>
                      <td className="py-2.5 pr-3 text-right font-mono tabular-nums">
                        <span className="inline-flex items-center gap-2">
                          <span className="hidden h-1.5 w-14 overflow-hidden rounded-full bg-muted sm:inline-block" aria-hidden="true">
                            <span className="block h-full bg-chart-4" style={{ width: `${d.meanCloud}%` }} />
                          </span>
                          {Math.round(d.meanCloud)}%
                        </span>
                      </td>
                      <td className="py-2.5">
                        <span className={cn('rounded px-2 py-0.5 text-xs', REGIME_TONE[d.regime])}>
                          {REGIME_LABEL[d.regime]}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
