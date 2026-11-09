/**
 * Diffuse Sky View-Factor Tilt Optimization Model.
 *
 * Decides the servo angle for a single-axis-in-plane tracker (panel faces the solar azimuth)
 * from cloud cover and the balance of beam (DNI) vs. diffuse (DHI) irradiance:
 *
 *  - CLEAR:   cloud < 50 % and DNI ≥ DHI  → servo = clear-sky optimal tilt (90° − elevation)
 *  - DIFFUSE: cloud > 70 % and DHI > DNI  → servo flattened to 10° (allowed band 0°–12°)
 *             to maximise the isotropic sky view factor F = (1 + cos β) / 2
 *  - TRANSITIONAL: everything in between → servo blended by the diffuse fraction DHI / (DNI + DHI)
 *  - STOWED: sun below the horizon → 0°
 */

const DEG = Math.PI / 180

export const DIFFUSE_SERVO_ANGLE = 10
export const DIFFUSE_SERVO_RANGE: readonly [number, number] = [0, 12]
export const CLEAR_CLOUD_THRESHOLD = 50
export const OVERCAST_CLOUD_THRESHOLD = 70
const GROUND_ALBEDO = 0.2
const SOLAR_CONSTANT = 1353

export type SkyRegime = 'clear' | 'diffuse' | 'transitional' | 'stowed'

export interface IrradianceSample {
  /** Total cloud cover, 0–100 %. */
  cloudCover: number
  /** Direct normal irradiance, W/m². */
  dni: number
  /** Diffuse horizontal irradiance, W/m². */
  dhi: number
}

export interface ServoDecision {
  regime: SkyRegime
  /** Recommended servo tilt from horizontal in degrees. */
  servoAngle: number
  /** Share of diffuse in DNI + DHI, 0–1. */
  diffuseFraction: number
  /** Isotropic sky view factor at the recommended angle, 0–1. */
  skyViewFactor: number
  /** Plane-of-array irradiance at the recommended angle, W/m². */
  poaRecommended: number
  /** Plane-of-array irradiance if the panel blindly followed the clear-sky tilt, W/m². */
  poaClearSkyTilt: number
  /** Plane-of-array irradiance of a fixed flat panel, W/m². */
  poaFlat: number
}

export const skyViewFactor = (tiltDeg: number) => (1 + Math.cos(tiltDeg * DEG)) / 2

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

/**
 * Isotropic (Liu–Jordan) transposition for a panel tilted β toward the solar azimuth.
 * Because the panel lies in the sun's vertical plane, the angle of incidence is |zenith − β|.
 */
export function planeOfArrayIrradiance(tiltDeg: number, elevationDeg: number, { dni, dhi }: IrradianceSample) {
  if (elevationDeg <= 0) return 0
  const zenith = 90 - elevationDeg
  const beam = dni * Math.max(0, Math.cos((zenith - tiltDeg) * DEG))
  const ghi = dni * Math.sin(elevationDeg * DEG) + dhi
  const diffuse = dhi * skyViewFactor(tiltDeg)
  const reflected = ghi * GROUND_ALBEDO * ((1 - Math.cos(tiltDeg * DEG)) / 2)
  return beam + diffuse + reflected
}

export function classifySky({ cloudCover, dni, dhi }: IrradianceSample, isDaylight: boolean): SkyRegime {
  if (!isDaylight) return 'stowed'
  if (cloudCover < CLEAR_CLOUD_THRESHOLD && dni >= dhi) return 'clear'
  if (cloudCover > OVERCAST_CLOUD_THRESHOLD && dhi > dni) return 'diffuse'
  return 'transitional'
}

export function recommendServo(
  sample: IrradianceSample,
  elevationDeg: number,
  clearSkyTilt: number | null,
): ServoDecision {
  const isDaylight = clearSkyTilt !== null && elevationDeg > 0
  const regime = classifySky(sample, isDaylight)
  const total = sample.dni + sample.dhi
  const diffuseFraction = total > 0 ? sample.dhi / total : 0

  let servoAngle = 0
  if (regime === 'clear') servoAngle = clearSkyTilt as number
  else if (regime === 'diffuse') servoAngle = DIFFUSE_SERVO_ANGLE
  else if (regime === 'transitional') {
    const tilt = clearSkyTilt as number
    servoAngle = (1 - diffuseFraction) * tilt + diffuseFraction * DIFFUSE_SERVO_ANGLE
  }
  servoAngle = clamp(servoAngle, 0, 90)

  return {
    regime,
    servoAngle,
    diffuseFraction,
    skyViewFactor: skyViewFactor(servoAngle),
    poaRecommended: planeOfArrayIrradiance(servoAngle, elevationDeg, sample),
    poaClearSkyTilt: isDaylight ? planeOfArrayIrradiance(clearSkyTilt as number, elevationDeg, sample) : 0,
    poaFlat: planeOfArrayIrradiance(0, elevationDeg, sample),
  }
}

/**
 * Synthetic irradiance for the weather simulator.
 * Clear-sky DNI from Meinel (1976) with Kasten–Young air mass; global attenuation from
 * Kasten–Czeplak (1980) GHI = GHIclear · (1 − 0.75·c^3.4); beam transmittance ≈ 1 − c².
 */
