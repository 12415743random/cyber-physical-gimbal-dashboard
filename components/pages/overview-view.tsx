'use client'

import Link from 'next/link'
import { ArrowRight, CloudSun, Cpu, Radio, ServerCog, ShieldAlert, Sun } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { REGIME_LABEL } from '@/lib/diffuse-model'
import { useSolar } from '@/components/solar/solar-provider'
import { ScenarioPresetBar } from '@/components/solar/scenario-controls'
import { PageIntro } from '@/components/solar/page-intro'
import { NAV_ITEMS } from '@/components/shell/nav-items'

const LAYERS = [
  {
    icon: CloudSun,
    tag: 'L1 · Cloud',
    title: 'Open-Meteo Forecast API',
    body: 'Hourly DNI, DHI and cloud-cover for the observer coordinates, cached with SWR.',
  },
  {
    icon: Sun,
    tag: 'L2 · Model',
    title: 'NOAA / Spencer Sun Vector',
    body: 'Declination, equation of time and refraction-corrected elevation/azimuth every 30 s.',
  },
  {
    icon: ServerCog,
    tag: 'L3 · Edge Logic',
    title: 'Diffuse Sky View-Factor',
    body: 'Liu–Jordan POA transposition picks direct tracking vs. a flat 10° diffuse tilt.',
  },
  {
    icon: Radio,
    tag: 'L4 · Link',
    title: 'Web Serial @ 9600 baud',
    body: 'Browser streams TILT:<deg> commands and parses V/LUX/ANGLE telemetry lines.',
  },
  {
    icon: Cpu,
    tag: 'L5 · Hardware',
    title: 'Arduino + SG90 Gimbal',
    body: 'Servo actuates the PV panel; voltage divider and LDR report back to the dashboard.',
  },
  {
    icon: ShieldAlert,
    tag: 'L6 · Diagnostics',
    title: 'Soiling Root-Cause Engine',
    body: 'Compares measured vs. expected voltage to flag dust, misalignment or low light.',
  },
]

export function OverviewView() {
  const { derived, targetAngle, link, diagnostic, expectedVoltage, history } = useSolar()

  const kpis = [
    { label: 'Sun elevation', value: derived ? `${derived.position.elevation.toFixed(1)}°` : '—' },
    { label: 'Sun azimuth', value: derived ? `${derived.position.azimuth.toFixed(1)}°` : '—' },
    { label: 'Sky regime', value: derived?.decision ? REGIME_LABEL[derived.decision.regime] : '—' },
    { label: 'Servo target', value: targetAngle === null ? '—' : `${targetAngle}°` },
    { label: 'PV voltage', value: link.telemetry.voltage === null ? '—' : `${link.telemetry.voltage.toFixed(2)} V` },
    { label: 'Expected', value: `${expectedVoltage.toFixed(2)} V` },
    { label: 'Diagnostic', value: diagnostic.case },
    { label: 'Samples', value: String(history.length) },
  ]

  return (
    <>
      <PageIntro eyebrow="01 / Overview & Architecture" title="Edge-Intelligent Angle & Efficiency Optimizer">
        Solar-Step fuses a physics-based sun-position model with live weather to decide, every 30 seconds, the tilt that
        maximises plane-of-array irradiance — then drives a real servo gimbal over USB and audits the panel for soiling.
      </PageIntro>

      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border md:grid-cols-4">
        {kpis.map((k) => (
          <div key={k.label} className="flex flex-col gap-1 bg-card p-4">
            <dt className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">{k.label}</dt>
            <dd className="font-mono text-xl font-semibold capitalize tabular-nums">{k.value}</dd>
          </div>
        ))}
      </dl>

      <section className="flex flex-col gap-3" aria-labelledby="viva-heading">
        <div className="flex items-end justify-between gap-4">
          <h3 id="viva-heading" className="text-lg font-semibold tracking-tight">
            Faculty viva demo presets
          </h3>
          <p className="hidden text-xs text-muted-foreground md:block">One click sets clock, clouds, soiling and lux.</p>
        </div>
        <ScenarioPresetBar variant="full" />
      </section>

      <section className="flex flex-col gap-3" aria-labelledby="arch-heading">
        <h3 id="arch-heading" className="text-lg font-semibold tracking-tight">
          Cyber-physical system architecture
        </h3>
        <ol className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {LAYERS.map((layer, i) => {
            const Icon = layer.icon
            return (
              <li key={layer.tag}>
                <Card className="h-full">
                  <CardContent className="flex h-full flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <span className="flex size-9 items-center justify-center rounded-md bg-primary/15 text-primary">
                        <Icon className="size-4" aria-hidden="true" />
                      </span>
                      <span className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
                        {layer.tag}
                      </span>
                    </div>
                    <p className="font-medium">{layer.title}</p>
                    <p className="text-sm leading-relaxed text-muted-foreground">{layer.body}</p>
                    {i < LAYERS.length - 1 && (
                      <p className="mt-auto font-mono text-[11px] text-muted-foreground">
                        → feeds {LAYERS[i + 1].tag.split(' · ')[0]}
                      </p>
                    )}
                  </CardContent>
                </Card>
              </li>
            )
          })}
        </ol>
      </section>

      <section className="grid gap-3 md:grid-cols-2 xl:grid-cols-5" aria-label="Explore modules">
        {NAV_ITEMS.slice(1).map((item) => {
          const Icon = item.icon
          return (
            <Link
              key={item.href}
              href={item.href}
              className="group flex items-center gap-3 rounded-lg border bg-card p-4 transition-colors hover:border-primary/60"
            >
              <Icon className="size-4 text-primary" aria-hidden="true" />
              <span className="text-sm font-medium">{item.short}</span>
              <ArrowRight
                className="ml-auto size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          )
        })}
      </section>
    </>
  )
}
