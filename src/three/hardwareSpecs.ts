import type { HardwareComponentId, HardwareComponentInfo } from '../types/glove';

export const HARDWARE_COMPONENTS: HardwareComponentInfo[] = [
  {
    id: 'flex-sensors',
    label: 'FLEX SENSOR',
    name: '5× Resistive Flex Sensors',
    purpose: 'Measure bending angles across all five fingers, including the thumb.',
    howItWorks:
      'Thin carbon-resistive ink strips mounted on the back of each finger increase electrical resistance proportionally as the strip bends. Paired with voltage-divider resistors, each joint curl produces a distinct analog voltage.',
    roleInGlove:
      'Captures precise finger posture and flexion levels so Indian Sign Language (ISL) handshapes can be distinguished reliably.',
    anchor: [-0.32, 1.18, 0.11],
    elbow: [-0.64, 1.14, 0.18],
    labelPos: [-0.98, 1.08, 0.22],
  },
  {
    id: 'wiring',
    label: 'Connecting Wires',
    name: 'Dorsal Sensor & Power Wiring Harness',
    purpose: 'Route analog sensor signals and power cleanly from the fingers and modules to the ESP32.',
    howItWorks:
      'Flexible stranded conductors inside dark and cyan-tracer insulation jackets run through stitched dorsal glove channels and terminate in keyed DuPont and JST header plugs.',
    roleInGlove:
      'Maintains reliable electrical continuity without restricting finger movement or snagging during sign gestures.',
    anchor: [0.06, 0.34, 0.22],
    elbow: [0.56, 0.44, 0.28],
    labelPos: [1.06, 0.46, 0.28],
  },
  {
    id: 'esp32',
    label: 'ESP32 Microcontroller',
    name: 'ESP32-WROOM-32 Development Board',
    purpose: 'Serves as the central embedded processing and analog acquisition unit on the upper wrist.',
    howItWorks:
      'Samples all five flex sensor channels through its 12-bit analog-to-digital converter (ADC) GPIO pins, processes normalized posture values in firmware, and drives audio output pins.',
    roleInGlove:
      'Acts as the hardware brain connecting sensor inputs from the hand to the audio synthesis stage.',
    anchor: [0.0, -0.53, 0.29],
    elbow: [0.0, -0.84, 0.48],
    labelPos: [0.0, -1.04, 0.62],
  },
  {
    id: 'battery',
    label: 'Battery',
    name: '3.7V 1200mAh Li-Po Battery Module',
    purpose: 'Supplies portable, rechargeable DC power to the glove electronics.',
    howItWorks:
      'A compact lithium-polymer pouch cell with an integrated protection circuit module (PCM) feeds 3.7V through a 2-pin JST-PH lead to the onboard 3.3V voltage regulator.',
    roleInGlove:
      'Enables completely untethered, wearable operation without external bench power cables.',
    anchor: [0.32, -0.52, 0.16],
    elbow: [0.68, -0.58, 0.24],
    labelPos: [1.10, -0.60, 0.26],
  },
  {
    id: 'speaker',
    label: 'Speaker',
    name: 'Compact Speaker & Amplifier Module',
    purpose: 'Produces audible speech output directly from the wearable wrist assembly.',
    howItWorks:
      'A miniature Class-D amplifier stage boosts microcontroller audio output signals to drive a compact neodymium transducer housed behind a perforated acoustic grille.',
    roleInGlove:
      'Provides the final acoustic output channel so translated signs can be heard aloud by listeners nearby.',
    anchor: [-0.32, -0.52, 0.16],
    elbow: [-0.68, -0.58, 0.24],
    labelPos: [-1.10, -0.60, 0.26],
  },
];

export const HARDWARE_COMPONENT_MAP: Record<HardwareComponentId, HardwareComponentInfo> =
  Object.fromEntries(HARDWARE_COMPONENTS.map((c) => [c.id, c])) as Record<
    HardwareComponentId,
    HardwareComponentInfo
  >;
