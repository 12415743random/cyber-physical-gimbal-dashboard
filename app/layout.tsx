import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import { SolarProvider } from '@/components/solar/solar-provider'
import { AppShell } from '@/components/shell/app-shell'
import './globals.css'

const geistSans = Geist({ subsets: ['latin'], variable: '--font-geist-sans' })
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' })

export const metadata: Metadata = {
  title: {
    default: 'Solar-Step: Edge-Intelligent Angle & Efficiency Optimizer — DSCE CSE-F Group 7',
    template: '%s · Solar-Step — DSCE CSE-F Group 7',
  },
  description:
    'Cyber-physical solar optimization platform: NOAA/Spencer sun vectors, Open-Meteo DNI/DHI forecasts, Diffuse Sky View-Factor tilt model, soiling diagnostics and Web Serial servo control. DSCE CSE-F Group 7.',
  generator: 'v0.app',
  icons: {
    icon: [
      { url: '/icon-light-32x32.png', media: '(prefers-color-scheme: light)' },
      { url: '/icon-dark-32x32.png', media: '(prefers-color-scheme: dark)' },
      { url: '/icon.svg', type: 'image/svg+xml' },
    ],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  colorScheme: 'light dark',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#fbf8f2' },
    { media: '(prefers-color-scheme: dark)', color: '#020617' },
  ],
}

const themeScript = `try{if(localStorage.getItem('solar-step-theme')==='dark')document.documentElement.classList.add('dark')}catch(e){}`

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning className={`${geistSans.variable} ${geistMono.variable} bg-background`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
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
