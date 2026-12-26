import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { compassDirection, type SolarPosition } from '@/lib/solar-position'
import { REGIME_LABEL, type SkyRegime } from '@/lib/diffuse-model'
import { cn } from '@/lib/utils'

const W = 520
const H = 344
const GROUND_Y = 286
const ARC = { cx: 260, rx: 220, ry: 204 }
const PIVOT = { x: 260, y: 190 }
const PANEL_HALF = 84
const PANEL_THICK = 9

interface PanelDiagramProps {
  position: SolarPosition
  servoAngle?: number
  /** 0–100 %. */
  cloudCover?: number | null
  /** Particulate soiling loss, 0–100 %. */
  soiling?: number
  regime?: SkyRegime | null
  /** Total daylight duration in minutes, used to scale the sun arc correctly. */
  daylightMinutes?: number
}

const DEG = Math.PI / 180

function sunOnArc(position: SolarPosition, daylightMinutes?: number) {
  // Map hourAngle across the actual daylight hour-angle span so summer days
  // where |ha| > 90° still show the sun smoothly on the arc.
  // Earth rotates 1° every 4 minutes, so half-daylight span = daylightMinutes / 8.
  const ha = Math.max(-180, Math.min(180, position.hourAngle))
  const haSpan = Math.min(180, Math.max(45, (daylightMinutes ?? 720) / 8))
  const displayTheta = Math.max(0, Math.min(Math.PI, ((ha + haSpan) / (2 * haSpan)) * Math.PI))
  const sinEl = Math.sin(Math.max(0, position.elevation) * DEG)
  const x = ARC.cx - ARC.rx * Math.cos(displayTheta)
  const y = GROUND_Y - ARC.ry * sinEl
  const morning = position.hourAngle < 0
  return { x, y, morning }
}

function Cloud({ x, y, scale, opacity, drift }: { x: number; y: number; scale: number; opacity: number; drift: number }) {
  return (
    <g opacity={opacity} style={{ transition: 'opacity 700ms ease' }}>
      <g transform={`translate(${x} ${y})`}>
        <animateTransform
          attributeName="transform"
          type="translate"
          values={`${x} ${y}; ${x + drift} ${y}; ${x} ${y}`}
          dur={`${28 + Math.abs(drift)}s`}
          repeatCount="indefinite"
          additive="replace"
        />
        <g transform={`scale(${scale})`}>
          <ellipse cx={0} cy={0} rx={34} ry={14} fill="var(--twin-cloud)" />
          <ellipse cx={-16} cy={-8} rx={18} ry={14} fill="var(--twin-cloud)" />
          <ellipse cx={12} cy={-12} rx={22} ry={18} fill="var(--twin-cloud)" />
        </g>
      </g>
    </g>
  )
}

