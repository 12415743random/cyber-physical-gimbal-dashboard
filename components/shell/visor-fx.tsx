'use client'

import { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { NAV_ITEMS } from './nav-items'

interface Ripple {
  id: number
  x: number
  y: number
}

const TRANSITION_MS = 960

/**
 * Clean, purposeful motion layer for Solar-Step:
 * - Observes top-level blocks inside `<main>` for smooth, uniform scroll reveals on every page
 * - Subtle multi-layer scroll parallax on ambient solar orbs
 * - Top razor-thin scroll progress bar + compact floating scroll readout
 * - Desktop moving frosted-glass cursor lens + global spotlight coordinate tracking + sharp click ripple
 * - Visible 960ms frosted route transition curtain showing target sector code/title
 */
export function VisorFx() {
  const pathname = usePathname()
  const [ripples, setRipples] = useState<Ripple[]>([])
  const [wipe, setWipe] = useState<{ key: number; code: string; label: string } | null>(null)
  const firstMountRef = useRef(true)
  const rippleIdRef = useRef(0)

  const lensRef = useRef<HTMLDivElement>(null)
  const dotRef = useRef<HTMLDivElement>(null)
  const orbARef = useRef<HTMLDivElement>(null)
  const orbBRef = useRef<HTMLDivElement>(null)
  const orbCRef = useRef<HTMLDivElement>(null)
  const progressBarRef = useRef<HTMLDivElement>(null)
  const progressLabelRef = useRef<HTMLSpanElement>(null)
  const slideCounterRef = useRef<HTMLSpanElement>(null)

  // Visible 960ms frosted route transition curtain with target sector indicator
  useEffect(() => {
    if (firstMountRef.current) {
      firstMountRef.current = false
      return
    }
    const nav = NAV_ITEMS.find((item) => (item.href === '/' ? pathname === '/' : pathname.startsWith(item.href)))
    setWipe({
      key: Date.now(),
      code: nav?.code ?? '00',
      label: nav?.label ?? 'Solar-Step',
    })
  }, [pathname])

  useEffect(() => {
    if (!wipe) return
    const id = window.setTimeout(() => setWipe(null), TRANSITION_MS)
    return () => window.clearTimeout(id)
  }, [wipe])

  const hasEnteredRef = useRef(false)

  // Listen once for cover gate launch so above-the-fold blocks animate IN as the cover peels away
  useEffect(() => {
    const onEnter = () => {
      hasEnteredRef.current = true
    }
    window.addEventListener('solar-step-enter', onEnter)
    return () => window.removeEventListener('solar-step-enter', onEnter)
  }, [])

  // Bi-directional scroll reveal across every top-level block on every page
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const main = document.querySelector('main')
    const targets: HTMLElement[] = main
      ? Array.from(main.children).filter(
          (el): el is HTMLElement => el instanceof HTMLElement && el.tagName !== 'FOOTER',
        )
      : []

    if (targets.length === 0) return

    const cls = 'block-reveal'

    if (prefersReduced) {
      targets.forEach((el) => el.classList.add('is-in-view'))
      return
    }

    targets.forEach((el, idx) => {
      el.classList.add(cls)
      // Always keep the FIRST block immediately visible so users never see an empty blank screen
      if (idx === 0) el.classList.add('is-in-view')
      else el.classList.remove('is-in-view')
    })

    if (slideCounterRef.current) {
      slideCounterRef.current.textContent = `01 / ${String(targets.length).padStart(2, '0')}`
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const vh = window.innerHeight
        for (const entry of entries) {
          const el = entry.target as HTMLElement
          if (entry.isIntersecting) {
            el.classList.add('is-in-view')
            const idx = targets.indexOf(el)
            if (idx >= 0 && slideCounterRef.current) {
              slideCounterRef.current.textContent = `${String(idx + 1).padStart(2, '0')} / ${String(targets.length).padStart(2, '0')}`
            }
          } else if (entry.target !== targets[0] && entry.boundingClientRect.top > vh * 0.85) {
            // Reset blocks below the viewport (never target[0]) so scrolling down replays cleanly
            el.classList.remove('is-in-view')
          }
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -4% 0px' },
    )

    const beginObserving = () => {
      if (targets[0]) targets[0].classList.add('is-in-view')
      for (const el of targets) observer.observe(el)
    }

    const onEnterReveal = () => {
      if (targets[0]) targets[0].classList.add('is-in-view')
      window.setTimeout(beginObserving, 180)
    }

    let startId = 0
    if (!hasEnteredRef.current && document.querySelector('.cover-root')) {
      window.addEventListener('solar-step-enter', onEnterReveal, { once: true })
    } else {
      startId = window.setTimeout(beginObserving, 80)
    }

    // Observe dynamically mounted blocks (e.g. after client weather/solar state resolves)
    const mo = main
      ? new MutationObserver(() => {
          const added = Array.from(main.children).filter(
            (el): el is HTMLElement =>
              el instanceof HTMLElement && el.tagName !== 'FOOTER' && !el.classList.contains(cls),
          )
          added.forEach((el) => {
            el.classList.add(cls)
            targets.push(el)
            if (hasEnteredRef.current || !document.querySelector('.cover-root')) {
              observer.observe(el)
            }
          })
        })
      : null
    if (mo && main) mo.observe(main, { childList: true })

    // Sync `100%` scroll indicator whenever the user reaches the bottom of the page
    const lastBlock = targets[targets.length - 1]
    const scrollBottomSync = () => {
      const y = window.scrollY
      const docHeight = document.documentElement.scrollHeight
      if (y + window.innerHeight >= docHeight - 6) {
        if (progressBarRef.current) progressBarRef.current.style.transform = 'scaleX(1)'
        if (progressLabelRef.current) progressLabelRef.current.textContent = '100%'
        if (slideCounterRef.current) {
          slideCounterRef.current.textContent = `${String(targets.length).padStart(2, '0')} / ${String(targets.length).padStart(2, '0')}`
        }
        lastBlock?.classList.add('is-in-view')
      }
    }
    window.addEventListener('scroll', scrollBottomSync, { passive: true })

    return () => {
      window.clearTimeout(startId)
      window.removeEventListener('solar-step-enter', onEnterReveal)
      window.removeEventListener('scroll', scrollBottomSync)
      observer.disconnect()
      mo?.disconnect()
      targets.forEach((el) => {
        el.style.transitionDelay = ''
        el.classList.remove(cls, 'is-in-view')
      })
    }
  }, [pathname])

  // Scroll progress bar + subtle ambient orb parallax
  useEffect(() => {
    let rafId = 0
    const update = () => {
      rafId = 0
      const y = window.scrollY
      const docHeight = document.documentElement.scrollHeight
      const maxScroll = Math.max(1, docHeight - window.innerHeight)
      const nearBottom = y + window.innerHeight >= docHeight - 6 || maxScroll - y <= 4
      const pct = nearBottom ? 1 : Math.max(0, Math.min(1, y / maxScroll))
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${pct.toFixed(4)})`
      }
      if (progressLabelRef.current) {
        progressLabelRef.current.textContent = `${String(Math.round(pct * 100)).padStart(3, '0')}%`
      }
      if (orbARef.current) {
        orbARef.current.style.transform = `translate3d(${(y * 0.04).toFixed(1)}px, ${(-y * 0.09).toFixed(1)}px, 0)`
      }
      if (orbBRef.current) {
        orbBRef.current.style.transform = `translate3d(${(-y * 0.05).toFixed(1)}px, ${(-y * 0.14).toFixed(1)}px, 0)`
      }
      if (orbCRef.current) {
        orbCRef.current.style.transform = `translate3d(${(y * 0.03).toFixed(1)}px, ${(-y * 0.18).toFixed(1)}px, 0)`
      }
    }

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(update)
    }

    update()
    const ro = new ResizeObserver(onScroll)
    ro.observe(document.documentElement)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId)
      ro.disconnect()
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [pathname])

  // Smooth spring-lagged frosted glass cursor lens + global spotlight coordinate tracking
  // Skips rAF loop completely on coarse/touch pointers and sleeps when idle on desktop.
  useEffect(() => {
    const lens = lensRef.current
    const dot = dotRef.current
    if (!lens || !dot) return
    if (window.matchMedia('(hover: none), (pointer: coarse)').matches) return

    let targetX = -100
    let targetY = -100
    let curX = -100
    let curY = -100
    let visible = false
    let rafId = 0
    let idleTimer = 0

    const animate = () => {
      const dx = targetX - curX
      const dy = targetY - curY
      curX += dx * 0.22
      curY += dy * 0.22
      lens.style.transform = `translate3d(${curX.toFixed(1)}px, ${curY.toFixed(1)}px, 0) translate(-50%, -50%)`
      dot.style.transform = `translate3d(${targetX.toFixed(1)}px, ${targetY.toFixed(1)}px, 0) translate(-50%, -50%)`
      if (Math.abs(dx) > 0.15 || Math.abs(dy) > 0.15) {
        rafId = window.requestAnimationFrame(animate)
      } else {
        curX = targetX
        curY = targetY
        lens.style.transform = `translate3d(${curX.toFixed(1)}px, ${curY.toFixed(1)}px, 0) translate(-50%, -50%)`
        rafId = 0
      }
    }

    const scheduleFrame = () => {
      if (!rafId) rafId = window.requestAnimationFrame(animate)
    }

    const resetIdleFade = () => {
      window.clearTimeout(idleTimer)
      idleTimer = window.setTimeout(() => {
        lens.style.opacity = '0'
        dot.style.opacity = '0'
      }, 1400)
    }

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return
      targetX = event.clientX
      targetY = event.clientY
      if (!visible) {
        curX = targetX
        curY = targetY
        visible = true
      }
      lens.style.opacity = '1'
      dot.style.opacity = '1'
      scheduleFrame()
      resetIdleFade()

      const interactive = Boolean(
        (event.target as HTMLElement | null)?.closest('a, button, [role="switch"], [role="radio"], input, select'),
      )
      lens.dataset.hover = String(interactive)

      const card = (event.target as HTMLElement | null)?.closest('.ln-spot, [data-slot="card"]') as HTMLElement | null
      if (card) {
        const rect = card.getBoundingClientRect()
        card.style.setProperty('--mx', `${Math.round(event.clientX - rect.left)}px`)
        card.style.setProperty('--my', `${Math.round(event.clientY - rect.top)}px`)
      }
    }

    const onPointerLeave = () => {
      window.clearTimeout(idleTimer)
      visible = false
      lens.style.opacity = '0'
      dot.style.opacity = '0'
    }

    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0) return
      lens.dataset.down = 'true'
      rippleIdRef.current += 1
      const id = rippleIdRef.current
      const next: Ripple = { id, x: event.clientX, y: event.clientY }
      setRipples((prev) => [...prev.slice(-4), next])
      window.setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== id))
      }, 560)
    }

    const onPointerUp = () => {
      lens.dataset.down = 'false'
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('pointerdown', onPointerDown, { passive: true })
    window.addEventListener('pointerup', onPointerUp, { passive: true })
    document.documentElement.addEventListener('mouseleave', onPointerLeave)

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId)
      window.clearTimeout(idleTimer)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointerup', onPointerUp)
      document.documentElement.removeEventListener('mouseleave', onPointerLeave)
    }
  }, [])

  return (
    <>
      {/* Drifting ambient solar orbs + global F1-inspired telemetry backdrop on every page */}
      <div className="solar-backdrop" aria-hidden="true">
        <div ref={orbARef} className="solar-orb solar-orb-amber" />
        <div ref={orbBRef} className="solar-orb solar-orb-teal" />
        <div ref={orbCRef} className="solar-orb solar-orb-terracotta" />

        {/* Crisp F1-inspired vector telemetry geometry spanning the full viewport */}
        <svg
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMaxYMid slice"
          className="absolute inset-0 size-full text-foreground"
        >
          {/* Diagonal racing speed chevrons along the right edge */}
          <g fill="currentColor" className="opacity-[0.065] dark:opacity-[0.075]">
            <polygon points="990,0 1105,0 825,900 710,900" />
            <polygon points="1145,0 1210,0 930,900 865,900" />
            <polygon points="1250,0 1288,0 1008,900 970,900" />
          </g>

          {/* Apex contour rings & amber orbital ring */}
          <circle
            cx="1240"
            cy="440"
            r="360"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeDasharray="12 16"
            className="opacity-[0.16] dark:opacity-[0.18]"
          />
          <circle
            cx="1240"
            cy="440"
            r="275"
            fill="none"
            stroke="var(--chart-1)"
            strokeWidth="1.8"
            className="opacity-[0.3] dark:opacity-[0.32]"
          />
          <circle
            cx="1240"
            cy="440"
            r="190"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.1"
            className="opacity-[0.1] dark:opacity-[0.12]"
          />

          {/* Secondary subtle contour arc bottom-left */}
          <circle
            cx="160"
            cy="840"
            r="260"
            fill="none"
            stroke="var(--chart-2)"
            strokeWidth="1.5"
            strokeDasharray="8 14"
            className="opacity-[0.22] dark:opacity-[0.24]"
          />

          {/* Minimalist checkered timing strip along bottom-right corner */}
          <g fill="currentColor" className="opacity-[0.13] dark:opacity-[0.14]">
            {Array.from({ length: 10 }, (_, i) => (
              <rect key={`ga-${i}`} x={1230 + i * 20} y={856} width="10" height="10" />
            ))}
            {Array.from({ length: 10 }, (_, i) => (
              <rect key={`gb-${i}`} x={1240 + i * 20} y={866} width="10" height="10" />
            ))}
          </g>

          {/* Precision-aligned F7 vector watermark locked to the 17.28° chevron angle */}
          <g
            transform="translate(1144, 625) skewX(-17.28)"
            fill="currentColor"
            className="opacity-[0.06] dark:opacity-[0.065]"
          >
            <path d="M 0 0 H 126 V 40 H 42 V 82 H 106 V 120 H 42 V 200 H 0 Z" />
            <path transform="translate(148, 0)" d="M 0 0 H 126 V 40 L 106 200 H 64 L 84 40 H 0 Z" />
          </g>
        </svg>
      </div>

      {/* Razor-thin top scroll progress hairline */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-[80] h-[2px] bg-transparent" aria-hidden="true">
        <div
          ref={progressBarRef}
          className="h-full origin-left bg-gradient-to-r from-chart-1 via-chart-3 to-chart-2"
          style={{ transform: 'scaleX(0)' }}
        />
      </div>

      {/* Right-edge telemetry scroll depth indicator */}
      <div
        className="pointer-events-none fixed bottom-3 right-3 z-[60] hidden items-center gap-2 rounded-sm border bg-background/80 px-2 py-1 font-mono text-[9px] font-semibold tabular-nums tracking-[0.16em] text-muted-foreground opacity-85 backdrop-blur-md md:flex"
        aria-hidden="true"
      >
        <span className="size-1.5 bg-primary" />
        <span ref={slideCounterRef} className="text-foreground empty:hidden" />
        <span ref={progressLabelRef}>000%</span>
      </div>

      {/* Moving frosted-glass cursor lens + surgical amber core dot */}
      <div ref={lensRef} className="glass-cursor-lens" style={{ opacity: 0 }} aria-hidden="true" />
      <div ref={dotRef} className="glass-cursor-dot" style={{ opacity: 0 }} aria-hidden="true" />

      {/* Tactile sharp click burst ripples */}
      <div className="pointer-events-none fixed inset-0 z-[70] overflow-hidden" aria-hidden="true">
        {ripples.map((r) => (
          <div key={r.id}>
            <span
              className="ln-click-ring fixed block size-9 border border-primary"
              style={{ left: r.x, top: r.y }}
            />
            <span
              className="ln-click-core fixed block size-2 bg-chart-3"
              style={{ left: r.x, top: r.y }}
            />
          </div>
        ))}
      </div>

      {/* Multi-beat frosted glass route transition curtain (960ms) */}
      {wipe && (
        <div
          key={wipe.key}
          className="ln-route-curtain pointer-events-none fixed inset-0 z-[85] flex flex-col items-center justify-center gap-3 border-y border-primary/40 bg-background/88 backdrop-blur-2xl"
          aria-hidden="true"
        >
          <span className="font-mono text-[11px] font-bold uppercase tracking-[0.28em] text-primary">
            Sector {wipe.code}
          </span>
          <span className="text-balance text-center text-2xl font-black italic uppercase tracking-tight sm:text-4xl">
            {wipe.label}
          </span>
          <div className="mt-1 h-[2px] w-40 overflow-hidden bg-border">
            <div className="ln-curtain-bar h-full bg-gradient-to-r from-chart-1 via-chart-3 to-chart-2" />
          </div>
        </div>
      )}
    </>
  )
}
