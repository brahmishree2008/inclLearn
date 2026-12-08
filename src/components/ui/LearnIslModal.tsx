import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Pause,
  Play,
  RotateCcw,
  Square,
  X,
} from 'lucide-react';
import {
  FINAL_SIMULATION_DISCLAIMER,
  ISL_GESTURE_MAP,
  ISL_GESTURE_SPECS,
} from '../../three/islGestures';
import {
  computeSimulatedSensorValue,
  SENSOR_CHANNELS,
  type SensorRangeMap,
} from '../../three/sensorSimulation';
import type {
  DemoPlaybackState,
  FingerBendMap,
  GestureId,
  GestureProfile,
} from '../../types/glove';
import { IslHandIllustration } from './IslHandIllustration';

interface LearnIslModalProps {
  isOpen: boolean;
  isGloveOpen?: boolean;
  selectedGestureId: GestureId;
  activeDemoGestureId: GestureId | null;
  demoPlaybackState: DemoPlaybackState;
  liveBends: FingerBendMap;
  sensorRanges: SensorRangeMap;
  profiles: GestureProfile[];
  onSelectGesture: (id: GestureId) => void;
  onDemonstrateSign: (id: GestureId) => void;
  onOpenGloveViewer?: () => void;
  onTogglePlayPause: () => void;
  onReplayDemo: () => void;
  onResetDemo: () => void;
  onClose: () => void;
}

