'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { ChevronsLeft, ChevronsRight, Menu, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { NAV_ITEMS } from './nav-items'
import { ThemeToggle } from './theme-toggle'
import { StatusHeader } from './status-header'
import { VisorFx } from './visor-fx'
import { SolarPreloader } from './solar-preloader'
import { useSolar } from '@/components/solar/solar-provider'

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const [collapsed, setCollapsed] = useState(true)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [entered, setEntered] = useState(false)
  const [revealing, setRevealing] = useState(false)

  useEffect(() => {
    setMobileOpen(false)
  }, [pathname])

  useEffect(() => {
    const onEnter = () => setRevealing(true)
    window.addEventListener('solar-step-enter', onEnter, { once: true })
    return () => window.removeEventListener('solar-step-enter', onEnter)
  }, [])

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)')
    const onChange = (e: MediaQueryListEvent) => {
      if (e.matches) setMobileOpen(false)
    }
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    if (!mobileOpen) return
    const handler = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false)
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [mobileOpen])

  return (
    <div className="flex min-h-dvh flex-col" data-entered={entered || revealing ? 'true' : 'false'}>
      {!entered && <SolarPreloader onEntered={() => setEntered(true)} />}
      {entered && <VisorFx />}
      <div
        className={cn(
          'ln-shell relative z-10 flex flex-1 transition-opacity duration-500 ease-out',
          entered || revealing ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
      >
        <aside
          className={cn(
            'sticky top-0 hidden h-dvh shrink-0 flex-col border-r bg-sidebar text-sidebar-foreground backdrop-blur-xl transition-[width] duration-300 lg:flex',
            collapsed ? 'w-[72px]' : 'w-[252px]',
          )}
          aria-label="Primary"
        >
          <SidebarBrand collapsed={collapsed} />
          <SidebarNav pathname={pathname} collapsed={collapsed} />
          <div className="mt-auto border-t p-3">
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-xs text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-expanded={!collapsed}
            >
              {collapsed ? (
                <ChevronsRight className="mx-auto size-4" aria-hidden="true" />
              ) : (
                <>
                  <ChevronsLeft className="size-4" aria-hidden="true" />
                  <span>Collapse</span>
                </>
              )}
            </button>
          </div>
        </aside>

        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation">
            <button
              type="button"
              className="absolute inset-0 bg-background/70 backdrop-blur-sm"
              aria-label="Close navigation"
              onClick={() => setMobileOpen(false)}
            />
            <aside className="relative flex h-full w-72 flex-col border-r bg-background">
              <div className="flex items-center justify-between pr-3">
                <SidebarBrand collapsed={false} />
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-md p-2 text-muted-foreground hover:bg-accent"
                  aria-label="Close navigation"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              </div>
              <SidebarNav pathname={pathname} collapsed={false} />
            </aside>
          </div>
        )}

        <div className="flex min-w-0 flex-1 flex-col">
          <StatusHeader
            menuButton={
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="rounded-md border p-2 text-muted-foreground hover:bg-accent lg:hidden"
                aria-label="Open navigation"
              >
                <Menu className="size-4" aria-hidden="true" />
              </button>
            }
          />
          <main
            key={pathname}
            className="mx-auto flex w-full max-w-[1220px] flex-1 flex-col gap-8 px-5 pb-20 pt-7 md:gap-10 md:px-8 md:pb-24 md:pt-10"
          >
            {children}
            <footer className="ln-glass mt-auto rounded-sm border px-5 py-4 text-xs leading-relaxed text-muted-foreground md:pr-32">
              <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between md:gap-6">
                <p className="min-w-0 text-pretty">
                  NOAA General Solar Position + Spencer (1971) series · Liu–Jordan isotropic transposition · Weather by{' '}
                  <a href="https://open-meteo.com" target="_blank" rel="noreferrer" className="font-medium text-foreground underline decoration-primary underline-offset-2 hover:text-primary">
                    Open-Meteo
                  </a>{' '}
                  (CC BY 4.0)
                </p>
                <p className="shrink-0 whitespace-nowrap font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-primary md:text-right">
                  DSCE · CSE-F · F7 · 2026–27
                </p>
              </div>
            </footer>
          </main>
        </div>
      </div>
    </div>
  )
}

function SidebarBrand({ collapsed }: { collapsed: boolean }) {
  return (
    <div className={cn('flex h-16 items-center gap-3 border-b px-3.5', collapsed && 'justify-center px-0')}>
      <ThemeToggle />
      {!collapsed && (
        <div className="min-w-0 leading-none">
          <div className="flex items-center gap-1.5">
            <p className="truncate text-sm font-black italic uppercase tracking-tight">Solar-Step</p>
            <span className="rounded-sm bg-primary/15 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-primary">
              V2
            </span>
          </div>
          <p className="mt-1 truncate font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
            ESP32 // F7 LAB
          </p>
        </div>
      )}
    </div>
  )
}

function SidebarNav({ pathname, collapsed }: { pathname: string; collapsed: boolean }) {
  const { diagnostic, link } = useSolar()
  return (
    <nav className="flex flex-col gap-1 p-3">
      {!collapsed && (
        <p className="mb-1 flex items-center gap-2 px-2 pb-1.5 pt-1 font-mono text-[10px] font-bold uppercase tracking-[0.24em] text-muted-foreground">
          <span className="size-1 bg-primary" aria-hidden="true" />
          Workspace // Sectors
        </p>
      )}
      {NAV_ITEMS.map((item) => {
        const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href)
        const Icon = item.icon
        const badge =
          item.href === '/diagnostics' && diagnostic.case === 'soiling'
            ? 'bg-destructive'
            : item.href === '/hardware' && link.status === 'connected'
              ? 'bg-chart-2'
              : null
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? 'page' : undefined}
            title={collapsed ? item.label : undefined}
            className={cn(
              'ln-sweep group relative flex items-center gap-2.5 rounded-sm px-3 py-2.5 text-[11px] uppercase tracking-[0.11em] transition-all duration-200 hover:translate-x-1',
              active
                ? 'bg-sidebar-accent font-black italic text-sidebar-accent-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]'
                : 'font-semibold text-muted-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground',
              collapsed && 'justify-center px-0 hover:translate-x-0',
            )}
          >
            {active && <span className="ln-accent-rule absolute inset-y-1 left-0 w-1 rounded-r-full bg-primary" aria-hidden="true" />}
            <Icon className={cn('size-4 shrink-0 transition-transform duration-200 group-hover:scale-110', active && 'text-primary')} aria-hidden="true" />
            {!collapsed && (
              <>
                <span className="truncate">{item.short}</span>
                <span
                  className={cn(
                    'ml-auto flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-[0.14em]',
                    active ? 'text-primary' : 'text-muted-foreground/75 group-hover:text-foreground',
                  )}
                >
                  [{item.code}]
                  {badge && (
                    <span
                      className={cn('inline-block size-1.5 rounded-full', badge)}
                      aria-hidden="true"
                    />
                  )}
                </span>
              </>
            )}
            {badge && collapsed && (
              <span
                className={cn('absolute right-1.5 top-1.5 size-1.5 rounded-full', badge)}
                aria-hidden="true"
              />
            )}
          </Link>
        )
      })}
    </nav>
  )
}
