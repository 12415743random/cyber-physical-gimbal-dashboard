'use client'

import { Cpu } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { PageIntro } from '@/components/solar/page-intro'
import { HardwarePanel } from '@/components/dashboard/hardware-panel'

const PINOUT = [
  { pin: 'D9 (PWM)', part: 'SG90 servo signal', note: 'Tilt actuator, 0–90°' },
  { pin: 'A0', part: 'PV voltage divider', note: '100 kΩ / 22 kΩ → 0–25 V range' },
  { pin: 'A1', part: 'LDR + 10 kΩ', note: 'Ambient illuminance estimate' },
  { pin: '5V / GND', part: 'Servo + sensors', note: 'External 5 V for servo under load' },
  { pin: 'USB', part: 'Web Serial link', note: '9600 baud, newline-delimited JSON' },
]

const FIRMWARE = `#include <Servo.h>

Servo tilt;
int angle = 30;

void setup() {
  Serial.begin(9600);
  tilt.attach(9);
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

  float voltage = analogRead(A0) * (5.0 / 1023.0) * ((100.0 + 22.0) / 22.0);
  float lux = map(analogRead(A1), 0, 1023, 1, 100000);

  Serial.print("{\\"voltage\\":");  Serial.print(voltage, 2);
  Serial.print(",\\"lux\\":");      Serial.print(lux, 0);
  Serial.print(",\\"servoAngle\\":"); Serial.print(angle);
  Serial.println("}");
  delay(500);
}`

export function HardwareView() {
  return (
    <>
      <PageIntro eyebrow="05 / Hardware & Telemetry" title="Arduino gimbal over Web Serial">
        Connect the board over USB in Chrome or Edge, or run the built-in simulator. Every frame is logged and can be
        exported as CSV for the project report.
      </PageIntro>

      <HardwarePanel />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Cpu className="size-4 text-primary" aria-hidden="true" />
              Wiring & pinout
            </CardTitle>
          </CardHeader>
          <CardContent>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-xs uppercase tracking-wider text-muted-foreground">
                  <th scope="col" className="py-2 pr-3 font-medium">Pin</th>
                  <th scope="col" className="py-2 pr-3 font-medium">Component</th>
                  <th scope="col" className="py-2 font-medium">Notes</th>
                </tr>
              </thead>
              <tbody>
                {PINOUT.map((row) => (
                  <tr key={row.pin} className="border-b last:border-0">
                    <td className="py-2 pr-3 font-mono">{row.pin}</td>
                    <td className="py-2 pr-3">{row.part}</td>
                    <td className="py-2 text-muted-foreground">{row.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>

        <Card className="min-w-0">
          <CardHeader>
            <CardTitle className="text-base">Reference firmware sketch</CardTitle>
          </CardHeader>
          <CardContent>
            <pre className="max-h-96 overflow-auto rounded-md border bg-muted/40 p-4 font-mono text-xs leading-relaxed">
              <code>{FIRMWARE}</code>
            </pre>
          </CardContent>
        </Card>
      </div>
    </>
  )
}
