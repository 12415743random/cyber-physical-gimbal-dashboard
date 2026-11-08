export function PageIntro({ eyebrow, title, children }: { eyebrow: string; title: string; children?: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <p className="font-mono text-xs uppercase tracking-widest text-primary">{eyebrow}</p>
      <h2 className="text-balance text-2xl font-semibold tracking-tight md:text-3xl">{title}</h2>
      {children && <p className="max-w-3xl text-pretty leading-relaxed text-muted-foreground">{children}</p>}
    </section>
  )
}

export function LoadingBlock() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true" aria-label="Loading solar model">
      <div className="h-28 w-full animate-pulse rounded-lg bg-muted" />
      <div className="h-80 w-full animate-pulse rounded-lg bg-muted" />
    </div>
  )
}
