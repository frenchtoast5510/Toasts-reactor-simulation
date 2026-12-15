import React from 'react';
import {
  Briefcase,
  CheckCircle2,
  Coins,
  RotateCcw,
  ArrowRight,
  SlidersHorizontal,
  AlertTriangle,
  Award,
  Plus,
} from 'lucide-react';
import {
  ActiveCampaignShiftState,
  CampaignSaveData,
  CampaignShiftDefinition,
  CampaignShiftId,
  getNextShiftId,
} from '../simulation/campaign';
import {
  DerivedReactorLimits,
  formatSimClock,
  getMoeToleranceMWe,
  MoeTolerancePreset,
} from '../simulation/pwrPhysics';
import { DeviceLayout } from '../utils/deviceLayout';

interface CampaignHudCardProps {
  shift: CampaignShiftDefinition;
  shiftState: ActiveCampaignShiftState;
  campaignSave: CampaignSaveData;
  electricalOutput: number;
  coreOutletTemp: number;
  primaryPressure: number;
  derivedLimits: DerivedReactorLimits;
  gridDemand: number;
  moeTolerance: MoeTolerancePreset;
  coreFuel: number;
  activeFaultCount: number;
  onRetryShift: () => void;
  onStartNextShift: (nextId: CampaignShiftId) => void;
  onOpenUpgrades: () => void;
  onEmergencyGrant: () => void;
  deviceLayout: DeviceLayout;
}

