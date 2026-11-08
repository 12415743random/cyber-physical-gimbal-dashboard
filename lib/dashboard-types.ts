import type { HourlyPoint, Location } from '@/lib/solar-position'
import type { IrradianceSample, SkyRegime } from '@/lib/diffuse-model'

export const DEFAULT_LOCATION: Location = { latitude: 12.9081, longitude: 77.5668, utcOffset: 5.5 }

export interface LocalDateTime {
  date: string
  time: string
}

export interface AdaptivePoint extends HourlyPoint, IrradianceSample {
  servoAngle: number | null
  regime: SkyRegime
}
