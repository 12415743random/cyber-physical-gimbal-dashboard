import type { TelemetryRecord } from '@/components/solar/solar-provider'
import type { AdaptivePoint } from '@/lib/dashboard-types'

const cell = (value: string | number | null | undefined, digits = 2) => {
  if (value === null || value === undefined) return ''
  if (typeof value === 'number') return Number.isFinite(value) ? value.toFixed(digits) : ''
  return /[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value
}

export function buildTelemetryCsv(history: TelemetryRecord[], series: AdaptivePoint[] | null, meta: string[]) {
  const lines: string[] = meta.map((m) => `# ${m}`)
  lines.push(
    [
      'timestamp_iso',
      'sim_date',
      'sim_time',
      'pv_voltage_v',
      'ldr_lux',
      'servo_angle_deg',
      'sun_elevation_deg',
      'sun_azimuth_deg',
      'clear_sky_tilt_deg',
      'recommended_tilt_deg',
      'sky_regime',
      'cloud_cover_pct',
      'dni_wm2',
      'dhi_wm2',
      'expected_voltage_v',
      'diagnostic',
      'main_current_ma',
      'ref_current_ma',
      'soiling_index',
    ].join(','),
  )
  for (const r of history) {
    const isCurrentRatio = (r.fw != null && r.fw >= 2) || r.current != null || r.refCurrent != null
    lines.push(
      [
        new Date(r.at).toISOString(),
        r.date,
        r.time,
        cell(r.voltage),
        cell(r.lux, 0),
        cell(r.servoAngle, 1),
        cell(r.elevation),
        cell(r.azimuth),
        cell(r.clearSkyTilt),
        cell(r.recommendedAngle, 0),
        r.regime,
        cell(r.cloudCover, 0),
        cell(r.dni, 1),
        cell(r.dhi, 1),
        isCurrentRatio ? '' : cell(r.expectedVoltage),
        r.diagnostic,
        cell(r.current, 1),
        cell(r.refCurrent, 1),
        cell(r.soilingIndex, 3),
      ].join(','),
    )
  }
  if (series) {
    lines.push('')
    lines.push('# 24-hour trajectory')
    lines.push('hour,sun_elevation_deg,sun_azimuth_deg,clear_sky_tilt_deg,servo_angle_deg,sky_regime,cloud_cover_pct,dni_wm2,dhi_wm2')
    for (const p of series) {
      lines.push(
        [
          cell(p.hour, 0),
          cell(p.elevation),
          cell(p.azimuth),
          cell(p.optimalTilt),
          cell(p.servoAngle, 0),
          p.regime,
          cell(p.cloudCover, 0),
          cell(p.dni, 1),
          cell(p.dhi, 1),
        ].join(','),
      )
    }
  }
  return lines.join('\n')
}

export function downloadText(filename: string, text: string) {
  const blob = new Blob([text], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}
