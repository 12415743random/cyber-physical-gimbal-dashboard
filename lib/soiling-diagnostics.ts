export const LOW_LUX_THRESHOLD = 300
export const HIGH_LUX_THRESHOLD = 600
export const ANGLE_TOLERANCE_DEG = 10
export const VOLTAGE_DEFICIT_THRESHOLD = 0.25

export type DiagnosticCase = 'awaiting' | 'low-light' | 'misaligned' | 'soiling' | 'inconclusive' | 'nominal'

export interface DiagnosticInputs {
  measuredVoltage: number | null
  expectedVoltage: number
  lux: number | null
  actualAngle: number | null
  recommendedAngle: number | null
}

export interface DiagnosticResult {
  case: DiagnosticCase
  title: string
  detail: string
  /** Fractional shortfall of measured vs. expected voltage (0–1), null when undefined. */
  voltageDeficit: number | null
  /** Estimated power loss assuming a fixed resistive load (P ∝ V²). */
  powerLoss: number | null
  angleError: number | null
  /** Whether this result should trigger an alert dispatch. */
  shouldDispatchAlert?: boolean
}

export function classifyDiagnostic({
  measuredVoltage,
  expectedVoltage,
  lux,
  actualAngle,
  recommendedAngle,
}: DiagnosticInputs): DiagnosticResult {
  const angleError = actualAngle !== null && recommendedAngle !== null ? actualAngle - recommendedAngle : null
  const ratio = measuredVoltage !== null && expectedVoltage > 0 ? measuredVoltage / expectedVoltage : null
  const voltageDeficit = ratio === null ? null : Math.max(0, 1 - ratio)
  const powerLoss = ratio === null ? null : Math.max(0, 1 - Math.min(1, ratio) ** 2)
  const base = { voltageDeficit, powerLoss, angleError }

  if (measuredVoltage === null || lux === null) {
    return { ...base, case: 'awaiting', title: 'Awaiting telemetry', detail: 'Connect hardware or enable Simulated Hardware Mode to start diagnostics.' }
  }

  if (lux < LOW_LUX_THRESHOLD) {
    return {
      ...base,
      case: 'low-light',
      title: 'Low Sunlight / Cloud Cover',
      detail:
        expectedVoltage === 0
          ? 'Sun is below the horizon — no clear-sky reference available.'
          : `Ambient ${Math.round(lux)} lx is below ${LOW_LUX_THRESHOLD} lx. Voltage shortfall is attributed to irradiance, not the panel.`,
    }
  }

  if (angleError !== null && Math.abs(angleError) > ANGLE_TOLERANCE_DEG) {
    return {
      ...base,
      case: 'misaligned',
      title: 'Angular Misalignment — Auto-Tilting Gimbal',
      detail: `Servo is ${Math.abs(angleError).toFixed(0)}° ${angleError > 0 ? 'past' : 'short of'} the recommended ${recommendedAngle}° (tolerance ±${ANGLE_TOLERANCE_DEG}°).`,
    }
  }

  if (voltageDeficit === null) {
    return { ...base, case: 'inconclusive', title: 'No clear-sky reference', detail: 'Expected voltage is unavailable at the current sun position.' }
  }

  if (voltageDeficit > VOLTAGE_DEFICIT_THRESHOLD && lux > HIGH_LUX_THRESHOLD) {
    return {
      ...base,
      case: 'soiling',
      title: 'Particulate Dust Soiling Deficit Detected — Clean Panel Immediately',
      detail: `Bright ambient light (${Math.round(lux).toLocaleString('en-IN')} lx) and aligned gimbal, yet PV voltage is ${(voltageDeficit * 100).toFixed(0)}% below the clear-sky expectation.`,
    }
  }

  if (voltageDeficit > VOLTAGE_DEFICIT_THRESHOLD) {
    return {
      ...base,
      case: 'inconclusive',
      title: 'Deficit under marginal light',
      detail: `Voltage is ${(voltageDeficit * 100).toFixed(0)}% low but ambient light is between ${LOW_LUX_THRESHOLD}–${HIGH_LUX_THRESHOLD} lx — waiting for brighter conditions to confirm soiling.`,
    }
  }

  return {
    ...base,
    case: 'nominal',
    title: 'Panel operating nominally',
    detail: `Measured voltage is within ${(VOLTAGE_DEFICIT_THRESHOLD * 100).toFixed(0)}% of the clear-sky expectation and the gimbal is aligned.`,
  }
}
