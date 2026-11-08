import { GraduationCap, Mail } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { PageIntro } from '@/components/solar/page-intro'

const TEAM = [
  { name: 'Darshil Kataria', usn: '26UGDS1814', email: 'darshilkataria050608@gmail.com' },
  { name: 'Rithvik R Nair', usn: '26UGDS1811', email: 'rithviknair73@gmail.com' },
  { name: 'Neeraj Kumar', usn: '26UGDS1813', email: 'neerajsahu1117@gmail.com' },
  { name: 'Pushkar Maurya', usn: '26UGDS1809', email: 'pushkarmaurya6@proton.me' },
]

const FACTS = [
  { label: 'Project', value: 'Solar Step Angle & Efficiency Optimizer' },
  { label: 'Domain', value: 'Energy Management' },
  { label: 'Timeline', value: 'Sep 2026 – Jan 2027' },
  { label: 'Guide', value: 'Dr. Anupama Girish, Associate Professor, Dept. of Computer Science' },
]

const initials = (name: string) =>
  name
    .split(' ')
    .filter((p) => p.length > 1)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')

export function TeamView() {
  return (
    <>
      <PageIntro eyebrow="06 / Team & Synopsis" title="Project team">
        Static rooftop panels lose a large share of potential yield to fixed angles, cloud cover and dust. Solar-Step
        combines a physics-based sun model, live weather and an edge-controlled gimbal to recover that energy and flag
        maintenance automatically.
      </PageIntro>

      <dl className="grid gap-px overflow-hidden rounded-lg border bg-border md:grid-cols-2">
        {FACTS.map((f) => (
          <div key={f.label} className="flex flex-col gap-1 bg-card p-4">
            <dt className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">{f.label}</dt>
            <dd className="font-medium">{f.value}</dd>
          </div>
        ))}
      </dl>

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
                  <p className="font-mono text-xs text-muted-foreground">{m.usn}</p>
                </div>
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

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <GraduationCap className="size-4 text-primary" aria-hidden="true" />
            Objectives
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="flex list-decimal flex-col gap-2 pl-5 text-sm leading-relaxed text-muted-foreground">
            <li>Compute the sun vector in real time with the NOAA / Spencer equations and drive a servo to the optimal tilt.</li>
            <li>Fuse Open-Meteo DNI/DHI forecasts to switch to a flat diffuse tilt under overcast skies.</li>
            <li>Stream bidirectional telemetry between the browser and an Arduino gimbal over Web Serial.</li>
            <li>Detect soiling by comparing measured and expected voltage, and dispatch prescriptive alerts.</li>
          </ol>
        </CardContent>
      </Card>
    </>
  )
}
