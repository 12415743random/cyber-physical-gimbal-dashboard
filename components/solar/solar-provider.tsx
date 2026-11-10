'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import useSWR from 'swr'
import {
  getHourlySeries,
  getSolarPosition,
  getSunEvents,
  localToUtc,
  type HourlyPoint,
  type Location,
} from '@/lib/solar-position'
import {
  buildOpenMeteoUrl,
  fetchOpenMeteo,
  planeOfArrayIrradiance,
  recommendServo,
  sampleAt,
  simulateIrradiance,
  toHourlySamples,
  type IrradianceSample,
} from '@/lib/diffuse-model'
import { clampServo, panelVoltage } from '@/lib/hardware-telemetry'
import { classifyDiagnostic, type DiagnosticResult } from '@/lib/soiling-diagnostics'
import { useHardwareLink } from '@/hooks/use-hardware-link'
import { DEFAULT_LOCATION, type AdaptivePoint, type LocalDateTime } from '@/lib/dashboard-types'
import type { WeatherMode } from '@/components/dashboard/weather-model-panel'

const pad = (n: number) => String(n).padStart(2, '0')

function toLocalDateTime(instant: Date, utcOffset: number): LocalDateTime {
  const shifted = new Date(instant.getTime() + utcOffset * 3_600_000)
  return {
    date: `${shifted.getUTCFullYear()}-${pad(shifted.getUTCMonth() + 1)}-${pad(shifted.getUTCDate())}`,
    time: `${pad(shifted.getUTCHours())}:${pad(shifted.getUTCMinutes())}`,
  }
}

function parseLocalDateTime({ date, time }: LocalDateTime) {
  const [year, month, day] = date.split('-').map(Number)
  const [hour, minute] = time.split(':').map(Number)
  return { year, monthIndex: month - 1, day, hour, minute }
}

export type ScenarioId = 'A' | 'B' | 'C'

export interface Scenario {
  id: ScenarioId
  name: string
  short: string
  time: string
  cloud: number
  soiling: number
  /** Forces the simulated LDR reading, in lux. */
  lux: number | null
  spec: string
}

export const SCENARIOS: Scenario[] = [
  {
    id: 'A',
    name: 'Clear-Sky Direct Tracking',
    short: 'Clear-Sky',
    time: '11:00',
    cloud: 12,
    soiling: 0,
    lux: null,
    spec: '11:00 AM · 12% clouds · clean',
  },
  {
    id: 'B',
    name: 'Overcast Diffuse Flattening',
    short: 'Overcast',
    time: '13:00',
    cloud: 88,
    soiling: 0,
    lux: null,
    spec: '1:00 PM · 88% clouds · 10° flat tilt',
  },
  {
    id: 'C',
    name: 'Particulate Dust Soiling Alert',
    short: 'Dust Soiling',
    time: '12:00',
    cloud: 12,
    soiling: 38,
    lux: 900,
    spec: '12:00 PM · 900 lux · 38% V drop',
  },
]

const LUMINOUS_EFFICACY = 110
const AUTO_SYNC_MIN_INTERVAL_MS = 2000
/** Rolling telemetry buffer: the newest hour at one frame per second. Oldest samples drop off first. */
export const MAX_HISTORY = 3600

export interface TelemetryRecord {
  at: number
  date: string
  time: string
  voltage: number | null
  lux: number | null
  servoAngle: number | null
  elevation: number
  azimuth: number
  clearSkyTilt: number | null
  recommendedAngle: number | null
  regime: string
  cloudCover: number | null
  dni: number | null
  dhi: number | null
  expectedVoltage: number
  diagnostic: string
}

export interface AlertEntry {
  id: number
  at: number
  test: boolean
  ok: boolean
  title: string
  message: string
}

