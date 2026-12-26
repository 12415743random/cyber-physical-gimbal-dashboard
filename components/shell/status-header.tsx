'use client'

import { usePathname } from 'next/navigation'
import { REGIME_LABEL } from '@/lib/diffuse-model'
import { cn } from '@/lib/utils'
import { NAV_ITEMS } from './nav-items'
import { ThemeToggle } from './theme-toggle'
import { useSolar } from '@/components/solar/solar-provider'
import { DownloadCsvButton, ScenarioPresetBar } from '@/components/solar/scenario-controls'
import { STATUS_META } from '@/components/dashboard/hardware-panel'

export function StatusHeader({ menuButton }: { menuButton: React.ReactNode }) {
  const pathname = usePathname()
  const { override, localDateTime, derived, link, diagnostic, location } = useSolar()
  const current = NAV_ITEMS.find((i) => (i.href === '/' ? pathname === '/' : pathname.startsWith(i.href)))
  const isLive = override === null
  const linkMeta = STATUS_META[link.status]
  const tzLabel =
    location.utcOffset === 5.5
      ? 'IST'
      : `UTC${location.utcOffset >= 0 ? '+' : ''}${location.utcOffset}`

  const tickerItems = [
    `SOLAR-STEP // ESP32 V2`,
    `CLOCK ${localDateTime?.time ?? '--:--'} ${isLive ? tzLabel : 'SIM'}`,
    `ELEV ${derived ? `${derived.position.elevation.toFixed(1)}°` : '—'}`,
    `AZ ${derived ? `${derived.position.azimuth.toFixed(1)}°` : '—'}`,
    `SKY ${derived?.decision ? REGIME_LABEL[derived.decision.regime].toUpperCase() : '—'}`,
    `DIAG ${diagnostic.case.toUpperCase()}`,
    `INDEX ${diagnostic.soilingIndex !== null ? diagnostic.soilingIndex.toFixed(2) : '—'}`,
    `LINK ${link.status === 'connected' ? 'USB 9600' : link.status === 'simulated' ? 'SIM ENGINE' : 'OFFLINE'}`,
  ]

  return (
    <header className="sticky top-0 z-40 border-b bg-background/72 backdrop-blur-xl lg:backdrop-blur-2xl">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2.5 md:px-6">
        <div className="flex min-w-0 shrink items-center gap-3">
          {menuButton}
          <ThemeToggle className="size-9 lg:hidden" />
          <div className="min-w-0">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
              <span className="text-foreground">{current?.code ?? '00'}</span> // Solar-Step
            </p>
            <h1 className="truncate text-sm font-black italic uppercase tracking-tight md:text-base">{current?.label ?? 'Solar-Step'}</h1>
          </div>
        </div>

        <dl className="hidden shrink-0 items-center divide-x rounded-sm border bg-secondary/50 px-1 font-mono text-[10.5px] tabular-nums backdrop-blur-md 2xl:flex">
          <Stat label="Clock">
            <span className={cn('mr-1.5 inline-block size-1.5 rounded-full', isLive ? 'ln-live-dot bg-primary' : 'bg-muted-foreground')} aria-hidden="true" />
            {localDateTime?.time ?? '--:--'} {isLive ? tzLabel : 'SIM'}
          </Stat>
          <Stat label="Elev">{derived ? `${derived.position.elevation.toFixed(1)}°` : '—'}</Stat>
          <Stat label="Sky">{derived?.decision ? REGIME_LABEL[derived.decision.regime].split(' · ')[0] : '—'}</Stat>
          <Stat label="Link">
            <span className={cn('mr-1.5 inline-block size-1.5 rounded-full', linkMeta.dot)} aria-hidden="true" />
            {link.status === 'connected' ? 'USB' : link.status === 'simulated' ? 'SIM' : 'OFF'}
          </Stat>
          <Stat label="Diag">
            <span className={cn('font-semibold', diagnostic.case === 'soiling' && 'text-destructive', diagnostic.case === 'misaligned' && 'text-chart-3', diagnostic.case === 'nominal' && 'text-foreground')}>
              {diagnostic.case.toUpperCase()}
            </span>
          </Stat>
        </dl>

        <div className="ml-auto flex shrink-0 flex-wrap items-center gap-1.5">
          <ScenarioPresetBar />
          <DownloadCsvButton label="CSV" />
        </div>
      </div>

      {/* Subtle frosted-glass telemetry ticker strip */}
      <div
        className="ln-ticker overflow-hidden border-t border-border bg-secondary/40 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-muted-foreground"
        aria-hidden="true"
      >
        <div className="ln-ticker-track">
          {[...tickerItems, ...tickerItems].map((item, i) => (
            <span key={`${item}-${i}`} className="flex items-center gap-4 pr-8">
              <span className={cn(i % 2 === 0 && 'text-foreground/90')}>{item}</span>
              <span className="inline-block size-1 rotate-45 bg-primary" />
            </span>
          ))}
        </div>
      </div>
    </header>
  )
}

function Stat({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-1.5 px-2.5 py-1.5">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="flex items-center">{children}</dd>
    </div>
  )
}
