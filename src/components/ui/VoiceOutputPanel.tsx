import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Minimize2,
  RotateCcw,
  SlidersHorizontal,
  Square,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { VoiceOption } from '../../hooks/useSpeechSynthesis';
import type {
  GestureRecognitionResult,
  SpeechStatus,
  SpokenHistoryItem,
} from '../../types/glove';

interface VoiceOutputPanelProps {
  recognitionResult: GestureRecognitionResult | null;
  speechSupported: boolean;
  voices: VoiceOption[];
  selectedVoiceURI: string;
  onSelectVoice: (uri: string) => void;
  rate: number;
  onRateChange: (rate: number) => void;
  volume: number;
  onVolumeChange: (volume: number) => void;
  autoSpeak: boolean;
  onToggleAutoSpeak: () => void;
  speechStatus: SpeechStatus;
  lastSpokenWord: string | null;
  history: SpokenHistoryItem[];
  onSpeakWord: (word: string) => void;
  onStopSpeaking: () => void;
  onClearHistory: () => void;
  onToggleMinimize?: () => void;
}

export function VoiceOutputPanel({
  recognitionResult,
  speechSupported,
  voices,
  selectedVoiceURI,
  onSelectVoice,
  rate,
  onRateChange,
  volume,
  onVolumeChange,
  autoSpeak,
  onToggleAutoSpeak,
  speechStatus,
  lastSpokenWord,
  history,
  onSpeakWord,
  onStopSpeaking,
  onClearHistory,
  onToggleMinimize,
}: VoiceOutputPanelProps) {
  const [showSettings, setShowSettings] = useState(false);
  const [historyHeight, setHistoryHeight] = useState<number | null>(null);
  const [resizingHistory, setResizingHistory] = useState(false);
  const historyBoxRef = useRef<HTMLDivElement>(null);
  const historyDragRef = useRef<{ startY: number; origH: number } | null>(null);

  useEffect(() => {
    if (!resizingHistory) return;
    const onMove = (e: PointerEvent) => {
      if (!historyDragRef.current) return;
      const dy = e.clientY - historyDragRef.current.startY;
      setHistoryHeight(Math.max(36, Math.min(200, Math.round(historyDragRef.current.origH + dy))));
    };
    const onUp = () => {
      setResizingHistory(false);
      historyDragRef.current = null;
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [resizingHistory]);

  const isMatched = recognitionResult?.status === 'matched';
  const isUnknown = recognitionResult?.status === 'unknown';
  const activeWord = isMatched ? recognitionResult.recognizedLabel : null;
  const replayTarget = activeWord ?? lastSpokenWord;
  const isSpeaking = speechStatus === 'speaking';

  const statusText = (() => {
    if (!speechSupported || speechStatus === 'unavailable') {
      return 'Browser speech synthesis unavailable';
    }
    if (speechStatus === 'speaking') {
      return `Speaking "${lastSpokenWord ?? activeWord ?? ''}"...`;
    }
    if (speechStatus === 'completed') {
      return `Speech completed (${lastSpokenWord ?? activeWord ?? ''})`;
    }
    if (speechStatus === 'stopped') {
      return 'Speech stopped';
    }
    if (isUnknown) {
      return 'Unknown gesture — voice skipped';
    }
    if (activeWord) {
      return autoSpeak ? 'Auto Speak ready' : 'Ready — click SPEAK to hear word';
    }
    return 'Waiting for recognised gesture';
  })();

  return (
    <section
      className={`w-full rounded-xl border bg-[#0d121a]/95 shadow-2xl transition-colors duration-200 ${
        isSpeaking
          ? 'border-cyan-400/55'
          : isMatched
            ? 'border-emerald-400/35'
            : 'border-white/10'
      }`}
      aria-label="Communication Output and Voice Settings"
    >
      {/* Top Bar: Title + AUTO SPEAK + Voice Settings Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/8 px-3.5 py-2">
        <div className="flex items-center gap-2">
          <div
            className={`flex h-6 w-6 items-center justify-center rounded-md border transition-colors ${
              isSpeaking
                ? 'border-cyan-400/50 bg-cyan-500/20 text-cyan-300'
                : 'border-white/10 bg-[#080b10] text-sky-400'
            }`}
          >
            {speechSupported ? (
              <Volume2 className="h-3.5 w-3.5" />
            ) : (
              <VolumeX className="h-3.5 w-3.5 text-amber-400" />
            )}
          </div>
          <div>
            <p className="font-mono text-[10px] font-medium tracking-wider text-sky-400">
              COMMUNICATION OUTPUT
            </p>
            <p className="text-[11px] text-slate-400">
              Simulated Voice Output · Browser Web Speech
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleAutoSpeak}
            aria-pressed={autoSpeak}
            className={`whitespace-nowrap shrink-0 rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-sky-400 ${
              autoSpeak
                ? 'border-sky-400/50 bg-sky-500/20 text-sky-200'
                : 'border-white/12 bg-[#080b10] text-slate-400 hover:text-slate-200'
            }`}
          >
            AUTO SPEAK: {autoSpeak ? 'ON' : 'OFF'}
          </button>

          <button
            type="button"
            onClick={() => setShowSettings((v) => !v)}
            aria-expanded={showSettings}
            aria-label="Toggle voice settings"
            className={`flex items-center gap-1 whitespace-nowrap shrink-0 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-sky-400 ${
              showSettings
                ? 'border-sky-400/40 bg-sky-500/15 text-sky-200'
                : 'border-white/10 bg-[#080b10] text-slate-300 hover:text-white'
            }`}
          >
            <SlidersHorizontal className="h-3 w-3" />
            <span>Voice</span>
            {showSettings ? (
              <ChevronUp className="h-3 w-3" />
            ) : (
              <ChevronDown className="h-3 w-3" />
            )}
          </button>

          {onToggleMinimize && (
            <button
              type="button"
              onClick={onToggleMinimize}
              aria-label="Minimize Communication Output"
              title="Minimize Communication Output"
              className="flex items-center gap-1 whitespace-nowrap shrink-0 rounded-md border border-white/10 bg-[#080b10] px-2 py-1 text-[11px] font-medium text-slate-300 transition-colors hover:border-sky-400/40 hover:text-white focus-visible:outline-2 focus-visible:outline-sky-400"
            >
              <Minimize2 className="h-3 w-3" />
              <span>Minimize</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Prominent Recognised Word + Action Controls */}
      <div className="space-y-2.5 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Large Recognised Word + Recognition Status */}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-[11px] font-medium">
              {isMatched ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
                  <span className="text-emerald-300">Word Recognised</span>
                </>
              ) : isUnknown ? (
                <>
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                  <span className="text-amber-300">Not Recognised</span>
                </>
              ) : (
                <span className="text-slate-400">No Gesture Recognised Yet</span>
              )}

              {/* Speaking Equalizer Animation while Audio Plays */}
              {isSpeaking && (
                <span
                  className="ml-1 inline-flex h-3.5 items-end gap-0.5"
                  aria-hidden="true"
                >
                  <span
                    className="voice-bar h-3.5 w-0.5 rounded-full bg-cyan-400"
                    style={{ animationDelay: '0ms' }}
                  />
                  <span
                    className="voice-bar h-3.5 w-0.5 rounded-full bg-cyan-300"
                    style={{ animationDelay: '140ms' }}
                  />
                  <span
                    className="voice-bar h-3.5 w-0.5 rounded-full bg-cyan-400"
                    style={{ animationDelay: '280ms' }}
                  />
                  <span
                    className="voice-bar h-3.5 w-0.5 rounded-full bg-sky-300"
                    style={{ animationDelay: '90ms' }}
                  />
                </span>
              )}
            </div>

            <div className="mt-0.5 flex items-baseline gap-2.5">
              <p
                className={`font-display truncate text-2xl font-bold tracking-tight transition-colors duration-200 ${
                  isMatched
                    ? 'text-slate-50'
                    : isUnknown
                      ? 'text-amber-200'
                      : 'text-slate-500'
                }`}
              >
                {recognitionResult
                  ? recognitionResult.recognizedLabel
                  : 'Awaiting Gesture'}
              </p>
              {isMatched && recognitionResult && (
                <span className="font-mono text-xs tabular-nums text-emerald-300/90">
                  {recognitionResult.similarityPct}%
                </span>
              )}
            </div>
          </div>

          {/* Primary Speech Buttons: SPEAK / Replay / STOP */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => activeWord && onSpeakWord(activeWord)}
              disabled={!speechSupported || !activeWord}
              className={`flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-sky-400 ${
                speechSupported && activeWord
                  ? 'bg-emerald-400 text-slate-950 hover:bg-emerald-300'
                  : 'cursor-not-allowed border border-white/8 bg-[#080b10] text-slate-500'
              }`}
            >
              <Volume2 className="h-3.5 w-3.5" />
              <span>SPEAK</span>
            </button>

            <button
              type="button"
              onClick={() => replayTarget && onSpeakWord(replayTarget)}
              disabled={!speechSupported || !replayTarget}
              title="Replay spoken word"
              aria-label="Replay spoken word"
              className={`flex items-center gap-1 whitespace-nowrap shrink-0 rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-sky-400 ${
                speechSupported && replayTarget
                  ? 'border-white/12 bg-[#141a24] text-slate-200 hover:border-sky-400/40 hover:bg-[#1a2230]'
                  : 'cursor-not-allowed border-white/6 bg-[#080b10] text-slate-600'
              }`}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Replay</span>
            </button>

            <button
              type="button"
              onClick={onStopSpeaking}
              disabled={!speechSupported}
              aria-label="Stop speaking"
              className={`flex items-center gap-1 whitespace-nowrap shrink-0 rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-sky-400 ${
                isSpeaking
                  ? 'border-rose-400/50 bg-rose-500/20 text-rose-200 hover:bg-rose-500/30'
                  : speechSupported
                    ? 'border-white/12 bg-[#141a24] text-slate-300 hover:bg-[#1a2230] hover:text-white'
                    : 'cursor-not-allowed border-white/6 bg-[#080b10] text-slate-600'
              }`}
            >
              <Square className="h-3 w-3 fill-current" />
              <span>STOP</span>
            </button>
          </div>
        </div>

        {/* Speech Playback Status Line */}
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span
            className={
              !speechSupported || speechStatus === 'unavailable'
                ? 'text-amber-300'
                : isSpeaking
                  ? 'font-medium text-cyan-300'
                  : speechStatus === 'completed'
                    ? 'text-emerald-300/90'
                    : speechStatus === 'stopped'
                      ? 'text-slate-300'
                      : 'text-slate-400'
            }
          >
            {statusText}
          </span>
          <span className="hidden font-mono text-[10px] text-slate-500 sm:inline">
            No physical speaker connected
          </span>
        </div>

        {/* Collapsible Voice Settings (Voice Selection, Speed, Volume) */}
        {showSettings && (
          <div className="space-y-2.5 rounded-lg border border-white/10 bg-[#080b10] p-2.5">
            <label className="block space-y-1">
              <span className="text-[11px] font-medium text-slate-300">
                Browser Voice
              </span>
              {speechSupported && voices.length > 0 ? (
                <select
                  value={selectedVoiceURI}
                  onChange={(e) => onSelectVoice(e.target.value)}
                  aria-label="Select speech voice"
                  className="w-full rounded-md border border-white/12 bg-[#0d121a] px-2 py-1.5 text-xs text-slate-200 focus:border-sky-400 focus:outline-none"
                >
                  {voices.map((v) => (
                    <option key={v.voiceURI} value={v.voiceURI}>
                      {v.name} ({v.lang})
                    </option>
                  ))}
                </select>
              ) : (
                <p className="rounded-md border border-white/8 bg-[#0d121a] px-2.5 py-1.5 text-[11px] text-slate-400">
                  {speechSupported
                    ? 'Using browser default voice (no voice list exposed).'
                    : 'Voice selection unavailable in this browser.'}
                </p>
              )}
            </label>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-300">Speech Speed</span>
                  <span className="font-mono tabular-nums text-sky-300">
                    {rate.toFixed(1)}x
                  </span>
                </div>
                <input
                  type="range"
                  min={0.6}
                  max={1.6}
                  step={0.1}
                  value={rate}
                  onChange={(e) => onRateChange(Number(e.target.value))}
                  disabled={!speechSupported}
                  aria-label="Speech speed"
                  className="glove-slider h-1.5 w-full cursor-pointer appearance-none rounded-full bg-slate-800 accent-sky-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-300">Volume</span>
                  <span className="font-mono tabular-nums text-sky-300">
                    {Math.round(volume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={volume}
                  onChange={(e) => onVolumeChange(Number(e.target.value))}
                  disabled={!speechSupported}
                  aria-label="Speech volume"
                  className="glove-slider h-1.5 w-full cursor-pointer appearance-none rounded-full bg-slate-800 accent-sky-400"
                />
              </label>
            </div>
          </div>
        )}

        {/* Recent Spoken / Recognised Words History (Last 5, independently resizable) */}
        <div
          ref={historyBoxRef}
          style={historyHeight !== null ? { height: `${historyHeight}px` } : undefined}
          className={`relative border-t border-white/8 pt-2 ${
            historyHeight !== null ? 'overflow-y-auto pr-4' : ''
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium text-slate-400">
                Recent Words:
              </span>
              {history.length === 0 ? (
                <span className="text-[11px] text-slate-500">None yet</span>
              ) : (
                history.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => speechSupported && onSpeakWord(item.word)}
                    disabled={!speechSupported}
                    title={`Click to speak "${item.word}" (${item.timestamp})`}
                    className="rounded-md border border-white/10 bg-[#080b10] px-2 py-0.5 text-[11px] font-medium text-slate-200 transition-colors hover:border-sky-400/40 hover:text-sky-200 focus-visible:outline-2 focus-visible:outline-sky-400"
                  >
                    {item.word}
                  </button>
                ))
              )}
            </div>

            {history.length > 0 && (
              <button
                type="button"
                onClick={onClearHistory}
                className="flex items-center gap-1 whitespace-nowrap shrink-0 rounded-md px-2 py-0.5 text-[11px] font-medium text-slate-400 transition-colors hover:bg-white/5 hover:text-slate-200 focus-visible:outline-2 focus-visible:outline-sky-400"
              >
                <Trash2 className="h-3 w-3" />
                <span>Clear</span>
              </button>
            )}
          </div>

          <div
            role="separator"
            aria-label="Resize recognition history"
            title="Drag vertically to resize recognition history (double-click to reset)"
            onPointerDown={(e) => {
              if (!historyBoxRef.current) return;
              e.preventDefault();
              e.stopPropagation();
              historyDragRef.current = {
                startY: e.clientY,
                origH: historyBoxRef.current.getBoundingClientRect().height,
              };
              setResizingHistory(true);
            }}
            onDoubleClick={() => setHistoryHeight(null)}
            className="mt-1 flex h-2.5 w-full cursor-ns-resize touch-none items-center justify-center text-slate-600 hover:text-sky-400"
          >
            <span className="h-0.5 w-8 rounded-full bg-current" />
          </div>
        </div>
      </div>
    </section>
  );
}
