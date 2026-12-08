import { useEffect, useMemo, useRef, type MutableRefObject, type RefObject } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { FINGER_SPECS } from '../../three/handSpecs';
import type {
  Esp32ProcessingStatus,
  FingerBendMap,
  HardwareComponentId,
} from '../../types/glove';

interface WiringHarnessProps {
  darkJacketMaterial: THREE.MeshStandardMaterial;
  blueTracerMaterial: THREE.MeshStandardMaterial;
  redPowerMaterial: THREE.MeshStandardMaterial;
  isWiringHighlighted: boolean;
  actualBendsRef: RefObject<FingerBendMap>;
  processPulseTrigger: number;
  esp32ProcessingStatus: Esp32ProcessingStatus;
  esp32RxPulseRef: MutableRefObject<number>;
  onSelectComponent: (id: HardwareComponentId) => void;
  onHoverComponent: (id: HardwareComponentId | null) => void;
}

function makeWireTubeWithCurve(
  points: [number, number, number][],
  radius = 0.0075,
  tubularSegs = 28,
): { geometry: THREE.TubeGeometry; curve: THREE.CatmullRomCurve3 } {
  const vecs = points.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
  const curve = new THREE.CatmullRomCurve3(vecs, false, 'catmullrom', 0.45);
  return {
    geometry: new THREE.TubeGeometry(curve, tubularSegs, radius, 8, false),
    curve,
  };
}

