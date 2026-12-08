import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Pause, Play, RotateCcw, Square, Volume2, VolumeX } from 'lucide-react';
import { GloveScene } from './components/scene/GloveScene';
import { ComponentInspector } from './components/ui/ComponentInspector';
import { Esp32ProcessingPanel } from './components/ui/Esp32ProcessingPanel';
import { GestureRecognitionPanel } from './components/ui/GestureRecognitionPanel';
import { GloveControls } from './components/ui/GloveControls';
import { IslGestureCardsPanel } from './components/ui/IslGestureCardsPanel';
import { LearnIslModal } from './components/ui/LearnIslModal';
import { SensorReadingsPanel } from './components/ui/SensorReadingsPanel';
import { VoiceOutputPanel } from './components/ui/VoiceOutputPanel';
import { useSpeechSynthesis } from './hooks/useSpeechSynthesis';
import {
  createDefaultDemoProfiles,
  createSingleDemoProfile,
  DEFAULT_SIMILARITY_THRESHOLD_PCT,
  loadSavedGestureProfiles,
  profileToFingerBends,
  recognizeGestureFromReadings,
  saveGestureProfiles,
} from './three/gestureRecognition';
import { DEFAULT_FINGER_BENDS } from './three/handSpecs';
import { FINAL_SIMULATION_DISCLAIMER, ISL_GESTURE_MAP } from './three/islGestures';
import {
  CLOSE_HAND_BENDS,
  computeBendFromSensorValue,
  computeSimulatedSensorValue,
  DEFAULT_SENSOR_RANGES,
  OPEN_HAND_BENDS,
  SENSOR_CHANNELS,
  type SensorRangeMap,
} from './three/sensorSimulation';
import type {
  ArchitectureStage,
  CameraPresetId,
  DemoPlaybackState,
  Esp32ProcessingStatus,
  FingerBendMap,
  FingerId,
  GestureId,
  GestureProfile,
  GestureRecognitionResult,
  HardwareComponentId,
  ProcessedSensorSnapshot,
  SensorValueMap,
  SpokenHistoryItem,
} from './types/glove';

function computeReadingsMap(bends: FingerBendMap, ranges: SensorRangeMap): SensorValueMap {
  const readings = {} as SensorValueMap;
  for (const ch of SENSOR_CHANNELS) {
    readings[ch.id] = computeSimulatedSensorValue(bends[ch.id], ranges[ch.id]).adc;
  }
  return readings;
}

