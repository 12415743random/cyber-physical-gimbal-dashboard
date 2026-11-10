/**
 * Solar position helper based on the NOAA General Solar Position calculations,
 * which use the Spencer (1971) Fourier series for the equation of time and
 * solar declination.
 *
 * Reference: https://gml.noaa.gov/grad/solcalc/solareqns.PDF
 */

const DEG = Math.PI / 180
const RAD = 180 / Math.PI
const MINUTES_PER_DAY = 1440
const MS_PER_HOUR = 3_600_000

/** Zenith used by NOAA for sunrise/sunset: 90° + 50′ (refraction + solar radius). */
const SUNRISE_ZENITH = 90.833

export interface Location {
  latitude: number
  longitude: number
  /** UTC offset in hours, e.g. 5.5 for IST. */
  utcOffset: number
}

export interface SolarPosition {
  /** Fractional year γ in radians. */
  fractionalYear: number
  /** Equation of time in minutes. */
  equationOfTime: number
  /** Solar declination δ in degrees. */
  declination: number
  /** Hour angle in degrees (negative before solar noon). */
  hourAngle: number
  /** Solar zenith angle in degrees (geometric, no refraction). */
  zenith: number
  /** Solar elevation angle in degrees, corrected for atmospheric refraction. */
  elevation: number
  /** Solar azimuth in degrees clockwise from true north (0–360). */
  azimuth: number
  /** Clear-sky optimal panel tilt from horizontal: 90° − elevation, or null when the sun is down. */
  optimalTilt: number | null
  /** Cosine efficiency of a flat (horizontal) panel relative to an ideally tilted one, 0–1. */
  horizontalEfficiency: number
  isDaylight: boolean
}

export interface SunEvents {
  /** Minutes after local midnight, or null for polar day/night. */
  sunrise: number | null
  sunset: number | null
  solarNoon: number
  daylightMinutes: number
  /** Maximum elevation reached at solar noon, in degrees. */
  maxElevation: number
}

export interface HourlyPoint {
  hour: number
  label: string
  elevation: number
  optimalTilt: number | null
  azimuth: number
}

function dayOfYear(utc: Date): number {
  const start = Date.UTC(utc.getUTCFullYear(), 0, 1)
  return Math.floor((utc.getTime() - start) / (MS_PER_HOUR * 24)) + 1
}

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
}

function normalizeDegrees(value: number): number {
  return ((value % 360) + 360) % 360
}

/** Spencer fractional year γ (radians). */
export function fractionalYear(utc: Date): number {
  const daysInYear = isLeapYear(utc.getUTCFullYear()) ? 366 : 365
  const hour = utc.getUTCHours() + utc.getUTCMinutes() / 60 + utc.getUTCSeconds() / 3600
  return ((2 * Math.PI) / daysInYear) * (dayOfYear(utc) - 1 + (hour - 12) / 24)
}

/** Spencer equation of time (minutes). */
export function equationOfTime(gamma: number): number {
  return (
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(gamma) -
      0.032077 * Math.sin(gamma) -
      0.014615 * Math.cos(2 * gamma) -
      0.040849 * Math.sin(2 * gamma))
  )
}

/** Spencer solar declination (radians). */
export function solarDeclination(gamma: number): number {
  return (
    0.006918 -
    0.399912 * Math.cos(gamma) +
    0.070257 * Math.sin(gamma) -
    0.006758 * Math.cos(2 * gamma) +
    0.000907 * Math.sin(2 * gamma) -
    0.002697 * Math.cos(3 * gamma) +
    0.00148 * Math.sin(3 * gamma)
  )
}

/** Atmospheric refraction correction (degrees) used by the NOAA solar calculator. */
function refractionCorrection(elevation: number): number {
  if (elevation > 85) return 0
  const te = Math.tan(elevation * DEG)
  let arcSeconds: number
  if (elevation > 5) {
    arcSeconds = 58.1 / te - 0.07 / te ** 3 + 0.000086 / te ** 5
  } else if (elevation > -0.575) {
    arcSeconds =
      1735 + elevation * (-518.2 + elevation * (103.4 + elevation * (-12.79 + elevation * 0.711)))
  } else {
    arcSeconds = -20.774 / te
  }
  return arcSeconds / 3600
}

