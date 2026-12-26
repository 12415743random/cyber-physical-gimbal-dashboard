'use client'

import { useState, type ReactNode } from 'react'
import {
  BookOpen,
  Building2,
  Calendar,
  Check,
  Copy,
  GraduationCap,
  Lightbulb,
  Mail,
  Phone,
  Target,
  UserCheck,
  Wrench,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { PageIntro } from '@/components/solar/page-intro'
import { CollapsibleSection } from '@/components/solar/collapsible-section'
import { cn } from '@/lib/utils'

interface Member {
  code: string
  name: string
  usn: string
  phone: string
  email: string
  accent: string
  bar: string
  badge: string
  border: string
  tint: string
  selectedCard: string
  selectedWatermark: string
  selectedMuted: string
  selectedDivider: string
  selectedBadge: string
  selectedChip: string
  selectedBtnPrimary: string
  selectedBtnSecondary: string
  selectedBar: string
  selectedActivePill: string
  selectedCopyHover: string
}

const TEAM: Member[] = [
  {
    code: '01',
    name: 'Darshil Kataria',
    usn: '26UGDS1814',
    phone: '7600639454',
    email: 'darshilkataria050608@gmail.com',
    accent: 'text-chart-1',
    bar: 'bg-chart-1',
    badge: 'bg-chart-1 text-primary-foreground',
    border: 'border-chart-1',
    tint: 'bg-chart-1/12',
    selectedCard: 'border-2 border-[#FFD27D] bg-gradient-to-br from-[#FFA826] via-[#F09B26] to-[#DC7E0B] text-[#1A1308] shadow-[0_0_0_3px_rgba(255,180,50,0.45),0_28px_72px_-12px_rgba(240,155,38,0.85)] ring-4 ring-[#F09B26]/35',
    selectedWatermark: 'text-[#1A1308] opacity-[0.12]',
    selectedMuted: 'text-[#1A1308]/80',
    selectedDivider: 'border-[#1A1308]/20',
    selectedBadge: 'bg-[#1A1308] text-[#F8C46C]',
    selectedChip: 'border-[#1A1308]/25 bg-[#1A1308]/10 text-[#1A1308] hover:bg-[#1A1308]/20',
    selectedBtnPrimary: 'border-[#1A1308] bg-[#1A1308] text-[#F8C46C] hover:bg-[#2B200E]',
    selectedBtnSecondary: 'border-[#1A1308]/35 bg-[#1A1308]/10 text-[#1A1308] hover:border-[#1A1308] hover:bg-[#1A1308]/20',
    selectedBar: 'bg-[#1A1308]/25',
    selectedActivePill: 'bg-[#1A1308] text-[#F8C46C]',
    selectedCopyHover: 'text-[#1A1308]/75 hover:border-[#1A1308]/30 hover:bg-[#1A1308]/12 hover:text-[#1A1308]',
  },
  {
    code: '02',
    name: 'Rithvik R Nair',
    usn: '26UGDS1811',
    phone: '9359962290',
    email: 'rithviknair73@gmail.com',
    accent: 'text-chart-2',
    bar: 'bg-chart-2',
    badge: 'bg-chart-2 text-white',
    border: 'border-chart-2',
    tint: 'bg-chart-2/12',
    selectedCard: 'border-2 border-[#67E8F9] bg-gradient-to-br from-[#1E8898] via-[#166673] to-[#0D4650] text-white shadow-[0_0_0_3px_rgba(45,212,191,0.42),0_28px_72px_-12px_rgba(20,145,165,0.85)] ring-4 ring-[#22D3EE]/30',
    selectedWatermark: 'text-white opacity-[0.12]',
    selectedMuted: 'text-white/82',
    selectedDivider: 'border-white/22',
    selectedBadge: 'bg-white text-[#124E57]',
    selectedChip: 'border-white/30 bg-white/14 text-white hover:bg-white/22',
    selectedBtnPrimary: 'border-white bg-white text-[#124E57] hover:bg-white/90',
    selectedBtnSecondary: 'border-white/35 bg-white/12 text-white hover:border-white hover:bg-white/22',
    selectedBar: 'bg-white/30',
    selectedActivePill: 'bg-white text-[#124E57]',
    selectedCopyHover: 'text-white/75 hover:border-white/35 hover:bg-white/15 hover:text-white',
  },
  {
    code: '03',
    name: 'Neeraj Kumar',
    usn: '26UGDS1813',
    phone: '9050032304',
    email: 'neerajsahu1117@gmail.com',
    accent: 'text-chart-3',
    bar: 'bg-chart-3',
    badge: 'bg-chart-3 text-white',
    border: 'border-chart-3',
    tint: 'bg-chart-3/12',
    selectedCard: 'border-2 border-[#FDBA74] bg-gradient-to-br from-[#DC522C] via-[#B83E1E] to-[#8C290F] text-white shadow-[0_0_0_3px_rgba(251,146,60,0.45),0_28px_72px_-12px_rgba(200,66,30,0.88)] ring-4 ring-[#F97316]/32',
    selectedWatermark: 'text-white opacity-[0.12]',
    selectedMuted: 'text-white/82',
    selectedDivider: 'border-white/22',
    selectedBadge: 'bg-white text-[#8E2D13]',
    selectedChip: 'border-white/30 bg-white/14 text-white hover:bg-white/22',
    selectedBtnPrimary: 'border-white bg-white text-[#8E2D13] hover:bg-white/90',
    selectedBtnSecondary: 'border-white/35 bg-white/12 text-white hover:border-white hover:bg-white/22',
    selectedBar: 'bg-white/30',
    selectedActivePill: 'bg-white text-[#8E2D13]',
    selectedCopyHover: 'text-white/75 hover:border-white/35 hover:bg-white/15 hover:text-white',
  },
  {
    code: '04',
    name: 'Pushkar Maurya',
    usn: '26UGDS1809',
    phone: '8340108060',
    email: 'pushkarmaurya6@proton.me',
    accent: 'text-[#9A6F00] dark:text-chart-5',
    bar: 'bg-[#C99600]',
    badge: 'bg-[#B8860B] text-white',
    border: 'border-[#C99600]',
    tint: 'bg-[#C99600]/15 border-[#C99600]/40',
    selectedCard: 'border-2 border-[#FEF08A] bg-gradient-to-br from-[#F0BE1E] via-[#D19D08] to-[#A67900] text-[#1A1308] shadow-[0_0_0_3px_rgba(250,204,21,0.48),0_28px_72px_-12px_rgba(209,157,8,0.85)] ring-4 ring-[#EAB308]/35',
    selectedWatermark: 'text-[#1A1308] opacity-[0.12]',
    selectedMuted: 'text-[#1A1308]/80',
    selectedDivider: 'border-[#1A1308]/20',
    selectedBadge: 'bg-[#1A1308] text-[#F7DC72]',
    selectedChip: 'border-[#1A1308]/25 bg-[#1A1308]/10 text-[#1A1308] hover:bg-[#1A1308]/20',
    selectedBtnPrimary: 'border-[#1A1308] bg-[#1A1308] text-[#F7DC72] hover:bg-[#2A2006]',
    selectedBtnSecondary: 'border-[#1A1308]/35 bg-[#1A1308]/10 text-[#1A1308] hover:border-[#1A1308] hover:bg-[#1A1308]/20',
    selectedBar: 'bg-[#1A1308]/25',
    selectedActivePill: 'bg-[#1A1308] text-[#F7DC72]',
    selectedCopyHover: 'text-[#1A1308]/75 hover:border-[#1A1308]/30 hover:bg-[#1A1308]/12 hover:text-[#1A1308]',
  },
]

const FACTS = [
  { label: 'Title', value: 'SOLAR STEP ANGLE AND EFFICIENCY OPTIMIZER' },
  { label: 'Domain', value: 'Energy Management' },
  { label: 'Timeline', value: 'Sep 2026 to Jan 2027' },
  { label: 'Project Guide', value: 'Dr. Anupama Girish (Associate Professor – Dept. of Computer Science)' },
]

const HARDWARE = [
  'ESP32 30-pin DevKit microcontroller',
  'MG996R servo · PWM GPIO18 (10 kΩ pull-down)',
  'INA219 ×2 current sensors (bus 0 main, bus 1 reference, 0x40, R100)',
  'BH1750 ambient lux sensor (bus 0, 0x23, MTreg=32)',
  'Clean reference cell (5–6 V, 100–250 mA, short-circuited via INA219 #2)',
  '0–25V voltage divider sensor (GPIO34) + 3×10 kΩ series (12V panels)',
  'Fixed load resistor (22Ω 5W / 3.3Ω 5W / 10Ω 10W)',
  '5 V 3 A adapter + DC jack + terminal strip + 1000 µF cap',
]

const SOFTWARE = [
  'Embedded C/C++ · Arduino IDE v2.x',
  'TypeScript / React 19',
  'NOAA Solar Position Algorithm',
  'Open-Meteo API',
  'Diffuse Sky View-Factor Model',
  'Blynk / IFTTT Webhook',
  'Web Serial API',
]

const REFERENCES = [
  'J. A. Duffie and W. A. Beckman, Solar Engineering of Thermal Processes, Photovoltaics and Wind, 5th ed. Hoboken, NJ: John Wiley & Sons, 2020.',
  'M. R. Maghami, H. Hizam, C. Gomes, M. A. Radzi, M. I. Rezadad, and S. Hajighorbani, “Power loss that is due to soiling on solar photovoltaic panels: A review,” Renewable and Sustainable Energy Reviews, vol. 59, pp. 1307–1316, 2016.',
  'I. Reda and A. Andreas, “Solar position algorithm for solar radiation applications,” Solar Energy, vol. 76, no. 5, pp. 577–589, 2004.',
  'B. Marion, “A model for estimating diffuse and global horizontal irradiance,” Solar Energy, vol. 84, no. 4, pp. 624–632, 2010.',
]

const initials = (name: string) =>
  name
    .split(' ')
    .filter((p) => p.length > 1)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')

function SectionCard({
  code,
  icon: Icon,
  title,
  accentBar = 'bg-primary',
  children,
  className,
}: {
  code?: string
  icon: typeof BookOpen
  title: string
  accentBar?: string
  children: ReactNode
  className?: string
}) {
  return (
    <Card className={cn('ln-spot relative overflow-hidden rounded-sm', className)}>
      <span className={cn('absolute inset-y-0 left-0 w-1', accentBar)} aria-hidden="true" />
      <CardHeader className="relative z-10">
        <CardTitle className="flex items-center justify-between gap-2 text-base">
          <span className="flex items-center gap-2 font-bold uppercase tracking-tight">
            <Icon className="size-4 text-primary" aria-hidden="true" />
            {title}
          </span>
          {code && <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">{code}</span>}
        </CardTitle>
      </CardHeader>
      <CardContent className="relative z-10 text-sm leading-relaxed text-muted-foreground">{children}</CardContent>
    </Card>
  )
}

function CopyButton({ value, label, className }: { value: string; label: string; className?: string }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation()
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {}
  }

  return (
    <button
      type="button"
      onClick={(e) => void handleCopy(e)}
      aria-label={copied ? `${label} copied` : `Copy ${label}`}
      title={copied ? 'Copied!' : `Copy ${label}`}
      className={cn(
        'ml-auto inline-flex size-6 shrink-0 items-center justify-center rounded-sm border border-transparent text-muted-foreground transition-colors hover:border-border hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        className,
      )}
    >
      {copied ? <Check className="size-3" aria-hidden="true" /> : <Copy className="size-3" aria-hidden="true" />}
    </button>
  )
}

function MemberCard({
  member,
  selected,
  hasSelection,
  onSelect,
}: {
  member: Member
  selected: boolean
  hasSelection: boolean
  onSelect: () => void
}) {
  const [copiedUsn, setCopiedUsn] = useState(false)

  const copyUsn = async (e: React.MouseEvent) => {
    e.stopPropagation()
    try {
      await navigator.clipboard.writeText(member.usn)
      setCopiedUsn(true)
      window.setTimeout(() => setCopiedUsn(false), 1600)
    } catch {}
  }

  return (
    <Card
      onClick={onSelect}
      role="button"
      tabIndex={0}
      aria-pressed={selected}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onSelect()
        }
      }}
      className={cn(
        'ln-spot ln-sweep group relative flex h-full cursor-pointer flex-col overflow-hidden rounded-sm transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
        selected
          ? cn('z-20 -translate-y-2.5 scale-[1.06] backdrop-blur-none', member.selectedCard)
          : hasSelection
            ? 'z-0 scale-[0.96] opacity-55 saturate-50 hover:z-10 hover:scale-[0.99] hover:opacity-92 hover:saturate-100'
            : 'z-0 hover:z-10 hover:-translate-y-1.5 hover:scale-[1.025]',
      )}
    >
      {/* Signature member top bar */}
      <span
        className={cn('h-1.5 w-full transition-colors duration-300', selected ? member.selectedBar : member.bar)}
        aria-hidden="true"
      />

      {/* Oversized motorsport index watermark */}
      <span
        className={cn(
          'pointer-events-none absolute -right-2 -top-4 select-none font-mono text-[96px] font-black italic leading-none transition-all duration-300 group-hover:translate-x-[-4px]',
          selected
            ? member.selectedWatermark
            : cn('opacity-[0.12] group-hover:opacity-[0.18] dark:opacity-[0.09]', member.accent),
        )}
        aria-hidden="true"
      >
        {member.code}
      </span>

      <CardContent className="relative z-10 flex h-full flex-col gap-4 pt-5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 items-center gap-3">
            <span
              className={cn(
                'flex size-12 shrink-0 items-center justify-center rounded-sm font-mono text-base font-black italic tracking-tight shadow-sm transition-all duration-300 group-hover:-rotate-3',
                selected ? member.selectedBadge : member.badge,
              )}
              aria-hidden="true"
            >
              {initials(member.name)}
            </span>
            <div className="min-w-0">
              <p
                className={cn(
                  'font-mono text-[10px] font-semibold uppercase tracking-[0.2em] transition-colors duration-300',
                  selected ? member.selectedMuted : 'text-muted-foreground',
                )}
              >
                Member {member.code} · F7
              </p>
              <p
                className={cn(
                  'truncate text-base font-bold italic tracking-tight transition-colors duration-300',
                  !selected && 'text-foreground',
                )}
              >
                {member.name}
              </p>
            </div>
          </div>
          {selected && (
            <span
              className={cn(
                'inline-flex shrink-0 items-center gap-1 rounded-sm px-2 py-0.5 font-mono text-[9px] font-black uppercase tracking-[0.18em] shadow-sm',
                member.selectedActivePill,
              )}
            >
              <span className="size-1.5 animate-pulse rounded-full bg-current" aria-hidden="true" />
              Selected
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={(e) => void copyUsn(e)}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wider transition-colors',
              selected ? member.selectedChip : cn('hover:border-foreground/30', member.tint),
            )}
            title="Click to copy USN"
          >
            <span>USN {member.usn}</span>
            {copiedUsn ? <Check className="size-3" aria-hidden="true" /> : <Copy className="size-2.5 opacity-60" aria-hidden="true" />}
          </button>
          <span
            className={cn(
              'rounded-sm border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider transition-colors duration-300',
              selected ? member.selectedChip : 'bg-secondary/60 text-muted-foreground',
            )}
          >
            CSE-F
          </span>
        </div>

        <div
          className={cn(
            'flex flex-col gap-1.5 border-t pt-3 transition-colors duration-300',
            selected && member.selectedDivider,
          )}
        >
          <div
            className={cn(
              'flex items-center gap-2 text-xs transition-colors duration-300',
              selected ? member.selectedMuted : 'text-muted-foreground',
            )}
          >
            <Phone className={cn('size-3.5 shrink-0', !selected && member.accent)} aria-hidden="true" />
            <a
              href={`tel:+91${member.phone}`}
              onClick={(e) => e.stopPropagation()}
              className="font-mono tabular-nums hover:underline"
            >
              +91 {member.phone}
            </a>
            <CopyButton
              value={member.phone}
              label={`${member.name} phone`}
              className={selected ? member.selectedCopyHover : undefined}
            />
          </div>
          <div
            className={cn(
              'flex items-center gap-2 text-xs transition-colors duration-300',
              selected ? member.selectedMuted : 'text-muted-foreground',
            )}
          >
            <Mail className={cn('size-3.5 shrink-0', !selected && member.accent)} aria-hidden="true" />
            <a
              href={`mailto:${member.email}`}
              onClick={(e) => e.stopPropagation()}
              className="min-w-0 truncate text-[11px] hover:underline"
              title={member.email}
            >
              {member.email}
            </a>
            <CopyButton
              value={member.email}
              label={`${member.name} email`}
              className={selected ? member.selectedCopyHover : undefined}
            />
          </div>
        </div>

        <div className="mt-auto flex items-center gap-2 pt-1">
          <a
            href={`mailto:${member.email}`}
            onClick={(e) => e.stopPropagation()}
            className={cn(
              'ln-sweep inline-flex flex-1 items-center justify-center gap-1.5 rounded-sm border px-2.5 py-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] transition-colors',
              selected
                ? member.selectedBtnPrimary
                : 'bg-secondary/60 hover:border-primary hover:bg-primary hover:text-primary-foreground',
            )}
          >
            <Mail className="size-3" aria-hidden="true" />
            Email
          </a>
          <a
            href={`tel:+91${member.phone}`}
            onClick={(e) => e.stopPropagation()}
            className={cn(
              'ln-sweep inline-flex flex-1 items-center justify-center gap-1.5 rounded-sm border px-2.5 py-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] transition-colors',
              selected
                ? member.selectedBtnSecondary
                : 'bg-secondary/60 hover:border-foreground/40 hover:bg-accent',
            )}
          >
            <Phone className="size-3" aria-hidden="true" />
            Call
          </a>
        </div>
      </CardContent>
    </Card>
  )
}