export default function App() {
  const [fingerBends, setFingerBends] = useState<FingerBendMap>(DEFAULT_FINGER_BENDS);
  const [liveBends, setLiveBends] = useState<FingerBendMap>(DEFAULT_FINGER_BENDS);
  const [sensorRanges, setSensorRanges] = useState<SensorRangeMap>(DEFAULT_SENSOR_RANGES);
  const [animateDemo, setAnimateDemo] = useState<boolean>(false);
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('overview');
  const [presetTrigger, setPresetTrigger] = useState<number>(0);
  const [controlsCollapsed, setControlsCollapsed] = useState<boolean>(false);
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [selectedComponent, setSelectedComponent] = useState<HardwareComponentId | null>(null);
  const [voiceMinimized, setVoiceMinimized] = useState<boolean>(false);

  const [processingStatus, setProcessingStatus] = useState<Esp32ProcessingStatus>('Waiting');
  const [activeArchStage, setActiveArchStage] = useState<ArchitectureStage>('flex-sensors');
  const [processedSnapshot, setProcessedSnapshot] = useState<ProcessedSensorSnapshot | null>(null);
  const [processPulseTrigger, setProcessPulseTrigger] = useState<number>(0);

  const [gestureProfiles, setGestureProfiles] = useState<GestureProfile[]>(() =>
    loadSavedGestureProfiles(DEFAULT_SENSOR_RANGES),
  );
  const [activeDemoGestureId, setActiveDemoGestureId] = useState<GestureId | null>(null);
  const [demoPlaybackState, setDemoPlaybackState] = useState<DemoPlaybackState>('idle');
  const [demoReplayTrigger, setDemoReplayTrigger] = useState<number>(0);
  const [learnModalOpen, setLearnModalOpen] = useState<boolean>(false);
  const [learnGestureId, setLearnGestureId] = useState<GestureId>('hello');
  const [thresholdPct, setThresholdPct] = useState<number>(DEFAULT_SIMILARITY_THRESHOLD_PCT);
  const [isRecognizing, setIsRecognizing] = useState<boolean>(false);
  const [recognitionResult, setRecognitionResult] = useState<GestureRecognitionResult | null>(
    null,
  );
  const [autoSpeak, setAutoSpeak] = useState<boolean>(true);
  const [spokenHistory, setSpokenHistory] = useState<SpokenHistoryItem[]>([]);

  const {
    isSupported: speechSupported,
    voices,
    selectedVoiceURI,
    setSelectedVoiceURI,
    rate,
    setRate,
    volume,
    setVolume,
    speechStatus,
    lastSpokenWord,
    speak,
    stop: stopSpeaking,
  } = useSpeechSynthesis();

  const currentReadings = useMemo(
    () => computeReadingsMap(liveBends, sensorRanges),
    [liveBends, sensorRanges],
  );

  const latestBendsRef = useRef<FingerBendMap>(DEFAULT_FINGER_BENDS);
  const latestRangesRef = useRef<SensorRangeMap>(DEFAULT_SENSOR_RANGES);
  const latestProfilesRef = useRef<GestureProfile[]>(gestureProfiles);
  const latestThresholdRef = useRef<number>(thresholdPct);
  const processingStatusRef = useRef<Esp32ProcessingStatus>('Waiting');
  const autoSpeakRef = useRef<boolean>(autoSpeak);
  const speakRef = useRef(speak);
  const recognitionSeqRef = useRef<number>(0);
  const lastAutoSpokenSeqRef = useRef<number>(0);

  const processTimerRef = useRef<number | null>(null);
  const stageTimerRef = useRef<number | null>(null);
  const motionStageTimerRef = useRef<number | null>(null);
  const recognizeTimerRef = useRef<number | null>(null);
  const headerRef = useRef<HTMLElement>(null);
  const gloveSectionRef = useRef<HTMLDivElement>(null);
  const hardwareSectionRef = useRef<HTMLDivElement>(null);

  latestBendsRef.current = liveBends;
  latestRangesRef.current = sensorRanges;
  latestProfilesRef.current = gestureProfiles;
  latestThresholdRef.current = thresholdPct;
  processingStatusRef.current = processingStatus;
  autoSpeakRef.current = autoSpeak;
  speakRef.current = speak;

  const clearPendingTimers = useCallback(() => {
    if (processTimerRef.current !== null) {
      window.clearTimeout(processTimerRef.current);
      processTimerRef.current = null;
    }
    if (stageTimerRef.current !== null) {
      window.clearTimeout(stageTimerRef.current);
      stageTimerRef.current = null;
    }
    if (motionStageTimerRef.current !== null) {
      window.clearTimeout(motionStageTimerRef.current);
      motionStageTimerRef.current = null;
    }
    if (recognizeTimerRef.current !== null) {
      window.clearTimeout(recognizeTimerRef.current);
      recognizeTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearPendingTimers();
    };
  }, [clearPendingTimers]);

  const markInputUpdated = useCallback(() => {
    if (processingStatusRef.current === 'Processing') return;
    setProcessingStatus('Waiting');
    setActiveArchStage('esp32');
    if (motionStageTimerRef.current !== null) {
      window.clearTimeout(motionStageTimerRef.current);
    }
    motionStageTimerRef.current = window.setTimeout(() => {
      if (processingStatusRef.current === 'Waiting') {
        setActiveArchStage('flex-sensors');
      }
      motionStageTimerRef.current = null;
    }, 650);
  }, []);

  const handleLiveBendsChange = useCallback(
    (bends: FingerBendMap) => {
      setLiveBends(bends);
      markInputUpdated();
    },
    [markInputUpdated],
  );

  const handleFingerChange = useCallback(
    (id: FingerId, value: number) => {
      setAnimateDemo(false);
      setActiveDemoGestureId(null);
      setDemoPlaybackState('idle');
      setFingerBends((prev) => ({ ...prev, [id]: value }));
      markInputUpdated();
    },
    [markInputUpdated],
  );

  const handleOpenHand = useCallback(() => {
    setAnimateDemo(false);
    setActiveDemoGestureId(null);
    setDemoPlaybackState('idle');
    setFingerBends(OPEN_HAND_BENDS);
    markInputUpdated();
  }, [markInputUpdated]);

  const handleCloseHand = useCallback(() => {
    setAnimateDemo(false);
    setActiveDemoGestureId(null);
    setDemoPlaybackState('idle');
    setFingerBends(CLOSE_HAND_BENDS);
    markInputUpdated();
  }, [markInputUpdated]);

  const handleResetFingers = useCallback(() => {
    setAnimateDemo(false);
    setActiveDemoGestureId(null);
    setDemoPlaybackState('idle');
    setFingerBends(DEFAULT_FINGER_BENDS);
    markInputUpdated();
  }, [markInputUpdated]);

  const handleSelectPreset = useCallback((id: CameraPresetId) => {
    setCameraPreset(id);
    setPresetTrigger((n) => n + 1);
  }, []);

  const handleRangeChange = useCallback(
    (id: FingerId, bound: 'min' | 'max', value: number) => {
      setSensorRanges((prev) => ({
        ...prev,
        [id]: { ...prev[id], [bound]: value },
      }));
      if (processingStatusRef.current === 'Completed') {
        setProcessingStatus('Waiting');
        setActiveArchStage('flex-sensors');
      }
    },
    [],
  );

  const handleResetRanges = useCallback(() => {
    setSensorRanges(DEFAULT_SENSOR_RANGES);
    if (processingStatusRef.current === 'Completed') {
      setProcessingStatus('Waiting');
      setActiveArchStage('flex-sensors');
    }
  }, []);

  const runProcessingSequence = useCallback(
    (targetBendsOverride?: FingerBendMap) => {
      clearPendingTimers();
      setIsRecognizing(false);
      setProcessPulseTrigger((n) => n + 1);
      setProcessingStatus('Processing');
      setActiveArchStage('esp32');

      stageTimerRef.current = window.setTimeout(() => {
        setActiveArchStage('data-processing');
        stageTimerRef.current = null;
      }, 450);

      processTimerRef.current = window.setTimeout(() => {
        const bends = targetBendsOverride ?? latestBendsRef.current;
        const ranges = latestRangesRef.current;

        const rawAdc = {} as Record<FingerId, number>;
        const normalizedVector = {} as Record<FingerId, number>;

        for (const ch of SENSOR_CHANNELS) {
          const reading = computeSimulatedSensorValue(bends[ch.id], ranges[ch.id]);
          rawAdc[ch.id] = reading.adc;
          normalizedVector[ch.id] = Number(reading.normalized.toFixed(2));
        }

        setProcessedSnapshot({
          timestamp: new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          }),
          rawAdc,
          normalizedVector,
        });
        setProcessingStatus('Completed');
        setActiveArchStage('gesture-recognition');
        processTimerRef.current = null;
      }, 1050);
    },
    [clearPendingTimers],
  );

  const handleProcessSensorData = useCallback(() => {
    runProcessingSequence();
  }, [runProcessingSequence]);

  const scrollToGloveViewport = useCallback(() => {
    window.requestAnimationFrame(() => {
      const el = gloveSectionRef.current;
      if (!el) return;
      const headerHeight = headerRef.current?.getBoundingClientRect().height ?? 58;
      const targetTop = Math.max(
        0,
        el.getBoundingClientRect().top + window.scrollY - headerHeight - 12,
      );
      window.scrollTo({ top: targetTop, behavior: 'smooth' });
    });
  }, []);

  const handleDemonstrateSign = useCallback(
    (id: GestureId) => {
      const profile = gestureProfiles.find((p) => p.id === id);
      const targetBends = profile
        ? profileToFingerBends(profile, sensorRanges)
        : ISL_GESTURE_MAP[id].bends;

      setAnimateDemo(false);
      setActiveDemoGestureId(id);
      setLearnGestureId(id);
      setDemoPlaybackState('playing');
      setDemoReplayTrigger((n) => n + 1);
      setFingerBends(targetBends);
      runProcessingSequence(targetBends);
      scrollToGloveViewport();
    },
    [gestureProfiles, sensorRanges, runProcessingSequence, scrollToGloveViewport],
  );

  const handleWatchReference = useCallback(
    (id: GestureId) => {
      setLearnGestureId(id);
      setLearnModalOpen(true);
      if (activeDemoGestureId !== id || demoPlaybackState === 'idle') {
        handleDemonstrateSign(id);
      }
    },
    [activeDemoGestureId, demoPlaybackState, handleDemonstrateSign],
  );

  const handleToggleDemoPlayPause = useCallback(() => {
    setDemoPlaybackState((prev) =>
      prev === 'playing' ? 'paused' : prev === 'paused' ? 'playing' : 'idle',
    );
  }, []);

  const handleReplayDemo = useCallback(() => {
    if (!activeDemoGestureId) return;
    handleDemonstrateSign(activeDemoGestureId);
  }, [activeDemoGestureId, handleDemonstrateSign]);

  const handleResetDemo = useCallback(() => {
    setActiveDemoGestureId(null);
    setDemoPlaybackState('idle');
    setAnimateDemo(false);
    setFingerBends(DEFAULT_FINGER_BENDS);
    markInputUpdated();
  }, [markInputUpdated]);

  const handleRecognizeGesture = useCallback(() => {
    clearPendingTimers();
    setIsRecognizing(true);
    setProcessPulseTrigger((n) => n + 1);
    setActiveArchStage('data-processing');

    stageTimerRef.current = window.setTimeout(() => {
      setActiveArchStage('gesture-recognition');
      stageTimerRef.current = null;
    }, 220);

    recognizeTimerRef.current = window.setTimeout(() => {
      const bends = latestBendsRef.current;
      const ranges = latestRangesRef.current;
      const readings = computeReadingsMap(bends, ranges);

      const rawAdc = {} as Record<FingerId, number>;
      const normalizedVector = {} as Record<FingerId, number>;
      for (const ch of SENSOR_CHANNELS) {
        const reading = computeSimulatedSensorValue(bends[ch.id], ranges[ch.id]);
        rawAdc[ch.id] = reading.adc;
        normalizedVector[ch.id] = Number(reading.normalized.toFixed(2));
      }

      setProcessedSnapshot({
        timestamp: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }),
        rawAdc,
        normalizedVector,
      });
      setProcessingStatus('Completed');

      const result = recognizeGestureFromReadings(
        readings,
        latestProfilesRef.current,
        ranges,
        latestThresholdRef.current,
      );
      const seq = ++recognitionSeqRef.current;
      setRecognitionResult(result);
      setActiveArchStage('recognized-word');
      setIsRecognizing(false);

      if (result.status === 'matched') {
        const entry: SpokenHistoryItem = {
          id: `${Date.now()}-${seq}`,
          word: result.recognizedLabel,
          similarityPct: result.similarityPct,
          timestamp: result.timestamp,
        };
        setSpokenHistory((prev) => [entry, ...prev].slice(0, 5));

        if (autoSpeakRef.current && lastAutoSpokenSeqRef.current !== seq) {
          lastAutoSpokenSeqRef.current = seq;
          speakRef.current(result.recognizedLabel);
        }
      }

      recognizeTimerRef.current = null;
    }, 480);
  }, [clearPendingTimers]);

  const handleSaveProfile = useCallback((id: GestureId, values: SensorValueMap) => {
    setGestureProfiles((prev) => {
      const next = prev.map((profile) =>
        profile.id === id ? { ...profile, values: { ...values } } : profile,
      );
      saveGestureProfiles(next);
      return next;
    });
  }, []);

  const handleResetSingleProfile = useCallback(
    (id: GestureId) => {
      const resetProfile = createSingleDemoProfile(id, sensorRanges);
      setGestureProfiles((prev) => {
        const next = prev.map((profile) =>
          profile.id === id ? resetProfile : profile,
        );
        saveGestureProfiles(next);
        return next;
      });
    },
    [sensorRanges],
  );

  const handleRestoreDemoProfiles = useCallback(() => {
    const defaults = createDefaultDemoProfiles(sensorRanges);
    setGestureProfiles(defaults);
    saveGestureProfiles(defaults);
  }, [sensorRanges]);

  const handlePreviewProfileOnGlove = useCallback(
    (values: SensorValueMap) => {
      const targetBends = {} as FingerBendMap;
      for (const ch of SENSOR_CHANNELS) {
        targetBends[ch.id] = computeBendFromSensorValue(values[ch.id], sensorRanges[ch.id]);
      }
      setAnimateDemo(false);
      setActiveDemoGestureId(null);
      setDemoPlaybackState('idle');
      setFingerBends(targetBends);
      markInputUpdated();
    },
    [sensorRanges, markInputUpdated],
  );

  const handleInspectEsp32 = useCallback(() => {
    setSelectedComponent('esp32');
    hardwareSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const activeIslSpec = activeDemoGestureId ? ISL_GESTURE_MAP[activeDemoGestureId] : null;

  return (
    <div className="min-h-screen w-full bg-[#080b10] pb-10 text-slate-100 select-none">
      {/* Top Navigation Bar */}
      <header ref={headerRef} className="sticky top-0 z-30 border-b border-white/8 bg-[#0a0e15]/95">
        <div className="mx-auto flex max-w-[1640px] items-center justify-between gap-4 px-4 py-2.5 sm:px-6">
          <div className="flex min-w-0 flex-col">
            <h1 className="font-display truncate text-lg font-semibold tracking-tight text-slate-100">
              INCLUSIVELEARN
            </h1>
            <p className="truncate text-xs text-slate-400">
              Indian Sign Language Smart Glove · 3D Hardware Prototype
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {/* Tiny speaker icon remains when Communication Output is completely minimized */}
            {voiceMinimized && (
              <button
                type="button"
                onClick={() => setVoiceMinimized(false)}
                aria-label="Open Communication Output"
                title={
                  speechStatus === 'speaking'
                    ? 'Speaking — click to reopen Communication Output'
                    : 'Open Communication Output'
                }
                className={`flex h-8 w-8 items-center justify-center rounded-lg border transition-colors focus-visible:outline-2 focus-visible:outline-sky-400 ${
                  speechStatus === 'speaking'
                    ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-300'
                    : 'border-white/12 bg-[#0d121a] text-sky-400 hover:border-sky-400/50 hover:text-sky-300'
                }`}
              >
                {speechSupported ? (
                  <Volume2 className="h-4 w-4" />
                ) : (
                  <VolumeX className="h-4 w-4 text-amber-400" />
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => setLearnModalOpen((v) => !v)}
              className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-sky-400 ${
                learnModalOpen
                  ? 'border-cyan-400 bg-cyan-400 text-slate-950'
                  : 'border-sky-400/40 bg-[#0d121a] text-sky-200 hover:bg-sky-500/20'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>LEARN INDIAN SIGN LANGUAGE</span>
            </button>
          </div>
        </div>
      </header>

      {/* Top Communication Output Panel (Completely releases all space when minimized) */}
      {!voiceMinimized && (
        <div className="mx-auto max-w-[1640px] px-4 pt-3 sm:px-6">
          <div className="mx-auto max-w-[1040px]">
            <VoiceOutputPanel
              recognitionResult={recognitionResult}
              speechSupported={speechSupported}
              voices={voices}
              selectedVoiceURI={selectedVoiceURI}
              onSelectVoice={setSelectedVoiceURI}
              rate={rate}
              onRateChange={setRate}
              volume={volume}
              onVolumeChange={setVolume}
              autoSpeak={autoSpeak}
              onToggleAutoSpeak={() => setAutoSpeak((v) => !v)}
              speechStatus={speechStatus}
              lastSpokenWord={lastSpokenWord}
              history={spokenHistory}
              onSpeakWord={speak}
              onStopSpeaking={stopSpeaking}
              onClearHistory={() => setSpokenHistory([])}
              onToggleMinimize={() => setVoiceMinimized(true)}
            />
          </div>
        </div>
      )}

      <main className="mx-auto max-w-[1640px] space-y-5 px-4 pt-3 sm:px-6">
        {/* MAIN SECTION:
            LEFT: Simulated Sensor Data (5 flex sensors)
            CENTRE: Large 3D Smart Glove + Finger Articulation & Poses directly below (same width)
            RIGHT: ESP32 Processing Unit + Recognition / Gesture Profile Setup directly below */}
        <section
          aria-label="Primary 3D Smart Glove Workspace"
          className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12"
        >
          {/* LEFT COLUMN: Complete Simulated Sensor Data */}
          <div className="order-2 lg:order-1 lg:col-span-3">
            <SensorReadingsPanel
              liveBends={liveBends}
              sensorRanges={sensorRanges}
              onRangeChange={handleRangeChange}
              onResetRanges={handleResetRanges}
            />
          </div>

          {/* CENTRE COLUMN: Prominent 3D Smart Glove + Finger Controls Directly Below */}
          <div
            ref={gloveSectionRef}
            id="smart-glove-viewer"
            className="order-1 lg:order-2 lg:col-span-6"
          >
            <div className="overflow-hidden rounded-xl border border-white/10 bg-[#080b10] shadow-2xl">
              <div
                className={`relative w-full ${
                  voiceMinimized
                    ? 'h-[430px] sm:h-[510px] lg:h-[550px]'
                    : 'h-[400px] sm:h-[480px] lg:h-[520px]'
                }`}
              >
                <GloveScene
                  fingerBends={fingerBends}
                  animateDemo={animateDemo}
                  cameraPreset={cameraPreset}
                  presetTrigger={presetTrigger}
                  showLabels={showLabels}
                  selectedComponent={selectedComponent}
                  processPulseTrigger={processPulseTrigger}
                  esp32ProcessingStatus={processingStatus}
                  isSpeaking={speechStatus === 'speaking'}
                  demonstratingGestureId={activeDemoGestureId}
                  demoPlaybackState={demoPlaybackState}
                  demoReplayTrigger={demoReplayTrigger}
                  onSelectComponent={setSelectedComponent}
                  onLiveBendsChange={handleLiveBendsChange}
                />

                {/* Active ISL Sign Callout (Compact, Non-Obstructing Corner Tag) */}
                {activeIslSpec && demoPlaybackState !== 'idle' && (
                  <div className="pointer-events-none absolute top-3 left-3 z-10 w-[236px] max-w-[calc(100%-1.5rem)]">
                    <div className="pointer-events-auto rounded-lg border border-sky-400/35 bg-[#0d121a]/92 p-2 shadow-xl">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-mono text-[9px] font-semibold tracking-wider text-sky-400">
                            DEMONSTRATING ISL SIGN
                          </p>
                          <p className="font-display truncate text-xs font-semibold text-white">
                            {activeIslSpec.label}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={handleToggleDemoPlayPause}
                            title={demoPlaybackState === 'playing' ? 'Pause sign' : 'Play sign'}
                            aria-label={demoPlaybackState === 'playing' ? 'Pause sign' : 'Play sign'}
                            className="rounded border border-sky-400/35 bg-sky-500/20 p-1 text-sky-200 hover:bg-sky-500/30 focus-visible:outline-2 focus-visible:outline-sky-400"
                          >
                            {demoPlaybackState === 'playing' ? (
                              <Pause className="h-3 w-3" />
                            ) : (
                              <Play className="h-3 w-3" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={handleReplayDemo}
                            title="Replay sign"
                            aria-label="Replay sign"
                            className="rounded border border-white/12 bg-[#080b10] p-1 text-slate-200 hover:border-sky-400/35 focus-visible:outline-2 focus-visible:outline-sky-400"
                          >
                            <RotateCcw className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={handleResetDemo}
                            title="Reset pose"
                            aria-label="Reset pose"
                            className="rounded border border-white/12 bg-[#080b10] p-1 text-slate-300 hover:text-white focus-visible:outline-2 focus-visible:outline-sky-400"
                          >
                            <Square className="h-3 w-3" />
                          </button>
                        </div>
                      </div>

                      {activeIslSpec.twoHandNote && (
                        <p className="mt-1 text-[10px] leading-snug text-slate-300">
                          {activeIslSpec.twoHandNote}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* Quiet Interaction Hint */}
                {(!activeIslSpec || demoPlaybackState === 'idle') && (
                  <div className="pointer-events-none absolute top-3 right-3 z-10 hidden rounded-md bg-[#080b10]/75 px-2 py-1 text-[11px] text-slate-400 sm:block">
                    Drag to orbit 360° · Scroll to zoom · Click hardware to inspect
                  </div>
                )}
              </div>

              {/* Manual Finger Sliders & Hand Controls Directly Attached Below 3D Glove (Exact Same Width) */}
              <GloveControls
                embedded
                fingerBends={fingerBends}
                liveBends={liveBends}
                onFingerChange={handleFingerChange}
                onOpenHand={handleOpenHand}
                onCloseHand={handleCloseHand}
                onResetFingers={handleResetFingers}
                animateDemo={animateDemo}
                onToggleAnimate={() => {
                  setActiveDemoGestureId(null);
                  setDemoPlaybackState('idle');
                  setAnimateDemo((v) => !v);
                }}
                showLabels={showLabels}
                onToggleLabels={() => setShowLabels((v) => !v)}
                cameraPreset={cameraPreset}
                onSelectPreset={handleSelectPreset}
                collapsed={controlsCollapsed}
                onToggleCollapsed={() => setControlsCollapsed((v) => !v)}
              />
            </div>
          </div>

          {/* RIGHT COLUMN: ESP32 Processing Unit + Collapsible Gesture Recognition Directly Underneath */}
          <div className="order-3 space-y-4 lg:order-3 lg:col-span-3">
            <Esp32ProcessingPanel
              liveBends={liveBends}
              sensorRanges={sensorRanges}
              processingStatus={processingStatus}
              activeStage={activeArchStage}
              processedSnapshot={processedSnapshot}
              recognizedLabel={recognitionResult?.recognizedLabel ?? null}
              onProcessSensorData={handleProcessSensorData}
              onInspectEsp32={handleInspectEsp32}
            />

            <GestureRecognitionPanel
              profiles={gestureProfiles}
              sensorRanges={sensorRanges}
              currentReadings={currentReadings}
              thresholdPct={thresholdPct}
              isRecognizing={isRecognizing}
              recognitionResult={recognitionResult}
              onThresholdChange={setThresholdPct}
              onRecognizeGesture={handleRecognizeGesture}
              onSaveProfile={handleSaveProfile}
              onResetSingleProfile={handleResetSingleProfile}
              onRestoreDemoProfiles={handleRestoreDemoProfiles}
              onPreviewProfileOnGlove={handlePreviewProfileOnGlove}
            />
          </div>
        </section>

        {/* SECONDARY SECTIONS BELOW MAIN VIEW (Normal page-level vertical scrolling) */}
        <section
          aria-label="ESP32 Hardware Information and ISL Gesture Demonstrations"
          className="space-y-4 border-t border-white/8 pt-5"
        >
          {/* Complete ESP32-WROOM-32 Hardware Information Section (Moved into freed space) */}
          <div ref={hardwareSectionRef} id="hardware-details">
            <ComponentInspector
              selectedComponent={selectedComponent ?? 'esp32'}
              onSelectComponent={(id) => setSelectedComponent(id)}
              onClose={selectedComponent ? () => setSelectedComponent(null) : undefined}
            />
          </div>

          {/* Nine Reference ISL Gesture Demonstrations */}
          <IslGestureCardsPanel
            activeGestureId={activeDemoGestureId}
            demoPlaybackState={demoPlaybackState}
            onDemonstrateSign={handleDemonstrateSign}
            onWatchReference={handleWatchReference}
            onTogglePlayPause={handleToggleDemoPlayPause}
            onReplayDemo={handleReplayDemo}
            onResetDemo={handleResetDemo}
          />
        </section>

        {/* Simulation Scope & Disclaimer Footer */}
        <footer className="rounded-xl border border-white/8 bg-[#0b1017] px-4 py-3 text-[11px] leading-relaxed text-slate-400">
          {FINAL_SIMULATION_DISCLAIMER}
        </footer>
      </main>

      {/* Side-by-Side ISL Learning & Comparison Overlay */}
      <LearnIslModal
        isOpen={learnModalOpen}
        selectedGestureId={learnGestureId}
        activeDemoGestureId={activeDemoGestureId}
        demoPlaybackState={demoPlaybackState}
        liveBends={liveBends}
        sensorRanges={sensorRanges}
        profiles={gestureProfiles}
        onSelectGesture={(id) => {
          setLearnGestureId(id);
          handleDemonstrateSign(id);
        }}
        onDemonstrateSign={(id) => {
          setLearnModalOpen(false);
          handleDemonstrateSign(id);
        }}
        onTogglePlayPause={handleToggleDemoPlayPause}
        onReplayDemo={handleReplayDemo}
        onResetDemo={handleResetDemo}
        onClose={() => setLearnModalOpen(false)}
      />
    </div>
  );
}
