import type { ReactNode } from 'react'
import { BookOpen, Building2, GraduationCap, Lightbulb, Mail, Phone, Target, Wrench } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { PageIntro } from '@/components/solar/page-intro'

const TEAM = [
  { name: 'Darshil Kataria', usn: '26UGDS1814', phone: '7600639454', email: 'darshilkataria050608@gmail.com' },
  { name: 'Rithvik R Nair', usn: '26UGDS1811', phone: '9359962290', email: 'rithviknair73@gmail.com' },
  { name: 'Neeraj Kumar', usn: '26UGDS1813', phone: '9050032304', email: 'neerajsahu1117@gmail.com' },
  { name: 'Pushkar Maurya', usn: '26UGDS1809', phone: '8340108060', email: 'pushkarmaurya6@proton.me' },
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
  icon: Icon,
  title,
  children,
  className,
}: {
  icon: typeof BookOpen
  title: string
  children: ReactNode
  className?: string
}) {
  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Icon className="size-4 text-primary" aria-hidden="true" />
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="text-sm leading-relaxed text-muted-foreground">{children}</CardContent>
    </Card>
  )
}

export function TeamView() {
  return (
    <>
      <PageIntro eyebrow="06 / Project Team & Synopsis" title="Project Team & Synopsis">
        First Year Mini-Project Synopsis · CSE &apos;F&apos; Group 7
      </PageIntro>

      <Card>
        <CardContent className="flex flex-col gap-4 md:flex-row md:items-start">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-md bg-primary/15 text-primary">
            <Building2 className="size-6" aria-hidden="true" />
          </span>
          <div className="flex flex-col gap-1">
            <p className="text-lg font-semibold tracking-tight text-balance">
              Dayananda Sagar College of Engineering (DSCE)
            </p>

            <p className="text-sm text-muted-foreground">(An Autonomous Institution affiliated to VTU, Belagavi)</p>
            <p className="mt-2 text-sm font-medium">Department of Computer Science and Engineering</p>
            <p className="font-mono text-xs uppercase tracking-widest text-primary">
              First Year Mini-Project Synopsis · CSE &apos;F&apos; Group 7
            </p>
          </div>
        </CardContent>
      </Card>

      <Card className="shrink-0">
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FACTS.map((f) => (
            <div key={f.label} className="flex flex-col gap-1 rounded-lg border bg-muted/30 p-3.5">
              <dt className="font-mono text-xs uppercase tracking-widest text-muted-foreground">{f.label}</dt>
              <dd className="text-sm font-semibold text-foreground">{f.value}</dd>
            </div>
          ))}
        </CardContent>
      </Card>

      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {TEAM.map((m) => (
          <li key={m.usn}>
            <Card className="h-full">
              <CardContent className="flex flex-col gap-3">
                <span
                  className="flex size-11 items-center justify-center rounded-full bg-primary/15 font-mono text-sm font-semibold text-primary"
                  aria-hidden="true"
                >
                  {initials(m.name)}
                </span>
                <div>
                  <p className="font-medium">{m.name}</p>
                  <p className="font-mono text-xs text-muted-foreground">USN {m.usn}</p>
                </div>
                <a
                  href={`tel:+91${m.phone}`}
                  className="flex items-center gap-1.5 font-mono text-xs text-muted-foreground hover:text-primary"
                >
                  <Phone className="size-3.5 shrink-0" aria-hidden="true" />
                  {m.phone}
                </a>
                <a
                  href={`mailto:${m.email}`}
                  className="flex items-center gap-1.5 break-all text-xs text-muted-foreground hover:text-primary"
                >
                  <Mail className="size-3.5 shrink-0" aria-hidden="true" />
                  {m.email}
                </a>
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>

      <div className="grid gap-4 lg:grid-cols-2">
        <SectionCard icon={GraduationCap} title="Introduction" className="h-full">
          <p>
            Solar photovoltaic output depends on how directly sunlight strikes the panel and how clean its surface is.
            Most rooftop and rural installations use a fixed tilt and are cleaned on guesswork, so energy is silently
            lost through seasonal sun shifts, cloudy-sky diffuse light and dust. Solar Step combines a physics-based sun
            model, live weather forecasts and an edge-controlled servo gimbal to recover that energy and diagnose losses
            automatically.
          </p>
        </SectionCard>
        <SectionCard icon={Target} title="Project Problem Statement" className="h-full">
          <p>
            Rooftop and rural solar installations suffer 25% to 35% power degradation due to particulate dust deposition
            (soiling) and static tilt angles. Expensive thermal imaging drones or monthly inverter bills fail to isolate
            whether the loss comes from dirt, misalignment or simply low light.
          </p>
        </SectionCard>
        <SectionCard icon={Lightbulb} title="Proposed Solution" className="h-full">
          <p>
            An integrated cyber-physical platform that fuses Spencer/NOAA sun vectors with Open-Meteo hourly DNI/DHI
            forecasts. The panel actively tracks the sun under clear skies, predictively flattens to 0°–12° under
            overcast skies using the Diffuse Sky View-Factor model, and uses dual INA219 current sensors, a clean
            reference cell, a 0–25V divider, and a BH1750 lux sensor to isolate soiling and dispatch Blynk/IFTTT mobile
            alerts.
          </p>
        </SectionCard>
        <SectionCard icon={Wrench} title="Platform Used for Implementation" className="h-full">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <p className="font-mono text-[11px] uppercase tracking-widest text-primary">Hardware</p>
              <ul className="flex list-disc flex-col gap-1 pl-4">
                {HARDWARE.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
            </div>
            <div className="flex flex-col gap-2">
              <p className="font-mono text-[11px] uppercase tracking-widest text-primary">Software</p>
              <ul className="flex list-disc flex-col gap-1 pl-4">
                {SOFTWARE.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </div>
          </div>
        </SectionCard>
      </div>

      <SectionCard icon={BookOpen} title="References (IEEE)">
        <ol className="flex flex-col gap-3">
          {REFERENCES.map((ref, i) => (
            <li key={ref} className="flex gap-3">
              <span className="font-mono text-xs text-primary">[{i + 1}]</span>
              <span>{ref}</span>
            </li>
          ))}
        </ol>
      </SectionCard>
    </>
  )
}
