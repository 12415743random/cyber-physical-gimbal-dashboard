export const SERIAL_BAUD_RATE = 9600
export const VOLTAGE_RANGE: readonly [number, number] = [0, 25]
export const LUX_LOG_MAX = 5
export const SERVO_RANGE: readonly [number, number] = [0, 90]
export const STALE_MS = 5000

export interface PanelProfile {
  id: PanelProfileId
  label: string
  iscMa: number
  loadOhms: number
  vCal: number
}

export type PanelProfileId = '12v-5w' | '6v-5w' | '12v-10w'

export const PANEL_PROFILES: Record<PanelProfileId, PanelProfile> = {
  '12v-5w': { id: '12v-5w', label: '12V 5W', iscMa: 300, loadOhms: 22, vCal: 9.0 },
  '6v-5w': { id: '6v-5w', label: '6V 5W', iscMa: 900, loadOhms: 3.3, vCal: 5.0 },
  '12v-10w': { id: '12v-10w', label: '12V 10W', iscMa: 620, loadOhms: 10, vCal: 9.0 },
}

export const DEFAULT_PANEL_PROFILE: PanelProfileId = '12v-10w'
export const SIM_REF_ISC_MA = 150
export const simCleanRatio = (profile: PanelProfileId) => PANEL_PROFILES[profile].iscMa / SIM_REF_ISC_MA

export interface Telemetry {
  fw: number | null
  voltage: number | null
  /** Main panel current via INA219 #1 (bus 0, 0x40), mA. */
  current: number | null
  /** Clean reference cell short-circuit current via INA219 #2 (bus 1, 0x40), mA. */
  refCurrent: number | null
  lux: number | null
  servoAngle: number | null
}

export type TelemetryKey = keyof Telemetry

export const TELEMETRY_KEYS: readonly TelemetryKey[] = ['fw', 'voltage', 'current', 'refCurrent', 'lux', 'servoAngle']

export const EMPTY_TELEMETRY: Telemetry = {
  fw: null,
  voltage: null,
  current: null,
  refCurrent: null,
  lux: null,
  servoAngle: null,
}

export const EMPTY_KEY_LAST_SEEN: Record<TelemetryKey, number | null> = {
  fw: null,
  voltage: null,
  current: null,
  refCurrent: null,
  lux: null,
  servoAngle: null,
}

const finiteOrNull = (value: unknown) => (typeof value === 'number' && Number.isFinite(value) ? value : null)

/** Returns known telemetry keys present as finite numbers in one JSON line. */
export function presentKeys(line: string): TelemetryKey[] {
  const trimmed = line.trim()
  if (!trimmed.startsWith('{')) return []
  try {
    const raw = JSON.parse(trimmed) as Record<string, unknown>
    return TELEMETRY_KEYS.filter((key) => finiteOrNull(raw[key]) !== null)
  } catch {
    return []
  }
}

/**
 * Parses one newline-delimited JSON frame such as
 * {"fw":2,"voltage":6.1,"current":480,"refCurrent":150,"lux":84000,"servoAngle":28}.
 * Missing keys keep their previous value so firmware can send partial frames.
 * Lines starting with # are diagnostic messages and return null.
 */
export function parseTelemetryLine(line: string, previous: Telemetry): Telemetry | null {
  const trimmed = line.trim()
  if (!trimmed.startsWith('{')) return null
  try {
    const raw = JSON.parse(trimmed) as Record<string, unknown>
    const fw = finiteOrNull(raw.fw)
    const voltage = finiteOrNull(raw.voltage)
    const current = finiteOrNull(raw.current)
    const refCurrent = finiteOrNull(raw.refCurrent)
    const lux = finiteOrNull(raw.lux)
    const servoAngle = finiteOrNull(raw.servoAngle)
    if (fw === null && voltage === null && current === null && refCurrent === null && lux === null && servoAngle === null) {
      return null
    }
    return {
      fw: fw ?? previous.fw,
      voltage: voltage ?? previous.voltage,
      current: current ?? previous.current,
      refCurrent: refCurrent ?? previous.refCurrent,
      lux: lux ?? previous.lux,
      servoAngle: servoAngle ?? previous.servoAngle,
    }
  } catch {
    return null
  }
}

export const clampServo = (angle: number) => Math.min(SERVO_RANGE[1], Math.max(SERVO_RANGE[0], Math.round(angle)))

export const formatTiltCommand = (angle: number) => `TILT:${clampServo(angle)}\n`

export const luxToFraction = (lux: number) => Math.min(1, Math.max(0, Math.log10(Math.max(lux, 1)) / LUX_LOG_MAX))

export interface SimulationInputs {
  /** Plane-of-array irradiance on the panel, W/m². */
  poa: number
  /** Global horizontal irradiance seen by the ambient light sensor, W/m². */
  ghi: number
  /** Simulated particulate soiling, as a 0–1 fractional loss of light/current. */
  soiling?: number
  /** Selected panel/load profile for simulated current and loaded terminal voltage. */
  panelProfile?: PanelProfileId
}

const PANEL_VOC = 21.6
const LUMINOUS_EFFICACY = 110
const SERVO_SLEW_DEG_PER_TICK = 25

/** Clean-panel Voc-style reference voltage for legacy firmware mode (W/m²). */
export function panelVoltage(poa: number) {
  if (poa <= 0) return 0
  const ramp = Math.min(1, poa / 5)
  const raw = PANEL_VOC * (1 + 0.045 * Math.log(Math.max(poa, 1) / 1000))
  return Math.min(VOLTAGE_RANGE[1], Math.max(0, raw * ramp))
}

/**
 * Emulates firmware v2 telemetry: a PV panel under a fixed resistive load with INA219 main current,
 * a clean short-circuited reference cell on the same tilting plate, a BH1750 lux sensor (~110 lm/W
 * daylight efficacy), and a hobby servo with limited slew rate.
 */
export function simulateTelemetry(
  inputs: SimulationInputs,
  commandedAngle: number,
  previous: Telemetry,
  noise: () => number = () => Math.random() - 0.5,
): Telemetry {
  const poa = Math.max(0, inputs.poa)
  const soilingFactor = 1 - Math.min(1, Math.max(0, inputs.soiling ?? 0))
  const profile = PANEL_PROFILES[inputs.panelProfile ?? DEFAULT_PANEL_PROFILE]
  const current =
    poa === 0 ? 0 : Math.max(0, profile.iscMa * (poa / 1000) * soilingFactor * (1 + noise() * 0.01))
  const refCurrent = poa === 0 ? 0 : Math.max(0, SIM_REF_ISC_MA * (poa / 1000) * (1 + noise() * 0.01))
  const voltage = Math.min(VOLTAGE_RANGE[1], Math.max(0, (current / 1000) * profile.loadOhms))
  const lux = Math.max(0, inputs.ghi * LUMINOUS_EFFICACY * (1 + noise() * 0.02))

  const prevAngle = previous.servoAngle ?? commandedAngle
  const delta = commandedAngle - prevAngle
  const step = Math.sign(delta) * Math.min(Math.abs(delta), SERVO_SLEW_DEG_PER_TICK)

  return {
    fw: 2,
    voltage,
    current,
    refCurrent,
    lux,
    servoAngle: prevAngle + step,
  }
}
