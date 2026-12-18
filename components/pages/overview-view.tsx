'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  CloudSun,
  Cpu,
  Home,
  Lightbulb,
  Radio,
  RadioTower,
  ServerCog,
  ShieldAlert,
  Sun,
  Tractor,
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { REGIME_LABEL } from '@/lib/diffuse-model'
import { MAX_HISTORY, useSolar } from '@/components/solar/solar-provider'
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
    body: 'Browser streams TILT:<deg> commands and parses fw/V/I/Iref/lux/angle JSON telemetry.',
  },
  {
    icon: Cpu,
    tag: 'L5 · Hardware',
    title: 'ESP32 + MG996R Gimbal',
    body: 'Servo actuates the PV panel; dual INA219 sensors, reference cell, 0–25V divider, and BH1750 report back.',
  },
  {
    icon: ShieldAlert,
    tag: 'L6 · Diagnostics',
    title: 'Soiling Root-Cause Engine',
    body: 'Compares main vs. clean reference current ratio against a captured baseline to flag dust, misalignment, or low light.',
  },
]

const BLOCKS = [
  {
    id: '1',
    title: 'Hardware sensors',
    items: ['PV Panel + load resistor', '0–25V Sensor (GPIO34)', 'INA219 ×2 (main + ref)', 'Ref cell + BH1750 (0x23)'],
  },
  {
    id: '2',
    title: 'Microcontroller',
    items: ['ESP32 30-pin DevKit', 'ADC 12-bit + dual I²C buses', 'PWM Servo GPIO18', 'USB Web Serial @ 9600'],
  },
  {
    id: '3',
    title: 'Diagnostic & weather API',
    items: [
      'NOAA Sun Position',
      'Hourly DNI / DHI',
      'Diffuse View-Factor Model',
      'Current-Ratio Soiling Engine',
      'Closed-Loop Engine',
    ],
  },
]

const OUTPUTS = [
  {
    id: '4A',
    title: 'Auto-tilt actuator (GPIO18)',
    items: ['MG996R Servo Motor (5V 3A)', 'Predictive Hourly Best Angle'],
  },
  {
    id: '4B',
    title: 'Mobile alert (IoT)',
    items: ['Blynk IoT / IFTTT Webhook', '“Clean panel or tilt 15° South”'],
  },
]

const APPLICATIONS = [
  {
    icon: Home,
    title: 'Residential & Commercial Rooftop Solar',
    body: 'Eliminates guesswork in cleaning schedules by separating dust loss from angle loss on every panel.',
  },
  {
    icon: Tractor,
    title: 'Rural & Agricultural Solar Pumps',
    body: 'Optimizes solar irrigation pumps across rural Karnataka & India, boosting seasonal water discharge by 18–24%.',
  },
  {
    icon: RadioTower,
    title: 'Off-grid Telecom & IoT Base Stations',
    body: 'Autonomous fault and soiling telemetry for uncrewed towers, cutting costly manual site visits.',
  },
]

function DiagramBlock({ block, active, onSelect }: { block: { id: string; title: string; items: string[] }; active: boolean; onSelect: () => void }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={active}
      className={cn(
        'flex h-full w-full flex-col gap-2 rounded-lg border bg-card p-4 text-left transition-colors hover:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        active && 'border-primary bg-primary/10',
      )}
    >
      <span className="font-mono text-[11px] uppercase tracking-widest text-primary">
        {block.id}. {block.title}
      </span>
      <ul className="flex flex-col gap-1 text-xs text-muted-foreground">
        {block.items.map((item) => (
          <li key={item} className="flex items-start gap-1.5">
            <span className="mt-1.5 size-1 shrink-0 rounded-full bg-muted-foreground" aria-hidden="true" />
            {item}
          </li>
        ))}
      </ul>
    </button>
  )
}

function FlowArrow() {
  return (
    <div className="flex items-center justify-center text-primary" aria-hidden="true">
      <ArrowRight className="hidden size-5 lg:block" />
      <ArrowDown className="size-5 lg:hidden" />
    </div>
  )
}

