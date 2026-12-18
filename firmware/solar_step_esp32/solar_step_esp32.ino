// Solar-Step ESP32 firmware (30-pin ESP32 DevKit, Arduino core for ESP32)
// Libraries (Library Manager): ESP32Servo, Adafruit INA219, BH1750 (Christopher Laws)
// Serial: 9600 baud, newline-delimited JSON out, "TILT:<0-90>\n" in. Lines starting with # are diagnostics.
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
    if (c == '\n') {
      rx.trim();
      handleCommand(rx);
      rx = "";
    } else if (c != '\r' && rx.length() < 32) {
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
    String out = "{\"fw\":" + String(FW_VERSION) + ",\"voltage\":" + String(readVoltage(), 2);
    if (okMain) {
      float ma = inaMain.getCurrent_mA();
      out += ",\"current\":" + String(ma < 0 ? 0.0f : ma, 1);
    }
    if (okRef) {
      float ma = inaRef.getCurrent_mA();
      out += ",\"refCurrent\":" + String(ma < 0 ? 0.0f : ma, 1);
    }
    if (okLux) {
      float lx = lightMeter.readLightLevel();
      if (lx >= 0) out += ",\"lux\":" + String(lx, 0);
    }
    out += ",\"servoAngle\":" + String(targetAngle) + "}";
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
}
