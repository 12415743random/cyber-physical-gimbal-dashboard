export function PageIntro({ eyebrow, title, children }: { eyebrow: string; title: string; children?: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3 pb-1">
      <div className="flex items-center gap-3">
        <span className="inline-flex items-center gap-2 rounded-sm border bg-secondary/70 px-2.5 py-1 font-mono text-[10.5px] font-semibold uppercase tracking-[0.18em] backdrop-blur-md">
          <span className="inline-block size-1.5 rounded-none bg-primary" aria-hidden="true" />
          {eyebrow}
        </span>
        <span className="ln-accent-rule h-px flex-1 bg-gradient-to-r from-border via-border/40 to-transparent" aria-hidden="true" />
      </div>
      <h2 className="text-balance text-3xl font-black italic uppercase tracking-tight md:text-4xl">{title}</h2>
      {children && <p className="max-w-3xl text-pretty leading-relaxed text-muted-foreground">{children}</p>}
    </section>
  )
}

export function LoadingBlock() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true" aria-label="Loading solar model">
      <div className="ln-glass h-28 w-full animate-pulse rounded-sm border" />
      <div className="ln-glass h-80 w-full animate-pulse rounded-sm border" />
    </div>
  )
}
