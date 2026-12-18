'use client'

import { useSolar } from '@/components/solar/solar-provider'
import { LoadingBlock, PageIntro } from '@/components/solar/page-intro'
import { ScenarioPresetBar } from '@/components/solar/scenario-controls'
import { LocationControls } from '@/components/dashboard/location-controls'
import { KpiCards } from '@/components/dashboard/kpi-cards'
import { PanelDiagram } from '@/components/dashboard/panel-diagram'
import { HardwarePanel, LUX_TICKS, VOLTAGE_TICKS, formatLux } from '@/components/dashboard/hardware-panel'
import { RadialGauge } from '@/components/dashboard/radial-gauge'
import { SunEventsStrip } from '@/components/dashboard/sun-events-strip'
import { VOLTAGE_RANGE, luxToFraction } from '@/lib/hardware-telemetry'
import { compassDirection } from '@/lib/solar-position'

const ANGLE_TICKS = [0, 15, 30, 45, 60, 75, 90].map((v) => ({ fraction: v / 90, label: String(v) }))

export function StudioView() {
  const {
    location,
    setLocation,
    localDateTime,
    setOverride,
    override,
    controlsKey,
    reset,
    derived,
    link,
    targetAngle,
    simulated,
    simulatedSoiling,
    diagnostic,
    expectedVoltage,
    isCurrentRatioMode,
    goLive,
    isSimulation,
  } = useSolar()
  const { telemetry } = link

  const servo = telemetry.servoAngle ?? targetAngle ?? undefined
  const deficitForTwin = diagnostic.voltageDeficit ?? diagnostic.currentDeficit
  const soiling = simulated
    ? simulatedSoiling
    : diagnostic.case === 'soiling' && deficitForTwin !== null
      ? deficitForTwin * 100
      : 0

  return (
    <>
      <PageIntro eyebrow="02 / Live Gimbal & Telemetry Studio" title="Sun vector, servo twin and live sensor dials">
        Scrub the clock or move the observer. The twin below redraws the panel at the servo&apos;s actual angle, and
        every new frame from the board (or the simulator) lands on the dials.
      </PageIntro>

      <div className="flex flex-col gap-2 rounded-lg border border-dashed p-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">Jump the whole rig to a viva scenario:</p>
        <ScenarioPresetBar />
      </div>

      <LocationControls
        key={controlsKey}
        location={location}
        onLocationChange={setLocation}
        localDateTime={localDateTime}
        onDateTimeChange={setOverride}
        isLive={override === null && !isSimulation && simulatedSoiling === 0}
        onGoLive={goLive}
        onReset={reset}
      />

      {derived ? (
        <>
          <section aria-label="Live sensor dials" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <RadialGauge
              label={isCurrentRatioMode ? 'PV Voltage (under load)' : 'PV Terminal Voltage'}
              value={telemetry.voltage}
              fraction={(telemetry.voltage ?? 0) / VOLTAGE_RANGE[1]}
              formattedValue={telemetry.voltage?.toFixed(2) ?? '—'}
              unit="V DC · 0–25 V"
              ticks={VOLTAGE_TICKS}
              footnote={
                isCurrentRatioMode
                  ? {
                      label: 'Deficit',
                      value: diagnostic.currentDeficit === null ? '—' : `${(diagnostic.currentDeficit * 100).toFixed(0)}%`,
                    }
                  : { label: 'Expected', value: `${expectedVoltage.toFixed(2)} V` }
              }
            />
            <RadialGauge
              label="BH1750 Illuminance"
              value={telemetry.lux}
              fraction={telemetry.lux === null ? 0 : luxToFraction(telemetry.lux)}
              formattedValue={telemetry.lux === null ? '—' : formatLux(telemetry.lux)}
              unit="lux · I2C 0x23"
              ticks={LUX_TICKS}
              colorClass="text-chart-5"
            />
            <RadialGauge
              label="Sun Elevation"
              value={derived.position.elevation}
              fraction={Math.max(0, derived.position.elevation) / 90}
              formattedValue={derived.position.elevation.toFixed(1)}
              unit="degrees α"
              ticks={ANGLE_TICKS}
              colorClass="text-chart-3"
              footnote={{
                label: 'Azimuth',
                value: `${derived.position.azimuth.toFixed(1)}° ${compassDirection(derived.position.azimuth)}`,
              }}
            />
            <RadialGauge
              label="Servo Tilt"
              value={servo ?? null}
              fraction={(servo ?? 0) / 90}
              formattedValue={servo === undefined ? '—' : servo.toFixed(0)}
              unit="degrees β · GPIO18"
              ticks={ANGLE_TICKS}
              colorClass="text-chart-2"
              footnote={{ label: 'Target', value: derived.decision?.regime === 'stowed' ? 'Stow' : targetAngle === null ? '—' : `${targetAngle}°` }}
            />
          </section>

          <PanelDiagram
            position={derived.position}
            servoAngle={servo}
            cloudCover={derived.currentSample?.cloudCover ?? null}
            soiling={soiling}
            regime={derived.decision?.regime ?? null}
            daylightMinutes={derived.events.daylightMinutes}
          />

          <SunEventsStrip events={derived.events} position={derived.position} />
          <KpiCards position={derived.position} decision={derived.decision} />
          <HardwarePanel />
        </>
      ) : (
        <LoadingBlock />
      )}
    </>
  )
}
