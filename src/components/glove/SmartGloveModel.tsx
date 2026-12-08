import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { createSculptedPalmGeometry } from '../../three/handGeometry';
import { FINGER_SPECS } from '../../three/handSpecs';
import { createGloveTextures } from '../../three/textures';
import type {
  DemoPlaybackState,
  Esp32ProcessingStatus,
  FingerBendMap,
  FingerId,
  GestureId,
  HardwareComponentId,
} from '../../types/glove';
import { ComponentLabels } from './ComponentLabels';
import { ElectronicsModules } from './ElectronicsModules';
import { FingerAssembly } from './FingerAssembly';
import { WiringHarness } from './WiringHarness';

interface SmartGloveModelProps {
  fingerBends: FingerBendMap;
  animateDemo: boolean;
  showLabels: boolean;
  selectedComponent: HardwareComponentId | null;
  hoveredComponent: HardwareComponentId | null;
  processPulseTrigger: number;
  esp32ProcessingStatus: Esp32ProcessingStatus;
  isSpeaking: boolean;
  demonstratingGestureId: GestureId | null;
  demoPlaybackState: DemoPlaybackState;
  demoReplayTrigger: number;
  onSelectComponent: (id: HardwareComponentId) => void;
  onHoverComponent: (id: HardwareComponentId | null) => void;
  onLiveBendsChange?: (bends: FingerBendMap) => void;
  labelRefs: RefObject<Partial<Record<HardwareComponentId, HTMLDivElement | null>>>;
}

