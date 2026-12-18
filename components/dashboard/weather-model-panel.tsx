'use client'

import { CloudSun, CloudyIcon, Radio, RefreshCw, SlidersHorizontal, Sun } from 'lucide-react'
import { useId } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  CLEAR_CLOUD_THRESHOLD,
  DIFFUSE_SERVO_ANGLE,
  DIFFUSE_SERVO_RANGE,
  OVERCAST_CLOUD_THRESHOLD,
  REGIME_LABEL,
  type IrradianceSample,
  type ServoDecision,
  type SkyRegime,
} from '@/lib/diffuse-model'
import { cn } from '@/lib/utils'

export type WeatherMode = 'live' | 'simulation'

interface WeatherModelPanelProps {
  mode: WeatherMode
  onModeChange: (mode: WeatherMode) => void
  simulatedCloud: number
  onSimulatedCloudChange: (value: number) => void
  sample: IrradianceSample | null
  decision: ServoDecision | null
  clearSkyTilt: number | null
  isLoading: boolean
  error: string | null
  onRetry: () => void
  isFallback?: boolean
  isDateOutOfRange?: boolean
}

const REGIME_STYLE: Record<SkyRegime, string> = {
  clear: 'bg-primary text-primary-foreground',
  diffuse: 'bg-chart-2 text-white',
  transitional: 'bg-chart-5 text-foreground',
  stowed: 'bg-muted text-muted-foreground',
}

const PRESETS = [
  { label: 'Clear Sky', value: 10, icon: Sun },
  { label: 'Partly Cloudy', value: 60, icon: CloudSun },
  { label: 'Overcast', value: 90, icon: CloudyIcon },
]

