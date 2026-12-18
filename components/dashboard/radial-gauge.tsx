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
  /** Plain text for static notes, or a label/value pair for a live secondary reading. */
  footnote?: string | { label: string; value: string }
}

const START_ANGLE = -120
const SWEEP = 240
const RADIUS = 80
const CENTER = 100
/** Reading sits in the hub; the unit sits in the open gap below the arc, clear of the tick labels. */
const VALUE_FONT = 26
const VALUE_MAX_WIDTH = 88
const UNIT_FONT = 10.5
const UNIT_MAX_WIDTH = 132
const UNIT_Y = 164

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
  const displayValue = hasValue && formattedValue ? formattedValue : '—'

  return (
    <figure className="ln-glass ln-spot group flex flex-col items-center gap-2 rounded-sm p-4 transition-all duration-200 hover:-translate-y-0.5">
      <figcaption className="relative z-10 self-start font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground transition-colors group-hover:text-foreground">
        {label}
      </figcaption>
      <div
        className="relative w-full max-w-56"
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={hasValue ? Math.round(clamped * 100) : undefined}
        aria-valuetext={hasValue ? `${formattedValue} ${unit}` : 'No data'}
      >
        <svg viewBox="0 0 200 176" className="w-full" aria-hidden="true">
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
          <text
            x={CENTER}
            y={CENTER - 2}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={VALUE_FONT}
            {...(displayValue.length * VALUE_FONT * 0.6 > VALUE_MAX_WIDTH
              ? { textLength: VALUE_MAX_WIDTH, lengthAdjust: 'spacingAndGlyphs' as const }
              : {})}
            className="fill-foreground font-mono font-semibold tabular-nums"
          >
            {displayValue}
          </text>
          <text
            x={CENTER}
            y={UNIT_Y}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={UNIT_FONT}
            {...(unit.length * UNIT_FONT * 0.6 > UNIT_MAX_WIDTH
              ? { textLength: UNIT_MAX_WIDTH, lengthAdjust: 'spacingAndGlyphs' as const }
              : {})}
            className="fill-muted-foreground font-mono"
          >
            {unit}
          </text>
        </svg>
      </div>
      {typeof footnote === 'string' ? (
        <p className="text-center text-xs text-muted-foreground">{footnote}</p>
      ) : footnote ? (
        <p className="relative z-10 flex items-baseline gap-2 rounded-sm border bg-background/60 px-3 py-1 backdrop-blur-md">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            {footnote.label}
          </span>
          <span className={cn('font-mono text-sm font-semibold tabular-nums', colorClass)}>{footnote.value}</span>
        </p>
      ) : null}
    </figure>
  )
}
