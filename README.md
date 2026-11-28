# Toasts Web Reactor (TWR-1)

A browser-based Pressurized Water Reactor (PWR) control room simulation built with React, TypeScript, Tailwind CSS, and Vite.

**Live Demo:** `https://frenchtoast5510.github.io/Toasts-reactor-simulation/`

## Overview

Toasts Web Reactor puts you at the operator console of **Unit TWR-1**, a simulated Pressurized Water Reactor. The physics, thermal hydraulics, control systems, fault behaviors, and sound engine run locally in the browser with no external APIs or backend servers required.

## What Is New in v1.2.0

* **Splash Screen and Mode Selector:** Choose between **Arcade Mode** (active) and **Campaign Mode** (`COMING SOON`), with **Nominal Operations**, **Reactor Startup**, and **Tutorial** scenarios under Arcade Mode.
* **Reactor Automation Mode:** Toggle **REACTOR AUTO MODE** on or off to let a supervisory controller manage rods, coolant pumps, pressurizer heaters and spray, and turbine load matching, with manual override anytime.
* **Higher Limits and Wider Grid Demand:** Expanded upper operating limits and broader grid demand swings, step changes, and ramps.
* **Per-Alarm Mute and Master ACK:** Mute individual alarms directly on their tiles or hit **MASTER ACK** to silence non-SCRAM alarms while keeping active SCRAM alerts audible until reset.
* **Dedicated Reset SCRAM Control:** Replaced Open Presets with a **RESET SCRAM** button next to the guarded SCRAM switch once trip conditions clear.
* **Schematic Fault Visuals:** Live fault indicators render directly on the core and loop schematic for Steam Generator Tube Leak, Control Rod Drive Jam, Primary Coolant Pump Cavitation or Seal Fault, Pressurizer Heater or Spray Fault, Main Feedwater or Condenser Vacuum Degradation, and Grid Tie or Load Rejection Transients.
* **Automated Meltdown and Pressure Blowout Endings:** Trigger automated **Meltdown** or **Pressure Blowout** sequences, complete with visible schematic crack and steam breaks, directional edge steam plumes, pressure shockwave transition, and post-accident ending screen integration.
* **Quality of Life Controls:** Keyboard shortcuts (`Space` to pause or resume, `[` and `]` for `-0.1%` or `+0.1%` rod trim, `M` for Master ACK), net reactivity and trend indicators, and an Auto-Match Grid turbine helper.

## Core Features

* Coupled primary and secondary coolant loops, control rod reactivity, Xenon-135 poisoning, and negative moderator temperature feedback.
* Fine-grain control rod trimming, primary coolant pump controls, pressurizer pressure regulation, and turbine governor load control.
* Guided **Tutorial** mode starting from a dead reactor to walk through startup and grid synchronization.
* Guarded safety interlocks and bypass switches, plus a polyphonic Web Audio engine with industrial klaxons, buzzers, switchgear clicks, steam and flow acoustics, and post-accident fire crackle and structural groans.
* Improved UI contrast, spacing, and layout fit across desktop viewports.

## Running Locally

1. Clone the repository:
   ```bash
   git clone [https://github.com/frenchtoast5510/Toasts-reactor-simulation.git](https://github.com/frenchtoast5510/Toasts-reactor-simulation.git)
   cd Toasts-reactor-simulation
