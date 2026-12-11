# Solar-Step: Edge-Intelligent Solar Angle & Efficiency Optimizer

**Live Dashboard:** https://luminatau1.vercel.app

A cyber-physical solar monitoring and tilt-optimization platform built as a **First-Year CSE Mini-Project** at **Dayananda Sagar College of Engineering (DSCE), Bengaluru**. Solar-Step correlates astronomical sun vectors and live weather irradiance forecasts with physical sensor telemetry to separate **recoverable dust soiling** from **sub-optimal panel tilt or cloud cover**.

## Problem Statement

Static rooftop and rural solar photovoltaic panels suffer significant, unmonitored energy losses from both **particulate soiling (dust)** and **diurnal/seasonal tilt misalignment**. Conventional setups cannot distinguish whether an underperforming panel needs **physical cleaning** or **angular adjustment** (including flattening under heavy overcast diffuse sky conditions).

## How It Works

1. **Astronomical Sun Vectors (`lib/solar-position.ts`):** Computes solar declination, equation of time, zenith, and refraction-corrected elevation angles using the NOAA / Spencer (1971) equations.
2. **Diffuse Sky View-Factor Tilt Model (`lib/diffuse-model.ts`):** Uses Open-Meteo hourly `cloudCover`, Direct Normal Irradiance (`DNI`), and Diffuse Horizontal Irradiance (`DHI`) to select between four sky regimes:
   - **Clear** (`cloud < 50%`, `DNI >= DHI`): Tracks optimal clear-sky tilt (`90° - elevation`).
   - **Diffuse / Overcast** (`cloud > 70%`, `DHI > DNI`): Flattens panel to `10°` (`0°–12°` band) to maximize the isotropic sky view factor `(1 + cos β) / 2`.
   - **Transitional:** Blends tilt using the diffuse fraction `DHI / (DNI + DHI)`.
   - **Stowed:** Returns to `0°` when the sun is below the horizon.
3. **Soiling vs. Misalignment Diagnostics (`lib/soiling-diagnostics.ts`):** Evaluates ambient illuminance (`LOW_LUX_THRESHOLD = 300`), angle error (`ANGLE_TOLERANCE_DEG = 10°`), and voltage deficit (`VOLTAGE_DEFICIT_THRESHOLD = 0.25`) to classify `low-light`, `misaligned`, `soiling`, or `nominal` states.
4. **Hardware & IoT Alerting (`lib/web-serial.d.ts`, `app/api/alert-webhook/route.ts`):** Interfaces with an Arduino Uno / ESP32 testbench (0–25V voltage divider `R1=30kΩ, R2=7.5kΩ`, GL5528 LDR, SG90/MG996R PWM servo gimbal) via Web Serial and dispatches validated HTTPS alerts to IFTTT (`maker.ifttt.com`) or Blynk (`blynk.cloud`).

## App Views

- `/` — Main overview dashboard & live telemetry summary
- `/diagnostics` — Soiling vs. tilt-angle root-cause analyzer
- `/weather` — Hourly Open-Meteo cloud cover, DNI, and DHI forecast view
- `/hardware` — Arduino / ESP32 Web Serial connection & servo controls
- `/studio` — Interactive simulation & angle testing studio
- `/team` — DSCE CSE-F Group 7 project details

## Tech Stack

- **Frontend:** Next.js 16, React 19, TypeScript 5.7, Tailwind CSS 4, Recharts, SWR, shadcn/UI
- **Embedded Hardware:** Arduino Uno / ESP32, SG90 / MG996R Servo, GL5528 LDR, 0–25V Voltage Divider
- **APIs & Math:** NOAA Solar Position Equations, Open-Meteo Weather & Irradiance API, Web Serial API, IFTTT / Blynk Webhooks

## Local Development

```bash
pnpm install
pnpm dev
```

Open `http://localhost:3000` in your browser.

## Team & Credits (DSCE CSE-F Group 7)

- **Students:** Darshil Kataria, Rithvik R Nair, Neeraj Kumar, Pushkar Maurya
- **Project Guide:** Dr. Anupama Girish (Associate Professor, Dept. of CSE, DSCE)
