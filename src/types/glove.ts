export type FingerId = 'thumb' | 'index' | 'middle' | 'ring' | 'pinky';

export type FingerBendMap = Record<FingerId, number>;

export type CameraPresetId = 'overview' | 'back' | 'palm' | 'electronics';

export interface FingerSpec {
  id: FingerId;
  label: string;
  basePosition: [number, number, number];
  baseRotation: [number, number, number];
  lengths: [number, number, number]; // [proximal, middle, distal]
  radii: [number, number, number, number]; // [base, pip, dip, tip]
  maxAngles: [number, number, number]; // max flexion radians [mcp, pip, dip]
  sensorAnchorLocal: [number, number, number]; // anchor on dorsal palm for wire origin
  pinTargetIndex: number; // ESP32 header pin index
}

export interface CameraPreset {
  id: CameraPresetId;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
}

export type HardwareComponentId =
  | 'flex-sensors'
  | 'esp32'
  | 'battery'
  | 'wiring'
  | 'speaker';

export interface HardwareComponentInfo {
  id: HardwareComponentId;
  label: string;
  name: string;
  purpose: string;
  howItWorks: string;
  roleInGlove: string;
  anchor: [number, number, number];
  elbow: [number, number, number];
  labelPos: [number, number, number];
}

export type Esp32ProcessingStatus = 'Waiting' | 'Processing' | 'Completed';

export type ArchitectureStage =
  | 'flex-sensors'
  | 'esp32'
  | 'data-processing'
  | 'gesture-recognition'
  | 'recognized-word';

export interface ProcessedSensorSnapshot {
  timestamp: string;
  rawAdc: Record<FingerId, number>;
  normalizedVector: Record<FingerId, number>;
}

export type GestureId =
  | 'hello'
  | 'thank-you'
  | 'yes'
  | 'no'
  | 'water'
  | 'food'
  | 'sorry'
  | 'please'
  | 'help';

export type SensorValueMap = Record<FingerId, number>;

export interface GestureProfile {
  id: GestureId;
  label: string;
  description: string;
  values: SensorValueMap;
}

export interface GestureDistanceCandidate {
  id: GestureId;
  label: string;
  euclideanDistance: number;
  similarityPct: number;
  profileValues: SensorValueMap;
}

export interface GestureRecognitionResult {
  status: 'matched' | 'unknown';
  recognizedLabel: string;
  similarityPct: number;
  euclideanDistance: number;
  matchedProfile: GestureProfile | null;
  inputReadings: SensorValueMap;
  thresholdPct: number;
  candidates: GestureDistanceCandidate[];
  timestamp: string;
}

export type SpeechStatus = 'idle' | 'speaking' | 'completed' | 'stopped' | 'unavailable';

export interface SpokenHistoryItem {
  id: string;
  word: string;
  similarityPct: number;
  timestamp: string;
}

export type IslVerificationStatus = 'verified' | 'approximate';

export type DemoPlaybackState = 'idle' | 'playing' | 'paused';

export interface IslGestureSpec {
  id: GestureId;
  label: string;
  verificationStatus: IslVerificationStatus;
  verificationLabel: string;
  requiresTwoHands: boolean;
  twoHandNote: string | null;
  handshapeSummary: string;
  palmOrientation: string;
  movementDescription: string;
  limitationNote: string;
  referenceSourceName: string;
  referencePortalUrl: string;
  referenceVideoUrl: string;
  bends: FingerBendMap;
}
