'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { MapPin, RotateCcw, Radio } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { Location } from '@/lib/solar-position'
import { estimateUtcOffset } from '@/lib/solar-position'
import type { LocalDateTime } from '@/lib/dashboard-types'

interface LocationControlsProps {
  location: Location
  onLocationChange: (location: Location) => void
  localDateTime: LocalDateTime | null
  onDateTimeChange: (value: LocalDateTime) => void
  isLive: boolean
  onGoLive: () => void
  onReset: () => void
}

export function LocationControls({
  location,
  onLocationChange,
  localDateTime,
  onDateTimeChange,
  isLive,
  onGoLive,
  onReset,
}: LocationControlsProps) {
  const dateId = useId()
  const timeId = useId()

  return (
    <Card>
      <CardContent className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-medium">
            <MapPin className="size-4 text-primary" aria-hidden="true" />
            Observer location &amp; time
            <span className="text-muted-foreground">· Bengaluru default</span>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={onGoLive} disabled={isLive}>
              <Radio aria-hidden="true" />
              Live now
            </Button>
            <Button variant="ghost" size="sm" onClick={onReset}>
              <RotateCcw aria-hidden="true" />
              Reset
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
          <NumberField
            label="Latitude (°)"
            value={location.latitude}
            min={-90}
            max={90}
            step={0.0001}
            onCommit={(latitude) => onLocationChange({ ...location, latitude, utcOffset: estimateUtcOffset(latitude, location.longitude) })}
          />
          <NumberField
            label="Longitude (°)"
            value={location.longitude}
            min={-180}
            max={180}
            step={0.0001}
            onCommit={(longitude) => onLocationChange({ ...location, longitude, utcOffset: estimateUtcOffset(location.latitude, longitude) })}
          />
          <NumberField
            label="UTC offset (h)"
            value={location.utcOffset}
            min={-12}
            max={14}
            step={0.25}
            onCommit={(utcOffset) => onLocationChange({ ...location, utcOffset })}
          />
          <div className="flex flex-col gap-2">
            <Label htmlFor={dateId}>Date</Label>
            <Input
              id={dateId}
              type="date"
              min="1940-01-01"
              max="2100-12-31"
              value={localDateTime?.date ?? ''}
              onChange={(event) => {
                const val = event.target.value
                if (!val) return
                const year = Number(val.slice(0, 4))
                if (year < 1940 || year > 2100) return
                onDateTimeChange({ date: val, time: localDateTime?.time ?? '12:00' })
              }}
              className="font-mono"
            />
          </div>
          <div className="col-span-2 flex flex-col gap-2 md:col-span-1">
            <Label htmlFor={timeId}>Local time</Label>
            <Input
              id={timeId}
              type="time"
              value={localDateTime?.time ?? ''}
              onChange={(event) =>
                event.target.value &&
                localDateTime &&
                onDateTimeChange({ date: localDateTime.date, time: event.target.value })
              }
              className="font-mono"
            />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

interface NumberFieldProps {
  label: string
  value: number
  min: number
  max: number
  step: number
  onCommit: (value: number) => void
}

function NumberField({ label, value, min, max, step, onCommit }: NumberFieldProps) {
  const id = useId()
  const [draft, setDraft] = useState(String(value))
  const parsed = Number(draft)
  const isValid = draft.trim() !== '' && Number.isFinite(parsed) && parsed >= min && parsed <= max
  const debounceRef = useRef<ReturnType<typeof window.setTimeout> | null>(null)

  useEffect(() => {
    setDraft((prev) => (prev.trim() !== '' && Number(prev) === value ? prev : String(value)))
  }, [value])

  const scheduleCommit = (n: number) => {
    if (debounceRef.current !== null) window.clearTimeout(debounceRef.current)
    debounceRef.current = window.setTimeout(() => {
      debounceRef.current = null
      onCommit(n)
    }, 350)
  }

  const flushCommit = () => {
    if (debounceRef.current !== null) {
      window.clearTimeout(debounceRef.current)
      debounceRef.current = null
      if (isValid) onCommit(parsed)
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type="number"
        inputMode="decimal"
        min={min}
        max={max}
        step={step}
        value={draft}
        aria-invalid={!isValid}
        aria-describedby={isValid ? undefined : `${id}-error`}
        onChange={(event) => {
          const next = event.target.value
          setDraft(next)
          const n = Number(next)
          if (next.trim() !== '' && Number.isFinite(n) && n >= min && n <= max) scheduleCommit(n)
        }}
        onBlur={flushCommit}
        className="font-mono"
      />
      {!isValid && (
        <p id={`${id}-error`} className="text-xs text-destructive">
          {`Enter ${min} to ${max}`}
        </p>
      )}
    </div>
  )
}
