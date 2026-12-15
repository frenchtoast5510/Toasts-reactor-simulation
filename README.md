# Toasts Web Reactor (TWR-1)

A browser-based Pressurized Water Reactor (PWR) control room simulation built with React, TypeScript, Tailwind CSS, and Vite.

* **Live Demo:** https://frenchtoast5510.github.io/Toasts-reactor-simulation/
* **Discord Community:** https://discord.gg/rgmCdxSfmd

## Overview

Toasts Web Reactor puts you at the operator console of **Unit TWR-1**, a simulated Pressurized Water Reactor. The physics, thermal hydraulics, control systems, fault behaviors, career progression, and sound engine run locally in the browser with no external APIs or backend servers required.

## What Is New in v1.3.2

* **Campaign and Career Mode:** Unlocked Campaign Mode with 10 shifts and contracts featuring timed goals, MOE power targets, random plant faults, failure and accident credit penalties, persistent browser save cache, and a secret passkey option.
* **Stacking Reactor Upgrades:** Added 10 multi-tier upgrades that persist across shifts and raise reactor caps and performance, including Thermal Power Cap Boost, Core Temp Safety Ceiling, Primary Pressure Rating, Turbine Output Boost, Control Rod Drive Speed, Coolant Pump Efficiency, Pressure Relief Response, MOE Precision Tuner, Fuel Burnup Optimizer, and Fault Dampener.
* **Arcade vs. Campaign Separation:** Separated Arcade sandbox tools (Auto-Pilot, manual fault triggers, endings menu, and custom parameter overrides) from Campaign Mode so career contracts rely on manual operation and earned upgrades.
* **MOE (Margin of Error) Power Guidelines:** Added active target MW bands with live in-band and out-of-band tracking and event logging.
* **Core Fuel Burnup and Accessible Refueling:** Added core fuel depletion over time with prominent Refuel Core controls, streamlined shutdown/cooling requirements, and a one-click Prep for Refuel helper.
* **Mobile Tab Label Fix:** Renamed `Safeties` to `Safeguards` on the mobile bottom navigation bar.

## Roadmap: What Is Coming in v1.3.3

* **New Sound Effects:** Expanded control room audio feedback, mechanical interactions, and alert cues.
* **Overall Visual UI Enhancement:** Cleaner panel styling, sharper telemetry readouts, and improved visual polish across all layouts.
* **Community Suggestions and Bug Fixes:** Ongoing improvements and fixes sourced directly from the Discord server (https://discord.gg/rgmCdxSfmd) and GitHub Issues.

## Core Features

* Coupled primary and secondary coolant loops, control rod reactivity, Xenon-135 poisoning, and negative moderator temperature feedback.
* Automatic device detection and adaptive layouts for **Mobile**, **Tablet**, **PC**, and **TV**, plus a manual layout override in Utilities.
* Interactive fault repair minigames with step-by-step walkthrough help and an Arcade Auto-Fix option.
* Guided **Tutorial** mode starting from a dead reactor with 1-second auto-advancing steps.
* Guarded safety interlocks, bypass switches, ambient machinery hum mute toggle, and a polyphonic Web Audio engine.

## Running Locally

1. Clone the repository:

```bash
git clone https://github.com/frenchtoast5510/Toasts-reactor-simulation.git
cd Toasts-reactor-simulation
```

2. Install dependencies:

```bash
npm install --legacy-peer-deps
```

3. Start the development server:

```bash
npm run dev
```

## License and Ownership

**Copyright (c) 2026 Frenchtoast / frenchtoast5510. All Rights Reserved.**

You may view this source code on GitHub and play the official hosted simulation for personal, non-commercial use. You may **not** copy, reuse, modify, redistribute, sell, or bundle malware or unauthorized changes with this code or simulation without explicit written permission. See LICENSE for full terms, warranty disclaimers, and liability limitations.
