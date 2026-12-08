import { ChevronDown, ChevronUp, Hand, Pause, Play, RotateCcw, Tag } from 'lucide-react';
import { CAMERA_PRESETS } from '../../three/handSpecs';
import { SENSOR_CHANNELS } from '../../three/sensorSimulation';
import type { CameraPresetId, FingerBendMap, FingerId } from '../../types/glove';

interface GloveControlsProps {
  fingerBends: FingerBendMap;
  liveBends: FingerBendMap;
  onFingerChange: (id: FingerId, value: number) => void;
  onOpenHand: () => void;
  onCloseHand: () => void;
  onResetFingers: () => void;
  animateDemo: boolean;
  onToggleAnimate: () => void;
  showLabels: boolean;
  onToggleLabels: () => void;
  cameraPreset: CameraPresetId;
  onSelectPreset: (id: CameraPresetId) => void;
  collapsed: boolean;
  onToggleCollapsed: () => void;
  embedded?: boolean;
}

export function GloveControls({
  fingerBends,
  liveBends,
  onFingerChange,
  onOpenHand,
  onCloseHand,
  onResetFingers,
  animateDemo,
  onToggleAnimate,
  showLabels,
  onToggleLabels,
  cameraPreset,
  onSelectPreset,
  collapsed,
  onToggleCollapsed,
  embedded = false,
}: GloveControlsProps) {
  return (
    <aside
      className={
        embedded
          ? 'w-full border-t border-white/10 bg-[#0d121a]/95'
          : 'w-full rounded-xl border border-white/10 bg-[#0d121a]/95 shadow-2xl'
      }
      aria-label="Smart glove finger articulation and pose controls"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-white/8 px-3.5 py-2.5">
        <div>
          <p className="font-mono text-[10px] font-medium tracking-wider text-sky-400">
            FINGER ARTICULATION &amp; POSES
          </p>
          <h2 className="font-display text-xs font-semibold text-slate-100">
            Manual Finger Sliders &amp; Hand Controls
          </h2>
        </div>

        <button
          type="button"
          onClick={onToggleCollapsed}
          aria-label={collapsed ? 'Expand finger controls' : 'Collapse finger controls'}
          className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-white/5 hover:text-slate-100 focus-visible:outline-2 focus-visible:outline-sky-400"
        >
          {collapsed ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
        </button>
      </div>

      {!collapsed && (
        <div className="space-y-3.5 p-3.5">
          {/* Quick Hand Pose Buttons & Camera View Selector */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/8 pb-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={onOpenHand}
                className="flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-white/12 bg-[#141a24] px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-sky-400/40 hover:bg-[#1a2230] focus-visible:outline-2 focus-visible:outline-sky-400"
              >
                <Hand className="h-3.5 w-3.5 text-sky-400" />
                <span>Open Hand</span>
              </button>

              <button
                type="button"
                onClick={onCloseHand}
                className="flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-white/12 bg-[#141a24] px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-sky-400/40 hover:bg-[#1a2230] focus-visible:outline-2 focus-visible:outline-sky-400"
              >
                <span>Close Hand</span>
              </button>

              <button
                type="button"
                onClick={onResetFingers}
                className="flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-white/12 bg-[#141a24] px-2.5 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:bg-[#1a2230] hover:text-white focus-visible:outline-2 focus-visible:outline-sky-400"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset Fingers</span>
              </button>

              <button
                type="button"
                onClick={onToggleAnimate}
                className={`flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-sky-400 ${
                  animateDemo
                    ? 'bg-sky-500 text-slate-950 hover:bg-sky-400'
                    : 'border border-white/12 bg-[#141a24] text-slate-200 hover:bg-[#1a2230]'
                }`}
              >
                {animateDemo ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                <span>{animateDemo ? 'Pause' : 'Animate'}</span>
              </button>

              <button
                type="button"
                onClick={onToggleLabels}
                className={`flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-sky-400 ${
                  showLabels
                    ? 'border border-sky-400/35 bg-sky-500/20 text-sky-300'
                    : 'border border-white/12 bg-[#141a24] text-slate-300 hover:bg-[#1a2230]'
                }`}
              >
                <Tag className="h-3.5 w-3.5" />
                <span>{showLabels ? 'Labels On' : 'Labels Off'}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#080b10] p-1">
              {CAMERA_PRESETS.map((preset) => {
                const active = cameraPreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onSelectPreset(preset.id)}
                    className={`whitespace-nowrap shrink-0 rounded-md px-2 py-1 text-[11px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-sky-400 ${
                      active
                        ? 'border border-sky-400/30 bg-sky-500/20 text-sky-300'
                        : 'border border-transparent text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Five Individual Finger Bending Sliders */}
          <div className="grid grid-cols-1 gap-x-3 gap-y-3 sm:grid-cols-2 md:grid-cols-5 xl:gap-x-4">
            {SENSOR_CHANNELS.map((channel) => {
              const sliderPct = Math.round(
                (animateDemo ? liveBends[channel.id] : fingerBends[channel.id]) * 100,
              );
              const angleDeg = Math.round(liveBends[channel.id] * 90);
              return (
                <label key={channel.id} className="flex min-w-0 flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-1 text-[11px]">
                    <span className="truncate font-medium text-slate-200">
                      {channel.sliderLabel}
                    </span>
                    <span className="shrink-0 font-mono text-[11px] tabular-nums text-sky-400">
                      {angleDeg}°
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={sliderPct}
                    onChange={(e) => onFingerChange(channel.id, Number(e.target.value) / 100)}
                    aria-label={`${channel.sliderLabel} bend angle`}
                    className="glove-slider h-1.5 w-full cursor-pointer appearance-none rounded-full bg-slate-800 accent-sky-400"
                  />
                </label>
              );
            })}
          </div>
        </div>
      )}
    </aside>
  );
}
