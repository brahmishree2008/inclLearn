import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Info,
  RotateCcw,
  Save,
  ScanSearch,
  Sliders,
} from 'lucide-react';
import {
  computeBendFromSensorValue,
  SENSOR_CHANNELS,
  type SensorRangeMap,
} from '../../three/sensorSimulation';
import type {
  FingerId,
  GestureId,
  GestureProfile,
  GestureRecognitionResult,
  SensorValueMap,
} from '../../types/glove';

interface GestureRecognitionPanelProps {
  profiles: GestureProfile[];
  sensorRanges: SensorRangeMap;
  currentReadings: SensorValueMap;
  thresholdPct: number;
  isRecognizing: boolean;
  recognitionResult: GestureRecognitionResult | null;
  onThresholdChange: (pct: number) => void;
  onRecognizeGesture: () => void;
  onSaveProfile: (id: GestureId, values: SensorValueMap) => void;
  onResetSingleProfile: (id: GestureId) => void;
  onRestoreDemoProfiles: () => void;
  onPreviewProfileOnGlove: (values: SensorValueMap) => void;
}

const SHORT_NAMES: Record<FingerId, string> = {
  thumb: 'Thumb',
  index: 'Index',
  middle: 'Middle',
  ring: 'Ring',
  pinky: 'Little',
};

const FULL_SENSOR_NAMES: Record<FingerId, string> = {
  thumb: 'Thumb sensor',
  index: 'Index finger sensor',
  middle: 'Middle finger sensor',
  ring: 'Ring finger sensor',
  pinky: 'Little finger sensor',
};

