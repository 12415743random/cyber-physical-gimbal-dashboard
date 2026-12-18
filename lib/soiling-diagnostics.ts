export const LOW_LUX_THRESHOLD = 300
export const HIGH_LUX_THRESHOLD = 600
export const ANGLE_TOLERANCE_DEG = 10
export const VOLTAGE_DEFICIT_THRESHOLD = 0.25
export const CURRENT_DEFICIT_THRESHOLD = 0.15
export const MIN_REF_CURRENT_MA = 5
export const SOILING_CONFIRM_MS_SIM = 3000
export const SOILING_CONFIRM_MS_HARDWARE = 10000

export type DiagnosticCase = 'awaiting' | 'low-light' | 'misaligned' | 'soiling' | 'inconclusive' | 'nominal'

export interface DiagnosticInputs {
  measuredVoltage: number | null
  expectedVoltage: number
  lux: number | null
  actualAngle: number | null
  recommendedAngle: number | null
  /** Firmware version (2+ enables current-ratio mode even if a sensor fails). */
  fw?: number | null
  /** Main panel current (mA) from INA219 #1. */
  current?: number | null
  /** Clean reference cell short-circuit current (mA) from INA219 #2. */
  refCurrent?: number | null
  /** Clean baseline ratio (main current ÷ reference current). */
  baseline?: number | null
}

export interface DiagnosticResult {
  case: DiagnosticCase
  title: string
  detail: string
  /** Fractional shortfall of measured vs. expected voltage (0–1), null in current-ratio mode or when undefined. */
  voltageDeficit: number | null
  /** Normalized current ratio vs. clean baseline ((current / refCurrent) / baseline). */
  soilingIndex: number | null
  /** Fractional current shortfall vs. clean baseline (0–1), null when undefined. */
  currentDeficit: number | null
  /** Estimated power loss assuming a fixed resistive load (P ∝ I² or P ∝ V²). */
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
  fw = null,
  current = null,
  refCurrent = null,
  baseline = null,
}: DiagnosticInputs): DiagnosticResult {
  const angleError = actualAngle !== null && recommendedAngle !== null ? actualAngle - recommendedAngle : null
  const isCurrentRatioMode = (fw != null && fw >= 2) || current != null || refCurrent != null

  if (isCurrentRatioMode) {
    const canComputeIndex =
      current !== null && refCurrent !== null && refCurrent >= MIN_REF_CURRENT_MA && baseline !== null && baseline > 0
    const soilingIndex = canComputeIndex ? (current / refCurrent) / baseline : null
    const currentDeficit = soilingIndex === null ? null : Math.max(0, 1 - soilingIndex)
    const powerLoss =
      soilingIndex === null ? null : Math.max(0, Math.min(1, 1 - Math.min(1, soilingIndex) ** 2))
    const base = { voltageDeficit: null, soilingIndex, currentDeficit, powerLoss, angleError }

    if (lux === null || current === null) {
      return {
        ...base,
        case: 'awaiting',
        title: 'Awaiting telemetry',
        detail:
          current === null
            ? 'Main current sensor not reporting.'
            : 'Connect hardware or enable Simulated Hardware Mode to start diagnostics.',
      }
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

    if (refCurrent === null) {
      return {
        ...base,
        case: 'inconclusive',
        title: 'Reference cell required',
        detail: 'Connect the reference cell INA219 (bus 1, 0x40) to measure soiling index.',
      }
    }

    if (refCurrent < MIN_REF_CURRENT_MA) {
      return {
        ...base,
        case: 'low-light',
        title: 'Reference cell current too low',
        detail: `Reference cell ${refCurrent.toFixed(1)} mA is below ${MIN_REF_CURRENT_MA} mA — insufficient light for a reliable current ratio.`,
      }
    }

    if (baseline === null || baseline <= 0) {
      return {
        ...base,
        case: 'inconclusive',
        title: 'Press Set clean baseline while both panels are clean',
        detail: 'Capture a 10-frame clean baseline ratio (main ÷ reference current) before diagnosing soiling.',
      }
    }

    const index = soilingIndex!
    const deficit = currentDeficit!

    if (deficit > CURRENT_DEFICIT_THRESHOLD + 1e-9 && lux > HIGH_LUX_THRESHOLD) {
      return {
        ...base,
        case: 'soiling',
        title: 'Particulate Dust Soiling Deficit Detected — Clean Panel Immediately',
        detail: `Bright ambient light (${Math.round(lux).toLocaleString('en-IN')} lx) and aligned gimbal, yet soiling index is ${index.toFixed(2)} (${(deficit * 100).toFixed(0)}% deficit vs clean baseline).`,
      }
    }

    if (deficit > CURRENT_DEFICIT_THRESHOLD + 1e-9) {
      return {
        ...base,
        case: 'inconclusive',
        title: 'Deficit under marginal light',
        detail: `Current is ${(deficit * 100).toFixed(0)}% low (soiling index ${index.toFixed(2)}) — deficit under marginal light (${LOW_LUX_THRESHOLD}–${HIGH_LUX_THRESHOLD} lx); waiting for brighter conditions to confirm soiling.`,
      }
    }

    return {
      ...base,
      case: 'nominal',
      title: 'Panel operating nominally',
      detail: `Soiling index ${index.toFixed(2)} is within ${(CURRENT_DEFICIT_THRESHOLD * 100).toFixed(0)}% of the clean baseline and the gimbal is aligned.`,
    }
  }

  // Legacy firmware fallback (fw, current, and refCurrent are all null/undefined).
  const ratio = measuredVoltage !== null && expectedVoltage > 0 ? measuredVoltage / expectedVoltage : null
  const voltageDeficit = ratio === null ? null : Math.max(0, 1 - ratio)
  const powerLoss = ratio === null ? null : Math.max(0, 1 - Math.min(1, ratio) ** 2)
  const base = { voltageDeficit, soilingIndex: null, currentDeficit: null, powerLoss, angleError }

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
