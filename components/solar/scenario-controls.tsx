'use client'

import { CloudFog, Download, SunMedium, Wind } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { SCENARIOS, useSolar, type ScenarioId } from './solar-provider'
import { buildTelemetryCsv, downloadText } from '@/lib/telemetry-csv'

const SCENARIO_ICON: Record<ScenarioId, typeof SunMedium> = { A: SunMedium, B: CloudFog, C: Wind }

export function ScenarioPresetBar({ variant = 'compact' }: { variant?: 'compact' | 'full' }) {
  const { activeScenario, applyScenario } = useSolar()

  if (variant === 'full') {
    return (
      <div className="grid gap-3 md:grid-cols-3" role="group" aria-label="Faculty viva demo presets">
        {SCENARIOS.map((s) => {
          const Icon = SCENARIO_ICON[s.id]
          const active = activeScenario === s.id
          return (
            <button
              key={s.id}
              type="button"
              aria-pressed={active}
              onClick={() => applyScenario(s.id)}
              className={cn(
                'group flex flex-col gap-3 rounded-lg border bg-card p-4 text-left transition-colors hover:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                active && 'border-primary bg-primary/10',
              )}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
                  Scenario {s.id}
                </span>
                <Icon
                  className={cn('size-5 text-muted-foreground', active && 'text-primary')}
                  aria-hidden="true"
                />
              </div>
              <span className="text-pretty font-medium leading-snug">{s.name}</span>
              <span className="font-mono text-xs text-muted-foreground">{s.spec}</span>
              <span
                className={cn(
                  'mt-auto font-mono text-[11px] uppercase tracking-wider',
                  active ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground',
                )}
              >
                {active ? '● Running' : 'Run scenario →'}
              </span>
            </button>
          )
        })}
      </div>
    )
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Faculty viva demo presets">
      <span className="mr-1 hidden font-mono text-[11px] uppercase tracking-widest text-muted-foreground xl:inline">
        Viva presets
      </span>
      {SCENARIOS.map((s) => {
        const Icon = SCENARIO_ICON[s.id]
        const active = activeScenario === s.id
        return (
          <Button
            key={s.id}
            size="sm"
            variant={active ? 'default' : 'outline'}
            aria-pressed={active}
            onClick={() => applyScenario(s.id)}
            title={`${s.name} — ${s.spec}`}
            className="h-8 gap-1.5 px-2.5 font-mono text-xs"
          >
            <Icon className="size-3.5" aria-hidden="true" />
            <span>{s.id}</span>
            <span className="hidden sm:inline">· {s.short}</span>
          </Button>
        )
      })}
    </div>
  )
}

export function DownloadCsvButton({ className, label = 'Download Live Telemetry CSV' }: { className?: string; label?: string }) {
  const { history, derived, location, localDateTime, activeScenario, weatherMode } = useSolar()

  const handleDownload = () => {
    const meta = [
      'Solar-Step: Edge-Intelligent Angle & Efficiency Optimizer — DSCE CSE-F Group 7',
      `Exported ${new Date().toISOString()}`,
      `Location lat ${location.latitude}, lon ${location.longitude}, UTC${location.utcOffset >= 0 ? '+' : ''}${location.utcOffset}`,
      `Simulated clock ${localDateTime?.date ?? ''} ${localDateTime?.time ?? ''} · weather ${weatherMode}${activeScenario ? ` · scenario ${activeScenario}` : ''}`,
      `Telemetry samples ${history.length}`,
    ]
    const csv = buildTelemetryCsv(history, derived?.series ?? null, meta)
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
    downloadText(`solar-step-telemetry-${stamp}.csv`, csv)
  }

  return (
    <Button size="sm" variant="outline" onClick={handleDownload} className={cn('h-8 gap-1.5 text-xs', className)}>
      <Download className="size-3.5" aria-hidden="true" />
      <span>{label}</span>
      <span className="rounded border px-1 font-mono text-[10px] tabular-nums text-muted-foreground">
        {history.length}
      </span>
    </Button>
  )
}