export const CampaignHudCard: React.FC<CampaignHudCardProps> = ({
  shift,
  shiftState,
  campaignSave,
  electricalOutput,
  coreOutletTemp,
  primaryPressure,
  derivedLimits,
  gridDemand,
  moeTolerance,
  coreFuel,
  activeFaultCount,
  onRetryShift,
  onStartNextShift,
  onOpenUpgrades,
  onEmergencyGrant,
  deviceLayout,
}) => {
  const isTouch = deviceLayout === 'mobile' || deviceLayout === 'tablet';
  const isTv = deviceLayout === 'tv';
  const nextShiftId = getNextShiftId(shift.id);

  const effectiveTarget = shift.timedTargetMWe ?? gridDemand;
  const effectiveMoeMWe = getMoeToleranceMWe(
    effectiveTarget,
    moeTolerance,
    campaignSave.upgrades.moeGovernor
  );
  const thermalBalanced =
    coreOutletTemp >= derivedLimits.tempSafeMin &&
    coreOutletTemp <= derivedLimits.tempSafeMax &&
    primaryPressure >= derivedLimits.pressureSafeMin &&
    primaryPressure <= derivedLimits.pressureSafeMax;

  const inBandNow =
    shiftState.status === 'running' &&
    Math.abs(electricalOutput - effectiveTarget) <= effectiveMoeMWe &&
    (!shift.requireThermalBalance || thermalBalanced);

  const moePct = Math.min(
    100,
    Math.round((shiftState.inBandSec / Math.max(1, shift.requiredInBandSec)) * 100)
  );
  const remainingSec = Math.max(0, shift.shiftDurationSec - shiftState.elapsedSec);
  const fuelReady = coreFuel >= shift.minFuelPct;
  const faultsMet = shiftState.faultsRepairedCount >= shift.requiredFaultsCleared;
  const showRuntimeGoal = shift.requiredElapsedSec > shift.requiredInBandSec;

  const borderTone =
    shiftState.status === 'completed'
      ? 'bg-emerald-950/40 border-emerald-400/90'
      : shiftState.status === 'failed'
      ? 'bg-rose-950/45 border-rose-500/90'
      : 'bg-[#09121B] border-slate-700';

  return (
    <section
      aria-label="Campaign Career Shift Progress HUD"
      className={`border-b px-3 py-1.5 shrink-0 relative z-20 transition-colors ${borderTone} ${
        isTv ? 'px-4 py-2' : ''
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 min-w-0 font-mono tabular-nums">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <Briefcase className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span className={`${isTv ? 'text-xs' : 'text-[11px]'} font-bold text-white whitespace-nowrap`}>
              {shift.code}: {shift.title}
            </span>
          </div>
          {campaignSave.passkeyUnlocked && (
            <span className="flex items-center gap-1 px-1.5 py-0.5 bg-amber-950/60 border border-amber-500/70 text-amber-200 text-[9px] font-bold uppercase rounded-[2px] whitespace-nowrap">
              <Award className="w-3 h-3 text-amber-400 shrink-0" />
              <span>MASTER +15%</span>
            </span>
          )}
          <span aria-hidden="true" className="text-slate-600 hidden sm:inline">
            ·
          </span>
          <span
            className={`${isTv ? 'text-xs' : 'text-[11px]'} font-bold whitespace-nowrap ${
              shiftState.status === 'completed'
                ? 'text-emerald-300'
                : shiftState.status === 'failed'
                ? 'text-rose-300'
                : inBandNow
                ? 'text-emerald-300'
                : 'text-amber-300'
            }`}
          >
            {shiftState.status === 'completed'
              ? 'SHIFT COMPLETED'
              : shiftState.status === 'failed'
              ? `SHIFT FAILED (${shiftState.failureReason || 'CONTRACT ABORTED'})`
              : inBandNow
              ? 'OBJECTIVE TRACKING'
              : shift.requireThermalBalance && !thermalBalanced
              ? 'BALANCE TEMP & PRESS'
              : 'ADJUST TO TARGET MOE'}
          </span>
        </div>

        <div className={`flex flex-wrap items-center gap-x-2.5 gap-y-1 ${isTv ? 'text-xs' : 'text-[11px]'}`}>
          <span className="text-slate-200 whitespace-nowrap">
            {shift.timedTargetMWe ? 'Peak' : 'Target'}{' '}
            <strong className="text-cyan-300">
              {effectiveTarget} +/- {effectiveMoeMWe} MWe
            </strong>
          </span>

          <div className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="text-slate-300">
              MOE {Math.min(shift.requiredInBandSec, Math.floor(shiftState.inBandSec))}s/{shift.requiredInBandSec}s
            </span>
            <div className="w-14 sm:w-18 h-2 bg-slate-900 border border-slate-700 rounded-[1px] overflow-hidden">
              <div
                className={`h-full transition-all duration-150 ${
                  shiftState.status === 'completed'
                    ? 'bg-emerald-400'
                    : inBandNow
                    ? 'bg-cyan-400'
                    : 'bg-amber-400'
                }`}
                style={{ width: `${moePct}%` }}
              />
            </div>
          </div>

          {showRuntimeGoal && (
            <span
              className={`whitespace-nowrap font-semibold ${
                shiftState.elapsedSec >= shift.requiredElapsedSec
                  ? 'text-emerald-300'
                  : 'text-slate-300'
              }`}
            >
              Run {Math.min(shift.requiredElapsedSec, Math.floor(shiftState.elapsedSec))}s/{shift.requiredElapsedSec}s
            </span>
          )}

          {shift.requireThermalBalance && (
            <span
              className={`whitespace-nowrap font-semibold ${
                thermalBalanced ? 'text-emerald-300' : 'text-amber-300'
              }`}
            >
              Thermal {thermalBalanced ? 'GREEN' : 'CHECK'}
            </span>
          )}

          {shift.requiredFaultsCleared > 0 && (
            <span
              className={`whitespace-nowrap font-semibold ${
                faultsMet ? 'text-emerald-300' : 'text-amber-300'
              }`}
            >
              Faults {shiftState.faultsRepairedCount}/{shift.requiredFaultsCleared}
            </span>
          )}

          <span
            className={`whitespace-nowrap font-semibold ${
              fuelReady ? 'text-emerald-300' : 'text-rose-300'
            }`}
          >
            Fuel {coreFuel.toFixed(1)}% (&gt;={shift.minFuelPct}%)
          </span>

          {activeFaultCount > 0 && shiftState.status === 'running' && (
            <span className="flex items-center gap-1 text-rose-300 font-semibold whitespace-nowrap">
              <AlertTriangle className="w-3 h-3 shrink-0" />
              <span>{activeFaultCount} Active</span>
            </span>
          )}

          <span
            className={`whitespace-nowrap font-semibold ${
              remainingSec <= 25 && shiftState.status === 'running'
                ? 'text-rose-300'
                : 'text-slate-200'
            }`}
          >
            Time {formatSimClock(remainingSec)}
          </span>

          <span className="flex items-center gap-1 text-amber-300 font-bold whitespace-nowrap">
            <Coins className="w-3.5 h-3.5 shrink-0" />
            <span>{campaignSave.credits.toLocaleString()} Cr</span>
            {shiftState.shiftCreditsEarned > 0 && (
              <span className="text-emerald-300 font-semibold">
                (+{shiftState.shiftCreditsEarned})
              </span>
            )}
            {shiftState.shiftPenaltyApplied > 0 && (
              <span className="text-rose-400 font-semibold">
                (-{shiftState.shiftPenaltyApplied})
              </span>
            )}
          </span>

          <div className="flex items-center gap-1.5 shrink-0">
            {campaignSave.credits < 150 && (
              <button
                type="button"
                onClick={onEmergencyGrant}
                className={`${
                  isTouch ? 'min-h-[38px] px-2.5' : 'px-2 py-0.5'
                } bg-emerald-950/70 hover:bg-emerald-900/70 border border-emerald-400 text-emerald-100 text-[10px] font-bold uppercase rounded-[2px] flex items-center gap-1 cursor-pointer whitespace-nowrap`}
              >
                <Plus className="w-3 h-3" />
                <span>Grant +250 Cr</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenUpgrades}
              className={`${
                isTouch ? 'min-h-[38px] px-2.5' : 'px-2 py-0.5'
              } bg-[#121A24] hover:bg-[#1B2738] border border-slate-600 text-cyan-200 text-[10px] font-bold uppercase rounded-[2px] flex items-center gap-1 cursor-pointer whitespace-nowrap`}
            >
              <SlidersHorizontal className="w-3 h-3" />
              <span>Upgrades</span>
            </button>

            {shiftState.status === 'completed' && nextShiftId && (
              <button
                type="button"
                onClick={() => onStartNextShift(nextShiftId)}
                className={`${
                  isTouch ? 'min-h-[38px] px-3' : 'px-2.5 py-0.5'
                } bg-emerald-600 hover:bg-emerald-500 border border-emerald-300 text-white text-[10px] font-bold uppercase rounded-[2px] flex items-center gap-1 cursor-pointer whitespace-nowrap`}
              >
                <CheckCircle2 className="w-3 h-3" />
                <span>Next Shift</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            )}

            {shiftState.status !== 'running' && (
              <button
                type="button"
                onClick={onRetryShift}
                className={`${
                  isTouch ? 'min-h-[38px] px-2.5' : 'px-2 py-0.5'
                } bg-amber-600/35 hover:bg-amber-600/50 border border-amber-400 text-amber-100 text-[10px] font-bold uppercase rounded-[2px] flex items-center gap-1 cursor-pointer whitespace-nowrap`}
              >
                <RotateCcw className="w-3 h-3" />
                <span>Retry Shift</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

