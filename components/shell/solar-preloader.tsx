'use client'

import { useEffect, useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { useSolar } from '@/components/solar/solar-provider'

const EXIT_MS = 860

/**
 * Editorial full-bleed motorsport-style Cover Gate for Solar-Step.
 * Locks body scroll while open so the underlying page never drifts into blank space,
 * keeps the rotating degree protractor cleanly framed between header and footer dock,
 * and reveals Chapter 01 immediately when the upward clip-peel launches.
 */
export function SolarPreloader() {
  const { derived, targetAngle } = useSolar()
  const [phase, setPhase] = useState<'cover' | 'launching' | 'done'>('cover')
  const [pointer, setPointer] = useState({ x: 0, y: 0 })

  // Lock page scrolling while the cover gate is active and guarantee scroll starts at top
  useEffect(() => {
    if (phase === 'done') {
      document.documentElement.style.overflow = ''
      document.body.style.overflow = ''
      return
    }
    if (phase === 'cover') {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
    }
    document.documentElement.style.overflow = 'hidden'
    document.body.style.overflow = 'hidden'
    return () => {
      document.documentElement.style.overflow = ''
      document.body.style.overflow = ''
    }
  }, [phase])

  const launch = () => {
    if (phase !== 'cover') return
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
    window.dispatchEvent(new CustomEvent('solar-step-enter'))
    const prefersReduced =
      typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReduced) {
      setPhase('done')
      return
    }
    setPhase('launching')
  }

  useEffect(() => {
    if (phase !== 'cover') return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        launch()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  useEffect(() => {
    if (phase !== 'launching') return
    const id = window.setTimeout(() => setPhase('done'), EXIT_MS)
    return () => window.clearTimeout(id)
  }, [phase])

  if (phase === 'done') return null

  const launching = phase === 'launching'
  const elev = derived ? `${derived.position.elevation.toFixed(1)}°` : '—'
  const az = derived ? `${derived.position.azimuth.toFixed(0)}°` : '—'

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const px = e.clientX / window.innerWidth - 0.5
    const py = e.clientY / window.innerHeight - 0.5
    setPointer({ x: px, y: py })
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Enter Solar-Step"
      onPointerMove={handleMove}
      className={`cover-root fixed inset-0 z-[100] flex flex-col justify-between overflow-hidden bg-background text-foreground ${
        launching ? 'is-launching pointer-events-none' : ''
      }`}
    >
      {/* Layered ambient orbs with live pointer parallax */}
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden"
        style={{
          transform: `translate3d(${(-pointer.x * 26).toFixed(1)}px, ${(-pointer.y * 22).toFixed(1)}px, 0)`,
          transition: 'transform 600ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
        aria-hidden="true"
      >
        <div className="solar-orb solar-orb-amber" />
        <div className="solar-orb solar-orb-teal" />
        <div className="solar-orb solar-orb-terracotta" />
      </div>

      {/* Subtle architectural grid */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'linear-gradient(to right, oklch(0.95 0.02 80 / 0.035) 1px, transparent 1px), linear-gradient(to bottom, oklch(0.95 0.02 80 / 0.035) 1px, transparent 1px)',
          backgroundSize: '88px 88px',
        }}
        aria-hidden="true"
      />

      {/* Top hairline bar */}
      <header className="relative z-10 flex shrink-0 items-center justify-between border-b border-border/80 px-6 py-4 font-mono text-[10.5px] font-semibold uppercase tracking-[0.24em] backdrop-blur-md md:px-10">
        <span className="flex items-center gap-2.5 text-foreground">
          <span className="ln-live-dot size-1.5 bg-primary" aria-hidden="true" />
          00 // Solar-Step
        </span>
        <span className="hidden text-muted-foreground sm:inline">DSCE · CSE-F · Group 7</span>
        <span className="text-primary">ESP32 V2</span>
      </header>

      {/* Middle band: 2-column grid so the giant protractor NEVER clips behind header or bottom dock */}
      <div className="relative z-10 grid min-h-0 flex-1 items-center gap-6 px-6 py-6 md:px-10 lg:grid-cols-[1.15fr_0.85fr] lg:px-14">
        <div className="flex flex-col gap-2">
          <p className="mb-2 font-mono text-[11px] font-semibold uppercase tracking-[0.28em] text-primary">
            Cyber-Physical Telemetry Platform · 2026–27
          </p>
          <h1 className="cover-display flex flex-col leading-[0.86] tracking-[-0.04em]">
            <span className="cover-stroke-text text-[clamp(3.8rem,12vw,10.5rem)] font-black italic uppercase">
              Solar
            </span>
            <span className="-mt-1 text-[clamp(3.8rem,12vw,10.5rem)] font-black italic uppercase text-foreground">
              Step<span className="text-primary">.</span>
            </span>
          </h1>
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
            <span>NOAA Sun Vectors</span>
            <span className="text-primary">/</span>
            <span>Diffuse Sky View-Factor</span>
            <span className="text-chart-2">/</span>
            <span>Current-Ratio Soiling Engine</span>
          </div>
        </div>

        {/* Fully visible rotating precision degree protractor */}
        <div
          className={`pointer-events-none relative mx-auto hidden items-center justify-center lg:flex ${
            launching ? 'scale-110 opacity-0' : 'scale-100 opacity-100'
          }`}
          style={{
            width: 'min(48vh, 420px)',
            height: 'min(48vh, 420px)',
            transform: `translate3d(${(pointer.x * 16).toFixed(1)}px, ${(pointer.y * 16).toFixed(1)}px, 0)`,
            transition: 'transform 520ms cubic-bezier(0.16, 1, 0.3, 1), opacity 500ms ease',
          }}
          aria-hidden="true"
        >
          <svg viewBox="0 0 600 600" className="cover-orbit-spin size-full">
            <defs>
              <linearGradient id="cover-ring-grad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="var(--chart-1)" stopOpacity="0.88" />
                <stop offset="50%" stopColor="var(--chart-3)" stopOpacity="0.5" />
                <stop offset="100%" stopColor="var(--chart-2)" stopOpacity="0.75" />
              </linearGradient>
            </defs>
            <circle cx="300" cy="300" r="282" fill="none" stroke="currentColor" strokeOpacity="0.1" strokeWidth="1" />
            <circle
              cx="300"
              cy="300"
              r="252"
              fill="none"
              stroke="url(#cover-ring-grad)"
              strokeWidth="2.5"
              strokeDasharray="120 42 22 42"
            />
            <circle cx="300" cy="300" r="210" fill="none" stroke="currentColor" strokeOpacity="0.1" strokeWidth="1" strokeDasharray="3 11" />
            <circle cx="300" cy="300" r="152" fill="none" stroke="var(--chart-1)" strokeOpacity="0.24" strokeWidth="1" />
            {Array.from({ length: 24 }, (_, i) => {
              const rad = (i * 15 * Math.PI) / 180
              const r1 = i % 6 === 0 ? 232 : 242
              const r2 = 252
              return (
                <line
                  key={i}
                  x1={300 + r1 * Math.cos(rad)}
                  y1={300 + r1 * Math.sin(rad)}
                  x2={300 + r2 * Math.cos(rad)}
                  y2={300 + r2 * Math.sin(rad)}
                  stroke="currentColor"
                  strokeOpacity={i % 6 === 0 ? 0.5 : 0.18}
                  strokeWidth={i % 6 === 0 ? 2 : 1}
                />
              )
            })}
            <circle cx="300" cy="48" r="8" fill="var(--chart-1)" />
            <circle cx="300" cy="48" r="20" fill="none" stroke="var(--chart-1)" strokeOpacity="0.45" strokeWidth="1.2" />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center font-mono">
            <span className="text-[10px] uppercase tracking-[0.26em] text-muted-foreground">Target Tilt</span>
            <span className="text-5xl font-bold italic tabular-nums tracking-tight text-foreground">
              {targetAngle ?? 0}°
            </span>
            <span className="mt-1 text-[11px] tracking-[0.18em] text-primary">
              α {elev} · γ {az}
            </span>
          </div>
        </div>
      </div>

      {/* Bottom full-bleed architectural Enter dock */}
      <div className="relative z-10 grid shrink-0 border-t border-border/80 bg-background/60 backdrop-blur-xl sm:grid-cols-[1fr_auto]">
        <div className="flex flex-col justify-center gap-1 px-6 py-5 md:px-10">
          <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">
            Real-time astronomical tracking fused with dual INA219 current-ratio diagnostics on ESP32 to separate
            recoverable dust soiling from tilt error or cloud cover.
          </p>
          <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground/80">
            Press Enter or click to launch
          </span>
        </div>

        <button
          type="button"
          onClick={launch}
          autoFocus
          className="cover-enter-btn group relative flex min-w-[260px] items-center justify-between gap-6 overflow-hidden border-t border-border/80 bg-primary/10 px-8 py-6 text-left transition-colors duration-300 hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary sm:border-l sm:border-t-0 md:min-w-[320px] md:px-10"
        >
          <span
            className="pointer-events-none absolute inset-0 origin-left scale-x-0 bg-primary transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-x-100"
            aria-hidden="true"
          />
          <span className="relative z-10 flex flex-col">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.24em] opacity-70">
              Launch Dashboard
            </span>
            <span className="text-2xl font-black italic uppercase tracking-tight">Enter</span>
          </span>
          <ArrowUpRight
            className="relative z-10 size-7 transition-transform duration-300 group-hover:-translate-y-1 group-hover:translate-x-1"
            aria-hidden="true"
          />
        </button>
      </div>
    </div>
  )
}
