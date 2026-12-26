import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

interface CollapsibleSectionProps {
  title: string
  subtitle?: string
  tag?: string
  defaultOpen?: boolean
  className?: string
  children: React.ReactNode
}

/**
 * Accessible, zero-JS progressive-disclosure drawer using native <details>/<summary>.
 * Keeps full technical data in SSR HTML so search engines index 100% of content
 * while keeping the default layout spacious, calm, and uncluttered.
 */
export function CollapsibleSection({
  title,
  subtitle,
  tag = 'Details',
  defaultOpen = false,
  className,
  children,
}: CollapsibleSectionProps) {
  return (
    <details
      open={defaultOpen}
      className={cn(
        'group/details rounded-sm border bg-card/65 transition-colors open:bg-card/85',
        className,
      )}
    >
      <summary className="ln-sweep flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-accent/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
        <div className="flex min-w-0 flex-col gap-0.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-primary">
              {tag}
            </span>
            <h3 className="text-sm font-bold italic uppercase tracking-tight text-foreground sm:text-base">
              {title}
            </h3>
          </div>
          {subtitle && (
            <p className="text-xs leading-relaxed text-muted-foreground">{subtitle}</p>
          )}
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-sm border bg-secondary/60 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground transition-colors group-hover/details:border-primary/50 group-hover/details:text-foreground">
          <span className="group-open/details:hidden">Show</span>
          <span className="hidden group-open/details:inline">Hide</span>
          <ChevronDown
            className="size-3.5 transition-transform duration-200 group-open/details:rotate-180"
            aria-hidden="true"
          />
        </span>
      </summary>
      <div className="flex flex-col gap-5 border-t px-5 py-5 md:px-6 md:py-6">
        {children}
      </div>
    </details>
  )
}
