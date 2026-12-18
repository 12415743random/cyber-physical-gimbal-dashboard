'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { Cpu, Eye, EyeOff, ExternalLink, Plug, PlugZap, Send, Trash2, Unplug } from 'lucide-react'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useHardwareLink, type LinkStatus } from '@/hooks/use-hardware-link'
import {
  LUX_LOG_MAX,
  PANEL_PROFILES,
  SERIAL_BAUD_RATE,
  STALE_MS,
  VOLTAGE_RANGE,
  luxToFraction,
  type PanelProfileId,
  type TelemetryKey,
} from '@/lib/hardware-telemetry'
import { useSolar } from '@/components/solar/solar-provider'
import { cn } from '@/lib/utils'
import { RadialGauge } from './radial-gauge'

const STATUS_META: Record<LinkStatus, { label: string; dot: string }> = {
  idle: { label: 'Disconnected', dot: 'bg-muted-foreground' },
  connecting: { label: 'Waiting for port…', dot: 'bg-chart-5 animate-pulse' },
  connected: { label: `USB Serial · ${SERIAL_BAUD_RATE} baud`, dot: 'bg-chart-2' },
  simulated: { label: 'Simulated hardware', dot: 'bg-primary' },
}

export const VOLTAGE_TICKS = [0, 5, 10, 15, 20, 25].map((v) => ({ fraction: v / VOLTAGE_RANGE[1], label: String(v) }))
export const LUX_TICKS = Array.from({ length: LUX_LOG_MAX + 1 }, (_, i) => ({
  fraction: i / LUX_LOG_MAX,
  label: i === 0 ? '1' : i >= 3 ? `${10 ** (i - 3)}k` : String(10 ** i),
}))

export const formatLux = (lux: number) => {
  const r = Math.round(lux)
  return r >= 10_000 ? `${(r / 1000).toFixed(1)}k` : r >= 1000 ? r.toLocaleString('en-IN') : String(r)
}

export { STATUS_META }

const SENSOR_HEALTH_KEYS: { key: TelemetryKey; label: string }[] = [
  { key: 'voltage', label: 'voltage' },
  { key: 'current', label: 'current' },
  { key: 'refCurrent', label: 'refCurrent' },
  { key: 'lux', label: 'lux' },
]