export function TeamView() {
  const [selectedUsn, setSelectedUsn] = useState<string | null>(null)

  return (
    <>
      <PageIntro eyebrow="06 / Project Team & Synopsis" title="Project Team & Synopsis">
        First Year Mini-Project Synopsis · CSE &apos;F&apos; Group 7 · Dayananda Sagar College of Engineering
      </PageIntro>

      {/* Individual team member roster — primary focal point right beneath intro */}
      <section className="flex flex-col gap-3" aria-labelledby="roster-heading">
        <div className="flex items-end justify-between gap-4">
          <h3 id="roster-heading" className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-foreground">
            Team Roster · CSE &apos;F&apos; Group 7
          </h3>
          <p className="hidden font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground sm:block">
            {selectedUsn ? 'Click selected card to reset · Copy USN, phone, or email' : 'Click a card to select · Copy USN, phone, or email'}
          </p>
        </div>

        <ul className="grid gap-5 py-3 sm:grid-cols-2 xl:grid-cols-4">
          {TEAM.map((m) => (
            <li key={m.usn} className={cn('relative', selectedUsn === m.usn && 'z-20')}>
              <MemberCard
                member={m}
                selected={selectedUsn === m.usn}
                hasSelection={selectedUsn !== null}
                onSelect={() => setSelectedUsn((cur) => (cur === m.usn ? null : m.usn))}
              />
            </li>
          ))}
        </ul>
      </section>

      {/* Compact DSCE institution anchor strip — deep teal with subtle F1 telemetry backdrop */}
      <div className="ln-sweep relative overflow-hidden rounded-sm bg-[#165E68] p-5 text-white shadow-xl md:p-6">
        {/* Subtle F1-inspired motorsport geometry backdrop */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          {/* Diagonal speed-line chevrons sweeping along the right side */}
          <svg
            viewBox="0 0 800 320"
            preserveAspectRatio="xMaxYMid slice"
            className="absolute inset-0 size-full"
          >
            <g fill="white" fillOpacity="0.045">
              <polygon points="470,0 540,0 430,320 360,320" />
              <polygon points="565,0 605,0 495,320 455,320" />
              <polygon points="630,0 654,0 544,320 520,320" />
            </g>
            {/* Subtle apex contour arc & sector ticks */}
            <circle cx="710" cy="160" r="190" fill="none" stroke="white" strokeOpacity="0.09" strokeWidth="1.2" strokeDasharray="10 14" />
            <circle cx="710" cy="160" r="145" fill="none" stroke="#F09B26" strokeOpacity="0.18" strokeWidth="1.4" />
            <circle cx="710" cy="160" r="98" fill="none" stroke="white" strokeOpacity="0.06" strokeWidth="1" />
          </svg>

          {/* Anchored bottom-right F7 watermark + checkered strip (never sliced on wide banners) */}
          <svg
            viewBox="0 0 320 200"
            preserveAspectRatio="xMaxYMax meet"
            className="absolute bottom-0 right-0 h-full w-auto"
          >
            {/* Precision-aligned F7 vector watermark locked to the 18.97° chevron angle */}
            <g transform="translate(123, 26) skewX(-18.97) scale(0.66)" fill="white" fillOpacity="0.065">
              <path d="M 0 0 H 126 V 40 H 42 V 82 H 106 V 120 H 42 V 200 H 0 Z" />
              <path transform="translate(148, 0)" d="M 0 0 H 126 V 40 L 106 200 H 64 L 84 40 H 0 Z" />
            </g>
            {/* Minimalist checkered timing strip along bottom-right edge */}
            <g fill="white" fillOpacity="0.07">
              {Array.from({ length: 8 }, (_, i) => (
                <rect key={`a-${i}`} x={165 + i * 18} y={172} width="9" height="9" />
              ))}
              {Array.from({ length: 8 }, (_, i) => (
                <rect key={`b-${i}`} x={174 + i * 18} y={181} width="9" height="9" />
              ))}
            </g>
          </svg>
        </div>

        <div className="relative z-10 flex flex-col gap-5">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-start gap-3.5">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-sm border border-white/25 bg-white/15 text-white">
                <Building2 className="size-5" aria-hidden="true" />
              </span>
              <div className="flex flex-col gap-0.5">
                <p className="text-base font-extrabold italic tracking-tight text-balance">
                  Dayananda Sagar College of Engineering (DSCE)
                </p>
                <p className="text-xs text-white/80">
                  (An Autonomous Institution affiliated to VTU, Belagavi) · Dept. of CSE
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-sm border border-white/25 bg-white/12 px-2.5 py-1 font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-white">
                <UserCheck className="size-3.5" aria-hidden="true" />
                Dr. Anupama Girish
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-sm bg-[#F09B26] px-2.5 py-1 font-mono text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#1A1308]">
                <Calendar className="size-3.5" aria-hidden="true" />
                Sep 2026 – Jan 2027
              </span>
            </div>
          </div>

          <dl className="grid gap-px overflow-hidden rounded-sm border border-white/20 bg-white/20 sm:grid-cols-2 lg:grid-cols-4">
            {FACTS.map((f) => (
              <div key={f.label} className="flex flex-col gap-0.5 bg-[#124E57] p-3">
                <dt className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.18em] text-white/70">
                  {f.label}
                </dt>
                <dd className="text-xs font-semibold text-white">{f.value}</dd>
              </div>
            ))}
          </dl>

          {/* Visual semester timeline track */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em] text-white/80">
              <span>Sep 2026 · Kickoff</span>
              <span className="text-[#F8C46C]">Project Timeline</span>
              <span>Jan 2027 · Viva</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden bg-white/20">
              <div className="ln-accent-rule h-full w-4/5 bg-[#F09B26]" />
            </div>
          </div>
        </div>
      </div>

      <CollapsibleSection
        tag="Synopsis"
        title="Introduction, problem statement & proposed solution"
        subtitle="Academic project abstract and engineering motivation for DSCE CSE 'F' Group 7."
      >
        <div className="grid gap-4 lg:grid-cols-3">
          <SectionCard code="S01" icon={GraduationCap} title="Introduction" accentBar="bg-chart-1" className="h-full">
            <p>
              Solar photovoltaic output depends on how directly sunlight strikes the panel and how clean its surface is.
              Most rooftop and rural installations use a fixed tilt and are cleaned on guesswork, so energy is silently
              lost through seasonal sun shifts, cloudy-sky diffuse light and dust. Solar Step combines a physics-based sun
              model, live weather forecasts and an edge-controlled servo gimbal to recover that energy and diagnose losses
              automatically.
            </p>
          </SectionCard>
          <SectionCard code="S02" icon={Target} title="Problem Statement" accentBar="bg-chart-3" className="h-full">
            <p>
              Rooftop and rural solar installations suffer 25% to 35% power degradation due to particulate dust deposition
              (soiling) and static tilt angles. Expensive thermal imaging drones or monthly inverter bills fail to isolate
              whether the loss comes from dirt, misalignment or simply low light.
            </p>
          </SectionCard>
          <SectionCard code="S03" icon={Lightbulb} title="Proposed Solution" accentBar="bg-chart-2" className="h-full">
            <p>
              An integrated cyber-physical platform that fuses Spencer/NOAA sun vectors with Open-Meteo hourly DNI/DHI
              forecasts. The panel actively tracks the sun under clear skies, predictively flattens to 0°–12° under
              overcast skies using the Diffuse Sky View-Factor model, and uses dual INA219 current sensors, a clean
              reference cell, a 0–25V divider, and a BH1750 lux sensor to isolate soiling and dispatch Blynk/IFTTT mobile
              alerts.
            </p>
          </SectionCard>
        </div>
      </CollapsibleSection>

      <CollapsibleSection
        tag="Stack & IEEE"
        title="Hardware/software stack & IEEE references"
        subtitle={`${HARDWARE.length} hardware parts, ${SOFTWARE.length} software modules, and ${REFERENCES.length} IEEE citations.`}
      >
        <SectionCard code="STACK" icon={Wrench} title="Platform Used for Implementation" accentBar="bg-chart-1">
          <div className="grid gap-6 md:grid-cols-2">
            <div className="flex flex-col gap-2.5">
              <p className="font-mono text-[10.5px] font-bold uppercase tracking-[0.2em] text-chart-1">
                Hardware ({HARDWARE.length})
              </p>
              <ul className="flex flex-wrap gap-1.5">
                {HARDWARE.map((h) => (
                  <li
                    key={h}
                    className="rounded-sm border bg-secondary/55 px-2.5 py-1 text-xs text-foreground transition-colors hover:border-primary/50 hover:bg-primary/10"
                  >
                    {h}
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex flex-col gap-2.5">
              <p className="font-mono text-[10.5px] font-bold uppercase tracking-[0.2em] text-chart-2">
                Software ({SOFTWARE.length})
              </p>
              <ul className="flex flex-wrap gap-1.5">
                {SOFTWARE.map((s) => (
                  <li
                    key={s}
                    className="rounded-sm border bg-secondary/55 px-2.5 py-1 text-xs text-foreground transition-colors hover:border-chart-2/60 hover:bg-chart-2/10"
                  >
                    {s}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </SectionCard>

        <SectionCard code="IEEE" icon={BookOpen} title="References (IEEE)" accentBar="bg-chart-3">
          <ol className="flex flex-col divide-y">
            {REFERENCES.map((ref, i) => (
              <li
                key={ref}
                className="flex gap-3 py-3 first:pt-0 last:pb-0 transition-colors hover:text-foreground"
              >
                <span className="mt-0.5 shrink-0 font-mono text-xs font-bold text-primary">[{i + 1}]</span>
                <span>{ref}</span>
              </li>
            ))}
          </ol>
        </SectionCard>
      </CollapsibleSection>
    </>
  )
}
