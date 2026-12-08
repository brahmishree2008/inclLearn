import { useEffect, useState } from 'react';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cpu,
  Info,
} from 'lucide-react';
import {
  computeSimulatedSensorValue,
  SENSOR_CHANNELS,
  type SensorRangeMap,
} from '../../three/sensorSimulation';
import type {
  ArchitectureStage,
  Esp32ProcessingStatus,
  FingerBendMap,
  ProcessedSensorSnapshot,
} from '../../types/glove';

interface Esp32ProcessingPanelProps {
  liveBends: FingerBendMap;
  sensorRanges: SensorRangeMap;
  processingStatus: Esp32ProcessingStatus;
  activeStage: ArchitectureStage;
  processedSnapshot: ProcessedSensorSnapshot | null;
  recognizedLabel: string | null;
  onProcessSensorData: () => void;
  onInspectEsp32: () => void;
}

const ARCH_STAGES: { id: ArchitectureStage; label: string }[] = [
  { id: 'flex-sensors', label: 'Flex Sensors' },
  { id: 'esp32', label: 'ESP32' },
  { id: 'data-processing', label: 'Data Processing' },
  { id: 'gesture-recognition', label: 'Gesture Recognition' },
  { id: 'recognized-word', label: 'Recognized Word' },
];

const SHORT_CHANNEL_LABELS: Record<string, string> = {
  thumb: 'Thumb',
  index: 'Index',
  middle: 'Middle',
  ring: 'Ring',
  pinky: 'Little',
};

