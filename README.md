# Toasts Web Reactor (TWR-1)

A browser-based Pressurized Water Reactor (PWR) control room simulation built with React, TypeScript, Tailwind CSS, and Vite.

**Live Demo:** `https://frenchtoast5510.github.io/Toasts-reactor-simulation/`

## Overview

Toasts Web Reactor puts you at the operator console of **Unit TWR-1**, a simulated Pressurized Water Reactor. The physics, thermal hydraulics, control systems, fault behaviors, and sound engine run locally in the browser with no external APIs or backend servers required.

## What Is New in v1.3.0

* **Ambient Machinery Hum Mute Toggle:** Mute continuous background machinery sounds (reactor core hum, pump motor hum, turbine whine, and valve hiss) while keeping alarms, clicks, and chimes active.
* **Instant Nominal Reset:** Use the `RESET TO NOMINAL` button inside Utilities and Endings to reset faults, trips, and telemetry straight back to nominal operation without changing modes or opening the splash screen.
* **Configurable Reactor Parameters and 1 GW Rating:** Adjust Thermal Power (0% min up to 500% danger max), Core Outlet Temp (30°C min up to 800°C danger max), and Primary Pressure (0 bar min up to 300 bar danger max) in Utilities, supporting up to 1 GW turbine output while keeping default startup parameters unchanged.
* **Interactive Fault Repair Minigames:** Click active red fault items to open a repair modal with a close button, a step-by-step help walkthrough, an Arcade Auto-Fix option, and short repair minigames tailored to each fault.
* **Slider 25% Notches:** Added 25% increment markers along the left-hand operator control sliders.
* **Pressurizer Control Label:** Renamed `Spray` to `Pressure Relief` on the Pressurizer controls.
* **Dynamic Goldilocks Zones and Alarm/Safeguard Limits:** Linked gauge green zones, warning alarms, and safety interlocks directly to the active Min and Danger Max limits.
* **Tutorial Flow and Clarity:** Simplified step-by-step instructions and fixed auto-advance so meeting a step's target plays a chime and moves to the next step after 1 second.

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
