'use client'

import { CheckCircle2, XCircle } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useSolar } from '@/components/solar/solar-provider'
import { PageIntro } from '@/components/solar/page-intro'
import { CollapsibleSection } from '@/components/solar/collapsible-section'
import { ScenarioPresetBar } from '@/components/solar/scenario-controls'
import { SoilingDiagnostic } from '@/components/dashboard/soiling-diagnostic'

export function DiagnosticsView() {
  const {
    link,
    expectedVoltage,
    recommendedAngle,
    canSend,
    simulated,
    simulatedSoiling,
    setSimulatedSoiling,
    alerts,
    recordAlert,
    soilingConfirmed,
  } = useSolar()

  return (
    <>
      <PageIntro eyebrow="04 / Soiling Diagnostics & Alerts" title="Root-cause engine & webhook dispatch">
        Main panel current is compared against a clean reference cell normalized to your captured baseline. A
        sustained current deficit under bright light with a correctly aligned panel points to dust — and triggers a
        prescriptive maintenance alert.
      </PageIntro>

      <SoilingDiagnostic
        telemetry={link.telemetry}
        expectedVoltage={expectedVoltage}
        recommendedAngle={recommendedAngle}
        lastCommand={link.lastCommand}
        canTilt={canSend}
        onAutoTilt={link.sendTilt}
        simulated={simulated}
        simulatedSoiling={simulatedSoiling}
        onSimulatedSoilingChange={setSimulatedSoiling}
        onDispatched={recordAlert}
        confirmed={soilingConfirmed}
      />

      <CollapsibleSection
        tag="Presets"
        title="Faculty viva scenario cards"
        subtitle="Full scenario cards for Clear-Sky, Overcast, and Dust Soiling (quick buttons stay in the header)."
      >
        <ScenarioPresetBar variant="full" />
      </CollapsibleSection>

      <CollapsibleSection
        tag="Log"
        title={`Alert dispatch history (${alerts.length})`}
        subtitle="Session webhook delivery log for IFTTT / Blynk notifications."
      >
        {alerts.length === 0 ? (
          <p className="text-sm text-muted-foreground">No alerts dispatched yet this session.</p>
        ) : (
          <ul className="flex flex-col divide-y">
            {alerts.map((a) => (
              <li key={a.id} className="flex items-start gap-3 py-3 text-sm first:pt-0 last:pb-0">
                {a.ok ? (
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-chart-2" aria-label="Delivered" />
                ) : (
                  <XCircle className="mt-0.5 size-4 shrink-0 text-destructive" aria-label="Failed" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="font-medium">
                    {a.title}
                    {a.test && (
                      <span className="ml-2 rounded border px-1 font-mono text-[10px] uppercase text-muted-foreground">
                        test
                      </span>
                    )}
                  </p>
                  <p className={cn('text-muted-foreground', !a.ok && 'text-destructive')}>{a.message}</p>
                </div>
                <time className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground" dateTime={new Date(a.at).toISOString()}>
                  {new Date(a.at).toLocaleTimeString('en-IN', { hour12: false })}
                </time>
              </li>
            ))}
          </ul>
        )}
      </CollapsibleSection>
    </>
  )
}
