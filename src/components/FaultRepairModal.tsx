import React, { useEffect, useState } from 'react';
import {
  Wrench,
  X,
  HelpCircle,
  Zap,
  CheckCircle2,
  Sliders,
  Gauge,
  AlertTriangle,
  Sparkles,
} from 'lucide-react';
import { FaultState } from '../simulation/pwrPhysics';

interface FaultRepairModalProps {
  faultKey: keyof FaultState | null;
  campaignActive?: boolean;
  onClose: () => void;
  onCompleteRepair: (faultKey: keyof FaultState, usedAutoFix: boolean) => void;
  onPlayClick: () => void;
  onPlayClunk: () => void;
}

type RepairArchetype = 'mechanical' | 'electrical' | 'pressure';

interface MechanicalChannel {
  id: string;
  label: string;
  unit: string;
  targetMin: number;
  targetMax: number;
  initial: number;
}

interface FaultMetadata {
  title: string;
  code: string;
  archetype: RepairArchetype;
  summary: string;
  walkthrough: string[];
  channels?: MechanicalChannel[];
  breakerSequence?: { id: string; label: string; voltageBoost: number }[];
  valveSequence?: { id: string; label: string }[];
  dpTarget?: { min: number; max: number; initial: number };
}

const FAULT_METADATA: Record<keyof FaultState, FaultMetadata> = {
  controlRodStuck: {
    title: 'Control Rod Drive (CRD) Jam',
    code: 'MECH-CRD-04',
    archetype: 'mechanical',
    summary: 'Drive clutch coils and hydraulic latch rods are bound above the reactor head.',
    walkthrough: [
      'Adjust each of the 4 drive calibration sliders until its value lands inside the green highlighted window.',
      'Confirm all 4 channels show LOCKED in green.',
      'Click ENGAGE / LOCK to free the rod drive mechanism.',
    ],
    channels: [
      { id: 'clutch', label: 'Latch Coil Current', unit: 'A', targetMin: 42, targetMax: 58, initial: 18 },
      { id: 'hydraulic', label: 'Drive Hydraulic Trim', unit: '%', targetMin: 64, targetMax: 78, initial: 24 },
      { id: 'torque', label: 'Stepping Torque Bias', unit: 'Nm', targetMin: 28, targetMax: 42, initial: 82 },
      { id: 'damper', label: 'Guide Tube Damper', unit: '%', targetMin: 50, targetMax: 66, initial: 91 },
    ],
  },
  pumpCavitation: {
    title: 'Primary Coolant Pump Cavitation',
    code: 'MECH-RCP-02',
    archetype: 'mechanical',
    summary: 'Vapor pockets are eroding the primary impeller seal and destabilizing loop flow.',
    walkthrough: [
      'Slide each seal and suction trim control into its green optimal band.',
      'Watch all 4 indicators turn green (LOCKED).',
      'Click ENGAGE / LOCK to purge vapor pockets and stabilize pump head.',
    ],
    channels: [
      { id: 'seal', label: 'Shaft Seal Injection', unit: '%', targetMin: 58, targetMax: 74, initial: 15 },
      { id: 'suction', label: 'Suction Head Trim', unit: 'bar', targetMin: 34, targetMax: 48, initial: 86 },
      { id: 'impeller', label: 'Impeller Balance Bias', unit: '%', targetMin: 44, targetMax: 60, initial: 12 },
      { id: 'purge', label: 'Vent Purge Rate', unit: 'L/s', targetMin: 70, targetMax: 86, initial: 29 },
    ],
  },
  condenserVacuumDegradation: {
    title: 'Condenser Vacuum & Feedwater Fault',
    code: 'MECH-CND-05',
    archetype: 'mechanical',
    summary: 'Air ejector vacuum seal loss is choking steam condensation and starving feedwater.',
    walkthrough: [
      'Align all 4 condenser ejector and feedwater valve trims into their green target zones.',
      'Wait for every channel status to read LOCKED.',
      'Click ENGAGE / LOCK to restore condenser vacuum and feedwater flow.',
    ],
    channels: [
      { id: 'ejector', label: 'Steam Jet Ejector', unit: '%', targetMin: 62, targetMax: 78, initial: 20 },
      { id: 'sealing', label: 'Gland Seal Steam', unit: 'kPa', targetMin: 30, targetMax: 46, initial: 79 },
      { id: 'hotwell', label: 'Hotwell Level Valve', unit: '%', targetMin: 48, targetMax: 64, initial: 92 },
      { id: 'makeup', label: 'Feedwater Booster', unit: '%', targetMin: 68, targetMax: 84, initial: 22 },
    ],
  },
  pumpTrip: {
    title: 'Primary Coolant Pump Breaker Trip',
    code: 'MECH-RCP-01',
    archetype: 'mechanical',
    summary: 'Overcurrent protection tripped the main RCP motor feeder offline.',
    walkthrough: [
      'Set all 4 pre-start lubrication and motor ramp channels into the green target windows.',
      'Verify each channel displays LOCKED.',
      'Click ENGAGE / LOCK to re-latch the primary pump drive.',
    ],
    channels: [
      { id: 'oil', label: 'Bearing Oil Pressure', unit: 'kPa', targetMin: 52, targetMax: 68, initial: 14 },
      { id: 'cool', label: 'Stator Cooling Flow', unit: '%', targetMin: 60, targetMax: 76, initial: 19 },
      { id: 'ramp', label: 'Soft-Start Frequency', unit: 'Hz', targetMin: 38, targetMax: 52, initial: 88 },
      { id: 'field', label: 'Motor Field Trim', unit: '%', targetMin: 46, targetMax: 62, initial: 84 },
    ],
  },
  sensorDrift: {
    title: 'Primary Instrumentation Sensor Drift',
    code: 'CAL-INS-08',
    archetype: 'mechanical',
    summary: 'Thermal and pressure transmitter loops have drifted out of zero/span calibration.',
    walkthrough: [
      'Dial all 4 transmitter zero and span calibration sliders into the green reference bands.',
      'Confirm all 4 channels show LOCKED.',
      'Click ENGAGE / LOCK to zero out instrumentation drift.',
    ],
    channels: [
      { id: 'rtdZero', label: 'RTD Temp Zero Trim', unit: 'mV', targetMin: 44, targetMax: 58, initial: 88 },
      { id: 'rtdSpan', label: 'RTD Temp Span Gain', unit: '%', targetMin: 62, targetMax: 78, initial: 21 },
      { id: 'ptZero', label: 'Pressure Loop Zero', unit: 'mA', targetMin: 32, targetMax: 48, initial: 79 },
      { id: 'ptSpan', label: 'Pressure Loop Span', unit: '%', targetMin: 54, targetMax: 70, initial: 16 },
    ],
  },
  pressurizerFault: {
    title: 'Pressurizer Heater & Relief Bus Fault',
    code: 'ELEC-PZR-06',
    archetype: 'electrical',
    summary: 'Heater SCR bank tripped offline while the pressure relief solenoid latched open.',
    walkthrough: [
      'Flip the 4 electrical circuit breakers in the exact numbered order shown (Step 1 to Step 4).',
      'Watch the Phase Voltage Balance meter climb to 100% NOMINAL.',
      'Once all 4 breakers are CLOSED in sequence, click CLEAR BUS TRIP.',
    ],
    breakerSequence: [
      { id: 'rel-iso', label: '1. RELIEF SOLENOID ISOLATE', voltageBoost: 25 },
      { id: 'scr-dc', label: '2. SCR GATE CONTROL DC', voltageBoost: 25 },
      { id: 'htr-a', label: '3. HEATER BANK PHASE A/B', voltageBoost: 25 },
      { id: 'htr-main', label: '4. MAIN PZR FEEDER TIE', voltageBoost: 25 },
    ],
  },
  gridLoadRejection: {
    title: 'Grid Tie / Load Rejection Trip',
    code: 'ELEC-GRD-07',
    archetype: 'electrical',
    summary: 'Main generator output breaker opened under phase mismatch, shedding grid load.',
    walkthrough: [
      'Close the 4 generator synchronization relays in exact sequence from Step 1 to Step 4.',
      'If a relay is flipped out of order, the bus resets safely so you can restart the sequence.',
      'When Phase Voltage Balance reaches 100%, click CLEAR BUS TRIP to resync the grid.',
    ],
    breakerSequence: [
      { id: 'avr', label: '1. EXCITER FIELD AVR', voltageBoost: 25 },
      { id: 'sync-chk', label: '2. SYNCHROSCOPE PHASE LOCK', voltageBoost: 25 },
      { id: 'gen-iso', label: '3. TURBINE BUS DISCONNECT', voltageBoost: 25 },
      { id: 'main-tie', label: '4. 500KV GRID TIE BREAKER', voltageBoost: 25 },
    ],
  },
  steamLineLeak: {
    title: 'Steam Generator Tube / Line Leak',
    code: 'PRES-SGL-03',
    archetype: 'pressure',
    summary: 'High-pressure primary coolant is leaking across damaged SG U-tubes into the secondary header.',
    walkthrough: [
      'Toggle the 3 isolation valves in exact order: 1 → 2 → 3 to seal the ruptured tube bundle.',
      'Adjust the Differential Pressure Equalization slider into the green 56–72 bar band.',
      'Click SEAL & ISOLATE LOOP to restore intact steam generator operation.',
    ],
    valveSequence: [
      { id: 'iso-1', label: '1. SG HOT-LEG ISOLATION (ISO-V1)' },
      { id: 'iso-2', label: '2. STEAM HEADER BLOCK (ISO-V2)' },
      { id: 'bypass-3', label: '3. TUBE BUNDLE BYPASS (BYPASS-3)' },
    ],
    dpTarget: { min: 56, max: 72, initial: 24 },
  },
};

