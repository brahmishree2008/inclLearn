import type { FingerBendMap, FingerId } from '../types/glove';

export interface SensorRange {
  min: number;
  max: number;
}

export type SensorRangeMap = Record<FingerId, SensorRange>;

export interface SensorChannelMeta {
  id: FingerId;
  sliderLabel: string;
  sensorLabel: string;
  gpioPin: string;
}

export const SENSOR_CHANNELS: SensorChannelMeta[] = [
  { id: 'thumb', sliderLabel: 'Thumb', sensorLabel: 'Thumb Sensor', gpioPin: 'GPIO34' },
  { id: 'index', sliderLabel: 'Index Finger', sensorLabel: 'Index Sensor', gpioPin: 'GPIO35' },
  { id: 'middle', sliderLabel: 'Middle Finger', sensorLabel: 'Middle Sensor', gpioPin: 'GPIO32' },
  { id: 'ring', sliderLabel: 'Ring Finger', sensorLabel: 'Ring Sensor', gpioPin: 'GPIO33' },
  { id: 'pinky', sliderLabel: 'Little Finger', sensorLabel: 'Little Finger Sensor', gpioPin: 'GPIO25' },
];

export const DEFAULT_SENSOR_RANGES: SensorRangeMap = {
  thumb: { min: 520, max: 3180 },
  index: { min: 440, max: 3620 },
  middle: { min: 410, max: 3740 },
  ring: { min: 450, max: 3580 },
  pinky: { min: 500, max: 3360 },
};

export const OPEN_HAND_BENDS: FingerBendMap = {
  thumb: 0.0,
  index: 0.0,
  middle: 0.0,
  ring: 0.0,
  pinky: 0.0,
};

export const CLOSE_HAND_BENDS: FingerBendMap = {
  thumb: 0.88,
  index: 1.0,
  middle: 1.0,
  ring: 1.0,
  pinky: 1.0,
};

/**
 * Computes realistic simulated 12-bit ADC & resistance values from a normalized finger bend [0..1].
 */
export function computeSimulatedSensorValue(bend: number, range: SensorRange): {
  adc: number;
  resistanceKOhm: number;
  angleDeg: number;
  normalized: number;
} {
  const clamped = Math.max(0, Math.min(1, bend));
  // Slight non-linear response typical of carbon-resistive flex strips
  const response = Math.pow(clamped, 1.08);
  const minVal = Math.min(range.min, range.max);
  const maxVal = Math.max(range.min, range.max);
  const adc = Math.round(minVal + response * (maxVal - minVal));
  const resistanceKOhm = Number((12.0 + response * 34.5).toFixed(1));
  const angleDeg = Math.round(clamped * 90);
  return {
    adc,
    resistanceKOhm,
    angleDeg,
    normalized: clamped,
  };
}

/**
 * Inverse mapping from a simulated 12-bit ADC sensor value back to normalized finger bend [0..1].
 */
export function computeBendFromSensorValue(adc: number, range: SensorRange): number {
  const minVal = Math.min(range.min, range.max);
  const maxVal = Math.max(range.min, range.max);
  const span = Math.max(1, maxVal - minVal);
  const ratio = Math.max(0, Math.min(1, (adc - minVal) / span));
  return Number(Math.pow(ratio, 1 / 1.08).toFixed(4));
}
