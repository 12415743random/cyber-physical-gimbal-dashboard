'use client'

import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { PageIntro } from '@/components/solar/page-intro'
import { CollapsibleSection } from '@/components/solar/collapsible-section'
import { DownloadCsvButton } from '@/components/solar/scenario-controls'
import { HardwarePanel } from '@/components/dashboard/hardware-panel'

const PINOUT = [
  {
    esp32: 'GPIO34',
    uno: 'A0 (legacy)',
    part: '0–25V DC Voltage Divider Sensor',
    note: '12V panels: 30 kΩ/7.5 kΩ + 3×10 kΩ series (V_CAL = 9.0) + 0.1 µF filter cap. 6V panel: omit 3×10 kΩ (V_CAL = 5.0).',
  },
  {
    esp32: 'GPIO18 (PWM)',
    uno: 'D9 (legacy)',
    part: 'MG996R High-Torque Servo',
    note: '10 kΩ pull-down on signal; dedicated 5 V 3 A adapter → DC jack → terminal strip + 1000 µF cap (never via breadboard).',
  },
  {
    esp32: 'GPIO21 / GPIO22 (Wire, bus 0)',
    uno: 'SDA / SCL (legacy)',
    part: 'INA219 #1 Main (0x40) + BH1750 (0x23)',
    note: 'INA219 R100 shunt measures main panel current (mA) under fixed load resistor; BH1750 (MTreg=32) mounted on fixed mast.',
  },
  {
    esp32: 'GPIO25 / GPIO26 (Wire1, bus 1)',
    uno: '—',
    part: 'INA219 #2 Reference (0x40)',
    note: 'R100 shunt measures clean reference cell short-circuit current (Isc, mA) on the same tilting plate.',
  },
  {
    esp32: 'GPIO35',
    uno: 'A1 (legacy)',
    part: 'Spare (optional LDR)',
    note: 'Unassigned in firmware v2; kept free for optional analog photoresistor experiments.',
  },
  {
    esp32: 'GND / USB',
    uno: 'GND / USB (legacy)',
    part: 'Common GND & Web Serial link',
    note: 'Tie ESP32, 5 V 3 A PSU, sensors, and servo grounds together; 9600 baud newline-delimited JSON stream.',
  },
]

