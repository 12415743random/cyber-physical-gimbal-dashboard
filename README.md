# Solar-Step: Edge-Intelligent Solar Angle & Efficiency Optimizer

![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Hardware](https://img.shields.io/badge/Hardware-ESP32%2030--pin-00979D?style=flat-square&logo=espressif&logoColor=white)
[![Live Demo](https://img.shields.io/badge/Live%20Demo-luminatau1.vercel.app-2ea44f?style=flat-square&logo=vercel&logoColor=white)](https://luminatau1.vercel.app)

A cyber-physical solar monitoring and tilt-optimization platform built as a **First-Year CSE Mini-Project** at **Dayananda Sagar College of Engineering (DSCE), Bengaluru**. Solar-Step correlates astronomical sun vectors and live weather irradiance forecasts with physical sensor telemetry to separate **recoverable dust soiling** from **sub-optimal panel tilt or cloud cover**.

## System Architecture

```mermaid
flowchart LR
    A["ESP32 Hardware (PV Panel + Load, 2x INA219, Ref Cell, BH1750, 0-25V Divider, MG996R)"] -->|"Web Serial API (9600 baud)"| B["Next.js Diagnostic Engine"]
    C["NOAA / Spencer Sun Vectors"] --> B
    D["Open-Meteo API (Cloud %, DNI, DHI)"] --> B
    B --> E["Diffuse Sky View-Factor Tilt Model"]
    B --> F["Current-Ratio Soiling Classifier"]
    E -->|"TILT:<0-90>"| A
    F -->|"Current Deficit > 15% (10 s confirm)"| G["/api/alert-webhook (IFTTT / Blynk)"]
```

## Web Serial Protocol (9600 baud)

- **Firmware → Browser:** newline-delimited JSON at 2 Hz (`FRAME_MS = 500`):
  ```json
  {"fw":2,"voltage":6.1,"current":480,"refCurrent":150,"lux":84000,"servoAngle":28}
  ```
  All keys are optional; missing keys keep their previous value. Lines starting with `#` are diagnostics (displayed in the Serial Monitor, ignored by the parser).
  - `fw`: `2` for ESP32 current-ratio firmware (sticky until disconnect even if a sensor fails). Absent on legacy Uno firmware.
  - `voltage`: main-panel terminal voltage (`V`) under a fixed resistive load (not `Voc`).
  - `current`: main-panel current (`mA`) via INA219 #1 (bus 0, `0x40`, `R100` shunt).
  - `refCurrent`: clean reference-cell short-circuit current (`mA`) via INA219 #2 (bus 1, `0x40`, `R100` shunt).
  - `lux`: BH1750 illuminance (bus 0, `0x23`, `MTreg=32`, up to ~117,750 lx) fixed on a short mast facing the sky.
  - `servoAngle`: last commanded angle (`0–90°`; MG996R has no position feedback).
- **Browser → Firmware:** `TILT:<0-90>\n` (slew-limited at 1° per 30 ms). On serial connect, the ESP32 resets and loses the initial command, so the dashboard re-sends the target angle once on the first successfully parsed frame (`onFirstFrame`, real hardware only).
- **Staleness:** each telemetry key tracks its last-seen timestamp; values older than `STALE_MS = 5000` ms are marked **not reporting** and passed as `null` to the classifier.

## Core Logic & Modules

| Module | Purpose | Key Logic / Thresholds |
| :--- | :--- | :--- |
| `lib/solar-position.ts` | Astronomical Sun Vectors | NOAA / Spencer (1971) declination, equation of time, zenith, elevation |
| `lib/diffuse-model.ts` | Sky View-Factor Optimizer | **Clear** (`cloud < 50%`, `DNI >= DHI` → `90° - elev`) • **Diffuse** (`cloud > 70%`, `DHI > DNI` → `10°`) • **Transitional** • **Stowed** (`0°`) |
| `lib/soiling-diagnostics.ts` | Root-Cause Diagnostics | Current-ratio mode when `fw >= 2`, `current != null`, or `refCurrent != null`: `CURRENT_DEFICIT_THRESHOLD = 0.15`, `MIN_REF_CURRENT_MA = 5`, `LOW_LUX_THRESHOLD = 300`, `HIGH_LUX_THRESHOLD = 600`, `ANGLE_TOLERANCE_DEG = 10°`, confirm `3 s` (sim) / `10 s` (hardware). Power loss = `1 - min(1, soilingIndex)²`. Legacy voltage-model fallback runs only when `fw`, `current`, and `refCurrent` are all null. |
| `lib/hardware-telemetry.ts` | Parsing, Profiles & Sim | Panel profiles (`12v-5w`, `6v-5w`, `12v-10w`), `STALE_MS = 5000`, `presentKeys()`, firmware v2 simulator |
| `lib/telemetry-csv.ts` | CSV Export | Existing columns plus `main_current_ma,ref_current_ma,soiling_index` (`expected_voltage_v` blank in current-ratio mode; `ldr_lux` column name preserved) |
| `app/api/alert-webhook/route.ts` | IoT Notifications | Server-side allowlisted HTTPS relay to `maker.ifttt.com` and `blynk.cloud` (includes `current`, `refCurrent`, `soilingIndex`) |

### Diagnostic Order (Current-Ratio Mode)

Dust reduces panel **current**, not open-circuit voltage `Voc` (a 25% drop in light shifts `Voc` by only ~1.3%), so firmware v2 compares the main panel current against a clean reference cell mounted on the same tilting plate:

1. `lux === null || current === null` → `awaiting` (reports `"Main current sensor not reporting."` when `current === null`)
2. `lux < 300` → `low-light`
3. `|servoAngle - recommendedAngle| > 10°` → `misaligned`
4. `refCurrent === null` → `inconclusive` (`"Reference cell required"`)
5. `refCurrent < 5 mA` → `low-light` (`"Reference cell current too low"`)
6. `baseline === null` → `inconclusive` (`"Press Set clean baseline while both panels are clean"`)
7. `soilingIndex = (current / refCurrent) / baseline`, `currentDeficit = max(0, 1 - soilingIndex)`. If `currentDeficit > 0.15`: `soiling` when `lux > 600`, else `inconclusive` (deficit under marginal light).
8. Otherwise → `nominal`.

### Clean Baseline Capture

1. Place both the main panel and the clean reference cell in bright, steady light matching the light source you will test with (sunlight or indoor lamp).
2. Wait for 10 consecutive fresh frames where `refCurrent >= 5 mA` and `lux > 600`.
3. Click **Set clean baseline** on the Diagnostics page. The dashboard averages `current / refCurrent` across the 10-frame ring buffer and stores it in `localStorage` (`solar-step-clean-baseline`). Use **Clear baseline** to reset.

## Hardware Guide (ESP32 30-Pin DevKit)

Firmware sketch: [`firmware/solar_step_esp32/solar_step_esp32.ino`](firmware/solar_step_esp32/solar_step_esp32.ino) (requires `ESP32Servo`, `Adafruit INA219`, and `BH1750` by Christopher Laws).

### Panel & Fixed Load Resistor Profiles

| Profile | Panel | Fixed Load Resistor | Typical Loaded Voltage | `V_CAL` | Divider Wiring |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `12v-5w` (default) | 12 V 5 W (`Isc` ~300 mA) | 22 Ω 5 W | ~6.6 V | `9.0` | 30 kΩ/7.5 kΩ + 3×10 kΩ series + 0.1 µF cap |
| `6v-5w` | 6 V 5 W (`Isc` ~900 mA) | 3.3 Ω 5 W | ~3.0 V | `5.0` | 30 kΩ/7.5 kΩ (omit 3×10 kΩ) + 0.1 µF cap |
| `12v-10w` | 12 V 10 W (`Isc` ~620 mA) | 10 Ω 10 W | ~6.2 V | `9.0` | 30 kΩ/7.5 kΩ + 3×10 kΩ series + 0.1 µF cap |

### Sensors & Wiring Notes

- **INA219 modules:** verify both boards carry the `R100` (0.1 Ω) shunt resistor. INA219 #1 (main) sits on `Wire` bus 0 (`GPIO21/22`, `0x40`). INA219 #2 (reference) sits on `Wire1` bus 1 (`GPIO25/26`, `0x40`).
- **Reference cell (`Isc`):** small 5–6 V, 100–250 mA panel mounted on the **same tilting plate** as the main panel and **short-circuited directly** through INA219 #2's shunt (no load resistor).
- **BH1750 mast:** mounted on bus 0 (`GPIO21/22`, `0x23`, `MTreg=32`) **fixed on a short mast on the base** facing the sky. Keep I²C wires **under 50 cm**.
- **Servo power:** `5 V 3 A adapter → DC jack → terminal strip → servo extension cable + 1000 µF electrolytic capacitor`. **Never** power the MG996R through a breadboard or the ESP32 5 V pin. Add a 10 kΩ pull-down on `GPIO18`.
- **Common GND:** tie ESP32 GND, 5 V 3 A PSU GND, both INA219s, BH1750, voltage divider, and servo ground together.
- **0 mA troubleshooting:** if `inaMain.getCurrent_mA()` reads `0 mA` in light (negative current is clamped to `0`), **swap the main panel wires** across `IN+` / `IN-`.
- **`# V check` calibration:** every 10 s the firmware compares the 0–25 V divider against INA219 (`busV + shuntV`) and prints `# V check: sensor ..., INA219 ..., suggested V_CAL ...`. If off by >3%, update `V_CAL` in the `.ino` file and re-flash.

### Bring-Up Order

1. **USB only:** connect ESP32 without servo supply; confirm 9600 baud JSON frames appear in the Serial Monitor.
2. **Sensors & `#` lines:** confirm no `# INA219 ... not found` or `# BH1750 ... not found` lines appear, all 4 sensors show **reporting** in the Sensor health strip, and `# V check` matches within 3%.
3. **Servo supply last:** attach the 5 V 3 A terminal-strip supply and verify gentle `TILT:` slewing from `0°` to `90°`.

### Mechanical Notes

- **5 W panel:** can be centre-mounted directly on a sturdy MG996R horn/bracket.
- **12 V 10 W panel:** use a **centre pivot with a passive bearing** on the opposite side, perform a **balance test** before powering the servo, use a **≥1.5 kg base**, and add a mechanical **90° hard stop**. **Never edge-hinge** a 10 W panel onto the servo shaft.
- **Single-axis south limitation:** the physical gimbal is single-axis and tilts toward the south; the dashboard digital twin mirrors the commanded angle.

### Reference Cell Care & Indoor Demo Notes

- **Talc / dust demo:** cover the clean reference cell before dusting the main panel so it stays unsoiled as the true reference.
- **Indoor lamp testing:** the classifier requires `lux > 600` and `refCurrent >= 5 mA` — typically a **100–150 W incandescent/halogen lamp at 15–25 cm**. Capture the clean baseline under the same lamp before testing.

### Scale-Up Notes

- `setCalibration_32V_2A()` supports currents up to **3.2 A** (with an `R100` shunt).
- Above 3.2 A (full-size rooftop modules), switch to **INA226 / INA228** with a suitably rated external shunt.
- Use **one INA219 per panel** (or per monitored string) when monitoring multiple panels individually.

## App Views

| Route | View |
| :--- | :--- |
| `/` | Overview dashboard, viva presets & live telemetry summary |
| `/diagnostics` | Current-ratio soiling vs. tilt-angle analyzer & clean-baseline controls |
| `/weather` | Hourly Open-Meteo cloud cover, DNI, and DHI forecast view |
| `/hardware` | ESP32 Web Serial link, sensor health strip, panel profiles, pinout & firmware |
| `/studio` | Interactive simulation, radial dials & digital twin |
| `/team` | DSCE CSE-F Group 7 project details |

## Tech Stack

- **Frontend:** Next.js 16, React 19, TypeScript 5.7, Tailwind CSS 4, Recharts, SWR, shadcn/UI
- **Hardware Testbench:** ESP32 30-pin DevKit, MG996R PWM Servo (`GPIO18`), Dual INA219 (`0x40`, `R100`), BH1750 (`0x23`, `MTreg=32`), Clean Reference Cell, 0–25 V Voltage Divider (`GPIO34`), Fixed Load Resistor, 5 V 3 A Adapter + Terminal Strip + 1000 µF Cap

## Local Development

```bash
pnpm install
pnpm dev
```

> [!NOTE]
> Built by **DSCE CSE-F Group 7** (**Darshil Kataria**, **Rithvik R Nair**, **Neeraj Kumar**, **Pushkar Maurya**) under the guidance of **Dr. Anupama Girish** (Associate Professor, Dept. of CSE, DSCE).
