import { StudioView } from '@/components/pages/studio-view'

export const metadata = {
  title: 'Live Gimbal Studio',
  description:
    'Real-time cyber-physical gimbal digital twin: servo angle, cloud cover and soiling visualized on a live SVG panel diagram with scenario playback for DSCE CSE-F Group 7.',
  alternates: { canonical: '/studio' },
}

export default function Page() {
  return <StudioView />
}
