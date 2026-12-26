import { ImageResponse } from 'next/og'

export const alt = 'Solar-Step: Edge-Intelligent Solar Angle & Soiling Optimizer — DSCE CSE-F Group 7'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '58px 68px',
          backgroundColor: '#090e1c',
          backgroundImage:
            'radial-gradient(circle at 12% 10%, rgba(245, 158, 11, 0.28), transparent 46%), radial-gradient(circle at 88% 20%, rgba(20, 184, 166, 0.24), transparent 45%), radial-gradient(circle at 60% 95%, rgba(234, 88, 12, 0.2), transparent 45%)',
          color: '#f8f5ee',
          fontFamily: 'system-ui, sans-serif',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: 18,
            letterSpacing: '0.2em',
            textTransform: 'uppercase',
            color: '#94a3b8',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 12, height: 12, backgroundColor: '#f59e0b' }} />
            <span style={{ color: '#f8f5ee', fontWeight: 700 }}>Solar-Step</span>
            <span>// ESP32 V2</span>
          </div>
          <span>DSCE · CSE-F · Group 7</span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div
            style={{
              fontSize: 92,
              fontWeight: 900,
              fontStyle: 'italic',
              letterSpacing: '-0.04em',
              lineHeight: 0.94,
              textTransform: 'uppercase',
              display: 'flex',
            }}
          >
            <span>Solar-Step</span>
            <span style={{ color: '#f59e0b' }}>.</span>
          </div>
          <div style={{ fontSize: 32, fontWeight: 600, color: '#cbd5e1', maxWidth: 920 }}>
            Edge-Intelligent Solar Angle &amp; Soiling Efficiency Optimizer
          </div>
          <div style={{ fontSize: 22, color: '#94a3b8', maxWidth: 920 }}>
            NOAA sun vectors · Open-Meteo DNI/DHI · Diffuse Sky View-Factor · Dual INA219 Web Serial diagnostics
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderTop: '1px solid rgba(255,255,255,0.14)',
            paddingTop: 22,
            fontSize: 18,
            color: '#94a3b8',
          }}
        >
          <div style={{ display: 'flex', gap: 18 }}>
            <span style={{ color: '#fbbf24' }}>Live Gimbal Twin</span>
            <span>·</span>
            <span style={{ color: '#2dd4bf' }}>24-Hr Forecast</span>
            <span>·</span>
            <span style={{ color: '#fb923c' }}>Soiling Classifier</span>
          </div>
          <span style={{ color: '#f59e0b', fontWeight: 700 }}>luminatau1.vercel.app</span>
        </div>
      </div>
    ),
    { ...size },
  )
}
