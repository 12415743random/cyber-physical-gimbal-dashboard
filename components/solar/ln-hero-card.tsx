'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight, Play, RotateCw } from 'lucide-react'
import { useSolar } from '@/components/solar/solar-provider'
import { REGIME_LABEL } from '@/lib/diffuse-model'

/**
 * Solar-Step frosted-glass hero centerpiece:
 * - Inspired by Lando Norris's sculptural motion, sweeping vector traces, and spotlight glass
 * - Rendered purely in Solar-Step's warm amber, champagne gold, terracotta, and deep teal palette
 * - Click the solar vector dial to send a pulse wave and re-trace the live sun-path arc
 */
export function LnHeroCard() {
  const { derived, diagnostic, targetAngle, applyScenario } = useSolar()
  const [traceKey, setTraceKey] = useState(1)
  const [pulseKey, setPulseKey] = useState(0)
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 })

  const elevation = derived?.position.elevation ?? 45
  const azimuth = derived?.position.azimuth ?? 180
  const regime = derived?.decision ? REGIME_LABEL[derived.decision.regime].split(' · ')[0] : 'Standby'
  const clampedElev = Math.max(0, Math.min(90, elevation))
  const sunRad = ((180 - (clampedElev / 90) * 180) * Math.PI) / 180
  const sunX = Number((160 + 104 * Math.cos(sunRad)).toFixed(1))
  const sunY = Number((168 - 104 * Math.sin(sunRad)).toFixed(1))

  const replayTrace = () => {
    setTraceKey((k) => k + 1)
    setPulseKey((k) => k + 1)
  }

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const px = (e.clientX - rect.left) / rect.width
    const py = (e.clientY - rect.top) / rect.height
    setTilt({
      rx: (0.5 - py) * 10,
      ry: (px - 0.5) * 12,
    })
  }

  return (
    <section
      onPointerMove={handleMove}
      onPointerLeave={() => setTilt({ rx: 0, ry: 0 })}
      className="ln-glass ln-spot relative grid gap-6 overflow-hidden rounded-sm p-6 md:p-8 lg:grid-cols-[1.35fr_0.8fr] lg:items-center"
      aria-label="Solar-Step telemetry hero"
    >
      {/* Left column — crisp editorial typography + frosted status pills + CTAs */}
      <div className="relative z-10 flex flex-col gap-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-2 rounded-sm border bg-secondary/75 px-2.5 py-1 font-mono text-[10.5px] font-semibold uppercase tracking-[0.18em] backdrop-blur-md">
            <span className="ln-live-dot size-1.5 rounded-none bg-primary" aria-hidden="true" />
            Sector 01 · {regime}
          </span>
          <span className="rounded-sm border border-chart-2/30 bg-chart-2/15 px-2.5 py-1 font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-chart-2">
            Target {targetAngle ?? 0}° · ESP32 V2
          </span>
          {diagnostic.case === 'soiling' && (
            <span className="rounded-sm border border-destructive/30 bg-destructive/15 px-2.5 py-1 font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-destructive">
              Soiling Alert
            </span>
          )}
        </div>

        <div className="flex flex-col gap-2.5">
          <h2 className="text-balance text-4xl font-extrabold italic uppercase leading-[0.96] tracking-tight sm:text-5xl">
            Solar-Step
            <span className="mt-1.5 block text-xl font-semibold not-italic tracking-tight text-muted-foreground sm:text-2xl">
              Edge-Intelligent Angle &amp; Soiling Optimizer
            </span>
          </h2>
          <p className="max-w-xl text-pretty text-sm leading-relaxed text-muted-foreground sm:text-base">
            Correlates NOAA sun vectors and Open-Meteo irradiance with dual INA219 current-ratio telemetry to separate
            recoverable dust soiling from tilt error or cloud cover.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <Link
            href="/studio"
            className="ln-sweep inline-flex items-center gap-1.5 whitespace-nowrap rounded-sm bg-primary px-3.5 py-2.5 text-[11.5px] font-bold uppercase tracking-[0.1em] text-primary-foreground shadow-lg shadow-primary/25 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-primary/35"
          >
            Open Live Studio
            <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={() => applyScenario('C')}
            className="ln-sweep ln-glass inline-flex items-center gap-1.5 whitespace-nowrap rounded-sm px-3.5 py-2.5 text-[11.5px] font-semibold uppercase tracking-[0.1em] transition-all duration-200 hover:-translate-y-0.5"
          >
            <Play className="size-3.5 text-chart-3" aria-hidden="true" />
            Run Soiling Demo
          </button>
          <button
            type="button"
            onClick={replayTrace}
            className="ln-sweep inline-flex items-center gap-1.5 whitespace-nowrap rounded-sm border border-transparent px-2.5 py-2.5 font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground transition-colors hover:border-border hover:text-foreground"
          >
            <RotateCw className="size-3.5" aria-hidden="true" />
            Replay Arc
          </button>
        </div>
      </div>

      {/* Right column — interactive 3D frosted solar-vector dial (click to pulse & re-trace) */}
      <button
        type="button"
        onClick={replayTrace}
        aria-label="Replay animated solar vector arc"
        className="ln-glass ln-spot group relative mx-auto flex w-full max-w-[360px] flex-col items-center justify-center rounded-sm p-5 transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        style={{ perspective: '900px' }}
      >
        <div
          className="relative z-10 w-full transition-transform duration-200 ease-out"
          style={{
            transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          }}
        >
          <svg viewBox="0 0 320 210" className="h-auto w-full" role="img" aria-label="Interactive solar trajectory arc">
            <defs>
              <linearGradient id="solar-arc-grad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="var(--chart-5)" />
                <stop offset="45%" stopColor="var(--chart-1)" />
                <stop offset="75%" stopColor="var(--chart-3)" />
                <stop offset="100%" stopColor="var(--chart-2)" />
              </linearGradient>
              <radialGradient id="solar-sun-halo">
                <stop offset="0%" stopColor="var(--chart-1)" stopOpacity="0.55" />
                <stop offset="100%" stopColor="var(--chart-1)" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Horizon line & outer dashed guide */}
            <line x1="32" y1="168" x2="288" y2="168" stroke="currentColor" strokeOpacity="0.16" strokeWidth="1.2" />
            <path
              d="M 56 168 A 104 104 0 0 1 264 168"
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.14"
              strokeWidth="2"
              strokeDasharray="4 7"
            />
            <path
              d="M 82 168 A 78 78 0 0 1 238 168"
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.08"
              strokeWidth="1.2"
            />

            {/* Animated solar sweeping vector trace */}
            <path
              key={traceKey}
              className="solar-arc-path"
              style={{ '--arc-len': 330 } as React.CSSProperties}
              d="M 56 168 A 104 104 0 0 1 264 168"
              fill="none"
              stroke="url(#solar-arc-grad)"
              strokeWidth="4.5"
              strokeLinecap="round"
            />

            {/* Vector ray from gimbal pivot to sun */}
            <line
              x1="160"
              y1="168"
              x2={sunX}
              y2={sunY}
              stroke="var(--chart-3)"
              strokeOpacity="0.6"
              strokeWidth="1.6"
              strokeDasharray="4 5"
            />

            {/* Click pulse wave at sun position */}
            {pulseKey > 0 && (
              <circle
                key={pulseKey}
                cx={sunX}
                cy={sunY}
                r="16"
                fill="none"
                stroke="var(--chart-1)"
                strokeWidth="2.5"
                className="solar-pulse-ring"
              />
            )}

            {/* Glowing sun node */}
            <circle cx={sunX} cy={sunY} r="28" fill="url(#solar-sun-halo)" />
            <circle cx={sunX} cy={sunY} r="8" fill="var(--chart-1)" stroke="var(--card)" strokeWidth="2.5" />

            {/* Gimbal pivot node */}
            <circle cx="160" cy="168" r="6" fill="var(--chart-2)" stroke="var(--card)" strokeWidth="2" />

            {/* Live numeric overlay with crisp frosted plate so low solar rays never cut through text */}
            <rect
              x="88"
              y="108"
              width="144"
              height="48"
              rx="4"
              fill="var(--background)"
              fillOpacity="0.86"
              stroke="var(--border)"
              strokeWidth="0.8"
            />
            <text
              x="160"
              y="134"
              textAnchor="middle"
              className="fill-foreground font-mono text-[25px] font-bold tabular-nums"
            >
              {`${targetAngle ?? 0}°`}
            </text>
            <text
              x="160"
              y="149"
              textAnchor="middle"
              className="fill-muted-foreground font-mono text-[9.5px] tracking-[0.16em]"
            >
              {`α ${elevation.toFixed(1)}° · γ ${azimuth.toFixed(0)}°`}
            </text>

            {/* Cardinal labels */}
            <text x="52" y="186" textAnchor="middle" className="fill-muted-foreground font-mono text-[10px]">
              E
            </text>
            <text x="268" y="186" textAnchor="middle" className="fill-muted-foreground font-mono text-[10px]">
              W
            </text>
          </svg>
        </div>
        <span className="relative z-10 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground transition-colors group-hover:text-foreground">
          Click dial · Pulse &amp; Re-trace
        </span>
      </button>
    </section>
  )
}
