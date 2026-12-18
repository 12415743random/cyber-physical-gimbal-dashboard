'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  EMPTY_KEY_LAST_SEEN,
  EMPTY_TELEMETRY,
  SERIAL_BAUD_RATE,
  TELEMETRY_KEYS,
  clampServo,
  formatTiltCommand,
  parseTelemetryLine,
  presentKeys,
  simulateTelemetry,
  type SimulationInputs,
  type Telemetry,
  type TelemetryKey,
} from '@/lib/hardware-telemetry'

export type LinkStatus = 'idle' | 'connecting' | 'connected' | 'simulated'

export interface SerialLogEntry {
  id: number
  direction: 'rx' | 'tx' | 'sys'
  text: string
  at: number
}

const MAX_LOG = 40
const SIM_TICK_MS = 1000

export function useHardwareLink(
  simulated: boolean,
  simulationInputs: SimulationInputs,
  options?: { ready?: boolean; initialAngle?: number; onConnected?: () => void; onFirstFrame?: () => void },
) {
  const ready = options?.ready ?? true
  const onConnectedRef = useRef(options?.onConnected)
  onConnectedRef.current = options?.onConnected
  const onFirstFrameRef = useRef(options?.onFirstFrame)
  onFirstFrameRef.current = options?.onFirstFrame
  const initialAngleRef = useRef(options?.initialAngle)
  initialAngleRef.current = options?.initialAngle
  const [status, setStatus] = useState<LinkStatus>(simulated ? 'simulated' : 'idle')
  const [telemetry, setTelemetry] = useState<Telemetry>(EMPTY_TELEMETRY)
  const [keyLastSeen, setKeyLastSeen] = useState<Record<TelemetryKey, number | null>>(EMPTY_KEY_LAST_SEEN)
  const [lastUpdate, setLastUpdate] = useState<number | null>(null)
  const [lastCommand, setLastCommand] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [log, setLog] = useState<SerialLogEntry[]>([])
  const [isSupported, setIsSupported] = useState(true)
  const [isEmbedded, setIsEmbedded] = useState(false)

  const portRef = useRef<SerialPort | null>(null)
  const readerRef = useRef<ReadableStreamDefaultReader<string> | null>(null)
  const pipeRef = useRef<Promise<void> | null>(null)
  const writeChainRef = useRef<Promise<void>>(Promise.resolve())
  const telemetryRef = useRef<Telemetry>(EMPTY_TELEMETRY)
  const simInputsRef = useRef(simulationInputs)
  const simCommandRef = useRef<number | null>(null)
  const firstFrameFiredRef = useRef(false)
  const logIdRef = useRef(0)

  simInputsRef.current = simulationInputs

  useEffect(() => {
    setIsSupported(typeof navigator !== 'undefined' && 'serial' in navigator)
    setIsEmbedded(window.self !== window.top)
  }, [])

  const appendLog = useCallback((direction: SerialLogEntry['direction'], text: string) => {
    logIdRef.current += 1
    const entry = { id: logIdRef.current, direction, text, at: Date.now() }
    setLog((prev) => [...prev.slice(-(MAX_LOG - 1)), entry])
  }, [])

  const markKeysSeen = useCallback((keys: readonly TelemetryKey[], at: number) => {
    if (keys.length === 0) return
    setKeyLastSeen((prev) => {
      const next = { ...prev }
      for (const k of keys) next[k] = at
      return next
    })
  }, [])

  const applyTelemetry = useCallback(
    (next: Telemetry, seenKeys?: readonly TelemetryKey[]) => {
      const at = Date.now()
      telemetryRef.current = next
      setTelemetry(next)
      setLastUpdate(at)
      if (seenKeys) markKeysSeen(seenKeys, at)
    },
    [markKeysSeen],
  )

  const teardownPort = useCallback(async () => {
    const reader = readerRef.current
    const port = portRef.current
    readerRef.current = null
    portRef.current = null
    try {
      await reader?.cancel()
    } catch {}
    try {
      await pipeRef.current
    } catch {}
    pipeRef.current = null
    try {
      await writeChainRef.current
      await port?.close()
    } catch {}
  }, [])

  const readLoop = useCallback(
    async (port: SerialPort) => {
      if (!port.readable) return
      const decoder = new TextDecoderStream()
      pipeRef.current = port.readable.pipeTo(decoder.writable as WritableStream<Uint8Array>).catch(() => {})
      const reader = decoder.readable.getReader()
      readerRef.current = reader
      let buffer = ''
      try {
        while (true) {
          const { value, done } = await reader.read()
          if (done) break
          buffer += value
          const lines = buffer.split(/\r?\n/)
          buffer = lines.pop() ?? ''
          for (const line of lines) {
            if (!line.trim()) continue
            appendLog('rx', line.trim())
            const keys = presentKeys(line)
            const parsed = parseTelemetryLine(line, telemetryRef.current)
            if (parsed) {
              applyTelemetry(parsed, keys)
              if (!firstFrameFiredRef.current) {
                firstFrameFiredRef.current = true
                onFirstFrameRef.current?.()
              }
            }
          }
        }
      } catch (err) {
        if (portRef.current === port) {
          setError(err instanceof Error ? err.message : 'Serial read failed')
          appendLog('sys', 'Device disconnected')
        }
      } finally {
        reader.releaseLock()
        if (portRef.current === port) {
          await teardownPort()
          firstFrameFiredRef.current = false
          telemetryRef.current = EMPTY_TELEMETRY
          setTelemetry(EMPTY_TELEMETRY)
          setKeyLastSeen(EMPTY_KEY_LAST_SEEN)
          setLastUpdate(null)
          setStatus('idle')
        }
      }
    },
    [appendLog, applyTelemetry, teardownPort],
  )

  const connect = useCallback(async () => {
    setError(null)
    if (!navigator.serial) {
      setError('Web Serial is not supported in this browser. Use Chrome or Edge on desktop.')
      return
    }
    if (portRef.current) {
      await teardownPort()
    }
    setStatus('connecting')
    try {
      const port = await navigator.serial.requestPort()
      await port.open({ baudRate: SERIAL_BAUD_RATE })
      telemetryRef.current = EMPTY_TELEMETRY
      firstFrameFiredRef.current = false
      setTelemetry(EMPTY_TELEMETRY)
      setKeyLastSeen(EMPTY_KEY_LAST_SEEN)
      setLastUpdate(null)
      setLastCommand(null)
      portRef.current = port
      setStatus('connected')
      onConnectedRef.current?.()
      const info = port.getInfo()
      appendLog(
        'sys',
        `Port opened @ ${SERIAL_BAUD_RATE} baud${info.usbVendorId ? ` (VID 0x${info.usbVendorId.toString(16).padStart(4, '0')})` : ''}`,
      )
      void readLoop(port)
    } catch (err) {
      if (err instanceof DOMException && (err.name === 'NotFoundError' || err.name === 'AbortError')) {
        setStatus((prev) => (prev === 'connecting' ? (simulated ? 'simulated' : 'idle') : prev))
        return
      }
      setStatus('idle')
      if (err instanceof DOMException && err.name === 'SecurityError') {
        setError('Serial access is blocked in this embedded preview. Open the dashboard in a new browser tab.')
        return
      }
      setError(err instanceof Error ? err.message : 'Could not open serial port')
    }
  }, [appendLog, readLoop, simulated, teardownPort])

  const disconnect = useCallback(async () => {
    await teardownPort()
    firstFrameFiredRef.current = false
    telemetryRef.current = EMPTY_TELEMETRY
    setTelemetry(EMPTY_TELEMETRY)
    setKeyLastSeen(EMPTY_KEY_LAST_SEEN)
    setLastUpdate(null)
    setStatus('idle')
    setLastCommand(null)
    appendLog('sys', 'Port closed')
  }, [appendLog, teardownPort])

  const sendTilt = useCallback(
    (angle: number, immediate?: boolean, nextInputs?: SimulationInputs) => {
      const target = clampServo(angle)
      const command = formatTiltCommand(target)
      setLastCommand(target)

      // Real hardware takes priority: if a port is open, always write to it.
      const port = portRef.current
      if (port?.writable) {
        writeChainRef.current = writeChainRef.current.then(async () => {
          if (!port.writable) return
          const writer = port.writable.getWriter()
          try {
            await writer.write(new TextEncoder().encode(command))
            appendLog('tx', command.trim())
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Serial write failed')
          } finally {
            writer.releaseLock()
          }
        })
        return
      }

      if (simulated) {
        simCommandRef.current = target
        if (immediate) {
          const inputs = nextInputs ?? simInputsRef.current ?? { poa: 0, ghi: 0 }
          simInputsRef.current = inputs
          const next = simulateTelemetry(inputs, target, { ...telemetryRef.current, servoAngle: target })
          applyTelemetry(next, TELEMETRY_KEYS)
        }
        appendLog('tx', command.trim())
        return
      }
    },
    [appendLog, simulated],
  )

  useEffect(() => {
    if (!simulated) {
      simCommandRef.current = null
      if (!portRef.current) {
        telemetryRef.current = EMPTY_TELEMETRY
        setTelemetry(EMPTY_TELEMETRY)
        setKeyLastSeen(EMPTY_KEY_LAST_SEEN)
        setLastUpdate(null)
      }
      setStatus((prev) => (prev === 'simulated' ? 'idle' : prev))
      return
    }
    // Don't run the simulator if a real serial port is connected.
    if (portRef.current) return
    // Don't attach the simulator until solar data is available — avoids a
    // duplicate "Simulated hardware attached" log entry on startup.
    if (!ready) return
    void teardownPort()
    setError(null)
    setStatus('simulated')
    appendLog('sys', 'Simulated hardware attached (virtual ESP32)')

    const tick = () => {
      // Don't produce telemetry until solar data is available.
      if (!ready) return
      const commanded = simCommandRef.current ?? telemetryRef.current.servoAngle ?? initialAngleRef.current ?? 0
      const next = simulateTelemetry(simInputsRef.current, commanded, telemetryRef.current)
      applyTelemetry(next, TELEMETRY_KEYS)
      appendLog(
        'rx',
        JSON.stringify({
          fw: next.fw,
          voltage: Number(next.voltage?.toFixed(2)),
          current: Number(next.current?.toFixed(1)),
          refCurrent: Number(next.refCurrent?.toFixed(1)),
          lux: Math.round(next.lux ?? 0),
          servoAngle: Math.round(next.servoAngle ?? 0),
        }),
      )
    }
    // Only run initial tick if ready, otherwise wait for interval.
    if (ready) tick()
    const id = window.setInterval(tick, SIM_TICK_MS)
    return () => window.clearInterval(id)
  }, [simulated, ready, appendLog, applyTelemetry, teardownPort])

  useEffect(() => {
    if (!simulated || !ready || portRef.current || telemetryRef.current.servoAngle === null) return
    const next = simulateTelemetry(simInputsRef.current, telemetryRef.current.servoAngle, telemetryRef.current)
    applyTelemetry(next, TELEMETRY_KEYS)
  }, [simulated, ready, simulationInputs.soiling, simulationInputs.panelProfile, applyTelemetry])

  useEffect(() => {
    return () => {
      void teardownPort()
    }
  }, [teardownPort])

  return {
    status,
    telemetry,
    keyLastSeen,
    lastUpdate,
    lastCommand,
    error,
    log,
    isSupported,
    isEmbedded,
    connect,
    disconnect,
    sendTilt,
    clearLog: () => setLog([]),
  }
}
