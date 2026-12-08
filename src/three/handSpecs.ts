import type { CameraPreset, FingerBendMap, FingerSpec } from '../types/glove';

/**
 * Anatomical proportions for an adult human RIGHT hand (1 unit = 10 cm).
 * Coordinate convention:
 *   Origin (0, 0, 0) = center of wrist crease
 *   +Y = distal (toward fingertips)
 *   +Z = dorsal (back of hand, flex sensors, ESP32)
 *   -Z = palmar (palm side)
 *   -X = radial (thumb side)
 *   +X = ulnar (pinky side)
 */
export const FINGER_SPECS: FingerSpec[] = [
  {
    id: 'thumb',
    label: 'Thumb',
    basePosition: [-0.365, 0.30, -0.025],
    // Euler order 'YXZ' or carefully tuned XYZ:
    // Tilt outward toward -X, slight palmar forward lean, pronated so +Z faces (-X, +Z)
    baseRotation: [-0.20, -0.68, 0.60],
    lengths: [0.30, 0.28, 0.24],
    radii: [0.118, 0.096, 0.084, 0.068],
    maxAngles: [0.58, 0.85, 0.95],
    sensorAnchorLocal: [-0.33, 0.24, 0.055],
    pinTargetIndex: 0,
  },
  {
    id: 'index',
    label: 'Index',
    basePosition: [-0.31, 0.98, 0.015],
    baseRotation: [0.02, 0.02, 0.055],
    lengths: [0.42, 0.27, 0.23],
    radii: [0.092, 0.080, 0.070, 0.056],
    maxAngles: [1.35, 1.55, 1.05],
    sensorAnchorLocal: [-0.29, 0.84, 0.165],
    pinTargetIndex: 1,
  },
  {
    id: 'middle',
    label: 'Middle',
    basePosition: [-0.095, 1.015, 0.024],
    baseRotation: [0.01, 0.0, 0.012],
    lengths: [0.47, 0.31, 0.25],
    radii: [0.096, 0.084, 0.074, 0.060],
    maxAngles: [1.38, 1.58, 1.08],
    sensorAnchorLocal: [-0.09, 0.87, 0.180],
    pinTargetIndex: 2,
  },
  {
    id: 'ring',
    label: 'Ring',
    basePosition: [0.13, 0.975, 0.012],
    baseRotation: [0.02, -0.02, -0.035],
    lengths: [0.43, 0.28, 0.235],
    radii: [0.089, 0.077, 0.068, 0.055],
    maxAngles: [1.35, 1.55, 1.05],
    sensorAnchorLocal: [0.12, 0.83, 0.168],
    pinTargetIndex: 3,
  },
  {
    id: 'pinky',
    label: 'Pinky',
    basePosition: [0.34, 0.895, -0.015],
    baseRotation: [0.03, -0.04, -0.095],
    lengths: [0.34, 0.22, 0.195],
    radii: [0.078, 0.068, 0.059, 0.048],
    maxAngles: [1.32, 1.50, 1.02],
    sensorAnchorLocal: [0.31, 0.76, 0.145],
    pinTargetIndex: 4,
  },
];

export const DEFAULT_FINGER_BENDS: FingerBendMap = {
  thumb: 0.08,
  index: 0.06,
  middle: 0.06,
  ring: 0.08,
  pinky: 0.10,
};

export const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 'overview',
    label: '3/4 Studio',
    position: [-2.85, 0.78, 4.75],
    target: [0.0, 0.24, 0.0],
  },
  {
    id: 'back',
    label: 'Back (Sensors)',
    position: [0.05, 0.36, 5.45],
    target: [0.0, 0.24, 0.0],
  },
  {
    id: 'palm',
    label: 'Palm Side',
    position: [-0.08, 0.36, -5.45],
    target: [0.0, 0.24, 0.0],
  },
  {
    id: 'electronics',
    label: 'Wrist ESP32',
    position: [-1.18, -0.32, 2.38],
    target: [0.0, -0.56, 0.12],
  },
];
