'use client'

import { useEffect, useId, useRef, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  CircleDashed,
  CloudSun,
  Crosshair,
  Loader2,
  Microscope,
  Send,
  Webhook,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import type { Telemetry } from '@/lib/hardware-telemetry'
import {
  ANGLE_TOLERANCE_DEG,
  CURRENT_DEFICIT_THRESHOLD,
  HIGH_LUX_THRESHOLD,
  LOW_LUX_THRESHOLD,
  SOILING_CONFIRM_MS_HARDWARE,
  SOILING_CONFIRM_MS_SIM,
  VOLTAGE_DEFICIT_THRESHOLD,
  type DiagnosticCase,
  type DiagnosticResult,
} from '@/lib/soiling-diagnostics'
import { useSolar } from '@/components/solar/solar-provider'
import { cn } from '@/lib/utils'

interface SoilingDiagnosticProps {
  telemetry: Telemetry
  expectedVoltage: number
  recommendedAngle: number | null
  lastCommand: number | null
  canTilt: boolean
  onAutoTilt: (angle: number) => void
  simulated: boolean
  simulatedSoiling: number
  onSimulatedSoilingChange: (value: number) => void
  onDispatched?: (entry: { test: boolean; ok: boolean; title: string; message: string }) => void
  confirmed?: boolean
  diagnosticResult?: DiagnosticResult
}

export function prescriptiveAction(diagnosticCase: DiagnosticCase) {
  switch (diagnosticCase) {
    case 'soiling':
      return 'Clean panel immediately (tilt 15° South to aid drainage)'
    case 'misaligned':
      return 'Re-align gimbal to recommended tilt'
    case 'low-light':
      return 'No action — low sunlight / cloud cover'
    case 'nominal':
      return 'No action — panel operating nominally'
    default:
      return 'Awaiting stable telemetry'
  }
}

const WEBHOOK_STORAGE_KEY = 'solar-dashboard:alert-webhook-url'
const LAST_ALERT_SESSION_KEY = 'solar-step-last-alert-at'
const ALERT_COOLDOWN_MS = 10 * 60_000
const GIMBAL_RETRY_MS = 5000
const GIMBAL_REPEAT_MS = 15_000

type DispatchState =
  | { state: 'idle' }
  | { state: 'sending' }
  | { state: 'sent'; at: number; test: boolean }
  | { state: 'error'; message: string }

const CASE_STYLE: Record<DiagnosticCase, { icon: typeof AlertTriangle; banner: string; icon_: string }> = {
  awaiting: { icon: CircleDashed, banner: 'border-border bg-muted/40', icon_: 'text-muted-foreground' },
  'low-light': { icon: CloudSun, banner: 'border-chart-2/40 bg-chart-2/10', icon_: 'text-chart-2' },
  misaligned: { icon: Crosshair, banner: 'border-chart-1/50 bg-chart-1/10', icon_: 'text-chart-1' },
  soiling: { icon: AlertTriangle, banner: 'border-destructive bg-destructive/15', icon_: 'text-destructive' },
  inconclusive: { icon: CircleDashed, banner: 'border-dashed border-border bg-muted/30', icon_: 'text-muted-foreground' },
  nominal: { icon: CheckCircle2, banner: 'border-chart-2/40 bg-chart-2/10', icon_: 'text-chart-2' },
}

const pct = (value: number | null) => (value === null ? '—' : `${(value * 100).toFixed(0)}%`)

export function SoilingDiagnostic({
  telemetry,
  expectedVoltage,
  recommendedAngle,
  lastCommand,
  canTilt,
  onAutoTilt,
  simulated,
  simulatedSoiling,
  onSimulatedSoilingChange,
  onDispatched,
  confirmed,
  diagnosticResult,
}: SoilingDiagnosticProps) {
  const solar = useSolar()
  const raw: DiagnosticResult = diagnosticResult ?? solar.rawDiagnostic
  const isCurrentRatioMode =
    solar.isCurrentRatioMode ||
    (telemetry.fw != null && telemetry.fw >= 2) ||
    telemetry.current != null ||
    telemetry.refCurrent != null ||
    raw.soilingIndex !== null ||
    raw.currentDeficit !== null
  const soilingConfirmMs = simulated ? SOILING_CONFIRM_MS_SIM : SOILING_CONFIRM_MS_HARDWARE

  const [soilingConfirmedInternal, setSoilingConfirmed] = useState(() => raw.case === 'soiling')
  useEffect(() => {
    if (raw.case !== 'soiling') {
      setSoilingConfirmed(false)
      return
    }
    const id = window.setTimeout(() => setSoilingConfirmed(true), soilingConfirmMs)
    return () => window.clearTimeout(id)
  }, [raw.case, soilingConfirmMs])
  const soilingConfirmed = confirmed !== undefined ? confirmed : soilingConfirmedInternal
  const result: DiagnosticResult =
    raw.case === 'soiling' && !soilingConfirmed
      ? {
          ...raw,
          case: 'inconclusive',
          title: isCurrentRatioMode ? 'Verifying output deficit…' : 'Verifying voltage deficit…',
          detail: `Soiling signature detected — confirming over ${soilingConfirmMs / 1000} s to rule out passing shadows.`,
        }
      : raw

  const [autoGimbal, setAutoGimbal] = useState(() => {
    try { return window.localStorage.getItem('solar-step-auto-gimbal') !== 'false' } catch { return true }
  })
  const autoGimbalId = useId()
  const simSoilingId = useId()
  const webhookUrlId = useId()
  const autoAlertId = useId()
  const lastAutoTiltRef = useRef(0)
  const onAutoTiltRef = useRef(onAutoTilt)
  useEffect(() => { onAutoTiltRef.current = onAutoTilt })
  useEffect(() => {
    if (!autoGimbal || !canTilt || result.case !== 'misaligned' || recommendedAngle === null) return
    const now = Date.now()
    const sinceLast = now - lastAutoTiltRef.current
    const alreadyCommanded = lastCommand === Math.round(recommendedAngle)
    if (sinceLast < GIMBAL_RETRY_MS || (alreadyCommanded && sinceLast < GIMBAL_REPEAT_MS)) return
    lastAutoTiltRef.current = now
    onAutoTiltRef.current(recommendedAngle)
  }, [autoGimbal, canTilt, result.case, recommendedAngle, lastCommand])
  useEffect(() => {
    try { window.localStorage.setItem('solar-step-auto-gimbal', String(autoGimbal)) } catch {}
  }, [autoGimbal])

  const [webhookUrl, setWebhookUrl] = useState('')
  const [draftUrl, setDraftUrl] = useState('')
  const [autoAlert, setAutoAlert] = useState(() => {
    try { return window.localStorage.getItem('solar-step-auto-alert') !== 'false' } catch { return true }
  })
  const [dispatch, setDispatch] = useState<DispatchState>({ state: 'idle' })
  const lastAlertRef = useRef<number>(0)
  useEffect(() => {
    // Restore cooldown timestamp from sessionStorage so navigating away and back
    // does not reset the 10-minute ALERT_COOLDOWN_MS and fire duplicate webhook alerts.
    try {
      const stored = Number(window.sessionStorage.getItem(LAST_ALERT_SESSION_KEY) ?? '0')
      if (stored > 0) lastAlertRef.current = stored
    } catch {}
  }, [])
  const onDispatchedRef = useRef(onDispatched)
  useEffect(() => { onDispatchedRef.current = onDispatched })
  useEffect(() => {
    try { window.localStorage.setItem('solar-step-auto-alert', String(autoAlert)) } catch {}
  }, [autoAlert])

  useEffect(() => {
    const saved = window.localStorage.getItem(WEBHOOK_STORAGE_KEY) ?? ''
    setWebhookUrl(saved)
    setDraftUrl(saved)
  }, [])

  const saveUrl = () => {
    const trimmed = draftUrl.trim()
    setWebhookUrl(trimmed)
    if (trimmed) window.localStorage.setItem(WEBHOOK_STORAGE_KEY, trimmed)
    else window.localStorage.removeItem(WEBHOOK_STORAGE_KEY)
  }

  const latestRef = useRef({ result, telemetry, expectedVoltage, isCurrentRatioMode })
  latestRef.current = { result, telemetry, expectedVoltage, isCurrentRatioMode }

  const sendAlert = async (test: boolean) => {
    if (!webhookUrl) return
    const { result: r, telemetry: t, expectedVoltage: ev, isCurrentRatioMode: currentMode } = latestRef.current
    setDispatch({ state: 'sending' })
    if (!test) {
      lastAlertRef.current = Date.now()
      try { window.sessionStorage.setItem(LAST_ALERT_SESSION_KEY, String(lastAlertRef.current)) } catch {}
    }
    const summary = currentMode
      ? `Soiling index ${r.soilingIndex?.toFixed(2) ?? '—'}: main ${t.current?.toFixed(0) ?? '—'} mA vs reference ${t.refCurrent?.toFixed(0) ?? '—'} mA (${pct(r.currentDeficit)} deficit, ~${pct(r.powerLoss)} output loss)`
      : `PV ${t.voltage?.toFixed(2) ?? '—'} V vs expected ${ev.toFixed(2)} V (${pct(r.voltageDeficit)} deficit, ~${pct(r.powerLoss)} power loss)`
    try {
      const res = await fetch('/api/alert-webhook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: webhookUrl,
          test,
          title: test ? 'Test alert — Solar Tracker' : 'Particulate Dust Soiling Deficit Detected — Clean Panel Immediately',
          summary,
          detail: `${prescriptiveAction(r.case)} · Lux ${Math.round(t.lux ?? 0)} · servo ${Math.round(t.servoAngle ?? 0)}°`,
          measuredVoltage: t.voltage,
          expectedVoltage: currentMode ? null : ev,
          voltageDeficit: r.voltageDeficit,
          current: t.current,
          refCurrent: t.refCurrent,
          soilingIndex: r.soilingIndex,
          lux: t.lux,
          servoAngle: t.servoAngle,
        }),
      })
      const body = (await res.json()) as { ok: boolean; error?: string; status?: number }
      if (!body.ok) throw new Error(body.error ?? `Webhook responded ${body.status ?? res.status}`)
      setDispatch({ state: 'sent', at: Date.now(), test })
      onDispatchedRef.current?.({ test, ok: true, title: test ? 'Test alert — Solar Tracker' : r.title, message: prescriptiveAction(r.case) })
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Webhook failed'
      setDispatch({ state: 'error', message })
      onDispatchedRef.current?.({ test, ok: false, title: test ? 'Test alert — Solar Tracker' : r.title, message })
    }
  }

  const sendAlertRef = useRef(sendAlert)
  sendAlertRef.current = sendAlert
  useEffect(() => {
    if (!soilingConfirmed || !autoAlert || !webhookUrl) return
    if (Date.now() - lastAlertRef.current < ALERT_COOLDOWN_MS) return
    lastAlertRef.current = Date.now()
    try { window.sessionStorage.setItem(LAST_ALERT_SESSION_KEY, String(lastAlertRef.current)) } catch {}
    void sendAlertRef.current(false)
  }, [soilingConfirmed, autoAlert, webhookUrl])

  const style = CASE_STYLE[result.case]
  const Icon = style.icon
  const isSoiling = result.case === 'soiling'

  const rules: { id: DiagnosticCase; label: string; rule: string }[] = [
    { id: 'low-light', label: 'Case 1 · Low Sunlight / Cloud Cover', rule: `Ambient < ${LOW_LUX_THRESHOLD} lx` },
    {
      id: 'misaligned',
      label: 'Case 2 · Angular Misalignment',
      rule: `|servo − recommended| > ${ANGLE_TOLERANCE_DEG}°`,
    },
    {
      id: 'soiling',
      label: 'Case 3 · Particulate Dust Soiling',
      rule: isCurrentRatioMode
        ? `Ambient > ${HIGH_LUX_THRESHOLD} lx, aligned, current deficit > ${CURRENT_DEFICIT_THRESHOLD * 100}%`
        : `Ambient > ${HIGH_LUX_THRESHOLD} lx, aligned, V deficit > ${VOLTAGE_DEFICIT_THRESHOLD * 100}%`,
    },
  ]

  return (
    <Card className={cn(isSoiling && 'ring-2 ring-destructive')}>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-1">
          <CardTitle className="flex items-center gap-2">
            <Microscope className="size-4" aria-hidden="true" />
            Soiling vs. Angle Deficit Diagnostic
          </CardTitle>
          <CardDescription className="text-pretty">
            {isCurrentRatioMode
              ? 'Compares the main panel current against a clean reference cell (normalized to your clean baseline), BH1750 ambient lux, and servo alignment to isolate dust soiling from low light or tilt error.'
              : 'Compares the expected clear-sky PV voltage against measured voltage, ambient lux and servo alignment to isolate the cause of an energy shortfall.'}
          </CardDescription>
        </div>
      </CardHeader>

      <CardContent className="flex flex-col gap-6">
        <div
          role={isSoiling ? 'alert' : 'status'}
          aria-live={isSoiling ? 'assertive' : 'polite'}
          className={cn('flex items-start gap-3 rounded-lg border p-4', style.banner)}
        >
          <Icon
            className={cn('mt-0.5 size-5 shrink-0', style.icon_, result.case === 'misaligned' && 'animate-pulse')}
            aria-hidden="true"
          />
          <div className="flex flex-col gap-1">
            <p className={cn('text-pretty font-semibold', isSoiling && 'text-destructive')}>{result.title}</p>
            <p className="text-pretty text-sm text-muted-foreground">{result.detail}</p>
            {result.case === 'misaligned' && (
              <p className="text-xs text-muted-foreground">
                {autoGimbal
                  ? canTilt
                    ? `Gimbal correcting → TILT:${Math.round(recommendedAngle ?? 0)}`
                    : 'Gimbal auto-correction waiting for a serial link.'
                  : 'Gimbal auto-correction is off.'}
              </p>
            )}
          </div>
        </div>

        {!simulated && isCurrentRatioMode && (
          <div className="flex flex-col gap-2 rounded-lg border border-dashed bg-muted/20 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col gap-1">
              <p className="text-sm font-medium">
                Clean baseline ratio:{' '}
                <span className="font-mono tabular-nums">
                  {solar.baseline !== null ? solar.baseline.toFixed(3) : 'not set'}
                </span>
              </p>
              <p className="text-xs text-muted-foreground">
                Do this when both panels are clean, in bright light, under the same kind of light you will test with
              </p>
              {solar.baselineReason && (
                <p className="text-xs text-muted-foreground" aria-live="polite">
                  {solar.baselineReason}
                </p>
              )}
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <Button
                size="sm"
                variant="secondary"
                disabled={!solar.canSetBaseline}
                onClick={() => solar.setCleanBaseline()}
              >
                Set clean baseline
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={solar.baseline === null}
                onClick={() => solar.clearCleanBaseline()}
              >
                Clear baseline
              </Button>
            </div>
          </div>
        )}

        {isCurrentRatioMode ? (
          <dl className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            <Metric
              label="Soiling index"
              value={result.soilingIndex === null ? '—' : result.soilingIndex.toFixed(2)}
              emphasis={result.currentDeficit !== null && result.currentDeficit > CURRENT_DEFICIT_THRESHOLD}
              hint={solar.effectiveBaseline !== null ? `Baseline ${solar.effectiveBaseline.toFixed(2)}` : 'No baseline'}
            />
            <Metric
              label="Main / ref current"
              value={`${telemetry.current === null ? '—' : Math.round(telemetry.current)} / ${telemetry.refCurrent === null ? '—' : Math.round(telemetry.refCurrent)} mA`}
            />
            <Metric
              label="Output loss"
              value={pct(result.powerLoss)}
              emphasis={result.currentDeficit !== null && result.currentDeficit > CURRENT_DEFICIT_THRESHOLD}
              hint={`Current deficit ${pct(result.currentDeficit)}`}
            />
            <Metric
              label="PV voltage (under load)"
              value={telemetry.voltage === null ? '—' : `${telemetry.voltage.toFixed(2)} V`}
            />
            <Metric
              label="Ambient light (BH1750)"
              value={telemetry.lux === null ? '—' : `${Math.round(telemetry.lux).toLocaleString('en-IN')} lx`}
            />
            <Metric
              label="Angle error"
              value={result.angleError === null ? '—' : `${result.angleError > 0 ? '+' : ''}${result.angleError.toFixed(0)}°`}
              emphasis={result.angleError !== null && Math.abs(result.angleError) > ANGLE_TOLERANCE_DEG}
              hint={recommendedAngle === null ? undefined : `Target ${Math.round(recommendedAngle)}°`}
            />
          </dl>
        ) : (
          <dl className="grid grid-cols-2 gap-3 md:grid-cols-5">
            <Metric label="Expected clear-sky" value={expectedVoltage > 0 ? `${expectedVoltage.toFixed(2)} V` : '—'} />
            <Metric label="Measured PV" value={telemetry.voltage === null ? '—' : `${telemetry.voltage.toFixed(2)} V`} />
            <Metric
              label="Voltage deficit"
              value={pct(result.voltageDeficit)}
              emphasis={result.voltageDeficit !== null && result.voltageDeficit > VOLTAGE_DEFICIT_THRESHOLD}
              hint={`Est. power loss ${pct(result.powerLoss)}`}
            />
            <Metric
              label="Ambient light (BH1750)"
              value={telemetry.lux === null ? '—' : `${Math.round(telemetry.lux).toLocaleString('en-IN')} lx`}
            />
            <Metric
              label="Angle error"
              value={result.angleError === null ? '—' : `${result.angleError > 0 ? '+' : ''}${result.angleError.toFixed(0)}°`}
              emphasis={result.angleError !== null && Math.abs(result.angleError) > ANGLE_TOLERANCE_DEG}
              hint={recommendedAngle === null ? undefined : `Target ${Math.round(recommendedAngle)}°`}
            />
          </dl>
        )}

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="flex flex-col gap-3 rounded-lg border bg-muted/30 p-4">
            <span className="text-sm font-medium">Decision rules</span>
            <ol className="flex flex-col gap-2">
              {rules.map((rule) => {
                const active = result.case === rule.id
                return (
                  <li
                    key={rule.id}
                    className={cn(
                      'flex items-center justify-between gap-3 rounded-md border px-3 py-2 text-sm',
                      active ? (rule.id === 'soiling' ? 'border-destructive bg-destructive/10' : 'border-primary bg-primary/10') : 'border-transparent',
                    )}
                  >
                    <span className="flex flex-col">
                      <span className="font-medium">{rule.label}</span>
                      <span className="font-mono text-xs text-muted-foreground">{rule.rule}</span>
                    </span>
                    <span className={cn('text-xs font-medium', active ? 'text-foreground' : 'text-muted-foreground')}>
                      {active ? 'Matched' : '—'}
                    </span>
                  </li>
                )
              })}
            </ol>
            <ToggleRow
              id={autoGimbalId}
              label="Auto-tilt gimbal on misalignment"
              checked={autoGimbal}
              onCheckedChange={setAutoGimbal}
            />
            {simulated && (
              <div className="flex flex-col gap-2 border-t pt-3">
                <label htmlFor={simSoilingId} className="flex items-center justify-between text-sm font-medium">
                  Simulated dust soiling
                  <span className="font-mono text-xs text-muted-foreground">{simulatedSoiling}% current deficit</span>
                </label>
                <input
                  id={simSoilingId}
                  type="range"
                  min={0}
                  max={60}
                  step={1}
                  value={simulatedSoiling}
                  onChange={(e) => onSimulatedSoilingChange(Number(e.target.value))}
                  className="w-full accent-primary"
                />
              </div>
            )}
          </div>

          <div className="flex flex-col gap-3 rounded-lg border bg-muted/30 p-4">
            <span className="flex items-center gap-2 text-sm font-medium">
              <Webhook className="size-4" aria-hidden="true" />
              Alert webhook · IFTTT / Blynk
            </span>
            <form
              className="flex flex-col gap-2 sm:flex-row"
              onSubmit={(e) => {
                e.preventDefault()
                saveUrl()
              }}
            >
              <label htmlFor={webhookUrlId} className="sr-only">
                Webhook URL
              </label>
              <Input
                id={webhookUrlId}
                type="url"
                inputMode="url"
                placeholder="https://maker.ifttt.com/trigger/panel_dirty/json/with/key/…"
                value={draftUrl}
                onChange={(e) => setDraftUrl(e.target.value)}
                className="font-mono text-xs"
              />
              <Button type="submit" variant="outline" disabled={draftUrl.trim() === webhookUrl}>
                Save
              </Button>
            </form>
            <p className="text-xs text-muted-foreground">
              Sends a JSON POST (<code className="font-mono">value1–3</code> plus readings) via the server when soiling
              is confirmed. At most one automatic alert per 10 minutes. The URL is stored only in this browser.
            </p>
            <ToggleRow
              id={autoAlertId}
              label="Auto-send on soiling alert"
              checked={autoAlert}
              onCheckedChange={setAutoAlert}
            />
            <div className="flex flex-wrap items-center gap-3">
              <Button
                variant={isSoiling ? 'destructive' : 'secondary'}
                size="sm"
                disabled={!webhookUrl || dispatch.state === 'sending'}
                onClick={() => void sendAlert(!isSoiling)}
              >
                {dispatch.state === 'sending' ? (
                  <Loader2 data-icon="inline-start" className="animate-spin" aria-hidden="true" />
                ) : (
                  <Send data-icon="inline-start" aria-hidden="true" />
                )}
                {isSoiling ? 'Send alert now' : 'Send test alert'}
              </Button>
              <span className="text-xs text-muted-foreground" aria-live="polite">
                {!webhookUrl
                  ? 'No webhook configured.'
                  : dispatch.state === 'sent'
                    ? `${dispatch.test ? 'Test' : 'Alert'} delivered ${new Date(dispatch.at).toLocaleTimeString('en-IN', { hour12: false })}`
                    : dispatch.state === 'error'
                      ? <span className="text-destructive">{dispatch.message}</span>
                      : 'Ready.'}
              </span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function Metric({ label, value, hint, emphasis }: { label: string; value: string; hint?: string; emphasis?: boolean }) {
  return (
    <div className="ln-glass flex flex-col gap-0.5 rounded-xl border p-3">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className={cn('whitespace-nowrap font-mono text-base font-semibold tabular-nums sm:text-lg', emphasis && 'text-destructive')}>{value}</dd>
      {hint && <dd className="text-xs text-muted-foreground">{hint}</dd>}
    </div>
  )
}

function ToggleRow({
  id,
  label,
  checked,
  onCheckedChange,
}: {
  id: string
  label: string
  checked: boolean
  onCheckedChange: (checked: boolean) => void
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <label htmlFor={id} className="text-sm">
        {label}
      </label>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onCheckedChange(!checked)}
        className={cn(
          'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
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