export function simulateIrradiance(elevationDeg: number, cloudCover: number): IrradianceSample {
  const c = clamp(cloudCover, 0, 100) / 100
  if (elevationDeg <= 0) return { cloudCover, dni: 0, dhi: 0 }
  const zenith = 90 - elevationDeg
  const airMass = 1 / (Math.cos(zenith * DEG) + 0.50572 * Math.pow(96.07995 - zenith, -1.6364))
  const dniClear = SOLAR_CONSTANT * Math.pow(0.7, Math.pow(airMass, 0.678))
  const sinEl = Math.sin(elevationDeg * DEG)
  const ghiClear = 1.1 * dniClear * sinEl
  const ghi = ghiClear * (1 - 0.75 * Math.pow(c, 3.4))
  const dni = dniClear * (1 - c * c)
  const dhi = Math.max(0, ghi - dni * sinEl)
  return { cloudCover, dni, dhi }
}

export const REGIME_LABEL: Record<SkyRegime, string> = {
  clear: 'Clear-Sky · DNI dominant',
  diffuse: 'Overcast · DHI dominant',
  transitional: 'Transitional · blended',
  stowed: 'Night · stowed',
}

/* ---------------------------- Open-Meteo client ---------------------------- */

export interface OpenMeteoHourly {
  time: string[]
  cloud_cover: (number | null)[]
  direct_normal_irradiance: (number | null)[]
  diffuse_radiation: (number | null)[]
}

export interface OpenMeteoResponse {
  hourly: OpenMeteoHourly
  error?: boolean
  reason?: string
}

export function buildOpenMeteoUrl(latitude: number, longitude: number, date: string, utcOffset: number) {
  // Route dates older than 5 days to the archive API; otherwise use the forecast API.
  const dateMs = new Date(`${date}T00:00:00Z`).getTime()
  const cutoffMs = Date.now() - 5 * 24 * 60 * 60 * 1000
  const baseUrl =
    dateMs < cutoffMs
      ? 'https://archive-api.open-meteo.com/v1/archive'
      : 'https://api.open-meteo.com/v1/forecast'

  // Always request GMT so timestamps are UTC hours 0–23 regardless of location.
  // We shift them into local time ourselves using utcOffset in toHourlySamples().
  const params = new URLSearchParams({
    latitude: latitude.toFixed(4),
    longitude: longitude.toFixed(4),
    hourly: 'cloud_cover,direct_normal_irradiance,diffuse_radiation',
    timezone: 'GMT',
    start_date: date,
    end_date: date,
  })
  return `${baseUrl}?${params.toString()}`
}

export async function fetchOpenMeteo(url: string): Promise<OpenMeteoResponse> {
  const res = await fetch(url)
  const body = (await res.json()) as OpenMeteoResponse
  if (!res.ok || body.error) throw new Error(body.reason ?? `Open-Meteo request failed (${res.status})`)
  return body
}

/** Converts the API payload into 25 hourly samples (indices 0–24) in local time.
 *  Open-Meteo is requested with timezone=GMT so timestamps are UTC hours 0–23.
 *  We shift each timestamp by utcOffset to map it to the correct local hour slot.
 *  Index 24 is a copy of index 0 of the following day (wrapped midnight) so that
 *  linear interpolation between 23:00 and 23:59 does not flatline.
 */
export function toHourlySamples(data: OpenMeteoResponse, utcOffset = 0): IrradianceSample[] {
  const { time, cloud_cover, direct_normal_irradiance, diffuse_radiation } = data.hourly
  const samples: IrradianceSample[] = Array.from({ length: 25 }, () => ({ cloudCover: 0, dni: 0, dhi: 0 }))
  time.forEach((stamp, i) => {
    const utcHour = Number(stamp.slice(11, 13))
    if (Number.isNaN(utcHour)) return
    // Shift UTC hour by utcOffset; wrap into 0–23 local range.
    const localHour = ((Math.round(utcHour + utcOffset) % 24) + 24) % 24
    samples[localHour] = {
      cloudCover: cloud_cover[i] ?? 0,
      dni: direct_normal_irradiance[i] ?? 0,
      dhi: diffuse_radiation[i] ?? 0,
    }
  })
  // Index 24: wrap midnight so the 23:xx interpolation has a valid upper bound.
  samples[24] = { ...samples[0] }
  return samples
}

/** Linear interpolation between hourly samples for a fractional local hour. */
export function sampleAt(samples: IrradianceSample[], hour: number): IrradianceSample {
  const h0 = clamp(Math.floor(hour), 0, samples.length - 1)
  const h1 = Math.min(samples.length - 1, h0 + 1)
  const t = clamp(hour - h0, 0, 1)
  const a = samples[h0]
  const b = samples[h1]
  return {
    cloudCover: a.cloudCover + (b.cloudCover - a.cloudCover) * t,
    dni: a.dni + (b.dni - a.dni) * t,
    dhi: a.dhi + (b.dhi - a.dhi) * t,
  }
}