export function Esp32ProcessingPanel({
  liveBends,
  sensorRanges,
  processingStatus,
  activeStage,
  processedSnapshot,
  recognizedLabel,
  onProcessSensorData,
  onInspectEsp32,
}: Esp32ProcessingPanelProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [progressPct, setProgressPct] = useState(0);

  // Smooth linear progress bar animation during the 1.2s simulated ESP32 processing cycle
  useEffect(() => {
    if (processingStatus !== 'Processing') {
      setProgressPct(processingStatus === 'Completed' ? 100 : 0);
      return;
    }

    let rafId = 0;
    const start = performance.now();
    const durationMs = 1150;

    const tick = (now: number) => {
      const elapsed = now - start;
      const pct = Math.min(100, Math.round((elapsed / durationMs) * 100));
      setProgressPct(pct);
      if (elapsed < durationMs) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [processingStatus]);

  const activeStageIndex = ARCH_STAGES.findIndex((s) => s.id === activeStage);

  const statusTextColor =
    processingStatus === 'Processing'
      ? 'text-sky-300'
      : processingStatus === 'Completed'
        ? 'text-emerald-300'
        : 'text-slate-200';

  return (
    <aside
      className="w-full rounded-xl border border-white/10 bg-[#0d121a]/95 shadow-2xl"
      aria-label="ESP32 Processing Simulation Panel"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-white/8 px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <div className="flex h-6 w-6 items-center justify-center rounded-md border border-sky-400/30 bg-sky-500/15 text-sky-300">
            <Cpu className="h-3.5 w-3.5" />
          </div>
          <div>
            <p className="font-mono text-[10px] font-medium tracking-wider text-sky-400">
              ESP32 PROCESSING UNIT
            </p>
            <h2 className="font-display text-xs font-semibold text-slate-100">
              Microcontroller Pipeline
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onInspectEsp32}
            title="Inspect ESP32 Hardware Details"
            aria-label="Inspect ESP32 hardware details"
            className="flex items-center gap-1 rounded-md border border-white/10 bg-[#080b10] px-2 py-1 text-[11px] font-medium text-slate-300 transition-colors hover:border-sky-400/35 hover:text-sky-300 focus-visible:outline-2 focus-visible:outline-sky-400"
          >
            <Info className="h-3 w-3 text-sky-400" />
            <span>ESP32 Info</span>
          </button>
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            aria-label={collapsed ? 'Expand ESP32 panel' : 'Collapse ESP32 panel'}
            className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-white/5 hover:text-slate-100 focus-visible:outline-2 focus-visible:outline-sky-400"
          >
            {collapsed ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronUp className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>

      {!collapsed && (
        <div className="space-y-3 p-3.5">
          {/* Status Summary Rows */}
          <div className="space-y-1.5 rounded-lg border border-white/8 bg-[#080b10] px-3 py-2 text-[11px]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-400">Microcontroller Status</span>
              <span className="font-mono font-semibold text-sky-300">SIMULATED</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-400">Connection Status</span>
              <span className="font-mono font-medium text-slate-200">VIRTUAL CONNECTION</span>
            </div>
            <div className="flex items-center justify-between gap-2 border-t border-white/6 pt-1.5">
              <span className="text-slate-400">Processing Status</span>
              <span className={`font-mono font-semibold ${statusTextColor}`}>
                {processingStatus}
              </span>
            </div>
          </div>

          {/* Input: Five Live Synchronized Flex Sensor Readings */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-[11px] font-medium text-slate-300">
                Input: Five Flex Sensor Readings
              </span>
              <span className="font-mono text-[10px] text-slate-400">ADC 12-bit</span>
            </div>
            <div className="grid grid-cols-5 gap-1">
              {SENSOR_CHANNELS.map((ch) => {
                const reading = computeSimulatedSensorValue(
                  liveBends[ch.id],
                  sensorRanges[ch.id],
                );
                const isProcessing = processingStatus === 'Processing';
                return (
                  <div
                    key={ch.id}
                    className={`rounded-md border px-1.5 py-1.5 text-center transition-colors ${
                      isProcessing
                        ? 'border-sky-400/50 bg-sky-500/15'
                        : reading.normalized > 0.14
                          ? 'border-sky-400/30 bg-[#0f1926]'
                          : 'border-white/8 bg-[#090d13]'
                    }`}
                  >
                    <div className="truncate text-[10px] text-slate-400">
                      {SHORT_CHANNEL_LABELS[ch.id]}
                    </div>
                    <div className="mt-0.5 font-mono text-[11px] font-semibold tabular-nums text-sky-300">
                      {reading.adc}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Primary Action Button: PROCESS SENSOR DATA */}
          <button
            type="button"
            onClick={onProcessSensorData}
            disabled={processingStatus === 'Processing'}
            className={`flex w-full items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold tracking-wide transition-colors focus-visible:outline-2 focus-visible:outline-sky-400 ${
              processingStatus === 'Processing'
                ? 'cursor-wait border border-sky-400/40 bg-sky-500/20 text-sky-200'
                : 'bg-sky-500 text-slate-950 hover:bg-sky-400'
            }`}
          >
            <Activity className="h-3.5 w-3.5" />
            <span>
              {processingStatus === 'Processing'
                ? 'PROCESSING SENSOR DATA...'
                : 'PROCESS SENSOR DATA'}
            </span>
          </button>

          {/* Processing Animation Feedback & Output */}
          {processingStatus === 'Processing' && (
            <div className="rounded-lg border border-sky-400/35 bg-[#0f1926] p-2.5 text-[11px]">
              <div className="flex items-center justify-between text-sky-200">
                <span className="font-medium">Sampling &amp; normalizing 5 channels...</span>
                <span className="font-mono tabular-nums text-sky-300">{progressPct}%</span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-cyan-400 transition-[width] duration-75"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <div className="mt-2 grid grid-cols-5 gap-1 font-mono text-[10px] tabular-nums text-sky-300">
                {SENSOR_CHANNELS.map((ch) => {
                  const reading = computeSimulatedSensorValue(
                    liveBends[ch.id],
                    sensorRanges[ch.id],
                  );
                  return (
                    <div key={ch.id} className="rounded bg-[#080b10] px-1 py-0.5 text-center">
                      {reading.normalized.toFixed(2)}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {processingStatus === 'Completed' && processedSnapshot && (
            <div className="space-y-2 rounded-lg border border-emerald-400/30 bg-[#0b1817] p-2.5 text-[11px]">
              <div className="flex items-center gap-1.5 font-medium text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                <span>Sensor data processed successfully</span>
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between text-[10px] text-slate-400">
                  <span>Output: Processed sensor values</span>
                  <span className="font-mono text-emerald-300/90">Ready for next stage</span>
                </div>
                <div className="grid grid-cols-5 gap-1">
                  {SENSOR_CHANNELS.map((ch) => (
                    <div
                      key={ch.id}
                      className="rounded border border-emerald-400/20 bg-[#080b10] px-1 py-1 text-center"
                    >
                      <div className="text-[9px] text-slate-400">
                        {SHORT_CHANNEL_LABELS[ch.id]}
                      </div>
                      <div className="font-mono text-[11px] font-semibold tabular-nums text-emerald-300">
                        {processedSnapshot.normalizedVector[ch.id].toFixed(2)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {processingStatus === 'Waiting' && (
            <div className="rounded-lg border border-white/8 bg-[#080b10] px-2.5 py-2 text-[11px]">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Output</span>
                <span className="font-mono text-[10px] text-slate-400">
                  {processedSnapshot ? 'Stale — input updated' : 'Awaiting processing'}
                </span>
              </div>
              {processedSnapshot && (
                <div className="mt-1.5 grid grid-cols-5 gap-1 opacity-70">
                  {SENSOR_CHANNELS.map((ch) => (
                    <div
                      key={ch.id}
                      className="rounded border border-white/6 bg-[#0d121a] px-1 py-0.5 text-center font-mono text-[10px] tabular-nums text-slate-300"
                    >
                      {processedSnapshot.normalizedVector[ch.id].toFixed(2)}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* System Architecture Visualization */}
          <div className="border-t border-white/8 pt-2.5">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <p className="text-[11px] font-medium text-slate-300">
                Pipeline Flow
              </p>
              {activeStage === 'recognized-word' && recognizedLabel && (
                <span
                  className={`font-mono text-[10px] font-semibold ${
                    recognizedLabel === 'UNKNOWN GESTURE'
                      ? 'text-amber-300'
                      : 'text-emerald-300'
                  }`}
                >
                  {recognizedLabel}
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-1 text-[10px]">
              {ARCH_STAGES.map((stage, idx) => {
                const isCurrent = stage.id === activeStage;
                const isDone = idx < activeStageIndex;
                const isRecognizedFinal =
                  stage.id === 'recognized-word' && activeStage === 'recognized-word';

                return (
                  <div key={stage.id} className="flex items-center gap-1">
                    <div
                      className={`whitespace-nowrap rounded-md border px-1.5 py-0.5 font-medium transition-colors ${
                        isCurrent
                          ? isRecognizedFinal
                            ? recognizedLabel === 'UNKNOWN GESTURE'
                              ? 'border-amber-400/50 bg-amber-500/15 text-amber-200'
                              : 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                            : 'border-sky-400/50 bg-sky-500/20 text-sky-200'
                          : isDone
                            ? 'border-sky-400/25 bg-[#0f1926] text-sky-300'
                            : 'border-white/8 bg-[#080b10] text-slate-500'
                      }`}
                    >
                      {stage.label}
                    </div>
                    {idx < ARCH_STAGES.length - 1 && (
                      <ArrowRight
                        className={`h-2.5 w-2.5 shrink-0 ${
                          isDone || isCurrent ? 'text-sky-400' : 'text-slate-600'
                        }`}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
