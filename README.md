# Toasts Web Reactor (TWR-1)

A browser-based Pressurized Water Reactor (PWR) control room simulation built with React, TypeScript, and Vite.

**Live Demo:** `https://frenchtoast5510.github.io/Toasts-reactor-simulation/`

## Overview

Toasts Web Reactor puts you at the main operator console of **Unit TWR-1**, a simulated 1000 MWe Pressurized Water Reactor. The simulation runs a real-time deterministic thermal-hydraulic and neutron kinetics loop entirely in the browser—no external servers or API keys required.

## Features

* **Coupled Primary & Secondary Loops:** Live modeling of control rod reactivity, Xenon-135 poisoning, negative moderator temperature feedback, primary coolant flow, pressurizer heaters/sprays, and turbine governor steam demand.
* **Precision Operator Controls:** Fine-trim control rod adjustments (down to `0.1%` increments), primary coolant pump speed controls, pressurizer pressure regulation, and grid synchronization controls.
* **Interactive Tutorial & Visual Guides:** Built-in step-by-step walkthrough for new operators, hover tooltips on every dial and switch, and target operating zones marked directly on the gauges.
* **Safety Interlocks & Bypass Panel:** Automated SCRAM protection for High Flux, High Core Outlet Temp, Overpressure, and Low Coolant Flow—plus guarded bypass switches for testing edge cases.
* **Web Audio Sound Engine & Failure Physics:** Synthesized switchgear clicks, pump and turbine coast-down inertia, multi-tone industrial alarms, red alert lighting, and a full core meltdown / containment breach sequence if thermal or pressure limits are exceeded.

## Running Locally

1. Clone the repository:
   ```bash
   git clone [https://github.com/frenchtoast5510/Toasts-reactor-simulation.git](https://github.com/frenchtoast5510/Toasts-reactor-simulation.git)
   cd Toasts-reactor-simulation
