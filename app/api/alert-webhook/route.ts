import { NextResponse } from 'next/server'

const ALLOWED_HOSTS = ['maker.ifttt.com', 'blynk.cloud']
const isAllowedHost = (host: string) =>
  ALLOWED_HOSTS.some((allowed) => host === allowed || host.endsWith(`.${allowed}`))

const MAX_TEXT = 500
const text = (value: unknown) => (typeof value === 'string' ? value.slice(0, MAX_TEXT) : '')
const num = (value: unknown) => (typeof value === 'number' && Number.isFinite(value) ? value : null)

export async function POST(request: Request) {
  let body: Record<string, unknown>
  try {
    body = (await request.json()) as Record<string, unknown>
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON body' }, { status: 400 })
  }

  let target: URL
  try {
    target = new URL(text(body.url))
  } catch {
    return NextResponse.json({ ok: false, error: 'Webhook URL is not a valid URL' }, { status: 400 })
  }
  if (target.protocol !== 'https:' || !isAllowedHost(target.hostname)) {
    return NextResponse.json(
      { ok: false, error: 'Only https IFTTT (maker.ifttt.com) or Blynk (blynk.cloud) URLs are allowed' },
      { status: 400 },
    )
  }

  const payload = {
    value1: text(body.title),
    value2: text(body.summary),
    value3: text(body.detail),
    event: 'soiling_deficit',
    measuredVoltage: num(body.measuredVoltage),
    expectedVoltage: num(body.expectedVoltage),
    voltageDeficit: num(body.voltageDeficit),
    current: num(body.current),
    refCurrent: num(body.refCurrent),
    soilingIndex: num(body.soilingIndex),
    lux: num(body.lux),
    servoAngle: num(body.servoAngle),
    test: body.test === true,
    timestamp: new Date().toISOString(),
  }

  try {
    const res = await fetch(target, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      redirect: 'error',
      signal: AbortSignal.timeout(8000),
    })
    const responseText = (await res.text()).slice(0, 200)
    return NextResponse.json({ ok: res.ok, status: res.status, response: responseText }, { status: res.ok ? 200 : 502 })
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Webhook request failed' },
      { status: 502 },
    )
  }
}