export function LearnIslModal({
  isOpen,
  isGloveOpen = true,
  selectedGestureId,
  activeDemoGestureId,
  demoPlaybackState,
  liveBends,
  sensorRanges,
  profiles,
  onSelectGesture,
  onDemonstrateSign,
  onOpenGloveViewer,
  onTogglePlayPause,
  onReplayDemo,
  onResetDemo,
  onClose,
}: LearnIslModalProps) {
  if (!isOpen) return null;

  const spec = ISL_GESTURE_MAP[selectedGestureId] ?? ISL_GESTURE_SPECS[0];
  const savedProfile = profiles.find((p) => p.id === spec.id);
  const isPlayingThis =
    activeDemoGestureId === spec.id && demoPlaybackState === 'playing';
  const isDemonstratingThis =
    activeDemoGestureId === spec.id && demoPlaybackState !== 'idle';

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Learn Indian Sign Language Comparison Mode"
    >
      <div className="max-h-[86vh] w-full max-w-5xl overflow-y-auto rounded-xl border border-sky-400/35 bg-[#0b1017]/98 shadow-2xl">
        {/* Top Bar: Title + 9-Sign Quick Switcher + Close */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-2.5">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-sky-400" />
            <div>
              <p className="font-mono text-[10px] font-medium tracking-wider text-sky-400">
                LEARN INDIAN SIGN LANGUAGE
              </p>
              <h2 className="font-display text-sm font-semibold text-slate-100">
                Reference &amp; 3D Smart Glove Comparison — {spec.label}
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1">
            {ISL_GESTURE_SPECS.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => onSelectGesture(g.id)}
                className={`whitespace-nowrap rounded-md border px-2 py-1 text-[11px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-sky-400 ${
                  g.id === spec.id
                    ? 'border-sky-400/50 bg-sky-500/20 text-sky-200'
                    : 'border-white/10 bg-[#080b10] text-slate-300 hover:border-white/25 hover:text-white'
                }`}
              >
                {g.label}
              </button>
            ))}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Learn Indian Sign Language view"
              className="ml-1 rounded-md p-1.5 text-slate-400 transition-colors hover:bg-white/5 hover:text-white focus-visible:outline-2 focus-visible:outline-sky-400"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Two Side-by-Side Comparison Sections */}
        <div className="grid grid-cols-1 gap-4 p-4 md:grid-cols-2">
          {/* Section A: ORIGINAL ISL REFERENCE */}
          <section className="space-y-3 rounded-lg border border-white/10 bg-[#080b10] p-3.5">
            <div className="flex items-start justify-between gap-2 border-b border-white/8 pb-2">
              <div>
                <p className="font-mono text-[10px] font-semibold tracking-wider text-sky-400">
                  A. ORIGINAL ISL REFERENCE
                </p>
                <h3 className="font-display text-sm font-semibold text-slate-100">
                  {spec.label} (Indian Sign Language)
                </h3>
              </div>

              <span
                className={`inline-flex items-center gap-1 text-[10px] font-medium ${
                  spec.verificationStatus === 'verified'
                    ? 'text-emerald-300'
                    : 'text-amber-300'
                }`}
              >
                {spec.verificationStatus === 'verified' ? (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                ) : (
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                )}
                <span>
                  {spec.verificationStatus === 'verified'
                    ? 'ISLRTC Reference'
                    : 'Approximate'}
                </span>
              </span>
            </div>

            <div className="flex items-start gap-3">
              <IslHandIllustration gestureId={spec.id} size="lg" />
              <div className="space-y-1.5 text-xs leading-relaxed">
                <p className="text-slate-200">
                  <span className="font-semibold text-slate-100">Handshape: </span>
                  {spec.handshapeSummary}
                </p>
                <p className="text-slate-300">
                  <span className="font-semibold text-slate-100">Palm &amp; Wrist: </span>
                  {spec.palmOrientation}
                </p>
                <p className="text-slate-300">
                  <span className="font-semibold text-slate-100">Movement: </span>
                  {spec.movementDescription}
                </p>
              </div>
            </div>

            {spec.twoHandNote && (
              <div className="rounded-md border border-amber-400/25 bg-[#15120b] px-2.5 py-2 text-[11px] text-amber-200/90">
                {spec.twoHandNote}
              </div>
            )}
          </section>

          {/* Section B: 3D GLOVE SIMULATION */}
          <section className="space-y-3 rounded-lg border border-white/10 bg-[#080b10] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/8 pb-2">
              <div>
                <p className="font-mono text-[10px] font-semibold tracking-wider text-cyan-400">
                  B. 3D GLOVE SIMULATION
                </p>
                <h3 className="font-display text-sm font-semibold text-slate-100">
                  {isGloveOpen ? 'Smart Glove Representation (3D Smart Glove)' : 'Smart Glove Representation'}
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {!isGloveOpen && onOpenGloveViewer && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenGloveViewer();
                      onDemonstrateSign(spec.id);
                    }}
                    className="flex items-center gap-1 whitespace-nowrap rounded-md border border-sky-400/40 bg-sky-500/15 px-2.5 py-1 text-[11px] font-semibold text-sky-200 transition-colors hover:bg-sky-500/25 focus-visible:outline-2 focus-visible:outline-sky-400"
                  >
                    <span>Open 3D Glove</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => onDemonstrateSign(spec.id)}
                  className="flex items-center gap-1 whitespace-nowrap rounded-md bg-cyan-400 px-2.5 py-1 text-[11px] font-semibold text-slate-950 transition-colors hover:bg-cyan-300 focus-visible:outline-2 focus-visible:outline-sky-400"
                >
                  <Play className="h-3 w-3" />
                  <span>Demonstrate 3D</span>
                </button>

                {isDemonstratingThis && (
                  <>
                    <button
                      type="button"
                      onClick={onTogglePlayPause}
                      aria-label={isPlayingThis ? 'Pause' : 'Play'}
                      className="rounded-md border border-white/12 bg-[#0d121a] p-1.5 text-slate-200 hover:border-sky-400/35 focus-visible:outline-2 focus-visible:outline-sky-400"
                    >
                      {isPlayingThis ? (
                        <Pause className="h-3 w-3" />
                      ) : (
                        <Play className="h-3 w-3" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={onReplayDemo}
                      aria-label="Replay"
                      className="rounded-md border border-white/12 bg-[#0d121a] p-1.5 text-slate-200 hover:border-sky-400/35 focus-visible:outline-2 focus-visible:outline-sky-400"
                    >
                      <RotateCcw className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={onResetDemo}
                      aria-label="Reset"
                      className="rounded-md border border-white/12 bg-[#0d121a] p-1.5 text-slate-300 hover:text-white focus-visible:outline-2 focus-visible:outline-sky-400"
                    >
                      <Square className="h-3 w-3" />
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Live Finger Positions + Simulated Sensor Readings */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-medium text-slate-300">
                  Live Finger Positions &amp; Five Simulated Sensor Readings
                </span>
                <span className="font-mono text-[10px] text-sky-400">
                  SIMULATED DEMO DATA
                </span>
              </div>

              <div className="grid grid-cols-5 gap-1.5">
                {SENSOR_CHANNELS.map((ch) => {
                  const reading = computeSimulatedSensorValue(
                    liveBends[ch.id],
                    sensorRanges[ch.id],
                  );
                  const targetAdc = savedProfile?.values[ch.id] ?? reading.adc;
                  return (
                    <div
                      key={ch.id}
                      className="rounded-md border border-white/8 bg-[#0d121a] px-2 py-1.5 text-center"
                    >
                      <div className="truncate text-[10px] text-slate-400">
                        {ch.sliderLabel.replace(' Finger', '')}
                      </div>
                      <div className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-sky-300">
                        {reading.angleDeg}°
                      </div>
                      <div className="font-mono text-[10px] tabular-nums text-slate-300">
                        {reading.adc}
                      </div>
                      <div className="font-mono text-[9px] tabular-nums text-slate-500">
                        Ref: {targetAdc}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-md border border-white/8 bg-[#0d121a] p-2.5 text-[11px] leading-relaxed text-slate-300">
              <span className="font-semibold text-slate-100">
                Single-Glove Representation Note:{' '}
              </span>
              {spec.limitationNote}
            </div>
          </section>
        </div>

        {/* Mandatory Final Disclaimer */}
        <div className="border-t border-white/10 bg-[#080b10] px-4 py-2 text-[10px] leading-relaxed text-slate-400">
          {FINAL_SIMULATION_DISCLAIMER}
        </div>
      </div>
    </div>
  );
}
