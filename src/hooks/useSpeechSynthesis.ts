import { useCallback, useEffect, useRef, useState } from 'react';
import type { SpeechStatus } from '../types/glove';

export interface VoiceOption {
  voiceURI: string;
  name: string;
  lang: string;
}

interface UseSpeechSynthesisReturn {
  isSupported: boolean;
  voices: VoiceOption[];
  selectedVoiceURI: string;
  setSelectedVoiceURI: (uri: string) => void;
  rate: number;
  setRate: (rate: number) => void;
  volume: number;
  setVolume: (volume: number) => void;
  speechStatus: SpeechStatus;
  lastSpokenWord: string | null;
  speak: (text: string) => void;
  stop: () => void;
}

function getSpeechSynthesisSafe(): SpeechSynthesis | null {
  if (
    typeof window === 'undefined' ||
    !('speechSynthesis' in window) ||
    typeof SpeechSynthesisUtterance === 'undefined'
  ) {
    return null;
  }
  return window.speechSynthesis;
}

export function useSpeechSynthesis(): UseSpeechSynthesisReturn {
  const synth = getSpeechSynthesisSafe();
  const isSupported = synth !== null;

  const [voices, setVoices] = useState<VoiceOption[]>([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState<string>('');
  const [rate, setRate] = useState<number>(1.0);
  const [volume, setVolume] = useState<number>(1.0);
  const [speechStatus, setSpeechStatus] = useState<SpeechStatus>(
    isSupported ? 'idle' : 'unavailable',
  );
  const [lastSpokenWord, setLastSpokenWord] = useState<string | null>(null);

  const activeUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const speakDelayTimerRef = useRef<number | null>(null);
  const speakGenerationRef = useRef<number>(0);
  const rawVoicesRef = useRef<SpeechSynthesisVoice[]>([]);

  // Load available browser voices and subscribe to async voiceschanged updates
  useEffect(() => {
    if (!synth) return;

    const refreshVoices = () => {
      const available = synth.getVoices();
      rawVoicesRef.current = available;
      const mapped: VoiceOption[] = available.map((v) => ({
        voiceURI: v.voiceURI,
        name: v.name,
        lang: v.lang,
      }));
      setVoices(mapped);

      setSelectedVoiceURI((prev) => {
        if (prev && available.some((v) => v.voiceURI === prev)) {
          return prev;
        }
        const indianEnglish = available.find((v) => /^en[-_]IN/i.test(v.lang));
        if (indianEnglish) return indianEnglish.voiceURI;
        const english = available.find((v) => /^en/i.test(v.lang));
        if (english) return english.voiceURI;
        const defaultVoice = available.find((v) => v.default);
        return defaultVoice?.voiceURI ?? available[0]?.voiceURI ?? '';
      });
    };

    refreshVoices();
    synth.addEventListener?.('voiceschanged', refreshVoices);

    return () => {
      synth.removeEventListener?.('voiceschanged', refreshVoices);
    };
  }, [synth]);

  // Cancel any ongoing speech on unmount
  useEffect(() => {
    return () => {
      if (speakDelayTimerRef.current !== null) {
        window.clearTimeout(speakDelayTimerRef.current);
        speakDelayTimerRef.current = null;
      }
      activeUtteranceRef.current = null;
      const s = getSpeechSynthesisSafe();
      if (s && (s.speaking || s.pending)) {
        s.cancel();
      }
    };
  }, []);

  const stop = useCallback(() => {
    speakGenerationRef.current += 1;
    if (speakDelayTimerRef.current !== null) {
      window.clearTimeout(speakDelayTimerRef.current);
      speakDelayTimerRef.current = null;
    }
    activeUtteranceRef.current = null;

    const s = getSpeechSynthesisSafe();
    if (!s) {
      setSpeechStatus('unavailable');
      return;
    }

    s.cancel();
    setSpeechStatus('stopped');
  }, []);

  const speak = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;

      const s = getSpeechSynthesisSafe();
      if (!s) {
        setSpeechStatus('unavailable');
        return;
      }

      const generation = ++speakGenerationRef.current;
      if (speakDelayTimerRef.current !== null) {
        window.clearTimeout(speakDelayTimerRef.current);
        speakDelayTimerRef.current = null;
      }

      const wasActive = s.speaking || s.pending;
      if (wasActive) {
        s.cancel();
      }

      const startUtterance = () => {
        if (speakGenerationRef.current !== generation) return;

        try {
          const utterance = new SpeechSynthesisUtterance(trimmed);
          const chosenVoice = rawVoicesRef.current.find(
            (v) => v.voiceURI === selectedVoiceURI,
          );
          if (chosenVoice) {
            utterance.voice = chosenVoice;
            utterance.lang = chosenVoice.lang;
          } else {
            utterance.lang = 'en-IN';
          }

          utterance.rate = Math.max(0.5, Math.min(2.0, rate));
          utterance.volume = Math.max(0, Math.min(1, volume));

          utterance.onstart = () => {
            if (speakGenerationRef.current !== generation) return;
            setSpeechStatus('speaking');
            setLastSpokenWord(trimmed);
          };

          utterance.onend = () => {
            if (speakGenerationRef.current !== generation) return;
            activeUtteranceRef.current = null;
            setSpeechStatus('completed');
          };

          utterance.onerror = (event) => {
            if (speakGenerationRef.current !== generation) return;
            activeUtteranceRef.current = null;
            if (event.error === 'interrupted' || event.error === 'canceled') {
              return;
            }
            setSpeechStatus('stopped');
          };

          // Keep reference alive to prevent premature Chromium GC before onend
          activeUtteranceRef.current = utterance;
          setLastSpokenWord(trimmed);
          setSpeechStatus('speaking');
          s.speak(utterance);
        } catch {
          setSpeechStatus('unavailable');
        }
      };

      // Small micro-delay after cancel() prevents Chromium from dropping the new utterance
      if (wasActive) {
        speakDelayTimerRef.current = window.setTimeout(startUtterance, 45);
      } else {
        startUtterance();
      }
    },
    [selectedVoiceURI, rate, volume],
  );

  return {
    isSupported,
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
    stop,
  };
}