export const FaultRepairModal: React.FC<FaultRepairModalProps> = ({
  faultKey,
  campaignActive = false,
  onClose,
  onCompleteRepair,
  onPlayClick,
  onPlayClunk,
}) => {
  const [showHelp, setShowHelp] = useState(false);
  const [sliderValues, setSliderValues] = useState<Record<string, number>>({});
  const [closedBreakers, setClosedBreakers] = useState<string[]>([]);
  const [breakerError, setBreakerError] = useState<string | null>(null);
  const [closedValves, setClosedValves] = useState<string[]>([]);
  const [valveError, setValveError] = useState<string | null>(null);
  const [dpValue, setDpValue] = useState<number>(24);

  useEffect(() => {
    if (!faultKey) return;
    const meta = FAULT_METADATA[faultKey];
    setShowHelp(false);
    setBreakerError(null);
    setValveError(null);
    setClosedBreakers([]);
    setClosedValves([]);
    if (meta.channels) {
      const init: Record<string, number> = {};
      meta.channels.forEach((ch) => {
        init[ch.id] = ch.initial;
      });
      setSliderValues(init);
    }
    if (meta.dpTarget) {
      setDpValue(meta.dpTarget.initial);
    }
  }, [faultKey]);

  if (!faultKey) return null;

  const meta = FAULT_METADATA[faultKey];

  const allMechanicalLocked =
    meta.archetype === 'mechanical' &&
    !!meta.channels &&
    meta.channels.every((ch) => {
      const val = sliderValues[ch.id] ?? ch.initial;
      return val >= ch.targetMin && val <= ch.targetMax;
    });

  const allBreakersClosed =
    meta.archetype === 'electrical' &&
    !!meta.breakerSequence &&
    closedBreakers.length === meta.breakerSequence.length;

  const allValvesClosed =
    meta.archetype === 'pressure' &&
    !!meta.valveSequence &&
    closedValves.length === meta.valveSequence.length;

  const dpInGreen =
    meta.archetype === 'pressure' &&
    !!meta.dpTarget &&
    dpValue >= meta.dpTarget.min &&
    dpValue <= meta.dpTarget.max;

  const pressureRepairReady = allValvesClosed && dpInGreen;

  const handleFlipBreaker = (id: string, idx: number) => {
    if (!meta.breakerSequence) return;
    if (closedBreakers.includes(id)) return;
    if (idx === closedBreakers.length) {
      onPlayClick();
      setBreakerError(null);
      setClosedBreakers((prev) => [...prev, id]);
    } else {
      onPlayClunk();
      setBreakerError(
        `Sequence trip! Flip Step ${closedBreakers.length + 1} next before ${meta.breakerSequence[idx].label}.`
      );
      setClosedBreakers([]);
    }
  };

  const handleToggleValve = (id: string, idx: number) => {
    if (!meta.valveSequence) return;
    if (closedValves.includes(id)) return;
    if (idx === closedValves.length) {
      onPlayClick();
      setValveError(null);
      setClosedValves((prev) => [...prev, id]);
    } else {
      onPlayClunk();
      setValveError(
        `Valve interlock! Close Step ${closedValves.length + 1} before ${meta.valveSequence[idx].label}.`
      );
      setClosedValves([]);
    }
  };

  const voltagePct =
    meta.breakerSequence && meta.breakerSequence.length > 0
      ? Math.round((closedBreakers.length / meta.breakerSequence.length) * 100)
      : 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Repair ${meta.title}`}
      className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-black/75 backdrop-blur-[2px] p-2.5 sm:p-4 overflow-y-auto"
    >
      <div className="w-full max-w-xl max-h-[92dvh] overflow-y-auto overscroll-contain bg-[#0A0F16] border-2 border-cyan-500/80 rounded-[2px] shadow-[0_0_55px_rgba(6,182,212,0.28)]">
        <div className="px-4 sm:px-5 py-3.5 bg-[#0D1520] border-b border-slate-700 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 bg-rose-950/60 border border-rose-500/70 rounded-[2px] shrink-0">
              <Wrench className="w-4 h-4 text-rose-300" />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-mono uppercase tracking-widest text-cyan-300">
                FIELD MAINTENANCE · {meta.code}
              </div>
              <h2 className="text-base font-bold text-white truncate">{meta.title}</h2>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                onPlayClick();
                setShowHelp((v) => !v);
              }}
              className={`min-h-[44px] flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-mono font-semibold border rounded-[2px] cursor-pointer transition-colors ${
                showHelp
                  ? 'bg-cyan-600/35 border-cyan-400 text-cyan-100'
                  : 'bg-[#121C29] hover:bg-[#19283A] border-slate-600 text-slate-200'
              }`}
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>HELP / WALKTHROUGH</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onPlayClick();
                onClose();
              }}
              aria-label="Close repair modal"
              className="min-h-[44px] min-w-[44px] p-2 bg-[#121A24] hover:bg-[#1B2636] border border-slate-600 rounded-[2px] text-slate-200 hover:text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          <p className="text-xs text-slate-300 leading-relaxed">{meta.summary}</p>

          {showHelp && (
            <div className="bg-[#071019] border border-cyan-500/60 rounded-[2px] p-3 space-y-1.5">
              <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-cyan-300">
                Repair Walkthrough
              </div>
              <ol className="space-y-1 text-xs text-slate-200 list-decimal list-inside">
                {meta.walkthrough.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ol>
            </div>
          )}

          {meta.archetype === 'mechanical' && meta.channels && (
            <div className="bg-[#070A0F] border border-slate-800 rounded-[2px] p-3.5 space-y-3">
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span className="flex items-center gap-1.5 font-semibold text-slate-200 uppercase">
                  <Sliders className="w-3.5 h-3.5 text-cyan-400" />
                  Calibration Alignment Windows
                </span>
                <span className={allMechanicalLocked ? 'text-emerald-300 font-bold' : 'text-amber-300'}>
                  {meta.channels.filter((c) => {
                    const v = sliderValues[c.id] ?? c.initial;
                    return v >= c.targetMin && v <= c.targetMax;
                  }).length}{' '}
                  / {meta.channels.length} LOCKED
                </span>
              </div>

              <div className="space-y-3">
                {meta.channels.map((ch) => {
                  const val = sliderValues[ch.id] ?? ch.initial;
                  const locked = val >= ch.targetMin && val <= ch.targetMax;
                  return (
                    <div key={ch.id} className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                        <span className="text-slate-200 font-medium">{ch.label}</span>
                        <div className="flex items-center gap-2">
                          <span className="text-slate-400">
                            Target [{ch.targetMin}–{ch.targetMax} {ch.unit}]
                          </span>
                          <span
                            className={`px-1.5 py-0.5 text-[10px] font-bold border rounded-[2px] ${
                              locked
                                ? 'bg-emerald-950/60 border-emerald-400 text-emerald-200'
                                : 'bg-slate-900 border-slate-700 text-amber-200'
                            }`}
                          >
                            {val} {ch.unit} · {locked ? 'LOCKED' : 'ALIGN'}
                          </span>
                        </div>
                      </div>
                      <div className="relative h-11 flex items-center">
                        <div
                          className="absolute h-2.5 rounded-[1px] bg-emerald-500/30 border border-emerald-400/80 pointer-events-none"
                          style={{
                            left: `${ch.targetMin}%`,
                            width: `${ch.targetMax - ch.targetMin}%`,
                          }}
                        />
                        <input
                          type="range"
                          min={0}
                          max={100}
                          step={1}
                          value={val}
                          onChange={(e) => {
                            const nextVal = Number(e.target.value);
                            setSliderValues((prev) => ({ ...prev, [ch.id]: nextVal }));
                          }}
                          className="pwr-slider w-full relative z-10"
                          aria-label={ch.label}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={!allMechanicalLocked}
                onClick={() => onCompleteRepair(faultKey, false)}
                className={`w-full min-h-[44px] py-2.5 text-xs font-mono font-bold uppercase tracking-wider border rounded-[2px] flex items-center justify-center gap-2 transition-all ${
                  allMechanicalLocked
                    ? 'bg-emerald-600 hover:bg-emerald-500 border-emerald-300 text-white shadow-[0_0_18px_rgba(16,185,129,0.4)] cursor-pointer'
                    : 'bg-slate-900 border-slate-700 text-slate-500 cursor-not-allowed'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>ENGAGE / LOCK CALIBRATION</span>
              </button>
            </div>
          )}

          {meta.archetype === 'electrical' && meta.breakerSequence && (
            <div className="bg-[#070A0F] border border-slate-800 rounded-[2px] p-3.5 space-y-3">
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span className="flex items-center gap-1.5 font-semibold text-slate-200 uppercase">
                  <Zap className="w-3.5 h-3.5 text-amber-400" />
                  Sequential Breaker Restoration
                </span>
                <span className={allBreakersClosed ? 'text-emerald-300 font-bold' : 'text-cyan-300'}>
                  PHASE VOLTAGE: {voltagePct}% {allBreakersClosed ? 'BALANCED' : 'RESTORING'}
                </span>
              </div>

              <div className="h-2.5 w-full bg-slate-900 border border-slate-700 rounded-[1px] overflow-hidden">
                <div
                  className={`h-full transition-all duration-200 ${
                    allBreakersClosed ? 'bg-emerald-400' : 'bg-amber-400'
                  }`}
                  style={{ width: `${voltagePct}%` }}
                />
              </div>

              {breakerError && (
                <div className="px-2.5 py-1.5 bg-rose-950/60 border border-rose-500 text-[11px] font-mono text-rose-200 flex items-center gap-1.5 rounded-[2px]">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-rose-400" />
                  <span>{breakerError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {meta.breakerSequence.map((brk, idx) => {
                  const isClosed = closedBreakers.includes(brk.id);
                  const isNext = idx === closedBreakers.length;
                  return (
                    <button
                      key={brk.id}
                      type="button"
                      disabled={isClosed}
                      onClick={() => handleFlipBreaker(brk.id, idx)}
                      className={`min-h-[44px] p-3 border rounded-[2px] text-left font-mono transition-all flex items-center justify-between gap-2 ${
                        isClosed
                          ? 'bg-emerald-950/45 border-emerald-500 text-emerald-100 cursor-default'
                          : isNext
                          ? 'bg-[#121D2B] hover:bg-[#19293D] border-cyan-400 text-white cursor-pointer'
                          : 'bg-[#0C121B] hover:bg-[#131C2A] border-slate-700 text-slate-300 cursor-pointer'
                      }`}
                    >
                      <span className="text-[11px] font-semibold">{brk.label}</span>
                      <span
                        className={`px-1.5 py-0.5 text-[10px] font-bold border rounded-[2px] shrink-0 ${
                          isClosed
                            ? 'bg-emerald-600/35 border-emerald-400 text-emerald-200'
                            : 'bg-rose-950/50 border-rose-500/70 text-rose-200'
                        }`}
                      >
                        {isClosed ? 'CLOSED' : 'OPEN'}
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={!allBreakersClosed}
                onClick={() => onCompleteRepair(faultKey, false)}
                className={`w-full min-h-[44px] py-2.5 text-xs font-mono font-bold uppercase tracking-wider border rounded-[2px] flex items-center justify-center gap-2 transition-all ${
                  allBreakersClosed
                    ? 'bg-emerald-600 hover:bg-emerald-500 border-emerald-300 text-white shadow-[0_0_18px_rgba(16,185,129,0.4)] cursor-pointer'
                    : 'bg-slate-900 border-slate-700 text-slate-500 cursor-not-allowed'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>CLEAR BUS TRIP &amp; RESTORE POWER</span>
              </button>
            </div>
          )}

          {meta.archetype === 'pressure' && meta.valveSequence && meta.dpTarget && (
            <div className="bg-[#070A0F] border border-slate-800 rounded-[2px] p-3.5 space-y-3">
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span className="flex items-center gap-1.5 font-semibold text-slate-200 uppercase">
                  <Gauge className="w-3.5 h-3.5 text-amber-400" />
                  Loop Isolation &amp; ΔP Equalization
                </span>
                <span className={pressureRepairReady ? 'text-emerald-300 font-bold' : 'text-amber-300'}>
                  {closedValves.length}/{meta.valveSequence.length} VALVES · ΔP {dpInGreen ? 'MATCHED' : 'ALIGN'}
                </span>
              </div>

              {valveError && (
                <div className="px-2.5 py-1.5 bg-rose-950/60 border border-rose-500 text-[11px] font-mono text-rose-200 flex items-center gap-1.5 rounded-[2px]">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-rose-400" />
                  <span>{valveError}</span>
                </div>
              )}

              <div className="space-y-1.5">
                {meta.valveSequence.map((v, idx) => {
                  const isClosed = closedValves.includes(v.id);
                  const isNext = idx === closedValves.length;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      disabled={isClosed}
                      onClick={() => handleToggleValve(v.id, idx)}
                      className={`w-full min-h-[44px] px-3 py-2 border rounded-[2px] text-left font-mono flex items-center justify-between gap-2 transition-all ${
                        isClosed
                          ? 'bg-emerald-950/45 border-emerald-500 text-emerald-100 cursor-default'
                          : isNext
                          ? 'bg-[#121D2B] hover:bg-[#19293D] border-cyan-400 text-white cursor-pointer'
                          : 'bg-[#0C121B] hover:bg-[#131C2A] border-slate-700 text-slate-300 cursor-pointer'
                      }`}
                    >
                      <span className="text-[11px] font-semibold">{v.label}</span>
                      <span
                        className={`px-2 py-0.5 text-[10px] font-bold border rounded-[2px] ${
                          isClosed
                            ? 'bg-emerald-600/35 border-emerald-400 text-emerald-200'
                            : 'bg-amber-950/50 border-amber-500/70 text-amber-200'
                        }`}
                      >
                        {isClosed ? 'ISOLATED' : 'OPEN (LEAKING)'}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="pt-2 border-t border-slate-800 space-y-1">
                <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                  <span className="text-slate-200 font-medium">
                    Differential Pressure Equalization
                  </span>
                  <span className={dpInGreen ? 'text-emerald-300 font-bold' : 'text-amber-200'}>
                    {dpValue} bar (Target {meta.dpTarget.min}–{meta.dpTarget.max} bar)
                  </span>
                </div>
                <div className="relative h-11 flex items-center">
                  <div
                    className="absolute h-2.5 rounded-[1px] bg-emerald-500/30 border border-emerald-400/80 pointer-events-none"
                    style={{
                      left: `${meta.dpTarget.min}%`,
                      width: `${meta.dpTarget.max - meta.dpTarget.min}%`,
                    }}
                  />
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={dpValue}
                    onChange={(e) => setDpValue(Number(e.target.value))}
                    className="pwr-slider w-full relative z-10"
                    aria-label="Differential pressure equalization"
                  />
                </div>
              </div>

              <button
                type="button"
                disabled={!pressureRepairReady}
                onClick={() => onCompleteRepair(faultKey, false)}
                className={`w-full min-h-[44px] py-2.5 text-xs font-mono font-bold uppercase tracking-wider border rounded-[2px] flex items-center justify-center gap-2 transition-all ${
                  pressureRepairReady
                    ? 'bg-emerald-600 hover:bg-emerald-500 border-emerald-300 text-white shadow-[0_0_18px_rgba(16,185,129,0.4)] cursor-pointer'
                    : 'bg-slate-900 border-slate-700 text-slate-500 cursor-not-allowed'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>SEAL &amp; ISOLATE LEAKING LOOP</span>
              </button>
            </div>
          )}

          <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
            {campaignActive ? (
              <span className="text-[11px] font-mono text-amber-300 uppercase">
                Campaign Mode · Manual Repair Required
              </span>
            ) : (
              <button
                type="button"
                onClick={() => onCompleteRepair(faultKey, true)}
                className="min-h-[44px] flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-mono font-bold uppercase tracking-wide bg-cyan-950/60 hover:bg-cyan-900/70 border border-cyan-500/80 text-cyan-200 rounded-[2px] cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
                <span>AUTO-FIX (ARCADE)</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                onPlayClick();
                onClose();
              }}
              className="min-h-[44px] px-3 py-1.5 text-xs font-mono text-slate-300 hover:text-white bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-[2px] cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