export function WeatherModelPanel({
  mode,
  onModeChange,
  simulatedCloud,
  onSimulatedCloudChange,
  sample,
  decision,
  clearSkyTilt,
  isLoading,
  error,
  onRetry,
  isFallback,
  isDateOutOfRange,
}: WeatherModelPanelProps) {
  const isSimulation = mode === 'simulation'
  const cloudSliderId = useId()
  const gain =
    decision && decision.poaClearSkyTilt > 0
      ? ((decision.poaRecommended - decision.poaClearSkyTilt) / decision.poaClearSkyTilt) * 100
      : null

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-1">
          <CardTitle>Diffuse Sky View-Factor Tilt Optimization</CardTitle>
          <CardDescription className="text-pretty">
            Switches the servo between beam-tracking and a flattened diffuse-capture pose using cloud cover,
            DNI and DHI.
          </CardDescription>
        </div>
        <div className="flex rounded-sm border p-1" role="radiogroup" aria-label="Weather data source">
          <ModeButton active={!isSimulation} onClick={() => onModeChange('live')} icon={Radio}>
            Live Open-Meteo
          </ModeButton>
          <ModeButton active={isSimulation} onClick={() => onModeChange('simulation')} icon={SlidersHorizontal}>
            Simulation
          </ModeButton>
        </div>
      </CardHeader>

      <CardContent className="grid gap-6 lg:grid-cols-5">
        <div className="flex flex-col gap-4 lg:col-span-2">
          <div className="flex flex-col gap-3 rounded-sm border bg-muted/40 p-4">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor={cloudSliderId} className="text-sm font-medium">
                Weather Simulation · Cloud cover
              </label>
              <span className="font-mono text-sm font-semibold tabular-nums">
                {isSimulation ? simulatedCloud : Math.round(sample?.cloudCover ?? 0)}%
              </span>
            </div>
            <input
              id={cloudSliderId}
              type="range"
              min={0}
              max={100}
              step={1}
              value={isSimulation ? simulatedCloud : Math.round(sample?.cloudCover ?? 0)}
              onChange={(event) => {
                if (!isSimulation) onModeChange('simulation')
                onSimulatedCloudChange(Number(event.target.value))
              }}
              aria-valuetext={`${isSimulation ? simulatedCloud : Math.round(sample?.cloudCover ?? 0)} percent cloud cover`}
              className="h-2 w-full cursor-pointer accent-primary"
            />
            <div className="relative h-4 text-[10px] text-muted-foreground" aria-hidden="true">
              <span className="absolute left-0">0%</span>
              <span className="absolute -translate-x-1/2" style={{ left: `${CLEAR_CLOUD_THRESHOLD}%` }}>
                {CLEAR_CLOUD_THRESHOLD}% clear limit
              </span>
              <span className="absolute right-0">100%</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {PRESETS.map((preset) => (
                <Button
                  key={preset.label}
                  type="button"
                  size="sm"
                  variant={isSimulation && simulatedCloud === preset.value ? 'default' : 'outline'}
                  onClick={() => {
                    onModeChange('simulation')
                    onSimulatedCloudChange(preset.value)
                  }}
                >
                  <preset.icon data-icon="inline-start" aria-hidden="true" />
                  {preset.label}
                </Button>
              ))}
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {isSimulation
                ? 'Simulated DNI/DHI derived from a Meinel clear-sky beam model with Kasten–Czeplak cloud attenuation.'
                : isFallback
                  ? 'Synthetic clear-sky/cloud irradiance is being used — live Open-Meteo data is unavailable for this date.'
                  : 'Showing live hourly forecast from Open-Meteo. Move the slider to start a simulation.'}
            </p>
          </div>

          <ul className="flex flex-col gap-2 text-xs text-muted-foreground">
            <RuleItem active={decision?.regime === 'clear'}>
              {`Cloud < ${CLEAR_CLOUD_THRESHOLD}% and DNI ≥ DHI → servo = clear-sky tilt (90° − elevation)`}
            </RuleItem>
            <RuleItem active={decision?.regime === 'diffuse'}>
              {`Cloud > ${OVERCAST_CLOUD_THRESHOLD}% and DHI > DNI → servo flattened to ${DIFFUSE_SERVO_ANGLE}° (${DIFFUSE_SERVO_RANGE[0]}°–${DIFFUSE_SERVO_RANGE[1]}° band)`}
            </RuleItem>
            <RuleItem active={decision?.regime === 'transitional'}>
              Otherwise → blend by diffuse fraction DHI / (DNI + DHI)
            </RuleItem>
          </ul>
        </div>

        <div className="lg:col-span-3">
          {!isSimulation && error ? (
            <div className="flex h-full flex-col items-start justify-center gap-3 rounded-lg border border-dashed p-6">
              <p className="text-sm font-medium">Live weather unavailable</p>
              <p className="text-sm text-muted-foreground">{error}</p>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={onRetry}>
                  <RefreshCw data-icon="inline-start" aria-hidden="true" />
                  Retry
                </Button>
                <Button size="sm" onClick={() => onModeChange('simulation')}>
                  Use simulation
                </Button>
              </div>
            </div>
          ) : !decision || !sample || (isLoading && !isSimulation) ? (
            <div className="h-full min-h-48 animate-pulse rounded-lg bg-muted" aria-busy="true" />
          ) : (
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span
                  className={cn(
                    'inline-flex items-center rounded-sm px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-[0.12em]',
                    REGIME_STYLE[decision.regime],
                  )}
                >
                  {REGIME_LABEL[decision.regime]}
                </span>
                <span className="text-xs text-muted-foreground">
                  {isSimulation
                    ? 'Simulated conditions'
                    : isFallback
                      ? isDateOutOfRange
                        ? 'Fallback model · date outside 15-day live window'
                        : 'Fallback model · live weather unavailable'
                      : 'Live · interpolated to current minute'}
                </span>
              </div>

              <div className="flex flex-col gap-1 border-l-2 border-primary bg-primary/10 px-4 py-3 backdrop-blur-md">
                <span className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-foreground">Recommended Servo Angle</span>
                <p className="font-mono text-5xl font-bold italic tracking-tight text-foreground tabular-nums">
                  {decision.servoAngle.toFixed(1)}
                  <span className="text-3xl text-primary">°</span>
                </p>
                <p className="text-xs text-muted-foreground">
                  Clear-sky tilt {clearSkyTilt === null ? '— (sun down)' : `${clearSkyTilt.toFixed(1)}°`} · Sky view
                  factor {(decision.skyViewFactor * 100).toFixed(1)}%
                </p>
              </div>

              <dl className="grid grid-cols-3 gap-3">
                <Metric label="Cloud cover" value={`${sample.cloudCover.toFixed(0)}%`} />
                <Metric label="DNI" value={`${sample.dni.toFixed(0)} W/m²`} />
                <Metric label="DHI" value={`${sample.dhi.toFixed(0)} W/m²`} />
              </dl>

              <div className="flex flex-col gap-2">
                <span className="text-xs font-medium text-muted-foreground">Plane-of-array irradiance</span>
                <PoaBar label="Recommended" value={decision.poaRecommended} max={maxPoa(decision)} highlight />
                <PoaBar label="Clear-sky tilt" value={decision.poaClearSkyTilt} max={maxPoa(decision)} />
                <PoaBar label="Flat panel" value={decision.poaFlat} max={maxPoa(decision)} />
                {gain !== null && Math.abs(gain) >= 0.05 && (
                  <p className="text-xs text-muted-foreground">
                    Model gain vs. blindly tracking clear-sky tilt:{' '}
                    <span className={cn('font-mono font-semibold', gain > 0 ? 'text-foreground' : '')}>
                      {gain > 0 ? '+' : ''}
                      {gain.toFixed(1)}%
                    </span>
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

const maxPoa = (d: ServoDecision) => Math.max(d.poaRecommended, d.poaClearSkyTilt, d.poaFlat, 1)

function ModeButton({
  active,
  onClick,
  icon: Icon,
  children,
}: {
  active: boolean
  onClick: () => void
  icon: typeof Radio
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={onClick}
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
        active ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
      )}
    >
      <Icon className="size-3.5" aria-hidden="true" />
      {children}
    </button>
  )
}

function RuleItem({ active, children }: { active: boolean; children: React.ReactNode }) {
  return (
    <li
      className={cn(
        'rounded-md border px-3 py-2 leading-relaxed transition-colors',
        active ? 'border-primary bg-primary/10 font-medium text-foreground' : 'border-transparent',
      )}
    >
      {children}
    </li>
  )
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-sm border bg-card/50 p-3">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="font-mono text-sm font-semibold tabular-nums">{value}</dd>
    </div>
  )
}

function PoaBar({ label, value, max, highlight }: { label: string; value: number; max: number; highlight?: boolean }) {
  return (
    <div className="flex items-center gap-3 text-xs">
      <span className="w-24 shrink-0 text-muted-foreground">{label}</span>
      <div className="h-2 flex-1 overflow-hidden rounded-none bg-muted">
        <div
          className={cn('h-full rounded-none transition-all', highlight ? 'bg-primary' : 'bg-chart-4')}
          style={{ width: `${(value / max) * 100}%` }}
        />
      </div>
      <span className="w-20 shrink-0 text-right font-mono tabular-nums">{value.toFixed(0)} W/m²</span>
    </div>
  )
}
