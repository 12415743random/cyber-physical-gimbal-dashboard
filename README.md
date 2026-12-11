# Solar-Step: Edge-Intelligent Solar Angle & Efficiency Optimizer

![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Hardware](https://img.shields.io/badge/Hardware-Arduino%20%2F%20ESP32-00979D?style=flat-square&logo=arduino&logoColor=white)
[![Live Demo](https://img.shields.io/badge/Live%20Demo-luminatau1.vercel.app-2ea44f?style=flat-square&logo=vercel&logoColor=white)](https://luminatau1.vercel.app)

A cyber-physical solar monitoring and tilt-optimization platform built as a **First-Year CSE Mini-Project** at **Dayananda Sagar College of Engineering (DSCE), Bengaluru**. Solar-Step correlates astronomical sun vectors and live weather irradiance forecasts with physical sensor telemetry to separate **recoverable dust soiling** from **sub-optimal panel tilt or cloud cover**.

## System Architecture

```mermaid
flowchart LR
    A["Physical Hardware (PV Panel, 0-25V Divider, GL5528 LDR, Servo)"] -->|"Web Serial API"| B["Next.js Diagnostic Engine"]
    C["NOAA / Spencer Sun Vectors"] --> B
    D["Open-Meteo API (Cloud %, DNI, DHI)"] --> B
    B --> E["Diffuse Sky View-Factor Tilt Model"]
    B --> F["Soiling vs Misalignment Classifier"]
    E -->|"Target Angle"| A
    F -->|"Voltage Deficit >= 25%"| G["/api/alert-webhook (IFTTT / Blynk)"]
```

## Core Logic & Modules

| Module | Purpose | Key Logic / Thresholds |
| :--- | :--- | :--- |
| `lib/solar-position.ts` | Astronomical Sun Vectors | NOAA / Spencer (1971) declination, equation of time, zenith, elevation |
| `lib/diffuse-model.ts` | Sky View-Factor Optimizer | **Clear** (`cloud < 50%`, `DNI >= DHI` &rarr; `90° - elev`) &bull; **Diffuse** (`cloud > 70%`, `DHI > DNI` &rarr; `10°`) &bull; **Transitional** &bull; **Stowed** (`0°`) |
| `lib/soiling-diagnostics.ts` | Root-Cause Diagnostics | `LOW_LUX_THRESHOLD = 300`, `ANGLE_TOLERANCE_DEG = 10°`, `VOLTAGE_DEFICIT_THRESHOLD = 0.25` |
| `lib/web-serial.d.ts` | Hardware Telemetry | Browser Web Serial interface for Arduino Uno / ESP32 &amp; SG90/MG996R servo gimbal |
| `app/api/alert-webhook/route.ts` | IoT Notifications | Server-side allowlisted HTTPS relay to `maker.ifttt.com` and `blynk.cloud` |

## App Views

| Route | View |
| :--- | :--- |
| `/` | Main overview dashboard &amp; live telemetry summary |
| `/diagnostics` | Soiling vs. tilt-angle root-cause analyzer |
| `/weather` | Hourly Open-Meteo cloud cover, DNI, and DHI forecast view |
| `/hardware` | Arduino / ESP32 Web Serial connection &amp; servo controls |
| `/studio` | Interactive simulation &amp; angle testing studio |
| `/team` | DSCE CSE-F Group 7 project details |

## Tech Stack & Hardware

- **Frontend:** Next.js 16, React 19, TypeScript 5.7, Tailwind CSS 4, Recharts, SWR, shadcn/UI
- **Hardware Testbench:** Arduino Uno / ESP32, SG90 / MG996R PWM Servo Gimbal, GL5528 LDR, 0–25V Voltage Divider (`R1 = 30kΩ`, `R2 = 7.5kΩ`), 12V/10W PV Panel

## Local Development

```bash
pnpm install
pnpm dev
```

> [!NOTE]
> Built by **DSCE CSE-F Group 7** (**Darshil Kataria**, **Rithvik R Nair**, **Neeraj Kumar**, **Pushkar Maurya**) under the guidance of **Dr. Anupama Girish** (Associate Professor, Dept. of CSE, DSCE).
