import { DiagnosticsView } from '@/components/pages/diagnostics-view'

export const metadata = {
  title: 'Soiling Diagnostics & Alerts',
  description:
    'Automated particulate soiling vs. angular misalignment diagnostics: compares expected clear-sky PV voltage against LDR lux and servo angle, with IFTTT/Blynk webhook alerts.',
  alternates: { canonical: '/diagnostics' },
}

export default function Page() {
  return <DiagnosticsView />
}
