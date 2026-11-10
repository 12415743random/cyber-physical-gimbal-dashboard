'use client'

import { useState } from 'react'
import { Check, Copy, Cpu } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { PageIntro } from '@/components/solar/page-intro'
import { DownloadCsvButton } from '@/components/solar/scenario-controls'
import { HardwarePanel } from '@/components/dashboard/hardware-panel'

const PINOUT = [
  {
    uno: 'Solar input',
    esp32: 'Solar input',
    part: '12V / 10W Monocrystalline PV Panel',
    note: 'Source under test, feeds the voltage divider',
  },
  {
    uno: 'A0',
    esp32: 'GPIO 34',
    part: '0–25V DC Voltage Divider Sensor',
    note: 'R1 = 30 kΩ, R2 = 7.5 kΩ · 10-bit Uno / 12-bit ESP32 ADC',
  },
  {
    uno: 'A1',
    esp32: 'GPIO 35',
    part: 'GL5528 LDR Photoresistor',
    note: '10 kΩ pull-down resistor · ambient lux estimate',
  },
  {
    uno: 'D9 (PWM)',
    esp32: 'GPIO 18 (PWM)',
    part: 'SG90 / MG996R High-Torque Servo',
    note: '0–90° auto-tilt gimbal actuator',
  },
  {
    uno: '5V / GND · USB',
    esp32: '5V / GND · USB',
    part: 'Power & Web Serial link',
    note: 'External 5V for servo load · 9600 baud JSON stream',
  },
]

const FIRMWARE = `#if defined(ESP32)
#include <ESP32Servo.h>
const int PIN_VMETER = 34;
const int PIN_LDR    = 35;
const int PIN_SERVO  = 18;
#else
#include <Servo.h>
const int PIN_VMETER = A0;
const int PIN_LDR    = A1;
const int PIN_SERVO  = 9;
#endif

Servo tilt;
int angle = 30;

void setup() {
  Serial.begin(9600);
  tilt.attach(PIN_SERVO);
  tilt.write(angle);
}

void loop() {
  if (Serial.available()) {
    String cmd = Serial.readStringUntil('\\n');
    if (cmd.startsWith("TILT:")) {
      angle = constrain(cmd.substring(5).toInt(), 0, 90);
      tilt.write(angle);
    }
  }

  // 0-25V divider: R1 = 30k, R2 = 7.5k
  #if defined(ESP32)
  const float ADC_MAX = 4095.0, V_REF = 3.3;
  #else
  const float ADC_MAX = 1023.0, V_REF = 5.0;
  #endif
  float voltage = (analogRead(PIN_VMETER) / ADC_MAX) * V_REF * ((30.0 + 7.5) / 7.5);
  float ldrNorm = analogRead(PIN_LDR) / ADC_MAX;
  float lux = max(1.0f, pow(ldrNorm, 3.0f) * 100000.0f);

  Serial.print("{\"voltage\":");  Serial.print(voltage, 2);
  Serial.print(",\"lux\":");      Serial.print(lux, 0);
  Serial.print(",\"servoAngle\":"); Serial.print(angle);
  Serial.println("}");
  delay(500);
}`

function CopyFirmwareButton() {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(FIRMWARE)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <Button size="sm" variant="outline" onClick={handleCopy} className="h-8 gap-1.5 text-xs">
      {copied ? <Check className="size-3.5" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
      <span aria-live="polite">{copied ? 'Copied!' : 'Copy C++ Code'}</span>
    </Button>
  )
}

export function HardwareView() {
  return (
    <>
      <PageIntro eyebrow="05 / Hardware & Telemetry" title="Arduino gimbal over Web Serial">
        Connect the board over USB in Chrome or Edge, or run the built-in simulator. Every frame is logged and can be
        exported as CSV for the project report.
      </PageIntro>

      <HardwarePanel />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Cpu className="size-4 text-primary" aria-hidden="true" />
            Wiring & pinout — Arduino Uno / ESP32
          </CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b text-left text-xs uppercase tracking-wider text-muted-foreground">
                <th scope="col" className="py-2 pr-3 font-medium">Arduino Uno</th>
                <th scope="col" className="py-2 pr-3 font-medium">ESP32</th>
                <th scope="col" className="py-2 pr-3 font-medium">Component</th>
                <th scope="col" className="py-2 font-medium">Specification</th>
              </tr>
            </thead>
            <tbody>
              {PINOUT.map((row) => (
                <tr key={row.part} className="border-b last:border-0">
                  <td className="py-2.5 pr-3 font-mono text-primary">{row.uno}</td>
                  <td className="py-2.5 pr-3 font-mono text-primary">{row.esp32}</td>
                  <td className="py-2.5 pr-3 font-medium">{row.part}</td>
                  <td className="py-2.5 text-muted-foreground">{row.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Card className="min-w-0">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
          <CardTitle className="text-base">Reference firmware sketch (.ino)</CardTitle>
          <div className="flex flex-wrap items-center gap-2">
            <CopyFirmwareButton />
            <DownloadCsvButton />
          </div>
        </CardHeader>
        <CardContent>
          <pre className="max-h-96 overflow-auto rounded-md border bg-muted/40 p-4 font-mono text-xs leading-relaxed">
            <code>{FIRMWARE}</code>
          </pre>
        </CardContent>
      </Card>
    </>
  )
}