function BlockDiagram() {
  const [active, setActive] = useState<string | null>(null)
  const toggle = (id: string) => setActive((cur) => (cur === id ? null : id))

  return (
    <section className="flex flex-col gap-3" aria-labelledby="block-heading">
      <div className="flex items-end justify-between gap-4">
        <h3 id="block-heading" className="text-lg font-semibold tracking-tight">
          System block diagram
        </h3>
        <p className="hidden text-xs text-muted-foreground md:block">From DSCE synopsis · click a block to highlight</p>
      </div>
      <Card>
        <CardContent className="flex flex-col gap-3 lg:flex-row lg:items-stretch">
          {BLOCKS.map((block) => (
            <div key={block.id} className="flex flex-col gap-3 lg:flex-1 lg:flex-row">
              <div className="lg:flex-1">
                <DiagramBlock block={block} active={active === block.id} onSelect={() => toggle(block.id)} />
              </div>
              <FlowArrow />
            </div>
          ))}
          <div className="flex flex-col gap-3 lg:flex-1">
            {OUTPUTS.map((block) => (
              <DiagramBlock key={block.id} block={block} active={active === block.id} onSelect={() => toggle(block.id)} />
            ))}
          </div>
        </CardContent>
      </Card>
    </section>
  )
}

export function OverviewView() {
  const { derived, targetAngle, link, diagnostic, expectedVoltage, history, isCurrentRatioMode } = useSolar()

  const kpis = [
    { label: 'Sun elevation', value: derived ? `${derived.position.elevation.toFixed(1)}°` : '—' },
    { label: 'Sun azimuth', value: derived ? `${derived.position.azimuth.toFixed(1)}°` : '—' },
    { label: 'Sky regime', value: derived?.decision ? REGIME_LABEL[derived.decision.regime] : '—' },
    { label: 'Servo target', value: targetAngle === null ? '—' : `${targetAngle}°` },
    {
      label: isCurrentRatioMode ? 'PV voltage (load)' : 'PV voltage',
      value: link.telemetry.voltage === null ? '—' : `${link.telemetry.voltage.toFixed(2)} V`,
    },
    isCurrentRatioMode
      ? {
          label: 'Soiling index',
          value: diagnostic.soilingIndex === null ? '—' : diagnostic.soilingIndex.toFixed(2),
        }
      : { label: 'Expected', value: `${expectedVoltage.toFixed(2)} V` },
    { label: 'Diagnostic', value: diagnostic.case },
    {
      label: 'Samples · last hour',
      value: `${history.length.toLocaleString('en-IN')} / ${MAX_HISTORY.toLocaleString('en-IN')}`,
    },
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

      <section className="flex flex-col gap-3" aria-labelledby="ps-heading">
        <h3 id="ps-heading" className="text-lg font-semibold tracking-tight">
          Problem vs. solution — recovering ~30% soiling & tilt loss
        </h3>
        <div className="grid gap-3 lg:grid-cols-2">
          <Card className="h-full border-destructive/40">
            <CardContent className="flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="size-4 text-destructive" aria-hidden="true" />
                <span className="font-mono text-[11px] uppercase tracking-widest text-destructive">Problem statement</span>
              </div>
              <p className="text-3xl font-semibold tabular-nums">25–35%</p>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Rooftop and rural solar installations suffer 25% to 35% power degradation (up to 30% in distributed
                rooftop PV and 40% during heavy surface grime or solstice shifts) due to particulate dust deposition
                (soiling) and static tilt angles, while expensive thermal imaging drones or monthly inverter bills fail
                to isolate root causes.
              </p>
            </CardContent>
          </Card>
          <Card className="h-full border-primary/40">
            <CardContent className="flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <Lightbulb className="size-4 text-primary" aria-hidden="true" />
                <span className="font-mono text-[11px] uppercase tracking-widest text-primary">Proposed solution</span>
              </div>
              <p className="text-3xl font-semibold tabular-nums">Closed-loop</p>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Integrated cyber-physical platform combining Spencer/NOAA astronomical sun vectors with Open-Meteo
                hourly DNI/DHI forecasts. Actively tracks sun elevation under clear-sky beams, predictively flattens the
                panel (0°–12°) under overcast skies using the Diffuse Sky View-Factor Tilt Optimization Model, and uses
                dual INA219 current sensors, a clean reference cell, a 0–25V divider, and a BH1750 lux sensor to
                isolate dust soiling and dispatch Blynk/IFTTT mobile alerts.
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      <BlockDiagram />

      <section className="flex flex-col gap-3" aria-labelledby="apps-heading">
        <h3 id="apps-heading" className="text-lg font-semibold tracking-tight">
          Real-world applications
        </h3>
        <ul className="grid gap-3 md:grid-cols-3">
          {APPLICATIONS.map((app) => {
            const Icon = app.icon
            return (
              <li key={app.title}>
                <Card className="h-full">
                  <CardContent className="flex flex-col gap-3">
                    <span className="flex size-9 items-center justify-center rounded-md bg-primary/15 text-primary">
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <p className="font-medium">{app.title}</p>
                    <p className="text-sm leading-relaxed text-muted-foreground">{app.body}</p>
                  </CardContent>
                </Card>
              </li>
            )
          })}
        </ul>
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
