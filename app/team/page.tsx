import type { Metadata } from 'next'
import { TeamView } from '@/components/pages/team-view'

const title = 'Team & Synopsis'
const description =
  'Meet the DSCE CSE-F Group 7 team behind Solar-Step: Darshil Kataria, Rithvik R Nair, Neeraj Kumar and Pushkar Maurya, guided by Dr. Anupama Girish. Project synopsis and contribution details.'

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/team' },
  openGraph: { title: `${title} · Solar-Step`, description, url: '/team', type: 'website' },
  twitter: { card: 'summary_large_image', title: `${title} · Solar-Step`, description },
}

export default function Page() {
  return <TeamView />
}