const FIRMWARE = `// Solar-Step ESP32 firmware (30-pin ESP32 DevKit, Arduino core for ESP32)
// Libraries (Library Manager): ESP32Servo, Adafruit INA219, BH1750 (Christopher Laws)
// Serial: 9600 baud, newline-delimited JSON out, "TILT:<0-90>\\n" in. Lines starting with # are diagnostics.
//
// Pins: GPIO34 voltage sensor | GPIO18 servo signal | GPIO21/22 I2C bus 0 (INA219 main 0x40, BH1750 0x23)
//       GPIO25/26 I2C bus 1 (INA219 reference 0x40)
#include <Wire.h>
#include <ESP32Servo.h>
#include <Adafruit_INA219.h>
#include <BH1750.h>

const int PIN_VMETER = 34;
const int PIN_SERVO  = 18;
const int SDA0 = 21, SCL0 = 22;
const int SDA1 = 25, SCL1 = 26;

const int FW_VERSION = 2;              // keeps dashboard in current-ratio mode even if a sensor fails
float V_CAL = 9.0f;                    // 12V panels: 30k/7.5k + 3x10k series = 9.0 (6V panel: omit 3x10k, set 5.0f)
const unsigned long VCHECK_MS = 10000;
const unsigned long FRAME_MS = 500;
const unsigned long SLEW_MS = 30;      // 1 deg per 30 ms (~33 deg/s)
const int ANGLE_MIN = 0, ANGLE_MAX = 90;

TwoWire I2C_REF = TwoWire(1);
Adafruit_INA219 inaMain(0x40);
Adafruit_INA219 inaRef(0x40);
BH1750 lightMeter(0x23);
Servo tilt;

bool okMain = false, okRef = false, okLux = false;
int targetAngle = 0;                   // last commanded angle (no position feedback)
int currentAngle = 0;                  // angle being driven right now
unsigned long lastSlew = 0, lastFrame = 0, lastCheck = 0;
String rx;

float readVoltage() {
  uint32_t sum = 0;
  for (int i = 0; i < 16; i++) sum += analogReadMilliVolts(PIN_VMETER);
  return (sum / 16.0f) / 1000.0f * V_CAL;
}

void handleCommand(const String &cmd) {
  if (!cmd.startsWith("TILT:") || cmd.length() <= 5 || !isDigit(cmd.charAt(5))) return;
  targetAngle = constrain((int)cmd.substring(5).toInt(), ANGLE_MIN, ANGLE_MAX);
}

void setup() {
  Serial.begin(9600);
  analogReadResolution(12);
  analogSetPinAttenuation(PIN_VMETER, ADC_11db);

  Wire.begin(SDA0, SCL0);
  Wire.setClock(100000);
  I2C_REF.begin(SDA1, SCL1, 100000);

  okMain = inaMain.begin(&Wire);
  okRef  = inaRef.begin(&I2C_REF);
  okLux  = lightMeter.begin(BH1750::CONTINUOUS_HIGH_RES_MODE, 0x23, &Wire);

  if (okMain) inaMain.setCalibration_32V_2A();
  if (okRef)  inaRef.setCalibration_32V_2A();
  if (okLux)  lightMeter.setMTreg(32);   // lowest sensitivity: reads up to ~117750 lx in full sun

  if (!okMain) Serial.println("# INA219 main (bus 0, 0x40) not found");
  if (!okRef)  Serial.println("# INA219 reference (bus 1, 0x40) not found");
  if (!okLux)  Serial.println("# BH1750 (bus 0, 0x23) not found");

  tilt.setPeriodHertz(50);
  tilt.attach(PIN_SERVO, 500, 2400);
  tilt.write(currentAngle);              // start flat (0 deg)
}

void loop() {
  while (Serial.available()) {
    char c = (char)Serial.read();
    if (c == '\\n') {
      rx.trim();
      handleCommand(rx);
      rx = "";
    } else if (c != '\\r' && rx.length() < 32) {
      rx += c;
    }
  }

  unsigned long now = millis();

  if (now - lastSlew >= SLEW_MS && currentAngle != targetAngle) {
    lastSlew = now;
    currentAngle += (targetAngle > currentAngle) ? 1 : -1;
    tilt.write(currentAngle);
  }

  if (now - lastFrame >= FRAME_MS) {
    lastFrame = now;
    String out = "{\\"fw\\":" + String(FW_VERSION) + ",\\"voltage\\":" + String(readVoltage(), 2);
    if (okMain) {
      float ma = inaMain.getCurrent_mA();
      out += ",\\"current\\":" + String(ma < 0 ? 0.0f : ma, 1);
    }
    if (okRef) {
      float ma = inaRef.getCurrent_mA();
      out += ",\\"refCurrent\\":" + String(ma < 0 ? 0.0f : ma, 1);
    }
    if (okLux) {
      float lx = lightMeter.readLightLevel();
      if (lx >= 0) out += ",\\"lux\\":" + String(lx, 0);
    }
    out += ",\\"servoAngle\\":" + String(targetAngle) + "}";
    Serial.println(out);
  }

  // Every 10 s compare 0-25V sensor with INA219 (busV + shuntV = terminal V).
  // Calibration: new V_CAL = old V_CAL * INA219 / sensor. Edit V_CAL and re-flash if >3% off.
  if (okMain && now - lastCheck >= VCHECK_MS) {
    lastCheck = now;
    float vSensor = readVoltage();
    float vIna = inaMain.getBusVoltage_V() + inaMain.getShuntVoltage_mV() / 1000.0f;
    if (vSensor > 1.0f && vIna > 1.0f) {
      Serial.println("# V check: sensor " + String(vSensor, 2) + " V, INA219 " + String(vIna, 2) +
                     " V, suggested V_CAL " + String(V_CAL * vIna / vSensor, 2));
    }
  }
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
      <PageIntro eyebrow="05 / Hardware & Telemetry" title="ESP32 gimbal over Web Serial">
        Connect the 30-pin ESP32 DevKit over USB in Chrome or Edge, or run the built-in simulator. Every frame is
        logged and can be exported as CSV for the project report.
      </PageIntro>

      <HardwarePanel />

      <CollapsibleSection
        tag="Specs"
        title="ESP32 30-pin wiring & pinout table"
        subtitle="Pin assignments, I²C addresses, divider ratios, legacy Uno mapping, and power guidelines."
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b text-left text-xs uppercase tracking-wider text-muted-foreground">
                <th scope="col" className="py-2 pr-3 font-medium">ESP32</th>
                <th scope="col" className="py-2 pr-3 font-medium">Arduino Uno (legacy)</th>
                <th scope="col" className="py-2 pr-3 font-medium">Component</th>
                <th scope="col" className="py-2 font-medium">Specification</th>
              </tr>
            </thead>
            <tbody>
              {PINOUT.map((row) => (
                <tr key={row.part} className="border-b last:border-0">
                  <td className="py-3 pr-3 font-mono text-primary">{row.esp32}</td>
                  <td className="py-3 pr-3 font-mono text-muted-foreground">{row.uno}</td>
                  <td className="py-3 pr-3 font-medium">{row.part}</td>
                  <td className="py-3 text-muted-foreground">{row.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CollapsibleSection>

      <CollapsibleSection
        tag="C++ Code"
        title="Reference firmware sketch (.ino)"
        subtitle="Full Arduino/ESP32 firmware v2 with dual INA219, BH1750, slew-limited servo, and # V check."
      >
        <div className="flex flex-wrap items-center justify-end gap-2">
          <CopyFirmwareButton />
          <DownloadCsvButton />
        </div>
        <pre className="max-h-96 overflow-auto rounded-md border bg-muted/40 p-4 font-mono text-xs leading-relaxed">
          <code>{FIRMWARE}</code>
        </pre>
      </CollapsibleSection>
    </>
  )
}
