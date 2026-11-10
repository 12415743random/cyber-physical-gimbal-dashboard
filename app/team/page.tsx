import { TeamView } from '@/components/pages/team-view'

export const metadata = {
  title: 'Team & Synopsis',
  description:
    'Meet the DSCE CSE-F Group 7 team behind Solar-Step: Darshil Kataria, Rithvik R Nair, Neeraj Kumar and Pushkar Maurya, guided by Dr. Anupama Girish. Project synopsis and contribution details.',
  alternates: { canonical: '/team' },
}

export default function Page() {
  return <TeamView />
}
