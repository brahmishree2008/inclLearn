import type {
  FingerId,
  GestureDistanceCandidate,
  GestureId,
  GestureProfile,
  GestureRecognitionResult,
  SensorValueMap,
} from '../types/glove';
import { ISL_GESTURE_SPECS } from './islGestures';
import {
  computeBendFromSensorValue,
  computeSimulatedSensorValue,
  DEFAULT_SENSOR_RANGES,
  SENSOR_CHANNELS,
  type SensorRangeMap,
} from './sensorSimulation';

export const GESTURE_PROFILES_STORAGE_KEY = 'inclusivelearn_gesture_profiles_v2';
export const DEFAULT_SIMILARITY_THRESHOLD_PCT = 75;

export function createDefaultDemoProfiles(
  ranges: SensorRangeMap = DEFAULT_SENSOR_RANGES,
): GestureProfile[] {
  return ISL_GESTURE_SPECS.map((spec) => {
    const values = {} as SensorValueMap;
    for (const ch of SENSOR_CHANNELS) {
      values[ch.id] = computeSimulatedSensorValue(spec.bends[ch.id], ranges[ch.id]).adc;
    }
    return {
      id: spec.id,
      label: spec.label,
      description: spec.handshapeSummary,
      values,
    };
  });
}

export function createSingleDemoProfile(
  id: GestureId,
  ranges: SensorRangeMap = DEFAULT_SENSOR_RANGES,
): GestureProfile {
  const spec = ISL_GESTURE_SPECS.find((s) => s.id === id) ?? ISL_GESTURE_SPECS[0];
  const values = {} as SensorValueMap;
  for (const ch of SENSOR_CHANNELS) {
    values[ch.id] = computeSimulatedSensorValue(spec.bends[ch.id], ranges[ch.id]).adc;
  }
  return {
    id: spec.id,
    label: spec.label,
    description: spec.handshapeSummary,
    values,
  };
}

export function clampProfileValuesToRanges(
  values: SensorValueMap,
  ranges: SensorRangeMap,
): SensorValueMap {
  const clamped = {} as SensorValueMap;
  for (const ch of SENSOR_CHANNELS) {
    const minVal = Math.min(ranges[ch.id].min, ranges[ch.id].max);
    const maxVal = Math.max(ranges[ch.id].min, ranges[ch.id].max);
    const raw = Number.isFinite(values[ch.id]) ? values[ch.id] : minVal;
    clamped[ch.id] = Math.round(Math.max(minVal, Math.min(maxVal, raw)));
  }
  return clamped;
}

export function loadSavedGestureProfiles(
  ranges: SensorRangeMap = DEFAULT_SENSOR_RANGES,
): GestureProfile[] {
  const defaults = createDefaultDemoProfiles(ranges);
  try {
    const raw = window.localStorage.getItem(GESTURE_PROFILES_STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(GESTURE_PROFILES_STORAGE_KEY, JSON.stringify(defaults));
      return defaults;
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return defaults;

    const byId = new Map<string, Record<string, unknown>>();
    for (const item of parsed) {
      if (item && typeof item === 'object' && 'id' in item) {
        const rec = item as Record<string, unknown>;
        if (typeof rec.id === 'string') {
          byId.set(rec.id, rec);
        }
      }
    }

    return defaults.map((def) => {
      const saved = byId.get(def.id);
      if (!saved || !saved.values || typeof saved.values !== 'object') {
        return def;
      }
      const savedVals = saved.values as Record<string, unknown>;
      const candidate = {} as SensorValueMap;
      for (const ch of SENSOR_CHANNELS) {
        const num = Number(savedVals[ch.id]);
        candidate[ch.id] = Number.isFinite(num) ? num : def.values[ch.id];
      }
      return {
        ...def,
        values: clampProfileValuesToRanges(candidate, ranges),
      };
    });
  } catch {
    return defaults;
  }
}

export function saveGestureProfiles(profiles: GestureProfile[]): void {
  try {
    window.localStorage.setItem(GESTURE_PROFILES_STORAGE_KEY, JSON.stringify(profiles));
  } catch {
    // Ignore storage quota or private-browsing errors
  }
}

export function profileToFingerBends(
  profile: GestureProfile,
  ranges: SensorRangeMap,
): Record<FingerId, number> {
  const bends = {} as Record<FingerId, number>;
  for (const ch of SENSOR_CHANNELS) {
    bends[ch.id] = computeBendFromSensorValue(profile.values[ch.id], ranges[ch.id]);
  }
  return bends;
}

/**
 * Compares the current five simulated ADC readings against all nine saved profiles
 * using Euclidean distance and derives a demonstration similarity percentage.
 */
export function recognizeGestureFromReadings(
  inputReadings: SensorValueMap,
  profiles: GestureProfile[],
  ranges: SensorRangeMap,
  thresholdPct: number,
): GestureRecognitionResult {
  const candidates: GestureDistanceCandidate[] = profiles.map((profile) => {
    let rawSumSq = 0;
    let normSumSq = 0;

    for (const ch of SENSOR_CHANNELS) {
      const minVal = Math.min(ranges[ch.id].min, ranges[ch.id].max);
      const maxVal = Math.max(ranges[ch.id].min, ranges[ch.id].max);
      const span = Math.max(1, maxVal - minVal);
      const diff = inputReadings[ch.id] - profile.values[ch.id];
      rawSumSq += diff * diff;
      const normDiff = diff / span;
      normSumSq += normDiff * normDiff;
    }

    const euclideanDistance = Math.round(Math.sqrt(rawSumSq));
    const rmsNormalizedDiff = Math.sqrt(normSumSq / SENSOR_CHANNELS.length);
    const similarityPct = Math.max(
      0,
      Math.min(100, Math.round((1 - rmsNormalizedDiff * 1.6) * 100)),
    );

    return {
      id: profile.id,
      label: profile.label,
      euclideanDistance,
      similarityPct,
      profileValues: { ...profile.values },
    };
  });

  candidates.sort((a, b) => a.euclideanDistance - b.euclideanDistance);
  const best = candidates[0];
  const matchedProfile =
    best && best.similarityPct >= thresholdPct
      ? profiles.find((p) => p.id === best.id) ?? null
      : null;

  return {
    status: matchedProfile ? 'matched' : 'unknown',
    recognizedLabel: matchedProfile ? matchedProfile.label : 'UNKNOWN GESTURE',
    similarityPct: best ? best.similarityPct : 0,
    euclideanDistance: best ? best.euclideanDistance : 0,
    matchedProfile,
    inputReadings: { ...inputReadings },
    thresholdPct,
    candidates,
    timestamp: new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }),
  };
}
