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
 * - Observes `.chapter-slide` blocks so each full-viewport chapter reveals crisply AFTER scrolling past its break
 * - Subtle multi-layer scroll parallax on ambient solar orbs
 * - Top razor-thin scroll progress bar + compact floating scroll readout
 * - Desktop moving frosted-glass cursor lens + global spotlight coordinate tracking + sharp click ripple
 * - Visible 960ms frosted route transition curtain showing target sector code/title
 */
export function VisorFx() {
  const pathname = usePathname()
  const [ripples, setRipples] = useState<Ripple[]>([])
  const [wipe, setWipe] = useState<{ key: number; code: string; label: string } | null>(null)
  const [chapterDots, setChapterDots] = useState<number>(0)
  const [activeDot, setActiveDot] = useState<number>(0)
  const firstMountRef = useRef(true)
  const rippleIdRef = useRef(0)
  const chapterElsRef = useRef<HTMLElement[]>([])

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

  // Bi-directional scroll reveal across every chapter on `/` AND every top-level block on all other pages
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const chapters = Array.from(document.querySelectorAll<HTMLElement>('.chapter-slide'))
    chapterElsRef.current = chapters
    setChapterDots(chapters.length)
    setActiveDot(0)
    const main = document.querySelector('main')
    const targets: HTMLElement[] =
      chapters.length > 0
        ? chapters
        : main
          ? Array.from(main.children).filter(
              (el): el is HTMLElement => el instanceof HTMLElement && el.tagName !== 'FOOTER',
            )
          : []

    if (targets.length === 0) return

    const cls = chapters.length > 0 ? 'chapter-reveal' : 'block-reveal'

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
            if (idx >= 0) {
              if (chapters.length > 0) setActiveDot(idx)
              if (slideCounterRef.current) {
                slideCounterRef.current.textContent = `${String(idx + 1).padStart(2, '0')} / ${String(targets.length).padStart(2, '0')}`
              }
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

    // Sync `100%` scroll indicator whenever the final chapter is visible & ensure bottom scroll reaches 100%
    const lastBlock = targets[targets.length - 1]
    const scrollBottomSync = () => {
      const y = window.scrollY
      const docHeight = document.documentElement.scrollHeight
      if (y + window.innerHeight >= docHeight - 6) {
        if (progressBarRef.current) progressBarRef.current.style.transform = 'scaleX(1)'
        if (progressLabelRef.current) progressLabelRef.current.textContent = '100%'
        if (chapters.length > 0) setActiveDot(chapters.length - 1)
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
  useEffect(() => {
    const lens = lensRef.current
    const dot = dotRef.current
    if (!lens || !dot) return

    let targetX = -100
    let targetY = -100
    let curX = -100
    let curY = -100
    let visible = false
    let rafId = 0

    const animate = () => {
      curX += (targetX - curX) * 0.2
      curY += (targetY - curY) * 0.2
      lens.style.transform = `translate3d(${curX.toFixed(1)}px, ${curY.toFixed(1)}px, 0) translate(-50%, -50%)`
      dot.style.transform = `translate3d(${targetX.toFixed(1)}px, ${targetY.toFixed(1)}px, 0) translate(-50%, -50%)`
      rafId = window.requestAnimationFrame(animate)
    }
    rafId = window.requestAnimationFrame(animate)

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return
      targetX = event.clientX
      targetY = event.clientY
      if (!visible) {
        curX = targetX
        curY = targetY
        visible = true
        lens.style.opacity = '1'
        dot.style.opacity = '1'
      }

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
      window.cancelAnimationFrame(rafId)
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
        </svg>

        {/* Oversized soft racing group watermark behind frosted glass */}
        <span className="pointer-events-none fixed -bottom-10 right-10 select-none font-mono text-[220px] font-black italic leading-none tracking-tighter text-foreground/[0.06] dark:text-white/[0.065] md:text-[290px]">
          G7
        </span>
      </div>

      {/* Razor-thin top scroll progress hairline */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-[80] h-[2px] bg-transparent" aria-hidden="true">
        <div
          ref={progressBarRef}
          className="h-full origin-left bg-gradient-to-r from-chart-1 via-chart-3 to-chart-2"
          style={{ transform: 'scaleX(0)' }}
        />
      </div>

      {/* Right-edge interactive chapter dot-rail on Overview (/) */}
      {chapterDots > 1 && (
        <nav
          aria-label="Page chapters"
          className="fixed right-4 top-1/2 z-[60] hidden -translate-y-1/2 flex-col items-center gap-2 rounded-sm border bg-background/55 px-1.5 py-2.5 backdrop-blur-xl md:flex"
        >
          {Array.from({ length: chapterDots }, (_, i) => {
            const active = i === activeDot
            return (
              <button
                key={i}
                type="button"
                aria-label={`Jump to chapter ${i + 1}`}
                aria-current={active ? 'location' : undefined}
                onClick={() => chapterElsRef.current[i]?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                className={
                  active
                    ? 'h-6 w-1.5 rounded-none bg-primary shadow-[0_0_12px_var(--primary)] transition-all duration-300'
                    : 'h-2 w-1.5 rounded-none bg-muted-foreground/40 transition-all duration-300 hover:h-3.5 hover:bg-foreground'
                }
              />
            )
          })}
        </nav>
      )}

      {/* Right-edge telemetry scroll depth indicator */}
      <div
        className="pointer-events-none fixed bottom-5 right-4 z-[60] hidden items-center gap-2 rounded-sm border bg-background/70 px-2.5 py-1.5 font-mono text-[9.5px] font-semibold tabular-nums tracking-[0.18em] text-muted-foreground backdrop-blur-xl md:flex"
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
