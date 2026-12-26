'use client'

import { useSolar } from '@/components/solar/solar-provider'
import { LoadingBlock, PageIntro } from '@/components/solar/page-intro'
import { CollapsibleSection } from '@/components/solar/collapsible-section'
import { WeatherModelPanel } from '@/components/dashboard/weather-model-panel'
import { ElevationTiltChart } from '@/components/dashboard/elevation-tilt-chart'
import { IrradianceChart } from '@/components/dashboard/irradiance-chart'
import { HourlyTable } from '@/components/dashboard/hourly-table'
import { WeeklyForecast } from '@/components/dashboard/weekly-forecast'

export function WeatherView() {
  const { derived, weatherMode, setWeatherMode, simulatedCloud, setSimulatedCloud, weather, isSimulation, location, localDateTime, isWeatherFallback, isDateOutOfForecastRange } =
    useSolar()

  return (
    <>
      <PageIntro eyebrow="03 / Weather & 24-Hr Trajectory" title="Diffuse sky view-factor model">
        Open-Meteo DNI and DHI are transposed onto the panel plane. Under heavy cloud the diffuse component dominates, so
        the gimbal flattens to ~10° to maximise its view of the sky dome.
      </PageIntro>

      {derived ? (
        <>
          <WeatherModelPanel
            mode={weatherMode}
            onModeChange={setWeatherMode}
            simulatedCloud={simulatedCloud}
            onSimulatedCloudChange={setSimulatedCloud}
            sample={derived.currentSample}
            decision={derived.decision}
            clearSkyTilt={derived.position.optimalTilt}
            isLoading={weather.isLoading}
            error={weather.error ? (weather.error as Error).message : null}
            onRetry={() => weather.mutate()}
            isFallback={isWeatherFallback}
            isDateOutOfRange={isDateOutOfForecastRange}
          />
          <div className="grid gap-6 xl:grid-cols-2">
            <div className="min-w-0">
              <ElevationTiltChart data={derived.series} currentHour={derived.currentHour} date={localDateTime?.date ?? ''} />
            </div>
            <div className="min-w-0">
              <IrradianceChart data={derived.series} currentHour={derived.currentHour} isSimulation={isSimulation} isFallback={isWeatherFallback} />
            </div>
          </div>
          <CollapsibleSection
            tag="24-Hour Table"
            title="Daylight hourly servo schedule"
            subtitle="Hour-by-hour elevation, DNI, DHI, cloud %, sky regime, and recommended servo tilt angle."
          >
            <HourlyTable data={derived.series} />
          </CollapsibleSection>

          <CollapsibleSection
            tag="7-Day Forecast"
            title="7-day solar radiation outlook"
            subtitle="Daily radiation trends and cloud cover forecast from Open-Meteo for the selected location."
          >
            <WeeklyForecast latitude={location.latitude} longitude={location.longitude} date={localDateTime?.date} />
          </CollapsibleSection>
        </>
      ) : (
        <LoadingBlock />
      )}
    </>
  )
}