function useSolarState() {
  const [location, setLocationRaw] = useState<Location>(DEFAULT_LOCATION)
  const [now, setNow] = useState<Date | null>(null)
  const [override, setOverrideRaw] = useState<LocalDateTime | null>(null)
  const [controlsKey, setControlsKey] = useState(0)
  const [weatherMode, setWeatherModeRaw] = useState<WeatherMode>('live')
  const [simulatedCloud, setSimulatedCloudRaw] = useState(10)
  const [simulated, setSimulated] = useState(true)
  const [autoSync, setAutoSync] = useState(true)
  const [simulatedSoiling, setSimulatedSoilingRaw] = useState(0)
  const [luxOverride, setLuxOverride] = useState<number | null>(null)
  const [activeScenario, setActiveScenario] = useState<ScenarioId | null>(null)
  const [history, setHistory] = useState<TelemetryRecord[]>([])
  const [alerts, setAlerts] = useState<AlertEntry[]>([])
  const alertIdRef = useRef(0)
  const activeScenarioRef = useRef<ScenarioId | null>(null)
  activeScenarioRef.current = activeScenario

  useEffect(() => {
    setNow(new Date())
    const id = window.setInterval(() => setNow(new Date()), 30_000)
    return () => window.clearInterval(id)
  }, [])

  const leaveScenario = useCallback(() => {
    if (activeScenarioRef.current !== null) {
      activeScenarioRef.current = null
      setSimulatedSoilingRaw(0)
    }
    setActiveScenario(null)
    setLuxOverride(null)
  }, [])

  const setLocation = useCallback(
    (value: Location) => {
      leaveScenario()
      setLocationRaw(value)
    },
    [leaveScenario],
  )

  const setOverride = useCallback(
    (value: LocalDateTime | null) => {
      leaveScenario()
      setOverrideRaw(value)
    },
    [leaveScenario],
  )
  const setWeatherMode = useCallback(
    (mode: WeatherMode) => {
      leaveScenario()
      if (mode === 'live') setSimulatedSoilingRaw(0)
      setWeatherModeRaw(mode)
    },
    [leaveScenario],
  )
  const setSimulatedCloud = useCallback(
    (value: number) => {
      leaveScenario()
      setSimulatedCloudRaw(value)
    },
    [leaveScenario],
  )
  const setSimulatedSoiling = useCallback(
    (value: number) => {
      leaveScenario()
      setSimulatedSoilingRaw(value)
    },
    [leaveScenario],
  )

  const localDateTime = override ?? (now ? toLocalDateTime(now, location.utcOffset) : null)

  const weatherUrl = localDateTime
    ? buildOpenMeteoUrl(location.latitude, location.longitude, localDateTime.date, location.utcOffset)
    : null
  const weather = useSWR(weatherUrl, fetchOpenMeteo, {
    revalidateOnFocus: false,
    refreshInterval: 15 * 60_000,
    shouldRetryOnError: false,
  })
  const liveSamples = useMemo(
    () => (weather.data ? toHourlySamples(weather.data, location.utcOffset) : null),
    [weather.data, location.utcOffset],
  )
  const isSimulation = weatherMode === 'simulation'

  const derived = useMemo(() => {
    if (!localDateTime) return null
    const { year, monthIndex, day, hour, minute } = parseLocalDateTime(localDateTime)
    if ([year, monthIndex, day, hour, minute].some(Number.isNaN)) return null
    const instant = localToUtc(year, monthIndex, day, hour, minute, location.utcOffset)
    const position = getSolarPosition(instant, location)
    const currentHour = hour + minute / 60
    const series = getHourlySeries(year, monthIndex, day, location)

    const sampleForHour = (point: HourlyPoint): IrradianceSample => {
      if (isSimulation) return simulateIrradiance(point.elevation, simulatedCloud)
      // Fall back to simulated irradiance when live data is unavailable (e.g. future
      // solstice date, archive miss, or network error) so servo angles never go null.
      return liveSamples
        ? liveSamples[Math.min(liveSamples.length - 1, Math.floor(point.hour))]
        : simulateIrradiance(point.elevation, simulatedCloud)
    }

    const adaptive: AdaptivePoint[] = series.map((point) => {
      const sample = sampleForHour(point)
      const decision = recommendServo(sample, point.elevation, point.optimalTilt)
      return {
        ...point,
        ...sample,
        regime: decision.regime,
        servoAngle: decision.regime === 'stowed' ? null : decision.servoAngle,
      }
    })

    const currentSample: IrradianceSample = isSimulation
      ? simulateIrradiance(position.elevation, simulatedCloud)
      : liveSamples
        ? sampleAt(liveSamples, currentHour)
        : simulateIrradiance(position.elevation, simulatedCloud)
    const decision = recommendServo(currentSample, position.elevation, position.optimalTilt)
    const expectedClearSkyPoa = planeOfArrayIrradiance(
      decision?.servoAngle ?? position.optimalTilt ?? 0,
      position.elevation,
      simulateIrradiance(position.elevation, 0),
    )

    return {
      expectedClearSkyPoa,
      position,
      events: getSunEvents(year, monthIndex, day, location),
      series: adaptive,
      currentHour,
      currentSample,
      decision,
    }
  }, [localDateTime, location, isSimulation, simulatedCloud, liveSamples])

  const recommendedAngle = derived?.decision?.servoAngle ?? null
  const targetAngle = recommendedAngle === null ? 0 : clampServo(recommendedAngle)

  // Keep a stable ref to the last known servo angle so we can compute
  // simulationInputs BEFORE calling useHardwareLink (avoids stale-on-first-render).
  const servoAngleRef = useRef<number | null>(null)
  const simulationInputsRef = useRef<{ poa: number; ghi: number }>({ poa: 0, ghi: 0 })

  // Compute simulationInputs ahead of useHardwareLink so the hook reads the
  // correct POA on the very first render instead of the { poa: 0, ghi: 0 } stub.
  const actualPoa = derived
    ? planeOfArrayIrradiance(servoAngleRef.current ?? targetAngle ?? 0, derived.position.elevation, derived.currentSample)
    : 0
  const simulationInputs = {
    poa: actualPoa,
    ghi: luxOverride !== null ? luxOverride / LUMINOUS_EFFICACY : (derived?.decision?.poaFlat ?? 0),
  }
  simulationInputsRef.current = simulationInputs

  const onHardwareConnected = useCallback(() => setSimulated(false), [])
  const link = useHardwareLink(simulated, {
    ...simulationInputs,
    soiling: simulated ? simulatedSoiling / 100 : 0,
  }, { ready: derived !== null, initialAngle: targetAngle, onConnected: onHardwareConnected })
  const { status, telemetry, sendTilt } = link

  // Keep servoAngleRef current for the next render's simulationInputs computation.
  servoAngleRef.current = telemetry.servoAngle

  const canSend = (status === 'connected' || status === 'simulated') && recommendedAngle !== null
  const expectedVoltage = panelVoltage(derived?.expectedClearSkyPoa ?? 0)

  const lastSyncRef = useRef<{ angle: number; at: number } | null>(null)
  useEffect(() => {
    if (!autoSync || !canSend) return
    const last = lastSyncRef.current
    const now = Date.now()
    if (last && last.angle === targetAngle) return
    const wait = last ? Math.max(0, AUTO_SYNC_MIN_INTERVAL_MS - (now - last.at)) : 0
    const id = window.setTimeout(() => {
      lastSyncRef.current = { angle: targetAngle, at: Date.now() }
      sendTilt(targetAngle)
    }, wait)
    return () => window.clearTimeout(id)
  }, [autoSync, canSend, targetAngle, sendTilt])

  useEffect(() => {
    lastSyncRef.current = null
  }, [status])

  const rawDiagnostic: DiagnosticResult = useMemo(
    () =>
      classifyDiagnostic({
        measuredVoltage: telemetry.voltage,
        expectedVoltage,
        lux: telemetry.lux,
        actualAngle: telemetry.servoAngle,
        recommendedAngle: targetAngle,
      }),
    [telemetry, expectedVoltage, targetAngle],
  )

  const SOILING_CONFIRM_MS = 3000
  const [soilingConfirmed, setSoilingConfirmed] = useState(() => rawDiagnostic.case === 'soiling')
  useEffect(() => {
    if (rawDiagnostic.case !== 'soiling') {
      setSoilingConfirmed(false)
      return
    }
    if (activeScenario === 'C') {
      setSoilingConfirmed(true)
      return
    }
    const id = window.setTimeout(() => setSoilingConfirmed(true), SOILING_CONFIRM_MS)
    return () => window.clearTimeout(id)
  }, [rawDiagnostic.case, activeScenario])

  const diagnostic: DiagnosticResult =
    rawDiagnostic.case === 'soiling' && !soilingConfirmed
      ? { ...rawDiagnostic, case: 'inconclusive' as const, shouldDispatchAlert: false, title: 'Telemetry Inconclusive — Monitoring', detail: `Soiling signature detected — confirming over ${SOILING_CONFIRM_MS / 1000} s to rule out passing shadows.` }
      : rawDiagnostic

  const snapshotRef = useRef({ derived, localDateTime, expectedVoltage, diagnostic, targetAngle })
  snapshotRef.current = { derived, localDateTime, expectedVoltage, diagnostic, targetAngle }

  useEffect(() => {
    if (link.lastUpdate === null) return
    const s = snapshotRef.current
    if (!s.derived || !s.localDateTime) return
    const record: TelemetryRecord = {
      at: link.lastUpdate,
      date: s.localDateTime.date,
      time: s.localDateTime.time,
      voltage: telemetry.voltage,
      lux: telemetry.lux,
      servoAngle: telemetry.servoAngle,
      elevation: s.derived.position.elevation,
      azimuth: s.derived.position.azimuth,
      clearSkyTilt: s.derived.position.optimalTilt,
      recommendedAngle: s.targetAngle,
      regime: s.derived.decision?.regime ?? 'unknown',
      cloudCover: s.derived.currentSample?.cloudCover ?? null,
      dni: s.derived.currentSample?.dni ?? null,
      dhi: s.derived.currentSample?.dhi ?? null,
      expectedVoltage: s.expectedVoltage,
      diagnostic: s.diagnostic.case,
    }
    setHistory((prev) => [...prev.slice(-(MAX_HISTORY - 1)), record])
  }, [link.lastUpdate, telemetry])

  const applyScenario = useCallback(
    (id: ScenarioId) => {
      const scenario = SCENARIOS.find((s) => s.id === id)
      if (!scenario) return
      const base = now ? toLocalDateTime(now, location.utcOffset) : null
      const today = base?.date ?? new Date().toISOString().slice(0, 10)
      setOverrideRaw({ date: today, time: scenario.time })
      setWeatherModeRaw('simulation')
      setSimulatedCloudRaw(scenario.cloud)
      setSimulatedSoilingRaw(scenario.soiling)
      setLuxOverride(scenario.lux)
      if (status !== 'connected') setSimulated(true)
      setAutoSync(true)
      setActiveScenario(id)
      activeScenarioRef.current = id
      setControlsKey((key) => key + 1)
      // Immediately snap servo to the scenario's recommended angle
      const [year, monthIndex, day] = today.split('-').map(Number)
      const [scenHour, scenMinute] = scenario.time.split(':').map(Number)
      const scenInstant = localToUtc(year, monthIndex - 1, day, scenHour, scenMinute, location.utcOffset)
      const scenPos = getSolarPosition(scenInstant, { latitude: location.latitude, longitude: location.longitude, utcOffset: location.utcOffset })
      const scenSample = simulateIrradiance(scenPos.elevation, scenario.cloud)
      const scenDecision = recommendServo(scenSample, scenPos.elevation, scenPos.optimalTilt)
      const scenServoAngle = clampServo(scenDecision.servoAngle)
      lastSyncRef.current = { angle: scenServoAngle, at: Date.now() }
      void sendTilt(scenServoAngle, true, {
        poa: scenDecision.poaRecommended,
        ghi: scenario.lux !== null ? scenario.lux / LUMINOUS_EFFICACY : scenDecision.poaFlat,
        soiling: scenario.soiling / 100,
      })    },
    [now, location, status, sendTilt],
  )

  const goLive = useCallback(() => {
    leaveScenario()
    setOverrideRaw(null)
    setWeatherModeRaw('live')
    setSimulatedSoilingRaw(0)
  }, [leaveScenario])

  const reset = useCallback(() => {
    setLocationRaw(DEFAULT_LOCATION)
    setOverrideRaw(null)
    setWeatherModeRaw('live')
    setSimulatedCloudRaw(10)
    setSimulatedSoilingRaw(0)
    leaveScenario()
    setControlsKey((key) => key + 1)
  }, [leaveScenario])

  const recordAlert = useCallback((entry: Omit<AlertEntry, 'id' | 'at'>) => {
    alertIdRef.current += 1
    const next: AlertEntry = { ...entry, id: alertIdRef.current, at: Date.now() }
    setAlerts((prev) => [next, ...prev].slice(0, 50))
  }, [])

  const isWeatherFallback = !isSimulation && !liveSamples && !weather.isLoading
  const isDateOutOfForecastRange = !isSimulation && weatherUrl === null

  return {
    location,
    setLocation,
    localDateTime,
    override,
    setOverride,
    controlsKey,
    weatherMode,
    setWeatherMode,
    isSimulation,
    simulatedCloud,
    setSimulatedCloud,
    weather,
    derived,
    simulated,
    setSimulated,
    autoSync,
    setAutoSync,
    simulatedSoiling,
    setSimulatedSoiling,
    link,
    recommendedAngle: targetAngle,
    targetAngle: targetAngle,
    canSend,
    expectedVoltage,
    diagnostic,
    soilingConfirmed,
    history,
    clearHistory: () => setHistory([]),
    alerts,
    recordAlert,
    activeScenario,
    applyScenario,
    goLive,
    reset,
    isWeatherFallback,
    isDateOutOfForecastRange,
  }
}

export type SolarState = ReturnType<typeof useSolarState>

const SolarContext = createContext<SolarState | null>(null)

export function SolarProvider({ children }: { children: React.ReactNode }) {
  const state = useSolarState()
  return <SolarContext.Provider value={state}>{children}</SolarContext.Provider>
}

export function useSolar() {
  const ctx = useContext(SolarContext)
  if (!ctx) throw new Error('useSolar must be used inside <SolarProvider>')
  return ctx
}