export function GestureRecognitionPanel({
  profiles,
  sensorRanges,
  currentReadings,
  thresholdPct,
  isRecognizing,
  recognitionResult,
  onThresholdChange,
  onRecognizeGesture,
  onSaveProfile,
  onResetSingleProfile,
  onRestoreDemoProfiles,
  onPreviewProfileOnGlove,
}: GestureRecognitionPanelProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState<'recognize' | 'setup'>('recognize');
  const [showLimitations, setShowLimitations] = useState(false);

  const [selectedSetupId, setSelectedSetupId] = useState<GestureId>('hello');
  const selectedProfile =
    profiles.find((p) => p.id === selectedSetupId) ?? profiles[0];

  const [draftValues, setDraftValues] = useState<SensorValueMap>(
    selectedProfile.values,
  );
  const [hasUnsavedEdits, setHasUnsavedEdits] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

  // Sync draft values when switching selected gesture or when saved profiles reset/restore
  useEffect(() => {
    setDraftValues({ ...selectedProfile.values });
    setHasUnsavedEdits(false);
  }, [selectedProfile]);

  const handleDraftSliderChange = (id: FingerId, value: number) => {
    setDraftValues((prev) => ({ ...prev, [id]: value }));
    setHasUnsavedEdits(true);
    setSaveFeedback(null);
  };

  const handleSaveClick = () => {
    onSaveProfile(selectedProfile.id, draftValues);
    setHasUnsavedEdits(false);
    setSaveFeedback('Profile saved locally');
    window.setTimeout(() => setSaveFeedback(null), 2000);
  };

  const handleResetSingleClick = () => {
    onResetSingleProfile(selectedProfile.id);
    setSaveFeedback('Reset to demo defaults');
    window.setTimeout(() => setSaveFeedback(null), 2000);
  };

  const handleRestoreAllClick = () => {
    onRestoreDemoProfiles();
    setSaveFeedback('All 9 demo profiles restored');
    window.setTimeout(() => setSaveFeedback(null), 2200);
  };

  return (
    <aside
      className="w-full rounded-xl border border-white/10 bg-[#0d121a]/95 shadow-2xl"
      aria-label="Gesture recognition and profile setup"
    >
      {/* Header + Mode Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-white/8 px-3 py-2.5">
        <div className="flex min-w-0 flex-wrap items-center gap-1 rounded-lg bg-[#080b10] p-0.5">
          <button
            type="button"
            onClick={() => setActiveTab('recognize')}
            className={`flex items-center gap-1 whitespace-nowrap shrink-0 rounded-md px-2 py-1 text-[11px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-sky-400 ${
              activeTab === 'recognize'
                ? 'border border-sky-400/35 bg-sky-500/20 text-sky-200'
                : 'border border-transparent text-slate-400 hover:text-slate-100'
            }`}
          >
            <ScanSearch className="h-3 w-3 shrink-0" />
            <span>Recognition</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('setup')}
            className={`flex items-center gap-1 whitespace-nowrap shrink-0 rounded-md px-2 py-1 text-[11px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-sky-400 ${
              activeTab === 'setup'
                ? 'border border-sky-400/35 bg-sky-500/20 text-sky-200'
                : 'border border-transparent text-slate-400 hover:text-slate-100'
            }`}
          >
            <Sliders className="h-3 w-3 shrink-0" />
            <span>Gesture Profile Setup</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => setCollapsed((v) => !v)}
          aria-label={collapsed ? 'Expand gesture recognition' : 'Collapse gesture recognition'}
          className="shrink-0 rounded-md p-1.5 text-slate-400 transition-colors hover:bg-white/5 hover:text-slate-100 focus-visible:outline-2 focus-visible:outline-sky-400"
        >
          {collapsed ? (
            <ChevronDown className="h-3.5 w-3.5" />
          ) : (
            <ChevronUp className="h-3.5 w-3.5" />
          )}
        </button>
      </div>

      {!collapsed && activeTab === 'recognize' && (
        <div className="space-y-3 p-3.5">
          {/* Primary Action: RECOGNIZE GESTURE */}
          <button
            type="button"
            onClick={onRecognizeGesture}
            disabled={isRecognizing}
            className={`flex w-full items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold tracking-wide transition-colors focus-visible:outline-2 focus-visible:outline-sky-400 ${
              isRecognizing
                ? 'cursor-wait border border-sky-400/40 bg-sky-500/20 text-sky-200'
                : 'bg-cyan-400 text-slate-950 hover:bg-cyan-300'
            }`}
          >
            <ScanSearch className="h-3.5 w-3.5" />
            <span>{isRecognizing ? 'RECOGNIZING GESTURE...' : 'RECOGNIZE GESTURE'}</span>
          </button>

          {/* Configurable Similarity Threshold */}
          <div className="rounded-lg border border-white/8 bg-[#080b10] px-3 py-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-300">Match Threshold</span>
              <span className="font-mono font-semibold tabular-nums text-sky-300">
                {thresholdPct}%
              </span>
            </div>
            <input
              type="range"
              min={50}
              max={95}
              step={1}
              value={thresholdPct}
              onChange={(e) => onThresholdChange(Number(e.target.value))}
              aria-label="Gesture similarity threshold percentage"
              className="glove-slider mt-1.5 h-1.5 w-full cursor-pointer appearance-none rounded-full bg-slate-800 accent-sky-400"
            />
            <p className="mt-1 text-[10px] text-slate-400">
              Euclidean matches below {thresholdPct}% display UNKNOWN GESTURE.
            </p>
          </div>

          {/* Recognition Result Panel */}
          {recognitionResult ? (
            <div
              className={`space-y-2.5 rounded-lg border p-3 ${
                recognitionResult.status === 'matched'
                  ? 'border-emerald-400/40 bg-[#091815]'
                  : 'border-amber-400/40 bg-[#18130a]'
              }`}
            >
              {/* Status + Timestamp */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[11px] font-medium">
                  {recognitionResult.status === 'matched' ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" />
                      <span className="text-emerald-300">Status: Gesture Recognized</span>
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="h-3.5 w-3.5 text-amber-300" />
                      <span className="text-amber-300">Status: Below Match Threshold</span>
                    </>
                  )}
                </div>
                <span className="font-mono text-[10px] tabular-nums text-slate-400">
                  {recognitionResult.timestamp}
                </span>
              </div>

              {/* Recognized Gesture Name + Similarity Percentage */}
              <div className="flex items-baseline justify-between gap-3 border-t border-white/10 pt-2">
                <div>
                  <p className="text-[10px] text-slate-400">Recognized Gesture</p>
                  <p
                    className={`font-display text-lg font-semibold tracking-tight ${
                      recognitionResult.status === 'matched'
                        ? 'text-emerald-200'
                        : 'text-amber-200'
                    }`}
                  >
                    {recognitionResult.recognizedLabel}
                  </p>
                </div>

                <div className="text-right">
                  <p className="text-[10px] text-slate-400">Similarity (Demo)</p>
                  <p
                    className={`font-mono text-base font-semibold tabular-nums ${
                      recognitionResult.status === 'matched'
                        ? 'text-emerald-300'
                        : 'text-amber-300'
                    }`}
                  >
                    {recognitionResult.similarityPct}%
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between text-[10px] text-slate-400">
                <span>
                  Closest profile:{' '}
                  <span className="font-medium text-slate-200">
                    {recognitionResult.candidates[0]?.label ?? 'None'}
                  </span>
                </span>
                <span className="font-mono tabular-nums">
                  Euclidean d = {recognitionResult.euclideanDistance}
                </span>
              </div>

              {/* Current Five Sensor Readings */}
              <div className="border-t border-white/10 pt-2">
                <p className="mb-1 text-[10px] font-medium text-slate-300">
                  Current Five Sensor Readings
                </p>
                <div className="grid grid-cols-5 gap-1">
                  {SENSOR_CHANNELS.map((ch) => (
                    <div
                      key={ch.id}
                      className="rounded border border-white/8 bg-[#080b10] px-1 py-1 text-center"
                    >
                      <div className="text-[9px] text-slate-400">{SHORT_NAMES[ch.id]}</div>
                      <div className="font-mono text-[10px] font-semibold tabular-nums text-sky-300">
                        {recognitionResult.inputReadings[ch.id]}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Matched Gesture Profile (or Closest Reference) */}
              {recognitionResult.matchedProfile ? (
                <div>
                  <p className="mb-1 text-[10px] font-medium text-emerald-300/90">
                    Matched Gesture Profile ({recognitionResult.matchedProfile.label} · SIMULATED DEMO DATA)
                  </p>
                  <div className="grid grid-cols-5 gap-1">
                    {SENSOR_CHANNELS.map((ch) => (
                      <div
                        key={ch.id}
                        className="rounded border border-emerald-400/20 bg-[#080b10] px-1 py-1 text-center"
                      >
                        <div className="text-[9px] text-slate-400">{SHORT_NAMES[ch.id]}</div>
                        <div className="font-mono text-[10px] font-semibold tabular-nums text-emerald-300">
                          {recognitionResult.matchedProfile!.values[ch.id]}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-[10px] text-amber-200/80">
                  No saved gesture profile matched above {recognitionResult.thresholdPct}%. Try selecting a gesture from TRY A GESTURE or calibrating profiles.
                </p>
              )}

              <p className="text-[10px] leading-snug text-slate-400">
                Similarity percentage is a demonstration score only, not scientifically validated ISL accuracy.
              </p>
            </div>
          ) : (
            <div className="space-y-2 rounded-lg border border-white/8 bg-[#080b10] p-3">
              <p className="text-xs font-medium text-slate-200">
                Recognition Engine Ready
              </p>
              <p className="text-[11px] leading-relaxed text-slate-400">
                Adjust fingers or select a pattern from <strong className="text-slate-300">TRY A GESTURE</strong>, then click <strong className="text-slate-300">RECOGNIZE GESTURE</strong> to compare current readings against all nine profiles.
              </p>
              <div className="grid grid-cols-5 gap-1 pt-1">
                {SENSOR_CHANNELS.map((ch) => (
                  <div
                    key={ch.id}
                    className="rounded border border-white/8 bg-[#0d121a] px-1 py-1 text-center"
                  >
                    <div className="text-[9px] text-slate-400">{SHORT_NAMES[ch.id]}</div>
                    <div className="font-mono text-[10px] tabular-nums text-sky-300">
                      {currentReadings[ch.id]}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Prototype Scope & Technical Limitations */}
          <div className="border-t border-white/8 pt-2">
            <button
              type="button"
              onClick={() => setShowLimitations((v) => !v)}
              className="flex w-full items-center justify-between text-left text-[11px] font-medium text-slate-300 hover:text-sky-300 focus-visible:outline-2 focus-visible:outline-sky-400"
            >
              <span className="flex items-center gap-1.5">
                <Info className="h-3.5 w-3.5 text-sky-400" />
                <span>Prototype Limitations &amp; Simulation Notice</span>
              </span>
              {showLimitations ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>

            {showLimitations && (
              <ul className="mt-2 space-y-1 text-[10px] leading-relaxed text-slate-400">
                <li>• Uses simulated flex-sensor values and placeholder SIMULATED DEMO DATA, not authentic verified ISL measurements.</li>
                <li>• Demonstrates supported single-hand static sensor patterns only; full ISL includes movement, hand orientation, facial expressions, and two-handed signs.</li>
                <li>• Physical glove sensors must be collected and calibrated before claiming real-world accuracy; no physical ESP32 hardware is connected.</li>
              </ul>
            )}
          </div>
        </div>
      )}

      {!collapsed && activeTab === 'setup' && (
        <div className="space-y-3 p-3.5">
          <div className="flex items-center justify-between text-[10px]">
            <span className="font-mono tracking-wider text-sky-400">
              SIMULATED DEMO DATA
            </span>
            <span className="text-slate-400">Saved in browser storage</span>
          </div>

          {/* 9-Gesture Selector */}
          <div className="grid grid-cols-3 gap-1">
            {profiles.map((profile) => {
              const active = profile.id === selectedProfile.id;
              return (
                <button
                  key={profile.id}
                  type="button"
                  onClick={() => {
                    setSelectedSetupId(profile.id);
                    setSaveFeedback(null);
                  }}
                  className={`truncate rounded-md border px-2 py-1 text-[11px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-sky-400 ${
                    active
                      ? 'border-sky-400/50 bg-sky-500/20 text-sky-200'
                      : 'border-white/8 bg-[#080b10] text-slate-300 hover:border-white/20 hover:text-white'
                  }`}
                >
                  {profile.label}
                </button>
              );
            })}
          </div>

          {/* Selected Profile Five Sensor Sliders */}
          <div className="space-y-2 rounded-lg border border-white/8 bg-[#080b10] p-2.5">
            <div className="flex items-center justify-between gap-2 border-b border-white/8 pb-1.5">
              <div>
                <h3 className="font-display text-xs font-semibold text-slate-100">
                  {selectedProfile.label} Profile
                </h3>
                <p className="text-[10px] text-slate-400">
                  {selectedProfile.description}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onPreviewProfileOnGlove(draftValues)}
                className="shrink-0 whitespace-nowrap rounded border border-sky-400/35 bg-sky-500/15 px-2 py-1 text-[10px] font-medium text-sky-300 hover:bg-sky-500/25 focus-visible:outline-2 focus-visible:outline-sky-400"
              >
                Preview 3D
              </button>
            </div>

            {SENSOR_CHANNELS.map((ch) => {
              const range = sensorRanges[ch.id];
              const minVal = Math.min(range.min, range.max);
              const maxVal = Math.max(range.min, range.max);
              const currentVal = Math.max(minVal, Math.min(maxVal, draftValues[ch.id]));
              const angleDeg = Math.round(computeBendFromSensorValue(currentVal, range) * 90);

              return (
                <label key={ch.id} className="block space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-300">{FULL_SENSOR_NAMES[ch.id]}</span>
                    <span className="font-mono tabular-nums text-sky-300">
                      {currentVal} ADC <span className="text-slate-500">· {angleDeg}°</span>
                    </span>
                  </div>
                  <input
                    type="range"
                    min={minVal}
                    max={maxVal}
                    step={5}
                    value={currentVal}
                    onChange={(e) => handleDraftSliderChange(ch.id, Number(e.target.value))}
                    aria-label={`${selectedProfile.label} ${FULL_SENSOR_NAMES[ch.id]}`}
                    className="glove-slider h-1.5 w-full cursor-pointer appearance-none rounded-full bg-slate-800 accent-sky-400"
                  />
                </label>
              );
            })}
          </div>

          {/* Save / Reset / Restore Actions */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleSaveClick}
              className="flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-sky-500 px-2.5 py-1.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400 focus-visible:outline-2 focus-visible:outline-sky-400"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{hasUnsavedEdits ? 'Save Profile*' : 'Save Profile'}</span>
            </button>

            <button
              type="button"
              onClick={handleResetSingleClick}
              className="flex items-center justify-center gap-1 whitespace-nowrap rounded-lg border border-white/12 bg-[#141a24] px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-[#1a2230] focus-visible:outline-2 focus-visible:outline-sky-400"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Reset</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleRestoreAllClick}
            className="flex w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-white/10 bg-[#080b10] px-2.5 py-1.5 text-[11px] font-medium text-slate-300 transition-colors hover:border-sky-400/35 hover:text-sky-200 focus-visible:outline-2 focus-visible:outline-sky-400"
          >
            <RotateCcw className="h-3 w-3 text-sky-400" />
            <span>Restore Demo Profiles</span>
          </button>

          {saveFeedback && (
            <p className="text-center font-mono text-[11px] text-emerald-300">
              {saveFeedback}
            </p>
          )}
        </div>
      )}
    </aside>
  );
}
