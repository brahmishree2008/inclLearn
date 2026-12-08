import { useState } from 'react';
import { ChevronDown, ChevronUp, SlidersHorizontal } from 'lucide-react';
import {
  computeSimulatedSensorValue,
  DEFAULT_SENSOR_RANGES,
  SENSOR_CHANNELS,
  type SensorRangeMap,
} from '../../three/sensorSimulation';
import type { FingerBendMap, FingerId } from '../../types/glove';

interface SensorReadingsPanelProps {
  liveBends: FingerBendMap;
  sensorRanges: SensorRangeMap;
  onRangeChange: (id: FingerId, bound: 'min' | 'max', value: number) => void;
  onResetRanges: () => void;
}

export function SensorReadingsPanel({
  liveBends,
  sensorRanges,
  onRangeChange,
  onResetRanges,
}: SensorReadingsPanelProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [showRangeConfig, setShowRangeConfig] = useState(false);

  return (
    <aside
      className="w-full rounded-xl border border-white/10 bg-[#0d121a]/95 shadow-2xl"
      aria-label="Simulated flex sensor readings"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-white/8 px-3.5 py-2.5">
        <div>
          <p className="font-mono text-[10px] font-medium tracking-wider text-sky-400">
            SIMULATED SENSOR DATA
          </p>
          <h2 className="font-display text-xs font-semibold text-slate-100">
            Flex Sensor Telemetry (12-bit ADC)
          </h2>
        </div>

        <div className="flex items-center gap-1">
          {!collapsed && (
            <button
              type="button"
              onClick={() => setShowRangeConfig((v) => !v)}
              title="Configure min/max sensor range"
              aria-label="Configure minimum and maximum sensor ranges"
              className={`rounded-md p-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-sky-400 ${
                showRangeConfig
                  ? 'bg-sky-500/20 text-sky-300'
                  : 'text-slate-400 hover:bg-white/5 hover:text-slate-100'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            aria-label={collapsed ? 'Expand sensor readings' : 'Collapse sensor readings'}
            className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-white/5 hover:text-slate-100 focus-visible:outline-2 focus-visible:outline-sky-400"
          >
            {collapsed ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {!collapsed && (
        <div className="space-y-2.5 p-3.5">
          {SENSOR_CHANNELS.map((channel) => {
            const range = sensorRanges[channel.id];
            const reading = computeSimulatedSensorValue(liveBends[channel.id], range);
            const isFlexed = reading.normalized > 0.14;
            const fillPct = Math.round(reading.normalized * 100);

            return (
              <div
                key={channel.id}
                className={`rounded-lg border px-2.5 py-2 transition-colors duration-150 ${
                  isFlexed
                    ? 'border-sky-400/35 bg-[#0f1926]'
                    : 'border-white/6 bg-[#090d13]'
                }`}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs font-medium text-slate-200">
                    {channel.sensorLabel}
                  </span>
                  <span className="font-mono tabular-nums text-xs font-semibold text-sky-300">
                    {reading.adc}
                    <span className="ml-1 text-[10px] font-normal text-slate-400">ADC</span>
                  </span>
                </div>

                {/* Visual Indicator Bar */}
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800/90">
                  <div
                    className={`h-full rounded-full transition-colors duration-150 ${
                      isFlexed ? 'bg-cyan-400' : 'bg-sky-500/75'
                    }`}
                    style={{ width: `${Math.max(3, fillPct)}%` }}
                  />
                </div>

                {/* Secondary Engineering Metrics */}
                <div className="mt-1.5 flex items-center justify-between font-mono text-[10px] tabular-nums text-slate-400">
                  <span>{channel.gpioPin}</span>
                  <span>
                    {reading.resistanceKOhm.toFixed(1)} kΩ · {reading.angleDeg}°
                  </span>
                </div>

                {/* Configurable Min / Max Range Inputs */}
                {showRangeConfig && (
                  <div className="mt-2 grid grid-cols-2 gap-2 border-t border-white/8 pt-2">
                    <label className="flex flex-col gap-0.5 text-[10px] text-slate-400">
                      <span>Min ADC</span>
                      <input
                        type="number"
                        min={0}
                        max={4095}
                        step={10}
                        value={range.min}
                        onChange={(e) =>
                          onRangeChange(
                            channel.id,
                            'min',
                            Math.max(0, Math.min(4095, Number(e.target.value) || 0)),
                          )
                        }
                        className="w-full rounded border border-white/12 bg-[#080b10] px-1.5 py-0.5 font-mono text-[11px] tabular-nums text-slate-200 focus:border-sky-400 focus:outline-none"
                      />
                    </label>
                    <label className="flex flex-col gap-0.5 text-[10px] text-slate-400">
                      <span>Max ADC</span>
                      <input
                        type="number"
                        min={0}
                        max={4095}
                        step={10}
                        value={range.max}
                        onChange={(e) =>
                          onRangeChange(
                            channel.id,
                            'max',
                            Math.max(0, Math.min(4095, Number(e.target.value) || 0)),
                          )
                        }
                        className="w-full rounded border border-white/12 bg-[#080b10] px-1.5 py-0.5 font-mono text-[11px] tabular-nums text-slate-200 focus:border-sky-400 focus:outline-none"
                      />
                    </label>
                  </div>
                )}
              </div>
            );
          })}

          {showRangeConfig && (
            <div className="flex items-center justify-between pt-0.5 text-[11px] text-slate-400">
              <span>Range bounds: 0–4095</span>
              <button
                type="button"
                onClick={() => {
                  void DEFAULT_SENSOR_RANGES;
                  onResetRanges();
                }}
                className="font-medium text-sky-400 hover:text-sky-300 focus-visible:outline-2 focus-visible:outline-sky-400"
              >
                Reset Defaults
              </button>
            </div>
          )}
        </div>
      )}
    </aside>
  );
}