export function SmartGloveModel({
  fingerBends,
  animateDemo,
  showLabels,
  selectedComponent,
  hoveredComponent,
  processPulseTrigger,
  esp32ProcessingStatus,
  isSpeaking,
  demonstratingGestureId,
  demoPlaybackState,
  demoReplayTrigger,
  onSelectComponent,
  onHoverComponent,
  onLiveBendsChange,
  labelRefs,
}: SmartGloveModelProps) {
  const { gl } = useThree();
  const rootRef = useRef<THREE.Group>(null);
  const gestureGroupRef = useRef<THREE.Group>(null);
  const helpSupportRef = useRef<THREE.Group>(null);
  const demoBendsRef = useRef<FingerBendMap>({ ...fingerBends });
  const actualBendsRef = useRef<FingerBendMap>({ ...fingerBends });
  const lastEmittedRef = useRef<FingerBendMap>({ ...fingerBends });
  const emitElapsedRef = useRef(0);
  const esp32RxPulseRef = useRef(0);
  const gestureTimeRef = useRef(0);
  const neutralSettleRef = useRef(0);
  const prevGestureKeyRef = useRef<string>('idle');
  const gestureTargetRef = useRef({
    px: 0,
    py: 0,
    pz: 0,
    rx: 0,
    ry: 0,
    rz: 0,
  });

  const textures = useMemo(() => {
    const maxAniso = gl.capabilities.getMaxAnisotropy();
    return createGloveTextures(maxAniso);
  }, [gl]);

  useEffect(() => {
    return () => {
      textures.dispose();
    };
  }, [textures]);

  const palmGeometry = useMemo(() => createSculptedPalmGeometry(), []);

  useEffect(() => {
    return () => {
      palmGeometry.dispose();
    };
  }, [palmGeometry]);

  // Calibrated PBR Materials (varied roughness & metalness across adjacent parts)
  const materials = useMemo(() => {
    const fabric = new THREE.MeshStandardMaterial({
      color: '#22262f',
      map: textures.fabricMap,
      bumpMap: textures.fabricBumpMap,
      bumpScale: 0.012,
      roughnessMap: textures.fabricRoughnessMap,
      roughness: 0.88,
      metalness: 0.04,
    });

    const ribbedJoint = new THREE.MeshStandardMaterial({
      color: '#171a21',
      bumpMap: textures.fabricBumpMap,
      bumpScale: 0.018,
      roughness: 0.78,
      metalness: 0.08,
    });

    const siliconeGrip = new THREE.MeshStandardMaterial({
      color: '#12151b',
      bumpMap: textures.gripBumpMap,
      bumpScale: 0.022,
      roughness: 0.62,
      metalness: 0.06,
    });

    const darkPolymer = new THREE.MeshStandardMaterial({
      color: '#181c24',
      roughness: 0.44,
      metalness: 0.16,
    });

    const brushedMetal = new THREE.MeshStandardMaterial({
      color: '#94a3b8',
      roughness: 0.24,
      metalness: 0.90,
    });

    const copper = new THREE.MeshStandardMaterial({
      color: '#d4a34a',
      roughness: 0.22,
      metalness: 0.92,
    });

    const cyanAccent = new THREE.MeshStandardMaterial({
      color: '#0ea5e9',
      emissive: new THREE.Color('#0284c7'),
      emissiveIntensity: 0.9,
      roughness: 0.25,
      metalness: 0.2,
    });

    const darkJacket = new THREE.MeshStandardMaterial({
      color: '#1b2029',
      roughness: 0.52,
      metalness: 0.10,
    });

    const blueTracer = new THREE.MeshStandardMaterial({
      color: '#0f3c5c',
      emissive: new THREE.Color('#0284c7'),
      emissiveIntensity: 0.28,
      roughness: 0.38,
      metalness: 0.18,
    });

    const redPower = new THREE.MeshStandardMaterial({
      color: '#992b2b',
      roughness: 0.42,
      metalness: 0.10,
    });

    const cuffTrim = new THREE.MeshStandardMaterial({
      color: '#11141a',
      roughness: 0.92,
      metalness: 0.02,
    });

    const ghostSupport = new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: new THREE.Color('#0ea5e9'),
      emissiveIntensity: 0.45,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      roughness: 0.4,
      metalness: 0.1,
    });

    return {
      fabric,
      ribbedJoint,
      siliconeGrip,
      darkPolymer,
      brushedMetal,
      copper,
      cyanAccent,
      darkJacket,
      blueTracer,
      redPower,
      cuffTrim,
      ghostSupport,
    };
  }, [textures]);

  useEffect(() => {
    return () => {
      Object.values(materials).forEach((m) => m.dispose());
    };
  }, [materials]);

  // Reset to a brief neutral transition phase when switching or replaying an ISL gesture
  useEffect(() => {
    const key = `${demonstratingGestureId ?? 'none'}-${demoReplayTrigger}`;
    if (key !== prevGestureKeyRef.current) {
      const wasActive = prevGestureKeyRef.current !== 'idle' && !prevGestureKeyRef.current.startsWith('none-');
      prevGestureKeyRef.current = key;
      gestureTimeRef.current = 0;
      neutralSettleRef.current = demonstratingGestureId && wasActive ? 0.24 : 0;
    }
  }, [demonstratingGestureId, demoReplayTrigger]);

  // Subtle living posture & smooth demo finger-wave animation when enabled
  const setLiveBend = (id: FingerId, v: number) => {
    demoBendsRef.current[id] = v;
  };

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.getElapsedTime();
    if (animateDemo) {
      // Natural sequential finger flexion demonstration wave
      const ids: FingerId[] = ['thumb', 'index', 'middle', 'ring', 'pinky'];
      ids.forEach((id, idx) => {
        const phase = t * 1.45 - idx * 0.55;
        const wave = 0.5 - 0.5 * Math.cos(phase);
        const eased = wave * wave * (3 - 2 * wave);
        setLiveBend(id, 0.06 + eased * 0.86);
      });
    } else {
      setLiveBend('thumb', fingerBends.thumb);
      setLiveBend('index', fingerBends.index);
      setLiveBend('middle', fingerBends.middle);
      setLiveBend('ring', fingerBends.ring);
      setLiveBend('pinky', fingerBends.pinky);
    }

    // Emit live synchronized bends to sensor readout panel (~30Hz while fingers are moving)
    emitElapsedRef.current += delta;
    if (onLiveBendsChange && emitElapsedRef.current >= 0.032) {
      const curr = actualBendsRef.current;
      const prev = lastEmittedRef.current;
      const changed =
        Math.abs(curr.thumb - prev.thumb) > 0.0004 ||
        Math.abs(curr.index - prev.index) > 0.0004 ||
        Math.abs(curr.middle - prev.middle) > 0.0004 ||
        Math.abs(curr.ring - prev.ring) > 0.0004 ||
        Math.abs(curr.pinky - prev.pinky) > 0.0004;
      if (changed) {
        emitElapsedRef.current = 0;
        lastEmittedRef.current = { ...curr };
        onLiveBendsChange({ ...curr });
      }
    }

    // Very subtle natural hand hover micro-poise
    if (rootRef.current) {
      rootRef.current.position.y = -0.15 + Math.sin(t * 1.1) * 0.012;
    }

    // Distinct ISL wrist/palm orientation & movement choreography
    const target = gestureTargetRef.current;
    if (demonstratingGestureId && demoPlaybackState !== 'idle') {
      if (neutralSettleRef.current > 0) {
        neutralSettleRef.current = Math.max(0, neutralSettleRef.current - dt);
        target.px = 0;
        target.py = 0;
        target.pz = 0;
        target.rx = 0;
        target.ry = 0;
        target.rz = 0;
      } else {
        if (demoPlaybackState === 'playing') {
          gestureTimeRef.current += dt;
        }
        const gt = gestureTimeRef.current;

        switch (demonstratingGestureId) {
          case 'hello': {
            const wave = Math.sin(gt * 4.2);
            target.px = wave * 0.14;
            target.py = 0.18;
            target.pz = 0.04;
            target.rx = 0.05;
            target.ry = 2.55;
            target.rz = -0.16 + wave * 0.26;
            break;
          }
          case 'thank-you': {
            const arc = 0.5 - 0.5 * Math.cos(gt * 2.3);
            target.px = 0.04;
            target.py = 0.22 - arc * 0.26;
            target.pz = -0.16 + arc * 0.48;
            target.rx = -0.22 + arc * 0.85;
            target.ry = 0.42 + arc * 0.55;
            target.rz = 0.06;
            break;
          }
          case 'yes': {
            const nod = 0.5 - 0.5 * Math.cos(gt * 5.0);
            target.px = 0;
            target.py = 0.12 - nod * 0.08;
            target.pz = 0.06 + nod * 0.10;
            target.rx = -0.12 - nod * 0.52;
            target.ry = 0.52;
            target.rz = 0.04;
            break;
          }
          case 'no': {
            const shake = Math.sin(gt * 5.4);
            target.px = shake * 0.16;
            target.py = 0.08;
            target.pz = 0.06;
            target.rx = 0.04;
            target.ry = 2.48 + shake * 0.42;
            target.rz = shake * 0.14;
            break;
          }
          case 'water': {
            const tap = 0.5 - 0.5 * Math.cos(gt * 4.6);
            target.px = -0.06;
            target.py = 0.16 + tap * 0.05;
            target.pz = -0.08 - tap * 0.12;
            target.rx = -0.14 - tap * 0.28;
            target.ry = 1.05;
            target.rz = 0.16;
            break;
          }
          case 'food': {
            const bite = 0.5 - 0.5 * Math.cos(gt * 4.0);
            target.px = -0.04;
            target.py = 0.08 + bite * 0.16;
            target.pz = 0.06 - bite * 0.22;
            target.rx = -0.22 - bite * 0.38;
            target.ry = 0.72;
            target.rz = 0.20;
            break;
          }
          case 'sorry': {
            const angle = gt * 3.4;
            target.px = Math.cos(angle) * 0.15;
            target.py = 0.05 + Math.sin(angle) * 0.15;
            target.pz = -0.04;
            target.rx = -0.12;
            target.ry = 0.22;
            target.rz = Math.cos(angle) * 0.10;
            break;
          }
          case 'please': {
            const angle = gt * 2.7;
            target.px = Math.cos(angle) * 0.17;
            target.py = 0.04 + Math.sin(angle) * 0.11;
            target.pz = -0.04 + Math.sin(angle) * 0.04;
            target.rx = -0.16;
            target.ry = 0.34;
            target.rz = -0.08;
            break;
          }
          case 'help': {
            const lift = 0.5 - 0.5 * Math.cos(gt * 2.8);
            target.px = 0.02;
            target.py = 0.02 + lift * 0.28;
            target.pz = 0.04;
            target.rx = -0.06 + lift * 0.10;
            target.ry = 0.65;
            target.rz = 0.05;
            break;
          }
        }
      }
    } else {
      target.px = 0;
      target.py = 0;
      target.pz = 0;
      target.rx = 0;
      target.ry = 0;
      target.rz = 0;
    }

    if (gestureGroupRef.current) {
      const g = gestureGroupRef.current;
      const dampRate = neutralSettleRef.current > 0 ? 12 : 7.5;
      g.position.x = THREE.MathUtils.damp(g.position.x, target.px, dampRate, dt);
      g.position.y = THREE.MathUtils.damp(g.position.y, target.py, dampRate, dt);
      g.position.z = THREE.MathUtils.damp(g.position.z, target.pz, dampRate, dt);
      g.rotation.x = THREE.MathUtils.damp(g.rotation.x, target.rx, dampRate, dt);
      g.rotation.y = THREE.MathUtils.damp(g.rotation.y, target.ry, dampRate, dt);
      g.rotation.z = THREE.MathUtils.damp(g.rotation.z, target.rz, dampRate, dt);
    }

    if (helpSupportRef.current) {
      const targetY = -0.62 + target.py * 0.55;
      helpSupportRef.current.position.y = THREE.MathUtils.damp(
        helpSupportRef.current.position.y,
        targetY,
        7.5,
        dt,
      );
    }
  });

  const isSensorHighlighted =
    selectedComponent === 'flex-sensors' || hoveredComponent === 'flex-sensors';
  const isWiringHighlighted =
    selectedComponent === 'wiring' || hoveredComponent === 'wiring';

  return (
    <group ref={rootRef} position={[0, -0.15, 0]}>
      <group ref={gestureGroupRef}>
        {/* Sculpted Anatomical Palm + Forearm Gauntlet */}
        <mesh geometry={palmGeometry} material={materials.fabric} castShadow receiveShadow />

      {/* Forearm Gauntlet Elasticated Ribbed Hem & Inner Seal */}
      <mesh
        position={[0, -1.21, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        scale={[1.0, 0.67, 1.0]}
        material={materials.cuffTrim}
        castShadow
      >
        <torusGeometry args={[0.39, 0.028, 12, 42]} />
      </mesh>
      <mesh
        position={[0, -1.215, 0]}
        scale={[0.37, 0.02, 0.24]}
        material={materials.cuffTrim}
      >
        <cylinderGeometry args={[1, 1, 1, 32]} />
      </mesh>

      {/* Dorsal Stitched Cable Routing Bridge on Back of Hand (+Z) */}
      <group position={[0, 0.30, 0.192]}>
        <mesh material={materials.darkPolymer} castShadow receiveShadow>
          <boxGeometry args={[0.36, 0.075, 0.026]} />
        </mesh>
        <mesh position={[0, 0, 0.014]} material={materials.cyanAccent}>
          <boxGeometry args={[0.28, 0.008, 0.006]} />
        </mesh>
      </group>

      {/* Dorsal Metacarpal Protective Knuckle Trim Strip */}
      <mesh
        position={[0.01, 0.87, 0.155]}
        rotation={[0.08, 0, -0.08]}
        scale={[1.0, 0.24, 0.25]}
        material={materials.ribbedJoint}
        castShadow
      >
        <boxGeometry args={[0.74, 0.32, 0.16]} />
      </mesh>

      {/* Palmar Side (-Z): Textured Hex-Silicone Anti-Slip Grip Pads */}
      <group>
        {/* Distal Metacarpal Palm Grip Pad */}
        <mesh
          position={[0.02, 0.77, -0.178]}
          rotation={[0.08, 0, -0.06]}
          scale={[1.0, 0.42, 0.18]}
          material={materials.siliconeGrip}
          receiveShadow
        >
          <sphereGeometry args={[0.32, 24, 16]} />
        </mesh>
        {/* Thenar (Thumb Base) Silicone Grip Pad */}
        <mesh
          position={[-0.19, 0.35, -0.205]}
          rotation={[0.14, 0.32, 0.38]}
          scale={[0.85, 1.15, 0.25]}
          material={materials.siliconeGrip}
          receiveShadow
        >
          <sphereGeometry args={[0.19, 20, 16]} />
        </mesh>
        {/* Hypothenar (Pinky Heel) Silicone Grip Pad */}
        <mesh
          position={[0.21, 0.37, -0.182]}
          rotation={[0.10, -0.28, -0.15]}
          scale={[0.68, 1.25, 0.22]}
          material={materials.siliconeGrip}
          receiveShadow
        >
          <sphereGeometry args={[0.17, 20, 16]} />
        </mesh>
      </group>

      {/* Five Articulated Fingers + Dynamically Flexing Dorsal Sensors */}
      {FINGER_SPECS.map((spec) => (
        <FingerAssembly
          key={spec.id}
          spec={spec}
          targetBend={fingerBends[spec.id]}
          animateDemo={animateDemo}
          demoBendsRef={demoBendsRef}
          actualBendsRef={actualBendsRef}
          textures={textures}
          fabricMaterial={materials.fabric}
          ribbedJointMaterial={materials.ribbedJoint}
          siliconeGripMaterial={materials.siliconeGrip}
          copperMaterial={materials.copper}
          darkPolymerMaterial={materials.darkPolymer}
          cyanAccentMaterial={materials.cyanAccent}
          isSensorHighlighted={isSensorHighlighted}
          onSelectComponent={onSelectComponent}
          onHoverComponent={onHoverComponent}
        />
      ))}

      {/* Wrist Electronics: ESP32, Li-Po Battery, Compact Speaker, Mounting Straps */}
      <ElectronicsModules
        textures={textures}
        darkPolymerMaterial={materials.darkPolymer}
        brushedMetalMaterial={materials.brushedMetal}
        copperMaterial={materials.copper}
        cyanAccentMaterial={materials.cyanAccent}
        selectedComponent={selectedComponent}
        hoveredComponent={hoveredComponent}
        esp32ProcessingStatus={esp32ProcessingStatus}
        esp32RxPulseRef={esp32RxPulseRef}
        isSpeaking={isSpeaking}
        onSelectComponent={onSelectComponent}
        onHoverComponent={onHoverComponent}
      />

      {/* Complete Physical Wiring Harness */}
      <WiringHarness
        darkJacketMaterial={materials.darkJacket}
        blueTracerMaterial={materials.blueTracer}
        redPowerMaterial={materials.redPower}
        isWiringHighlighted={isWiringHighlighted}
        actualBendsRef={actualBendsRef}
        processPulseTrigger={processPulseTrigger}
        esp32ProcessingStatus={esp32ProcessingStatus}
        esp32RxPulseRef={esp32RxPulseRef}
        onSelectComponent={onSelectComponent}
        onHoverComponent={onHoverComponent}
      />
      </group>

      {/* Translucent Two-Hand Supporting Palm Reference (shown only for two-handed ISL Help sign) */}
      {demonstratingGestureId === 'help' && demoPlaybackState !== 'idle' && (
        <group
          ref={helpSupportRef}
          position={[0.05, -0.62, 0.02]}
          rotation={[Math.PI * 0.48, 0.15, -Math.PI * 0.42]}
          scale={[0.88, 0.72, 0.78]}
        >
          <mesh geometry={palmGeometry} material={materials.ghostSupport} />
        </group>
      )}

      {/* Toggleable 3D Callout Labels with Connecting Lines */}
      <ComponentLabels
        visible={showLabels}
        selectedComponent={selectedComponent}
        hoveredComponent={hoveredComponent}
        labelRefs={labelRefs}
      />
    </group>
  );
}
