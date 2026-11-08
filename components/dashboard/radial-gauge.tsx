import { cn } from '@/lib/utils'

interface RadialGaugeProps {
  label: string
  value: number | null
  /** Needle position, 0–1. */
  fraction: number
  formattedValue: string
  unit: string
  ticks: { fraction: number; label: string }[]
  colorClass?: string
  footnote?: string
}

const START_ANGLE = -120
const SWEEP = 240
const RADIUS = 80
const CENTER = 100

function polar(angleDeg: number, radius = RADIUS) {
  const rad = ((angleDeg - 90) * Math.PI) / 180
  return { x: CENTER + radius * Math.cos(rad), y: CENTER + radius * Math.sin(rad) }
}

function arcPath(fromDeg: number, toDeg: number) {
  const start = polar(fromDeg)
  const end = polar(toDeg)
  const largeArc = toDeg - fromDeg > 180 ? 1 : 0
  return `M ${start.x} ${start.y} A ${RADIUS} ${RADIUS} 0 ${largeArc} 1 ${end.x} ${end.y}`
}

export function RadialGauge({
  label,
  value,
  fraction,
  formattedValue,
  unit,
  ticks,
  colorClass = 'text-primary',
  footnote,
}: RadialGaugeProps) {
  const clamped = Math.min(1, Math.max(0, fraction))
  const trackPath = arcPath(START_ANGLE, START_ANGLE + SWEEP)
  const hasValue = value !== null

  return (
    <figure className="flex flex-col items-center gap-2 rounded-lg border bg-muted/30 p-4">
      <figcaption className="self-start text-sm font-medium">{label}</figcaption>
      <div
        className="relative w-full max-w-56"
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={hasValue ? Math.round(clamped * 100) : undefined}
        aria-valuetext={hasValue ? `${formattedValue} ${unit}` : 'No data'}
      >
        <svg viewBox="0 0 200 170" className="w-full" aria-hidden="true">
          <path d={trackPath} fill="none" className="stroke-muted" strokeWidth={14} strokeLinecap="round" />
          <path
            d={trackPath}
            fill="none"
            pathLength={1}
            strokeDasharray={`${hasValue ? clamped : 0} 2`}
            strokeWidth={14}
            strokeLinecap="round"
            strokeOpacity={hasValue && clamped > 0.002 ? 1 : 0}
            className={cn('stroke-current transition-[stroke-dasharray] duration-700 ease-out', colorClass)}
          />
          {ticks.map((tick) => {
            const angle = START_ANGLE + tick.fraction * SWEEP
            const inner = polar(angle, RADIUS - 12)
            const outer = polar(angle, RADIUS - 18)
            const text = polar(angle, RADIUS - 30)
            return (
              <g key={tick.label}>
                <line
                  x1={inner.x}
                  y1={inner.y}
                  x2={outer.x}
                  y2={outer.y}
                  className="stroke-muted-foreground/60"
                  strokeWidth={1.5}
                />
                <text
                  x={text.x}
                  y={text.y}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  className="fill-muted-foreground font-mono text-[9px]"
                >
                  {tick.label}
                </text>
              </g>
            )
          })}
        </svg>
        <div className="absolute inset-x-0 top-[46%] flex flex-col items-center">
          <span className="font-mono text-3xl font-semibold tabular-nums tracking-tight">
            {hasValue ? formattedValue : '—'}
          </span>
          <span className="text-xs text-muted-foreground">{unit}</span>
        </div>
      </div>
      {footnote && <p className="text-center text-xs text-muted-foreground">{footnote}</p>}
    </figure>
  )
}