export function WiringHarness({
  darkJacketMaterial,
  blueTracerMaterial,
  redPowerMaterial,
  isWiringHighlighted,
  actualBendsRef,
  processPulseTrigger,
  esp32ProcessingStatus,
  esp32RxPulseRef,
  onSelectComponent,
  onHoverComponent,
}: WiringHarnessProps) {
  const pulseMeshRefs = useRef<(THREE.Mesh | null)[]>([]);
  const lastBendsRef = useRef<FingerBendMap>({
    thumb: 0,
    index: 0,
    middle: 0,
    ring: 0,
    pinky: 0,
  });
  const bendsInitializedRef = useRef(false);
  // Two pulse slots per finger wire (5 wires x 2 slots = 10 slots); -1 means inactive
  const pulseProgressRef = useRef<number[]>(new Array(10).fill(-1));
  const lastProcessTriggerRef = useRef(processPulseTrigger);
  const tempPos = useMemo(() => new THREE.Vector3(), []);

  const pulseMaterial = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#7dd3fc',
        toneMapped: false,
      }),
    [],
  );

  const wireGeometries = useMemo(() => {
    const sensorWires: {
      main: THREE.TubeGeometry;
      returnWire: THREE.TubeGeometry;
      curve: THREE.CatmullRomCurve3;
    }[] = [];

    // Compute exact proximal connector boot coordinates for each finger in hand-local space
    const euler = new THREE.Euler();
    const localStart = new THREE.Vector3();
    const localReturn = new THREE.Vector3();

    FINGER_SPECS.forEach((spec, idx) => {
      const d0 = spec.radii[0] * 0.94 + 0.013;
      euler.set(spec.baseRotation[0], spec.baseRotation[1], spec.baseRotation[2], 'XYZ');

      // Signal wire exit from proximal sensor boot
      localStart.set(-0.012, -0.138, d0 + 0.004).applyEuler(euler);
      const sx = spec.basePosition[0] + localStart.x;
      const sy = spec.basePosition[1] + localStart.y;
      const sz = spec.basePosition[2] + localStart.z;

      // Ground/return wire exit
      localReturn.set(0.012, -0.138, d0 + 0.004).applyEuler(euler);
      const rx = spec.basePosition[0] + localReturn.x;
      const ry = spec.basePosition[1] + localReturn.y;
      const rz = spec.basePosition[2] + localReturn.z;

      // Route smoothly across dorsal metacarpal arch -> wrist grommet -> ESP32 left ADC DuPont pins
      const grommetX = -0.10 + idx * 0.048;
      const pinY = -0.53 + (0.115 - idx * 0.027);
      const pinX = -0.125;
      const pinZ = 0.276;

      // Mid-hand dorsal contour height
      const midX = sx * 0.55 + grommetX * 0.45;
      const midY = idx === 0 ? 0.08 : 0.36;
      const midZ = idx === 0 ? 0.185 : 0.214;

      const mainPts: [number, number, number][] = [
        [sx, sy, sz],
        [sx * 0.85 + midX * 0.15, sy - 0.12, Math.max(sz, 0.185)],
        [midX, midY, midZ],
        [grommetX, -0.04, 0.236],
        [pinX - 0.012, (pinY - 0.04) * 0.5, 0.264],
        [pinX, pinY, pinZ],
      ];

      const returnPts: [number, number, number][] = [
        [rx, ry, rz],
        [rx * 0.85 + midX * 0.15, ry - 0.12, Math.max(rz, 0.183)],
        [midX + 0.012, midY, midZ - 0.003],
        [grommetX + 0.011, -0.04, 0.232],
        [pinX + 0.008, (pinY - 0.04) * 0.5, 0.261],
        [pinX + 0.008, pinY, pinZ - 0.003],
      ];

      const mainWire = makeWireTubeWithCurve(mainPts, 0.0068, 30);
      const returnWire = makeWireTubeWithCurve(returnPts, 0.0055, 28);

      sensorWires.push({
        main: mainWire.geometry,
        returnWire: returnWire.geometry,
        curve: mainWire.curve,
      });
    });

    // Battery Power Wires (from Li-Po JST-PH socket beside ESP32 to ESP32 VIN/GND)
    const batPos = makeWireTubeWithCurve(
      [
        [0.305, -0.312, 0.182],
        [0.265, -0.305, 0.242],
        [0.195, -0.445, 0.268],
        [0.128, -0.665, 0.275],
      ],
      0.008,
      24,
    ).geometry;
    const batGnd = makeWireTubeWithCurve(
      [
        [0.295, -0.322, 0.172],
        [0.255, -0.320, 0.234],
        [0.182, -0.460, 0.262],
        [0.124, -0.688, 0.275],
      ],
      0.008,
      24,
    ).geometry;

    // Speaker Audio Wires (from MAX98357A Amp beside ESP32 to ESP32 DAC pins)
    const spkData = makeWireTubeWithCurve(
      [
        [-0.305, -0.368, 0.182],
        [-0.245, -0.365, 0.242],
        [-0.14, -0.435, 0.264],
        [0.08, -0.495, 0.268],
        [0.125, -0.495, 0.275],
      ],
      0.007,
      26,
    ).geometry;
    const spkGnd = makeWireTubeWithCurve(
      [
        [-0.295, -0.378, 0.172],
        [-0.235, -0.378, 0.235],
        [-0.13, -0.450, 0.258],
        [0.08, -0.512, 0.264],
        [0.125, -0.515, 0.275],
      ],
      0.007,
      26,
    ).geometry;

    return { sensorWires, batPos, batGnd, spkData, spkGnd };
  }, []);

  // Trigger simultaneous 5-channel data pulses when "PROCESS SENSOR DATA" is clicked
  useEffect(() => {
    if (processPulseTrigger === lastProcessTriggerRef.current) return;
    lastProcessTriggerRef.current = processPulseTrigger;
    const slots = pulseProgressRef.current;
    for (let i = 0; i < 5; i++) {
      slots[i * 2] = 0;
      // Staggered second packet wave (-0.32 waits briefly before entering wire at 0)
      slots[i * 2 + 1] = -0.32 - i * 0.04;
    }
  }, [processPulseTrigger]);

  useEffect(() => {
    blueTracerMaterial.emissiveIntensity = isWiringHighlighted ? 1.15 : 0.28;
  }, [blueTracerMaterial, isWiringHighlighted]);

  useEffect(() => {
    return () => {
      pulseMaterial.dispose();
      wireGeometries.sensorWires.forEach((w) => {
        w.main.dispose();
        w.returnWire.dispose();
      });
      wireGeometries.batPos.dispose();
      wireGeometries.batGnd.dispose();
      wireGeometries.spkData.dispose();
      wireGeometries.spkGnd.dispose();
    };
  }, [wireGeometries, pulseMaterial]);

  useFrame((_, delta) => {
    const currBends = actualBendsRef.current;
    if (!currBends) return;

    if (!bendsInitializedRef.current) {
      lastBendsRef.current = { ...currBends };
      bendsInitializedRef.current = true;
    }

    const dt = Math.min(delta, 0.05);
    const slots = pulseProgressRef.current;
    const speed = 1.85;

    for (let i = 0; i < FINGER_SPECS.length; i++) {
      const id = FINGER_SPECS[i].id;
      const curr = currBends[id];
      const prev = lastBendsRef.current[id];
      const slotA = i * 2;
      const slotB = i * 2 + 1;

      if (Math.abs(curr - prev) > 0.005) {
        lastBendsRef.current[id] = curr;
        if (slots[slotA] === -1) {
          slots[slotA] = 0;
        } else if (slots[slotA] > 0.36 && slots[slotB] === -1) {
          slots[slotB] = 0;
        }
      }

      if (esp32ProcessingStatus === 'Processing' && slots[slotA] === -1) {
        slots[slotA] = 0;
      }

      for (let s = 0; s < 2; s++) {
        const slotIdx = i * 2 + s;
        const mesh = pulseMeshRefs.current[slotIdx];
        let t = slots[slotIdx];

        if (t === -1) {
          if (mesh) mesh.visible = false;
          continue;
        }

        // Negative values represent staggered delay (strictly < -0.001, avoiding -1 sentinel)
        if (t < 0) {
          t += dt * speed;
          if (t >= 0) {
            t = 0;
          } else if (t > -0.001) {
            t = 0;
          }
          slots[slotIdx] = t;
          if (mesh) mesh.visible = false;
          continue;
        }

        t += dt * speed;
        if (t >= 1) {
          slots[slotIdx] = -1;
          esp32RxPulseRef.current = 1.0;
          if (mesh) mesh.visible = false;
          continue;
        }

        slots[slotIdx] = t;
        if (t > 0.85) {
          esp32RxPulseRef.current = Math.max(esp32RxPulseRef.current, 0.8);
        }

        if (mesh) {
          wireGeometries.sensorWires[i].curve.getPoint(t, tempPos);
          mesh.position.copy(tempPos);
          mesh.visible = true;
        }
      }
    }
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onSelectComponent('wiring');
  };

  const handleOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    onHoverComponent('wiring');
  };

  const handleOut = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    onHoverComponent(null);
  };

  return (
    <group onClick={handleClick} onPointerOver={handleOver} onPointerOut={handleOut}>
      {/* 5 Flex Sensor Wire Pairs */}
      {wireGeometries.sensorWires.map((wire, idx) => (
        <group key={idx}>
          <mesh geometry={wire.main} material={blueTracerMaterial} castShadow />
          <mesh geometry={wire.returnWire} material={darkJacketMaterial} castShadow />
        </group>
      ))}

      {/* Animated Simulated Data Pulses Travelling Toward ESP32 */}
      {Array.from({ length: 10 }, (_, slotIdx) => (
        <mesh
          key={slotIdx}
          ref={(el) => {
            pulseMeshRefs.current[slotIdx] = el;
          }}
          visible={false}
          material={pulseMaterial}
        >
          <sphereGeometry args={[0.0155, 10, 10]} />
        </mesh>
      ))}

      {/* Li-Po Battery Power Lead Pair */}
      <mesh geometry={wireGeometries.batPos} material={redPowerMaterial} castShadow />
      <mesh geometry={wireGeometries.batGnd} material={darkJacketMaterial} castShadow />

      {/* Speaker Audio Output Lead Pair */}
      <mesh geometry={wireGeometries.spkData} material={blueTracerMaterial} castShadow />
      <mesh geometry={wireGeometries.spkGnd} material={darkJacketMaterial} castShadow />
    </group>
  );
}
