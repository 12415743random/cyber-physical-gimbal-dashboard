export const SERIAL_BAUD_RATE = 9600
export const VOLTAGE_RANGE: readonly [number, number] = [0, 25]
export const LUX_LOG_MAX = 5
export const SERVO_RANGE: readonly [number, number] = [0, 90]

export interface Telemetry {
  voltage: number | null
  lux: number | null
  servoAngle: number | null
}

export const EMPTY_TELEMETRY: Telemetry = { voltage: null, lux: null, servoAngle: null }

const finiteOrNull = (value: unknown) => (typeof value === 'number' && Number.isFinite(value) ? value : null)

/**
 * Parses one newline-delimited JSON frame such as {"voltage": 13.8, "lux": 840, "servoAngle": 28}.
 * Missing keys keep their previous value so firmware can send partial frames.
 */
export function parseTelemetryLine(line: string, previous: Telemetry): Telemetry | null {
  const trimmed = line.trim()
  if (!trimmed.startsWith('{')) return null
  try {
    const raw = JSON.parse(trimmed) as Record<string, unknown>
    const voltage = finiteOrNull(raw.voltage)
    const lux = finiteOrNull(raw.lux)
    const servoAngle = finiteOrNull(raw.servoAngle)
    if (voltage === null && lux === null && servoAngle === null) return null
    return {
      voltage: voltage ?? previous.voltage,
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
  /** Simulated particulate soiling, as a 0–1 fractional loss of terminal voltage. */
  soiling?: number
}

const PANEL_VOC = 21.6
const LUMINOUS_EFFICACY = 110
const SERVO_SLEW_DEG_PER_TICK = 25

/** Clean-panel terminal voltage for a given plane-of-array irradiance (W/m²). */
export function panelVoltage(poa: number) {
  if (poa <= 0) return 0
  const ramp = Math.min(1, poa / 50)
  const raw = PANEL_VOC * (1 + 0.045 * Math.log(Math.max(poa, 1) / 1000))
  return Math.min(VOLTAGE_RANGE[1], Math.max(0, raw * ramp))
}

/**
 * Emulates a 12 V-nominal PV module (Voc 21.6 V, logarithmic irradiance response),
 * a GL5528 LDR lux sensor (~110 lm/W daylight efficacy) and a hobby servo with limited slew rate.
 */
export function simulateTelemetry(
  inputs: SimulationInputs,
  commandedAngle: number,
  previous: Telemetry,
  noise: () => number = () => Math.random() - 0.5,
): Telemetry {
  const poa = Math.max(0, inputs.poa)
  const soilingFactor = 1 - Math.min(1, Math.max(0, inputs.soiling ?? 0))
  const clean = panelVoltage(poa)
  const voltage = clean === 0 ? 0 : Math.max(0, (clean + noise() * 0.15) * soilingFactor)
  const lux = Math.max(0, inputs.ghi * LUMINOUS_EFFICACY * (1 + noise() * 0.02))

  const current = previous.servoAngle ?? commandedAngle
  const delta = commandedAngle - current
  const step = Math.sign(delta) * Math.min(Math.abs(delta), SERVO_SLEW_DEG_PER_TICK)

  return {
    voltage: Math.min(VOLTAGE_RANGE[1], voltage),
    lux,
    servoAngle: current + step,
  }
}
