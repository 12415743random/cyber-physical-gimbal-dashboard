import type { Metadata } from 'next'
import { DiagnosticsView } from '@/components/pages/diagnostics-view'

const title = 'Soiling Diagnostics & Alerts'
const description =
  'Automated particulate soiling vs. angular misalignment diagnostics: compares main panel current against a clean reference cell (normalized to a captured baseline), BH1750 lux, and servo angle, with IFTTT/Blynk webhook alerts.'

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/diagnostics' },
  openGraph: { title: `${title} · Solar-Step`, description, url: '/diagnostics', type: 'website' },
  twitter: { card: 'summary_large_image', title: `${title} · Solar-Step`, description },
}

export default function Page() {
  return <DiagnosticsView />
}
