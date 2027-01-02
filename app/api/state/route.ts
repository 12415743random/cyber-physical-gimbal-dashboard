import { NextResponse } from 'next/server'

const ALLOWED_DOCS = new Set(['build-guide', 'checklist', 'cost'])
const MAX_BYTES = 32_768
const API_VERSION = '7'

function getBlobConfig() {
  const token = process.env.BLOB_READ_WRITE_TOKEN
  if (!token) return null
  // Token format: vercel_blob_rw_<storeId>_<secret>
  const parts = token.split('_')
  const storeId = (parts[3] || '').toLowerCase()
  if (!storeId) return null
  return {
    token,
    baseUrl: `https://${storeId}.private.blob.vercel-storage.com`,
  }
}

function getDocParam(request: Request): string | null {
  const { searchParams } = new URL(request.url)
  const doc = searchParams.get('doc') || ''
  return ALLOWED_DOCS.has(doc) ? doc : null
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export async function GET(request: Request) {
  const doc = getDocParam(request)
  if (!doc) {
    return NextResponse.json({ ok: false, error: 'Invalid doc parameter' }, { status: 400 })
  }

  const cfg = getBlobConfig()
  if (!cfg) {
    return NextResponse.json({ ok: false, error: 'Storage not configured', configured: false }, { status: 503 })
  }

  try {
    const res = await fetch(`${cfg.baseUrl}/solar-step/${doc}.json`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        'x-api-version': API_VERSION,
      },
      cache: 'no-store',
    })

    if (res.status === 404) {
      return NextResponse.json({ ok: true, doc, data: {}, updatedAt: null }, {
        headers: { 'Cache-Control': 'no-store' },
      })
    }

    if (!res.ok) {
      return NextResponse.json(
        { ok: false, error: `Blob read failed (${res.status})` },
        { status: 502 },
      )
    }

    const payload = (await res.json()) as { data?: unknown; updatedAt?: string }
    const data = isPlainRecord(payload?.data) ? payload.data : {}
    return NextResponse.json(
      { ok: true, doc, data, updatedAt: typeof payload?.updatedAt === 'string' ? payload.updatedAt : null },
      { headers: { 'Cache-Control': 'no-store' } },
    )
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Read failed' },
      { status: 502 },
    )
  }
}

export async function PUT(request: Request) {
  const doc = getDocParam(request)
  if (!doc) {
    return NextResponse.json({ ok: false, error: 'Invalid doc parameter' }, { status: 400 })
  }

  const cfg = getBlobConfig()
  if (!cfg) {
    return NextResponse.json({ ok: false, error: 'Storage not configured', configured: false }, { status: 503 })
  }

  let rawText: string
  try {
    rawText = await request.text()
  } catch {
    return NextResponse.json({ ok: false, error: 'Failed to read request body' }, { status: 400 })
  }

  if (rawText.length > MAX_BYTES) {
    return NextResponse.json({ ok: false, error: 'Payload too large' }, { status: 413 })
  }

  let parsed: { data?: unknown }
  try {
    parsed = JSON.parse(rawText) as { data?: unknown }
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON body' }, { status: 400 })
  }

  if (!isPlainRecord(parsed?.data)) {
    return NextResponse.json({ ok: false, error: 'Expected { data: { ... } }' }, { status: 400 })
  }

  // Sanitize: store only boolean values keyed by short safe IDs
  const clean: Record<string, boolean> = {}
  for (const [k, v] of Object.entries(parsed.data)) {
    if (/^[a-zA-Z0-9_-]{1,48}$/.test(k) && typeof v === 'boolean') {
      clean[k] = v
    }
  }

  const updatedAt = new Date().toISOString()
  const body = JSON.stringify({ data: clean, updatedAt })

  try {
    const pathname = `solar-step/${doc}.json`
    const res = await fetch(`https://blob.vercel-storage.com/${pathname}`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        'x-api-version': API_VERSION,
        'x-vercel-blob-access': 'private',
        'x-add-random-suffix': '0',
        'x-allow-overwrite': '1',
        'x-cache-control-max-age': '0',
        'Content-Type': 'application/json',
      },
      body,
    })

    if (!res.ok) {
      const msg = (await res.text()).slice(0, 160)
      return NextResponse.json(
        { ok: false, error: `Blob write failed (${res.status}): ${msg}` },
        { status: 502 },
      )
    }

    return NextResponse.json({ ok: true, doc, data: clean, updatedAt }, {
      headers: { 'Cache-Control': 'no-store' },
    })
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Write failed' },
      { status: 502 },
    )
  }
}