export function getSolarPosition(utc: Date, { latitude, longitude }: Location): SolarPosition {
  const gamma = fractionalYear(utc)
  const eqTime = equationOfTime(gamma)
  const decl = solarDeclination(gamma)
  const lat = latitude * DEG

  const utcMinutes = utc.getUTCHours() * 60 + utc.getUTCMinutes() + utc.getUTCSeconds() / 60
  const trueSolarTime = (((utcMinutes + eqTime + 4 * longitude) % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY
  const hourAngle = trueSolarTime / 4 - 180
  const ha = hourAngle * DEG

  const cosZenith = Math.min(
    1,
    Math.max(-1, Math.sin(lat) * Math.sin(decl) + Math.cos(lat) * Math.cos(decl) * Math.cos(ha)),
  )
  const zenith = Math.acos(cosZenith) * RAD
  const geometricElevation = 90 - zenith
  const elevation = geometricElevation + refractionCorrection(geometricElevation)

  const azimuth = normalizeDegrees(
    Math.atan2(Math.sin(ha), Math.cos(ha) * Math.sin(lat) - Math.tan(decl) * Math.cos(lat)) * RAD + 180,
  )

  const isDaylight = elevation > 0
  return {
    fractionalYear: gamma,
    equationOfTime: eqTime,
    declination: decl * RAD,
    hourAngle,
    zenith,
    elevation,
    azimuth,
    optimalTilt: isDaylight ? 90 - elevation : null,
    horizontalEfficiency: isDaylight ? Math.sin(elevation * DEG) : 0,
    isDaylight,
  }
}

export function estimateUtcOffset(latitude: number, longitude: number): number {
  // Nepal: narrow longitude band 80.1–88.05 within the Indian subcontinent latitude range
  if (latitude >= 26.4 && latitude <= 30.4 && longitude >= 80.1 && longitude < 88.05 && (latitude - 26.4) + (longitude - 80.1) * 0.35 > 1.8) return 5.75
  // Pakistan
  if (latitude >= 23 && latitude <= 37.5 && longitude >= 60 && longitude < 68) return 5.0
  // India (IST) — lat 5.5–37.5, lon 68–88.05
  if (latitude >= 5.5 && latitude <= 37.5 && longitude >= 68 && longitude < 88.05) return 5.5
  // Bangladesh / Bhutan
  if (latitude >= 20.5 && latitude <= 29.5 && longitude >= 88.05 && longitude <= 92.7) return 6.0
  // Myanmar
  if (latitude >= 9.5 && latitude <= 28.5 && longitude > 92.7 && longitude <= 101.2) return 6.5
  // Tibet / China (rest of South/East Asia above 68 E)
  if (latitude >= 20 && latitude <= 55 && longitude > 101.2 && longitude <= 135) return 8.0
  return Math.min(14, Math.max(-12, Math.round(longitude / 15)))
}

export function localToUtc(
  year: number,
  monthIndex: number,
  day: number,
  hour: number,
  minute: number,
  utcOffset: number,
): Date {
  // Use setUTCFullYear to avoid Date.UTC mapping 2-digit years to 1900+year.
  const base = new Date(0)
  base.setUTCFullYear(year, monthIndex, day)
  base.setUTCHours(0, 0, 0, 0)
  return new Date(base.getTime() + (hour * 60 + minute - utcOffset * 60) * 60_000)
}

/** Sunrise, sunset and solar noon for a local calendar day (times in local minutes). */
export function getSunEvents(
  year: number,
  monthIndex: number,
  day: number,
  location: Location,
): SunEvents {
  const noonUtc = localToUtc(year, monthIndex, day, 12, 0, location.utcOffset)
  const gamma = fractionalYear(noonUtc)
  const eqTime = equationOfTime(gamma)
  const decl = solarDeclination(gamma)
  const lat = location.latitude * DEG
  const offsetMinutes = location.utcOffset * 60

  const solarNoon = 720 - 4 * location.longitude - eqTime + offsetMinutes
  const cosHa =
    Math.cos(SUNRISE_ZENITH * DEG) / (Math.cos(lat) * Math.cos(decl)) - Math.tan(lat) * Math.tan(decl)
  const solarNoonUtc = localToUtc(year, monthIndex, day, 0, solarNoon, location.utcOffset)
  const maxElevation = getSolarPosition(solarNoonUtc, location).elevation

  if (cosHa > 1) {
    return { sunrise: null, sunset: null, solarNoon, daylightMinutes: 0, maxElevation }
  }
  if (cosHa < -1) {
    return { sunrise: null, sunset: null, solarNoon, daylightMinutes: MINUTES_PER_DAY, maxElevation }
  }

  const haSunrise = Math.acos(cosHa) * RAD
  const sunrise = solarNoon - 4 * haSunrise
  const sunset = solarNoon + 4 * haSunrise
  return { sunrise, sunset, solarNoon, daylightMinutes: sunset - sunrise, maxElevation }
}

/** Hourly elevation, azimuth and optimal tilt across a local calendar day (00:00–24:00). */
export function getHourlySeries(
  year: number,
  monthIndex: number,
  day: number,
  location: Location,
): HourlyPoint[] {
  return Array.from({ length: 25 }, (_, hour) => {
    const position = getSolarPosition(localToUtc(year, monthIndex, day, hour, 0, location.utcOffset), location)
    return {
      hour,
      label: hour === 24 ? '24:00' : `${String(hour % 24).padStart(2, '0')}:00`,
      elevation: round(position.elevation, 2),
      optimalTilt: position.optimalTilt === null ? null : round(position.optimalTilt, 2),
      azimuth: round(position.azimuth, 2),
    }
  })
}

export function compassDirection(azimuth: number): string {
  const points = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW']
  return points[Math.round(normalizeDegrees(azimuth) / 22.5) % 16]
}

export function formatLocalMinutes(minutes: number | null): string {
  if (minutes === null) return '—'
  const total = ((Math.round(minutes) % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}

function round(value: number, digits: number): number {
  const factor = 10 ** digits
  return Math.round(value * factor) / factor
}
