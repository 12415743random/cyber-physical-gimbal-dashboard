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

  return (
    <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur-xl">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3 md:px-6">
        <div className="flex min-w-0 items-center gap-3">
          {menuButton}
          <ThemeToggle className="size-9 lg:hidden" />
          <div className="min-w-0">
            <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
              {current?.code ?? '00'} / Solar-Step
            </p>
            <h1 className="truncate text-sm font-semibold tracking-tight md:text-base">{current?.label ?? 'Solar-Step'}</h1>
          </div>
        </div>

        <dl className="hidden items-center divide-x rounded-md border font-mono text-[11px] tabular-nums md:flex">
          <Stat label="Clock">
            <span className={cn('mr-1.5 inline-block size-1.5 rounded-full', isLive ? 'bg-chart-3 motion-safe:animate-pulse' : 'bg-muted-foreground')} aria-hidden="true" />
            {localDateTime?.time ?? '--:--'} {isLive ? tzLabel : 'SIM'}
          </Stat>
          <Stat label="Elev">{derived ? `${derived.position.elevation.toFixed(1)}°` : '—'}</Stat>
          <Stat label="Sky">{derived?.decision ? REGIME_LABEL[derived.decision.regime] : '—'}</Stat>
          <Stat label="Link">
            <span className={cn('mr-1.5 inline-block size-1.5 rounded-full', linkMeta.dot)} aria-hidden="true" />
            {link.status === 'connected' ? 'USB' : link.status === 'simulated' ? 'SIM' : 'OFF'}
          </Stat>
          <Stat label="Diag">
            <span className={cn(diagnostic.case === 'soiling' && 'text-destructive', diagnostic.case === 'misaligned' && 'text-chart-3')}>
              {diagnostic.case.toUpperCase()}
            </span>
          </Stat>
        </dl>

        <div className="ml-auto flex flex-wrap items-center gap-2">
          <ScenarioPresetBar />
          <DownloadCsvButton label="CSV" className="sm:hidden" />
          <DownloadCsvButton className="hidden sm:inline-flex" />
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
