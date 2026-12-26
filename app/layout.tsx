import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import { SolarProvider } from '@/components/solar/solar-provider'
import { AppShell } from '@/components/shell/app-shell'
import './globals.css'

const geistSans = Geist({ subsets: ['latin'], variable: '--font-geist-sans' })
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' })

const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : 'https://luminatau1.vercel.app')
).replace(/\/$/, '')

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  alternates: { canonical: '/' },
  title: {
    default: 'Solar-Step: Edge-Intelligent Angle & Efficiency Optimizer — DSCE CSE-F Group 7',
    template: '%s · Solar-Step — DSCE CSE-F Group 7',
  },
  description:
    'Cyber-physical solar optimization platform: NOAA/Spencer sun vectors, Open-Meteo DNI/DHI forecasts, Diffuse Sky View-Factor tilt model, soiling diagnostics and Web Serial servo control. DSCE CSE-F Group 7.',
  applicationName: 'Solar-Step',
  category: 'science',
  keywords: [
    'Solar-Step',
    'Solar Step Angle and Efficiency Optimizer',
    'DSCE CSE-F Group 7',
    'Dayananda Sagar College of Engineering',
    'ESP32 Solar Tracker',
    'Solar Tracker Web Serial',
    'NOAA Solar Position Calculator',
    'Diffuse Sky View-Factor',
    'Solar Soiling Diagnostics',
    'INA219 Solar Monitoring',
    'Darshil Kataria',
    'Rithvik R Nair',
    'Neeraj Kumar',
    'Pushkar Maurya',
    'Dr. Anupama Girish',
  ],
  authors: [{ name: 'Darshil Kataria' }, { name: 'Rithvik R Nair' }, { name: 'Neeraj Kumar' }, { name: 'Pushkar Maurya' }],
  creator: 'DSCE CSE-F Group 7',
  publisher: 'Dayananda Sagar College of Engineering',
  verification: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
    ? { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION }
    : undefined,
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-snippet': -1, 'max-image-preview': 'large', 'max-video-preview': -1 },
  },
  openGraph: {
    siteName: 'Solar-Step',
    title: 'Solar-Step: Edge-Intelligent Angle & Efficiency Optimizer — DSCE CSE-F Group 7',
    description:
      'Cyber-physical solar optimization platform with NOAA sun vectors, diffuse sky view-factor tilt model, soiling diagnostics and Web Serial servo control.',
    type: 'website',
    locale: 'en_IN',
    url: siteUrl,
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Solar-Step: Edge-Intelligent Angle & Efficiency Optimizer — DSCE CSE-F Group 7',
    description:
      'Cyber-physical solar optimization platform with NOAA sun vectors, diffuse sky view-factor tilt model, soiling diagnostics and Web Serial servo control.',
  },
  icons: { icon: '/icon.svg', apple: '/apple-icon.png' },
}

export const viewport: Viewport = {
  colorScheme: 'light dark',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#fbf8f2' },
    { media: '(prefers-color-scheme: dark)', color: '#020617' },
  ],
}

const themeScript = `try{if(localStorage.getItem('solar-step-theme')!=='light')document.documentElement.classList.add('dark')}catch(e){document.documentElement.classList.add('dark')}`

const institution = { '@type': 'CollegeOrUniversity', name: 'Dayananda Sagar College of Engineering (DSCE)' }
const authorNames = ['Darshil Kataria', 'Rithvik R Nair', 'Neeraj Kumar', 'Pushkar Maurya']

const repoUrl = 'https://github.com/12415743random/cyber-physical-gimbal-dashboard'

const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      name: 'Solar-Step',
      alternateName: 'Solar-Step: Edge-Intelligent Angle & Efficiency Optimizer',
      url: siteUrl,
      inLanguage: 'en-IN',
      publisher: institution,
    },
    {
      '@type': 'SoftwareApplication',
      name: 'Solar-Step: Edge-Intelligent Solar Step Angle and Efficiency Optimizer',
      applicationCategory: 'EducationalApplication',
      operatingSystem: 'Web',
      description:
        'Cyber-physical solar optimization platform combining NOAA solar position, diffuse sky view-factor tilt modelling, soiling diagnostics and Web Serial servo control.',
      url: siteUrl,
      codeRepository: repoUrl,
      sameAs: [repoUrl],
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' },
      author: authorNames.map((name) => ({ '@type': 'Person', name, affiliation: institution })),
      creator: institution,
    },
    {
      '@type': 'ScholarlyArticle',
      headline: 'Solar-Step: Edge-Intelligent Solar Step Angle and Efficiency Optimizer',
      inLanguage: 'en-IN',
      url: siteUrl,
      datePublished: '2026-09-01',
      dateModified: '2026-12-27',
      author: authorNames.map((name) => ({ '@type': 'Person', name, affiliation: institution })),
      contributor: { '@type': 'Person', name: 'Dr. Anupama Girish', jobTitle: 'Project Guide', affiliation: institution },
      publisher: institution,
      about: 'DSCE CSE-F Group 7 First Year Mini-Project',
      sameAs: [repoUrl],
    },
  ],
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning className={`${geistSans.variable} ${geistMono.variable} bg-background`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
        />
      </head>
      <body className="font-sans antialiased">
        <SolarProvider>
          <AppShell>{children}</AppShell>
        </SolarProvider>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