export function HardwarePanel() {
  const {
    simulated,
    setSimulated,
    autoSync,
    setAutoSync,
    link,
    canSend,
    targetAngle,
    panelProfile,
    setPanelProfile,
    diagnostic,
    isCurrentRatioMode,
  } = useSolar()
  const { status, telemetry, sendTilt, keyLastSeen } = link
  const simHardwareId = useId()
  const autoSyncId = useId()
  const profileSelectId = useId()

  const servoError =
    telemetry.servoAngle !== null && link.lastCommand !== null ? telemetry.servoAngle - link.lastCommand : null

  const nowMs = Date.now()
  const isSensorReporting = (key: TelemetryKey) => {
    const val = telemetry[key]
    const seen = keyLastSeen[key]
    return val !== null && seen !== null && nowMs - seen <= STALE_MS
  }

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-1">
          <CardTitle className="flex items-center gap-2">
            <Cpu className="size-4" aria-hidden="true" />
            Hardware Link · ESP32
          </CardTitle>
          <CardDescription className="text-pretty">
            Streams newline-delimited JSON telemetry over Web Serial and drives the tilt servo with{' '}
            <code className="rounded bg-muted px-1 font-mono text-xs">{'TILT:<angle>'}</code> commands.
          </CardDescription>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs" aria-live="polite">
            <span className={cn('size-2 rounded-full', STATUS_META[status].dot)} aria-hidden="true" />
            {STATUS_META[status].label}
          </span>
        </div>
      </CardHeader>

      <CardContent className="flex flex-col gap-6">
        <div className="flex flex-col gap-3 rounded-lg border bg-muted/40 p-4 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            {status === 'connected' ? (
              <Button variant="outline" onClick={() => void link.disconnect()}>
                <Unplug data-icon="inline-start" aria-hidden="true" />
                Disconnect
              </Button>
            ) : (
              <Button
                onClick={() => void link.connect()}
                disabled={status === 'connecting' || !link.isSupported}
              >
                <Plug data-icon="inline-start" aria-hidden="true" />
                Connect ESP32 (Web Serial)
              </Button>
            )}
            {link.isEmbedded && status !== 'connected' && (
              <a
                href={typeof window === 'undefined' ? '/' : window.location.href}
                target="_blank"
                rel="noreferrer"
                className={buttonVariants({ variant: 'ghost', size: 'sm' })}
              >
                <ExternalLink data-icon="inline-start" aria-hidden="true" />
                Open in new tab
              </a>
            )}
          </div>
          <SwitchRow
            id={simHardwareId}
            label="Simulated Hardware Mode"
            checked={simulated}
            onCheckedChange={setSimulated}
            disabled={status === 'connecting'}
          />
        </div>

        {(link.error || !link.isSupported || (link.isEmbedded && !simulated && status !== 'connected')) && (
          <p role="status" className="rounded-lg border border-dashed px-4 py-3 text-sm text-muted-foreground">
            {link.error ??
              (!link.isSupported
                ? 'This browser does not expose navigator.serial. Use desktop Chrome or Edge — Simulated Hardware Mode still works everywhere.'
                : 'Embedded previews usually block Web Serial. If the port picker does not appear, open the dashboard in a new tab.')}
          </p>
        )}

        <div className="grid gap-3 md:grid-cols-2">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/20 px-4 py-3">
            <label htmlFor={profileSelectId} className="text-xs font-medium text-muted-foreground">
              Panel / load profile
            </label>
            <select
              id={profileSelectId}
              value={panelProfile}
              onChange={(e) => setPanelProfile(e.target.value as PanelProfileId)}
              className="rounded-md border bg-background px-2.5 py-1.5 font-mono text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {(Object.values(PANEL_PROFILES)).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label} · {p.loadOhms}Ω · V_CAL {p.vCal.toFixed(1)}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-muted/20 px-4 py-3" aria-label="Sensor health">
            <span className="mr-1 text-xs font-medium text-muted-foreground">Sensor health</span>
            {SENSOR_HEALTH_KEYS.map(({ key, label }) => {
              const reporting = isSensorReporting(key)
              return (
                <span
                  key={key}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[11px]',
                    reporting ? 'border-chart-2/40 bg-chart-2/10 text-foreground' : 'border-border bg-muted/50 text-muted-foreground',
                  )}
                >
                  <span
                    className={cn('size-1.5 rounded-full', reporting ? 'bg-chart-2' : 'bg-muted-foreground')}
                    aria-hidden="true"
                  />
                  {label}: {reporting ? 'reporting' : 'not reporting'}
                </span>
              )
            })}
          </div>
        </div>

        <dl className="grid grid-cols-3 gap-3">
          <div className="rounded-lg border bg-muted/20 px-4 py-3">
            <dt className="text-xs text-muted-foreground">Main current</dt>
            <dd className="font-mono text-lg font-semibold tabular-nums">
              {telemetry.current === null ? '—' : `${telemetry.current.toFixed(1)} mA`}
            </dd>
          </div>
          <div className="rounded-lg border bg-muted/20 px-4 py-3">
            <dt className="text-xs text-muted-foreground">Reference current</dt>
            <dd className="font-mono text-lg font-semibold tabular-nums">
              {telemetry.refCurrent === null ? '—' : `${telemetry.refCurrent.toFixed(1)} mA`}
            </dd>
          </div>
          <div className="rounded-lg border bg-muted/20 px-4 py-3">
            <dt className="text-xs text-muted-foreground">Soiling index</dt>
            <dd className="font-mono text-lg font-semibold tabular-nums">
              {isCurrentRatioMode && diagnostic.soilingIndex !== null ? diagnostic.soilingIndex.toFixed(2) : '—'}
            </dd>
          </div>
        </dl>

        <div className="grid gap-4 md:grid-cols-3">
          <RadialGauge
            label="PV Voltage (under load)"
            value={telemetry.voltage}
            fraction={(telemetry.voltage ?? 0) / VOLTAGE_RANGE[1]}
            formattedValue={telemetry.voltage?.toFixed(2) ?? ''}
            unit="volts DC"
            ticks={VOLTAGE_TICKS}
            colorClass="text-primary"
            footnote={`Range ${VOLTAGE_RANGE[0]}–${VOLTAGE_RANGE[1]} V`}
          />
          <RadialGauge
            label="Ambient Illuminance"
            value={telemetry.lux}
            fraction={luxToFraction(telemetry.lux ?? 0)}
            formattedValue={telemetry.lux === null ? '' : formatLux(telemetry.lux)}
            unit="lux"
            ticks={LUX_TICKS}
            colorClass="text-chart-2"
            footnote="Logarithmic scale · 1 – 100k lx"
          />

          <div className="flex flex-col gap-4 rounded-lg border bg-muted/30 p-4">
            <span className="text-sm font-medium">Servo Control</span>
            <dl className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-0.5">
                <dt className="text-xs text-muted-foreground">Model target</dt>
                <dd className="font-mono text-2xl font-semibold tabular-nums">
                  {targetAngle === null ? '—' : `${targetAngle}°`}
                </dd>
              </div>
              <div className="flex flex-col gap-0.5">
                <dt className="text-xs text-muted-foreground">Reported angle</dt>
                <dd className="font-mono text-2xl font-semibold tabular-nums">
                  {telemetry.servoAngle === null ? '—' : `${Math.round(telemetry.servoAngle)}°`}
                </dd>
              </div>
            </dl>
            <ServoBar target={targetAngle} actual={telemetry.servoAngle} />
            <p className="text-xs text-muted-foreground">
              {link.lastCommand === null
                ? 'No command sent yet.'
                : `Last sent TILT:${link.lastCommand}${servoError !== null && Math.abs(servoError) >= 1 ? ` · settling (${servoError > 0 ? '+' : ''}${servoError.toFixed(0)}°)` : ' · in position'}`}
            </p>
            <div className="mt-auto flex flex-col gap-3">
              <Button
                variant="secondary"
                disabled={!canSend}
                onClick={() => targetAngle !== null && sendTilt(targetAngle)}
              >
                <Send data-icon="inline-start" aria-hidden="true" />
                {targetAngle === null ? 'Send tilt' : `Send TILT:${targetAngle}`}
              </Button>
              <SwitchRow
                id={autoSyncId}
                label="Auto-sync servo"
                description="Sends on every model change (≤ 1 per 2 s)"
                checked={autoSync}
                onCheckedChange={setAutoSync}
              />
            </div>
          </div>
        </div>

        <SerialMonitor log={link.log} onClear={link.clearLog} lastUpdate={link.lastUpdate} />
      </CardContent>
    </Card>
  )
}

