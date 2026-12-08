import { useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Pause,
  Play,
  RotateCcw,
  Square,
} from 'lucide-react';
import { ISL_GESTURE_SPECS } from '../../three/islGestures';
import type { DemoPlaybackState, GestureId } from '../../types/glove';
import { IslHandIllustration } from './IslHandIllustration';

interface IslGestureCardsPanelProps {
  activeGestureId: GestureId | null;
  demoPlaybackState: DemoPlaybackState;
  onDemonstrateSign: (id: GestureId) => void;
  onWatchReference: (id: GestureId) => void;
  onTogglePlayPause: () => void;
  onReplayDemo: () => void;
  onResetDemo: () => void;
}

export function IslGestureCardsPanel({
  activeGestureId,
  demoPlaybackState,
  onDemonstrateSign,
  onWatchReference,
  onTogglePlayPause,
  onReplayDemo,
  onResetDemo,
}: IslGestureCardsPanelProps) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      className="w-full rounded-xl border border-white/10 bg-[#0d121a]/95 shadow-2xl"
      aria-label="Indian Sign Language Gesture Demonstrations"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-white/8 px-3.5 py-2.5">
        <div>
          <p className="font-mono text-[10px] font-medium tracking-wider text-sky-400">
            ISL GESTURE DEMONSTRATIONS
          </p>
          <h2 className="font-display text-xs font-semibold text-slate-100">
            Nine Reference Signs · Interactive 3D Cards
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setCollapsed((v) => !v)}
          aria-label={collapsed ? 'Expand ISL Gesture Cards' : 'Collapse ISL Gesture Cards'}
          className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-white/5 hover:text-slate-100 focus-visible:outline-2 focus-visible:outline-sky-400"
        >
          {collapsed ? (
            <ChevronDown className="h-3.5 w-3.5" />
          ) : (
            <ChevronUp className="h-3.5 w-3.5" />
          )}
        </button>
      </div>

      {!collapsed && (
        <div className="space-y-2.5 p-3">
          {/* Active Demonstration Playback Toolbar (Play, Pause, Replay, Reset) */}
          {activeGestureId && demoPlaybackState !== 'idle' && (
            <div className="flex items-center justify-between gap-1.5 rounded-lg border border-sky-400/35 bg-[#0f1926] px-2.5 py-1.5">
              <span className="truncate text-[11px] font-medium text-sky-200">
                {demoPlaybackState === 'playing' ? 'Playing' : 'Paused'}:{' '}
                <strong className="text-white">
                  {ISL_GESTURE_SPECS.find((g) => g.id === activeGestureId)?.label}
                </strong>
              </span>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={onTogglePlayPause}
                  title={demoPlaybackState === 'playing' ? 'Pause demonstration' : 'Play demonstration'}
                  aria-label={demoPlaybackState === 'playing' ? 'Pause demonstration' : 'Play demonstration'}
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
                  onClick={onReplayDemo}
                  title="Replay demonstration"
                  aria-label="Replay demonstration"
                  className="rounded border border-white/12 bg-[#080b10] p-1 text-slate-200 hover:border-sky-400/35 focus-visible:outline-2 focus-visible:outline-sky-400"
                >
                  <RotateCcw className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={onResetDemo}
                  title="Reset hand to neutral"
                  aria-label="Reset hand to neutral"
                  className="rounded border border-white/12 bg-[#080b10] p-1 text-slate-300 hover:text-white focus-visible:outline-2 focus-visible:outline-sky-400"
                >
                  <Square className="h-3 w-3" />
                </button>
              </div>
            </div>
          )}

          {/* Nine Interactive Gesture Cards */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
            {ISL_GESTURE_SPECS.map((gesture) => {
              const isActive = activeGestureId === gesture.id;
              return (
                <div
                  key={gesture.id}
                  className={`flex flex-col justify-between rounded-lg border p-2.5 transition-colors ${
                    isActive
                      ? 'border-sky-400/50 bg-[#0f1926]'
                      : 'border-white/8 bg-[#090d13]'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <IslHandIllustration gestureId={gesture.id} size="sm" />

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1.5">
                        <h3 className="font-display truncate text-xs font-semibold text-slate-100">
                          {gesture.label}
                        </h3>
                        {gesture.requiresTwoHands && (
                          <span className="shrink-0 text-[9px] font-medium text-amber-300">
                            2-Hand Ref
                          </span>
                        )}
                      </div>

                      <p className="mt-1 text-[11px] leading-snug text-slate-400">
                        {gesture.movementDescription}
                      </p>
                    </div>
                  </div>

                  {/* Card Actions: DEMONSTRATE SIGN + WATCH ISL REFERENCE */}
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => onDemonstrateSign(gesture.id)}
                      className={`flex min-w-[120px] flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-md px-2 py-1.5 text-[10px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-sky-400 ${
                        isActive
                          ? 'bg-cyan-400 text-slate-950 hover:bg-cyan-300'
                          : 'bg-sky-500/20 text-sky-200 border border-sky-400/35 hover:bg-sky-500/30'
                      }`}
                    >
                      <Play className="h-3 w-3 shrink-0" />
                      <span>DEMONSTRATE SIGN</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onWatchReference(gesture.id)}
                      className="flex min-w-[120px] flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-md border border-white/12 bg-[#080b10] px-2 py-1.5 text-[10px] font-medium text-slate-200 transition-colors hover:border-sky-400/40 hover:text-sky-200 focus-visible:outline-2 focus-visible:outline-sky-400"
                    >
                      <BookOpen className="h-3 w-3 shrink-0 text-sky-400" />
                      <span>WATCH ISL REFERENCE</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </aside>
  );
}
