# Toasts Web Reactor (TWR-1)

**Toasts Web Reactor (Unit TWR-1)** is a deterministic browser-based Pressurized Water Reactor (PWR) control room simulation built with React, TypeScript, Tailwind CSS, and synthesized Web Audio acoustics.

**Live Simulation:** [https://frenchtoast5510.github.io/Toasts-reactor-simulation/](https://frenchtoast5510.github.io/Toasts-reactor-simulation/)

## Automatic Responsive Layouts

Unit TWR-1 detects the active display environment automatically on load, resize, and orientation change using viewport dimensions, aspect ratio, pointer precision, and touch capabilities, and can be manually overridden anytime under **Utilities -> Layout Profile** (`AUTO`, `MOBILE`, `TABLET`, `PC`, `TV`):

- **Mobile (< 768px):** Single-column layout with zero horizontal overflow, compact top readout bar (Thermal Power, Core Outlet Temp, Primary Pressure, Electrical Output, Master ACK, SCRAM), a 4-tab bottom navigation bar (`Controls`, `Core and Gauges`, `Schematic and Trend`, `Safeties and Faults`), and 44px+ touch targets across sliders, switches, and repair modals.
- **Tablet (768px - 1279px or touch tablet screens):** 2-column grid pairing operator controls with live core gauges and quick-switch panels for Schematic/Trend and Safeties/Faults with 44px+ touch controls.
- **PC (1280px - 1920px fine pointer):** Full 3-column desktop control room console with live annunciator bar and keyboard shortcuts (`Space` Pause/Resume, `[` / `]` rod trim, `M` Master ACK).
- **TV (> 1920px or 10-foot display ratios):** Scaled typography, larger gauge readouts and alarm banners for distance viewing, high-contrast focus indicators, and directional arrow-key navigation.

## Features (v1.3.0)

- **Deterministic PWR Thermal-Hydraulics:** 60 FPS coupled primary-secondary physics with neutron kinetics, delayed precursors, Xenon-135 poisoning, negative moderator temperature feedback, pump and turbine coast-down inertia, and full Meltdown and Containment Blowout accident sequences.
- **Configurable Reactor Parameters & Limits:** Customize Thermal Power (0% to 500%), Core Outlet Temp (30C to 800C), and Primary Pressure (0 to 300 bar) inside Utilities, dynamically scaling gauge ranges, green Goldilocks zones, warnings, and armed SCRAM thresholds while keeping nominal TWR-1 rated electrical output capped at 1.00 GW (1000 MWe).
- **Instant Nominal Reset:** One-click `RESET TO NOMINAL` action in Utilities and ending overlays restores clean 100% stabilized operation inside the active safe band.
- **Interactive Fault Repair Minigames:** Click any active plant fault (`FIX`) to resolve mechanical calibration alignments, sequential electrical breaker restorations, or steam generator loop valve isolations, with walkthrough help and an Arcade Auto-Fix option.
- **Precision Operator Controls:** 25% track notches (`0%`, `25%`, `50%`, `75%`, `100%`) across Control Rod Bank, Primary Coolant Pump, Turbine Governor, and Grid Demand sliders, plus renamed `Pressure Relief` (`OFF / AUTO / OPEN`) pressurizer controls.
- **Synthesized Web Audio & Ambient Hum Mute:** Layered core/pump/turbine acoustics, switchgear thuds, klaxons, and a dedicated `MUTE AMBIENT HUM` toggle that silences continuous machinery hum while keeping alarms and chimes active.
- **Guided 6-Step Cold Startup Tutorial:** Clear single-action steps with a continuous 1.0-second target hold timer, completion chime, and reliable auto-advance.

## Local Setup

```bash
npm install --legacy-peer-deps
npm run dev
```

## Copyright

Copyright (c) Eli (Frenchtoast / frenchtoast5510). All Rights Reserved.