function ServoBar({ target, actual }: { target: number | null; actual: number | null }) {
  const toPercent = (angle: number) => `${(Math.min(90, Math.max(0, angle)) / 90) * 100}%`
  return (
    <div className="flex flex-col gap-1">
      <div className="relative h-2 rounded-full bg-muted">
        {actual !== null && (
          <div
            className="absolute inset-y-0 left-0 rounded-full bg-chart-2 transition-[width] duration-700"
            style={{ width: toPercent(actual) }}
          />
        )}
        {target !== null && (
          <div
            className="absolute -top-1 h-4 w-0.5 -translate-x-1/2 rounded-full bg-primary"
            style={{ left: toPercent(target) }}
            aria-hidden="true"
          />
        )}
      </div>
      <div className="flex justify-between font-mono text-[10px] text-muted-foreground" aria-hidden="true">
        <span>0°</span>
        <span>45°</span>
        <span>90°</span>
      </div>
    </div>
  )
}

function SwitchRow({
  id,
  label,
  description,
  checked,
  onCheckedChange,
  disabled,
}: {
  id: string
  label: string
  description?: string
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  disabled?: boolean
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex flex-col">
        <label htmlFor={id} className="text-sm font-medium">
          {label}
        </label>
        {description && <span className="text-xs text-muted-foreground">{description}</span>}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onCheckedChange(!checked)}
        className={cn(
          'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50',
          checked ? 'bg-primary' : 'bg-input',
        )}
      >
        <span
          className={cn(
            'pointer-events-none block size-5 rounded-full bg-background shadow-sm transition-transform',
            checked ? 'translate-x-5' : 'translate-x-0',
          )}
        />
      </button>
    </div>
  )
}

function SerialMonitor({
  log,
  onClear,
  lastUpdate,
}: {
  log: ReturnType<typeof useHardwareLink>['log']
  onClear: () => void
  lastUpdate: number | null
}) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(true)
  const monitorId = useId()

  useEffect(() => {
    try {
      if (window.localStorage.getItem('serial-monitor-visible') === 'false') setVisible(false)
    } catch {}
  }, [])

  const toggleVisible = () => {
    setVisible((prev) => {
      const next = !prev
      try {
        window.localStorage.setItem('serial-monitor-visible', String(next))
      } catch {}
      return next
    })
  }

  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [log, visible])

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-sm font-medium">
          <PlugZap className="size-4" aria-hidden="true" />
          Serial Monitor
        </span>
        <div className="flex items-center gap-2">
          {lastUpdate && (
            <span className="text-xs text-muted-foreground">
              Last frame {new Date(lastUpdate).toLocaleTimeString('en-IN', { hour12: false })}
            </span>
          )}
          {visible && (
            <Button variant="ghost" size="sm" onClick={onClear} disabled={log.length === 0}>
              <Trash2 data-icon="inline-start" aria-hidden="true" />
              Clear
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={toggleVisible}
            aria-pressed={!visible}
            aria-controls={monitorId}
          >
            {visible ? (
              <EyeOff data-icon="inline-start" aria-hidden="true" />
            ) : (
              <Eye data-icon="inline-start" aria-hidden="true" />
            )}
            {visible ? 'Hide' : 'Show'}
          </Button>
        </div>
      </div>
      {visible ? (
      <div
        id={monitorId}
        ref={scrollRef}
        className="h-40 overflow-y-auto rounded-lg border bg-muted/40 p-3 font-mono text-xs leading-relaxed"
        role="log"
        aria-label="Serial monitor output"
      >
        {log.length === 0 ? (
          <p className="text-muted-foreground">Waiting for data…</p>
        ) : (
          log.map((entry) => (
            <p key={entry.id} className="flex gap-2 whitespace-pre-wrap break-all">
              <span
                className={cn(
                  'shrink-0 font-semibold',
                  entry.direction === 'rx' && 'text-chart-2',
                  entry.direction === 'tx' && 'text-primary',
                  entry.direction === 'sys' && 'text-muted-foreground',
                )}
              >
                {entry.direction === 'rx' ? 'RX ←' : entry.direction === 'tx' ? 'TX →' : 'SYS ·'}
              </span>
              <span>{entry.text}</span>
            </p>
          ))
        )}
      </div>
      ) : (
        <p id={monitorId} className="rounded-lg border border-dashed px-3 py-2 text-xs text-muted-foreground">
          Serial monitor hidden. Telemetry is still being received and logged.
        </p>
      )}
    </div>
  )
}
