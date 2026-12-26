import type { Metadata } from 'next'
import { StudioView } from '@/components/pages/studio-view'

const title = 'Live Gimbal Studio'
const description =
  'Real-time cyber-physical gimbal digital twin: servo angle, cloud cover and soiling visualized on a live SVG panel diagram with scenario playback for DSCE CSE-F Group 7.'

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/studio' },
  openGraph: { title: `${title} · Solar-Step`, description, url: '/studio', type: 'website' },
  twitter: { card: 'summary_large_image', title: `${title} · Solar-Step`, description },
}

export default function Page() {
  return <StudioView />
}