export function PanelDiagram({ position, servoAngle, cloudCover = null, soiling = 0, regime = null, daylightMinutes }: PanelDiagramProps) {
  const day = position.isDaylight
  const tilt = servoAngle ?? (day ? (position.optimalTilt ?? 0) : 0)
  const sun = sunOnArc(position, daylightMinutes)
  const towardEast = sun.morning
  const rotation = towardEast ? -tilt : tilt
  const clouds = Math.min(100, Math.max(0, cloudCover ?? 0)) / 100
  const grime = Math.min(100, Math.max(0, soiling)) / 100
  const incidence = day ? Math.abs((90 - position.elevation) - tilt) : null
  const beamOpacity = day ? Math.max(0.12, 1 - clouds * 0.85) : 0

  const speckles = Array.from({ length: 34 }, (_, i) => ({
    x: -PANEL_HALF + 6 + ((i * 53) % (PANEL_HALF * 2 - 12)),
    y: -PANEL_THICK / 2 - 1 + ((i * 7) % 3),
    r: 0.8 + ((i * 13) % 5) / 3,
    threshold: (i % 17) / 17,
  }))

  return (
    <Card className="shrink-0">
      <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-1">
          <CardTitle>Cyber-Physical Gimbal Digital Twin</CardTitle>
          <CardDescription className="text-pretty">
            Side elevation, East → West. The panel mirrors the live servo angle; clouds and dust follow the model. The
            real gimbal is single-axis and tilts toward the south; the twin mirrors the commanded angle.
          </CardDescription>
        </div>
        <span className="shrink-0 rounded border px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
          {regime ? REGIME_LABEL[regime] : day ? 'Awaiting weather' : 'Night · stowed'}
        </span>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className={cn(
            'block h-auto w-full overflow-hidden rounded-xl border [--twin-cloud:oklch(0.97_0.005_250)] [--twin-ground:oklch(0.86_0.04_95)]',
            'dark:[--twin-cloud:oklch(0.62_0.02_260)] dark:[--twin-ground:oklch(0.27_0.03_260)]',
          )}
          role="img"
          aria-label={
            day
              ? `Panel tilted ${tilt.toFixed(1)} degrees toward the ${towardEast ? 'east' : 'west'}. Sun at ${position.elevation.toFixed(1)} degrees elevation, azimuth ${position.azimuth.toFixed(0)} degrees. Cloud cover ${Math.round(clouds * 100)} percent, soiling ${Math.round(grime * 100)} percent.`
              : 'Sun below the horizon, panel stowed flat'
          }
        >
          <defs>
            <linearGradient id="twin-sky" x1="0" y1="0" x2="0" y2="1">
              {day ? (
                <>
                  <stop offset="0%" stopColor={clouds > 0.7 ? 'oklch(0.72 0.02 250)' : 'oklch(0.78 0.09 235)'} />
                  <stop offset="100%" stopColor={clouds > 0.7 ? 'oklch(0.88 0.01 250)' : 'oklch(0.95 0.04 85)'} />
                </>
              ) : (
                <>
                  <stop offset="0%" stopColor="oklch(0.16 0.04 265)" />
                  <stop offset="100%" stopColor="oklch(0.28 0.05 270)" />
                </>
              )}
            </linearGradient>
            <radialGradient id="twin-sun-glow">
              <stop offset="0%" stopColor="oklch(0.9 0.16 85)" stopOpacity="0.9" />
              <stop offset="100%" stopColor="oklch(0.9 0.16 85)" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="twin-cell" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="oklch(0.3 0.06 260)" />
              <stop offset="50%" stopColor="oklch(0.42 0.09 255)" />
              <stop offset="100%" stopColor="oklch(0.3 0.06 260)" />
            </linearGradient>
          </defs>

          <rect x={0} y={0} width={W} height={H} fill="url(#twin-sky)" style={{ transition: 'all 700ms' }} />

          <path
            d={`M ${ARC.cx - ARC.rx} ${GROUND_Y} A ${ARC.rx} ${ARC.ry} 0 0 1 ${ARC.cx + ARC.rx} ${GROUND_Y}`}
            fill="none"
            stroke="oklch(0.5 0.03 60 / 0.45)"
            strokeDasharray="3 6"
          />
          {[30, 60, 90].map((deg) => {
            const t = deg * DEG
            const x = ARC.cx - ARC.rx * Math.cos(t)
            const y = GROUND_Y - ARC.ry * Math.sin(t)
            return (
              <text key={deg} x={x} y={y - 6} textAnchor="middle" fontSize={9} fill={day ? 'oklch(0.38 0.03 60)' : 'oklch(0.75 0.02 250)'} className="font-mono">
                {`${deg}°`}
              </text>
            )
          })}

          {day && (
            <g style={{ transition: 'transform 900ms cubic-bezier(.2,.7,.2,1)', transform: `translate(${sun.x}px, ${sun.y}px)` }}>
              <circle r={44} fill="url(#twin-sun-glow)" opacity={1 - clouds * 0.6} />
              <g opacity={1 - clouds * 0.7}>
                {Array.from({ length: 12 }, (_, i) => (
                  <line
                    key={i}
                    x1={0}
                    y1={-20}
                    x2={0}
                    y2={-28}
                    stroke="oklch(0.78 0.17 65)"
                    strokeWidth={2.2}
                    strokeLinecap="round"
                    transform={`rotate(${i * 30})`}
                  />
                ))}
                <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="40s" repeatCount="indefinite" />
              </g>
              <circle r={15} fill="oklch(0.86 0.17 80)" stroke="oklch(0.74 0.17 62)" strokeWidth={2} />
            </g>
          )}

          {day && (
            <line
              x1={sun.x}
              y1={sun.y}
              x2={PIVOT.x}
              y2={PIVOT.y - 6}
              stroke="oklch(0.74 0.17 62)"
              strokeWidth={1.6}
              strokeDasharray="5 5"
              opacity={beamOpacity}
              style={{ transition: 'all 900ms' }}
            >
              <animate attributeName="stroke-dashoffset" from="20" to="0" dur="1.2s" repeatCount="indefinite" />
            </line>
          )}

          <Cloud x={110} y={70} scale={1.1} opacity={clouds} drift={30} />
          <Cloud x={330} y={48} scale={1.3} opacity={Math.max(0, clouds - 0.15) * 1.15} drift={-24} />
          <Cloud x={430} y={104} scale={0.9} opacity={Math.max(0, clouds - 0.35) * 1.4} drift={18} />
          <Cloud x={220} y={118} scale={0.8} opacity={Math.max(0, clouds - 0.55) * 2} drift={-14} />

          <rect x={0} y={GROUND_Y} width={W} height={H - GROUND_Y} fill="var(--twin-ground)" />
          <line x1={0} y1={GROUND_Y} x2={W} y2={GROUND_Y} stroke="oklch(0.45 0.03 60 / 0.5)" />
          <text x={14} y={GROUND_Y + 20} fontSize={11} className="fill-foreground font-mono font-semibold">
            E · 90°
          </text>
          <text x={W - 14} y={GROUND_Y + 20} fontSize={11} textAnchor="end" className="fill-foreground font-mono font-semibold">
            W · 270°
          </text>

          <rect x={PIVOT.x - 30} y={GROUND_Y - 6} width={60} height={6} rx={1.5} fill="oklch(0.35 0.02 60)" />
          <rect x={PIVOT.x - 4} y={PIVOT.y} width={8} height={GROUND_Y - PIVOT.y - 6} fill="oklch(0.55 0.01 260)" />

          {/* Fixed BH1750 light sensor mast on the base */}
          <g aria-label="BH1750 light sensor mast">
            <rect x={PIVOT.x + 148} y={GROUND_Y - 38} width={3} height={38} fill="oklch(0.48 0.02 260)" />
            <rect x={PIVOT.x + 143} y={GROUND_Y - 43} width={13} height={6} rx={1.5} fill="oklch(0.32 0.08 240)" />
            <rect x={PIVOT.x + 145} y={GROUND_Y - 45} width={9} height={2.5} rx={0.8} fill="oklch(0.75 0.14 85)" />
            <text x={PIVOT.x + 150} y={GROUND_Y + 12} textAnchor="middle" fontSize={7.5} className="fill-muted-foreground font-mono">
              BH1750
            </text>
          </g>

          <g aria-label="MG996R servo base housing">
            <rect x={PIVOT.x - 24} y={GROUND_Y + 4} width={48} height={22} rx={3} fill="#1f2228" stroke="rgba(255,255,255,0.22)" strokeWidth={1} />
            <rect x={PIVOT.x - 30} y={GROUND_Y + 11} width={60} height={4} rx={1} fill="#2c3038" />
            <text x={PIVOT.x} y={GROUND_Y + 18} textAnchor="middle" fontSize={7} fill="white" className="font-mono font-semibold">
              MG996R
            </text>
          </g>

          <g
            style={{
              transform: `translate(${PIVOT.x}px, ${PIVOT.y}px) rotate(${rotation}deg)`,
              transition: 'transform 900ms cubic-bezier(.2,.7,.2,1)',
            }}
          >
            <rect
              x={-PANEL_HALF - 3}
              y={-PANEL_THICK / 2 - 1}
              width={PANEL_HALF * 2 + 6}
              height={PANEL_THICK + 2}
              rx={1.5}
              fill="oklch(0.78 0.01 250)"
            />
            <rect x={-PANEL_HALF} y={-PANEL_THICK / 2} width={PANEL_HALF * 2} height={PANEL_THICK} fill="url(#twin-cell)" />
            {Array.from({ length: 7 }, (_, i) => (
              <line
                key={i}
                x1={-PANEL_HALF + ((i + 1) * PANEL_HALF * 2) / 8}
                x2={-PANEL_HALF + ((i + 1) * PANEL_HALF * 2) / 8}
                y1={-PANEL_THICK / 2}
                y2={PANEL_THICK / 2}
                stroke="oklch(0.8 0.02 250 / 0.5)"
                strokeWidth={0.8}
              />
            ))}
            <rect
              x={-PANEL_HALF}
              y={-PANEL_THICK / 2 - 3}
              width={PANEL_HALF * 2}
              height={5}
              fill="oklch(0.45 0.07 55)"
              opacity={grime * 0.95}
              style={{ transition: 'opacity 700ms' }}
            />
            {speckles.map((s, i) => (
              <circle
                key={i}
                cx={s.x}
                cy={s.y}
                r={s.r}
                fill="oklch(0.38 0.06 50)"
                opacity={grime > s.threshold * 0.6 ? Math.min(1, grime * 1.6) : 0}
                style={{ transition: 'opacity 700ms' }}
              />
            ))}
            {/* Clean reference cell mounted on the same tilting plate */}
            <rect
              x={PANEL_HALF - 26}
              y={-PANEL_THICK / 2 - 4}
              width={22}
              height={3.5}
              rx={0.8}
              fill="oklch(0.55 0.14 210)"
              stroke="oklch(0.88 0.02 250)"
              strokeWidth={0.7}
            />
            <circle r={4.5} fill="oklch(0.25 0.01 260)" stroke="oklch(0.85 0.01 260)" strokeWidth={1.5} />
          </g>

          <g
            opacity={tilt >= 0.5 ? 1 : 0}
            style={{ transition: 'opacity 300ms ease' }}
          >
            <line
              x1={PIVOT.x}
              y1={PIVOT.y}
              x2={PIVOT.x + (towardEast ? 64 : -64)}
              y2={PIVOT.y}
              stroke="oklch(0.55 0.19 35 / 0.8)"
              strokeWidth={1.5}
              strokeDasharray="3 3"
            />
            <circle
              cx={0}
              cy={0}
              r={52}
              pathLength={360}
              fill="none"
              stroke="oklch(0.58 0.2 35)"
              strokeWidth={2.2}
              strokeLinecap="round"
              transform={`translate(${PIVOT.x} ${PIVOT.y}) scale(${towardEast ? 1 : -1} -1)`}
              strokeDasharray={`${Math.max(0, tilt)} 360`}
              style={{
                transition: 'stroke-dasharray 900ms cubic-bezier(.2,.7,.2,1)',
              }}
            />
          </g>

          <g className="font-mono" fontSize={10}>
            <g
            style={{ transition: 'transform 700ms cubic-bezier(.2,.7,.2,1)' }}
            transform={`translate(${PIVOT.x + (towardEast ? 67 : -67)} ${PIVOT.y + 34})`}
          >
              <rect
                x={-34}
                y={-11}
                width={68}
                height={18}
                rx={4}
                fill="oklch(0.2 0.03 260 / 0.88)"
                className="opacity-0 transition-opacity dark:opacity-100"
              />
              <text
                x={0}
                y={2}
                textAnchor="middle"
                fontWeight={600}
                className={
                  day
                    ? 'fill-[oklch(0.22_0.03_55)] dark:fill-[oklch(0.96_0.02_85)]'
                    : 'fill-[oklch(0.96_0.02_85)]'
                }
              >
                {`β = ${tilt.toFixed(1)}°`}
              </text>
            </g>
            <text x={12} y={20} fill={day ? 'oklch(0.22 0.03 55)' : 'oklch(0.92 0.02 80)'} fontWeight={600}>
              {'MG996R · GPIO18'}
            </text>
            <text x={12} y={34} fill={day ? 'oklch(0.35 0.03 60)' : 'oklch(0.78 0.02 80)'}>
              {day ? `α ${position.elevation.toFixed(1)}° · γ ${position.azimuth.toFixed(0)}° ${compassDirection(position.azimuth)}` : 'Sun below horizon'}
            </text>
            <text x={W - 12} y={20} textAnchor="end" fill={day ? 'oklch(0.22 0.03 55)' : 'oklch(0.92 0.02 80)'}>
              {`clouds ${Math.round(clouds * 100)}%`}
            </text>
            <text x={W - 12} y={34} textAnchor="end" fill={grime > 0.25 ? 'oklch(0.5 0.18 30)' : (day ? 'oklch(0.35 0.03 60)' : 'oklch(0.78 0.02 80)')}>
              {`dust ${Math.round(grime * 100)}%`}
            </text>
          </g>
        </svg>

        <dl className="grid grid-cols-2 gap-2 text-sm md:grid-cols-4">
          {[
            { k: 'Servo tilt β', v: `${tilt.toFixed(1)}°` },
            { k: 'Face toward', v: day ? `${compassDirection(position.azimuth)} · ${position.azimuth.toFixed(0)}°` : '—' },
            { k: 'Incidence θ', v: incidence === null ? '—' : `${incidence.toFixed(1)}°` },
            { k: 'Soiling layer', v: `${Math.round(grime * 100)}%` },
          ].map((item) => (
            <div key={item.k} className="rounded-md border px-3 py-2">
              <dt className="text-xs text-muted-foreground">{item.k}</dt>
              <dd className="font-mono font-medium tabular-nums">{item.v}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  )
}

