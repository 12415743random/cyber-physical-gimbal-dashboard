'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { ChevronsLeft, ChevronsRight, Menu, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { NAV_ITEMS } from './nav-items'
import { ThemeToggle } from './theme-toggle'
import { StatusHeader } from './status-header'
import { useSolar } from '@/components/solar/solar-provider'

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    setMobileOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!mobileOpen) return
    const handler = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false)
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [mobileOpen])

  return (
    <div className="flex min-h-dvh flex-col">
      <div className="flex flex-1">
        <aside
          className={cn(
            'sticky top-0 hidden h-dvh shrink-0 flex-col border-r bg-sidebar text-sidebar-foreground backdrop-blur-xl transition-[width] duration-300 lg:flex',
            collapsed ? 'w-[68px]' : 'w-64',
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
          <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6 md:px-6 md:py-8">
            {children}
            <footer className="mt-auto rounded-xl border bg-card px-4 py-3 text-xs leading-relaxed text-muted-foreground shadow-2xs">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                <p>
                  NOAA General Solar Position + Spencer (1971) series · Liu–Jordan isotropic transposition · Weather by{' '}
                  <a href="https://open-meteo.com" target="_blank" rel="noreferrer" className="font-medium text-foreground underline underline-offset-2">
                    Open-Meteo
                  </a>{' '}
                  (CC BY 4.0)
                </p>
                <p className="font-mono font-medium text-foreground">DSCE · CSE-F · G7 · 2026–27</p>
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
        <div className="min-w-0 leading-tight">
          <p className="truncate text-sm font-semibold tracking-tight">Solar-Step</p>
          <p className="truncate font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
            Edge Optimizer · G7
          </p>
        </div>
      )}
    </div>
  )
}

function SidebarNav({ pathname, collapsed }: { pathname: string; collapsed: boolean }) {
  const { diagnostic, link } = useSolar()
  return (
    <nav className="flex flex-col gap-0.5 p-2.5">
      {!collapsed && (
        <p className="px-2 pb-1.5 pt-2 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
          Workspace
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
              'group relative flex items-center gap-3 rounded-md px-2.5 py-2 text-sm transition-colors',
              active
                ? 'bg-sidebar-accent font-medium text-sidebar-accent-foreground'
                : 'text-muted-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground',
              collapsed && 'justify-center px-0',
            )}
          >
            {active && <span className="absolute inset-y-1.5 left-0 w-0.5 rounded-full bg-primary" aria-hidden="true" />}
            <Icon className={cn('size-4 shrink-0', active && 'text-primary')} aria-hidden="true" />
            {!collapsed && (
              <>
                <span className="truncate">{item.label}</span>
                <span className="ml-auto flex items-center gap-1 font-mono text-[10px] text-muted-foreground">
                  {item.code}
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
