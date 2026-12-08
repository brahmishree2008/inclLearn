import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import type { GloveTextures } from '../../three/textures';
import type { Esp32ProcessingStatus, HardwareComponentId } from '../../types/glove';

interface ElectronicsModulesProps {
  textures: GloveTextures;
  darkPolymerMaterial: THREE.MeshStandardMaterial;
  brushedMetalMaterial: THREE.MeshStandardMaterial;
  copperMaterial: THREE.MeshStandardMaterial;
  cyanAccentMaterial: THREE.MeshStandardMaterial;
  selectedComponent: HardwareComponentId | null;
  hoveredComponent: HardwareComponentId | null;
  esp32ProcessingStatus: Esp32ProcessingStatus;
  esp32RxPulseRef: MutableRefObject<number>;
  isSpeaking: boolean;
  onSelectComponent: (id: HardwareComponentId) => void;
  onHoverComponent: (id: HardwareComponentId | null) => void;
}

export function ElectronicsModules({
  textures,
  darkPolymerMaterial,
  brushedMetalMaterial,
  copperMaterial,
  cyanAccentMaterial,
  selectedComponent,
  hoveredComponent,
  esp32ProcessingStatus,
  esp32RxPulseRef,
  isSpeaking,
  onSelectComponent,
  onHoverComponent,
}: ElectronicsModulesProps) {
  const pinsMeshRef = useRef<THREE.InstancedMesh>(null);
  const esp32LightRef = useRef<THREE.PointLight>(null);

  const materials = useMemo(() => {
    const pcb = new THREE.MeshStandardMaterial({
      map: textures.pcbMap,
      roughness: 0.42,
      metalness: 0.35,
      emissive: new THREE.Color('#0284c7'),
      emissiveIntensity: 0,
    });
    const rfShield = new THREE.MeshStandardMaterial({
      map: textures.rfShieldMap,
      roughness: 0.26,
      metalness: 0.88,
    });
    const batteryLabel = new THREE.MeshStandardMaterial({
      map: textures.batteryLabelMap,
      roughness: 0.35,
      metalness: 0.45,
      emissive: new THREE.Color('#0284c7'),
      emissiveIntensity: 0,
    });
    const speakerGrille = new THREE.MeshStandardMaterial({
      map: textures.speakerGrilleMap,
      roughness: 0.45,
      metalness: 0.65,
      emissive: new THREE.Color('#0284c7'),
      emissiveIntensity: 0,
    });
    const icChip = new THREE.MeshStandardMaterial({
      color: '#111419',
      roughness: 0.35,
      metalness: 0.15,
    });
    const jstWhite = new THREE.MeshStandardMaterial({
      color: '#d8dee9',
      roughness: 0.45,
      metalness: 0.05,
    });
    const strap = new THREE.MeshStandardMaterial({
      color: '#171a22',
      roughness: 0.86,
      metalness: 0.04,
    });
    const ledBlue = new THREE.MeshStandardMaterial({
      color: '#7dd3fc',
      emissive: new THREE.Color('#0ea5e9'),
      emissiveIntensity: 2.2,
      roughness: 0.15,
      metalness: 0.1,
    });
    const highlightAccent = new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: new THREE.Color('#0ea5e9'),
      emissiveIntensity: 1.85,
      roughness: 0.2,
      metalness: 0.2,
    });
    const esp32RailAccent = new THREE.MeshStandardMaterial({
      color: '#0ea5e9',
      emissive: new THREE.Color('#0ea5e9'),
      emissiveIntensity: 0.9,
      roughness: 0.22,
      metalness: 0.2,
    });
    const speakerBezelAccent = new THREE.MeshStandardMaterial({
      color: '#0ea5e9',
      emissive: new THREE.Color('#0ea5e9'),
      emissiveIntensity: 0.9,
      roughness: 0.22,
      metalness: 0.2,
    });
    return {
      pcb,
      rfShield,
      batteryLabel,
      speakerGrille,
      icChip,
      jstWhite,
      strap,
      ledBlue,
      highlightAccent,
      esp32RailAccent,
      speakerBezelAccent,
    };
  }, [textures]);

  const isActive = (id: HardwareComponentId) =>
    selectedComponent === id || hoveredComponent === id;

  useEffect(() => {
    materials.batteryLabel.emissiveIntensity = isActive('battery') ? 0.38 : 0.0;
  }, [materials, selectedComponent, hoveredComponent]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    esp32RxPulseRef.current = THREE.MathUtils.damp(esp32RxPulseRef.current, 0, 5.2, dt);

    const t = state.clock.getElapsedTime();
    const statusBoost =
      esp32ProcessingStatus === 'Processing'
        ? 0.85 + 0.15 * Math.sin(t * 14)
        : esp32ProcessingStatus === 'Completed'
          ? 0.26
          : 0;

    const rxLevel = Math.min(1.0, Math.max(esp32RxPulseRef.current, statusBoost));
    const selectedBoost = selectedComponent === 'esp32' || hoveredComponent === 'esp32' ? 0.42 : 0;

    materials.pcb.emissiveIntensity = Math.max(selectedBoost, rxLevel * 0.58);
    materials.ledBlue.emissiveIntensity = 1.6 + rxLevel * 3.2;
    materials.esp32RailAccent.emissiveIntensity = 0.9 + Math.max(selectedBoost * 1.8, rxLevel * 2.3);

    const speakerActive = selectedComponent === 'speaker' || hoveredComponent === 'speaker';
    const speakWave = isSpeaking ? 0.55 + 0.45 * Math.sin(t * 16) : 0;
    materials.speakerGrille.emissiveIntensity = Math.max(speakerActive ? 0.42 : 0, speakWave * 0.48);
    materials.speakerBezelAccent.emissiveIntensity = 0.9 + Math.max(speakerActive ? 0.95 : 0, speakWave * 1.9);

    if (esp32LightRef.current) {
      esp32LightRef.current.intensity = 0.45 + rxLevel * 1.45;
    }
  });

  useEffect(() => {
    return () => {
      Object.values(materials).forEach((m) => m.dispose());
    };
  }, [materials]);

  const bindInteractive = (id: HardwareComponentId) => ({
    onClick: (e: ThreeEvent<MouseEvent>) => {
      e.stopPropagation();
      onSelectComponent(id);
    },
    onPointerOver: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation();
      onHoverComponent(id);
    },
    onPointerOut: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation();
      onHoverComponent(null);
    },
  });

  // Populate 32 gold-plated GPIO header pins via InstancedMesh (2 rails x 16 pins)
  useEffect(() => {
    const mesh = pinsMeshRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    let idx = 0;
    for (let side = 0; side < 2; side++) {
      const x = side === 0 ? -0.125 : 0.125;
      for (let i = 0; i < 16; i++) {
        const y = 0.19 - i * 0.0255;
        dummy.position.set(x, y, 0.016);
        dummy.rotation.set(Math.PI / 2, 0, 0);
        dummy.updateMatrix();
        mesh.setMatrixAt(idx++, dummy.matrix);
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, []);

  return (
    <group>
      {/* 1. WRIST HARDWARE MOUNTING STRAPS (Wrap 360 around forearm cuff, visible on palm side too) */}
      {[
        { y: -0.34, rx: 0.355, rz: 0.225 },
        { y: -0.74, rx: 0.382, rz: 0.248 },
      ].map((s, idx) => (
        <group key={idx} position={[0, s.y, 0]}>
          {/* Continuous elliptical tactical strap */}
          <mesh
            rotation={[Math.PI / 2, 0, 0]}
            scale={[s.rx / 0.35, s.rz / 0.35, 1]}
            material={materials.strap}
            castShadow
            receiveShadow
          >
            <torusGeometry args={[0.352, 0.022, 12, 48]} />
          </mesh>
          {/* Palmar anodized aluminum strap buckle (-Z side) */}
          <group position={[0, 0, -s.rz - 0.016]}>
            <mesh material={brushedMetalMaterial} castShadow>
              <boxGeometry args={[0.16, 0.064, 0.024]} />
            </mesh>
            <mesh position={[0, 0, -0.008]} material={darkPolymerMaterial}>
              <boxGeometry args={[0.11, 0.044, 0.016]} />
            </mesh>
          </group>
        </group>
      ))}

      {/* Dorsal Cable Conduit / Grommet Bridge at Wrist Crease */}
      <group position={[0, -0.04, 0.218]}>
        <mesh material={darkPolymerMaterial} castShadow receiveShadow>
          <boxGeometry args={[0.32, 0.072, 0.044]} />
        </mesh>
        <mesh position={[0, 0, 0.021]} material={cyanAccentMaterial}>
          <boxGeometry args={[0.26, 0.009, 0.007]} />
        </mesh>
      </group>

      {/* 2. ESP32 DEVELOPMENT BOARD MODULE (Upper Dorsal Wrist, +Z) */}
      <group
        position={[0, -0.53, 0.244]}
        rotation={[-0.03, 0, 0]}
        {...bindInteractive('esp32')}
      >
        {/* Contoured 3D-Printed Mounting Cradle Bracket */}
        <mesh position={[0, 0, -0.018]} material={darkPolymerMaterial} castShadow receiveShadow>
          <boxGeometry args={[0.35, 0.62, 0.028]} />
        </mesh>
        {/* Subtle electric-blue cradle perimeter accent rails (brighten on ESP32 data reception) */}
        <mesh
          position={[-0.172, 0, -0.012]}
          material={isActive('esp32') ? materials.highlightAccent : materials.esp32RailAccent}
        >
          <boxGeometry args={[0.007, 0.56, 0.012]} />
        </mesh>
        <mesh
          position={[0.172, 0, -0.012]}
          material={isActive('esp32') ? materials.highlightAccent : materials.esp32RailAccent}
        >
          <boxGeometry args={[0.007, 0.56, 0.012]} />
        </mesh>

        {/* 4 Corner M2 Brass/Steel Standoffs + Screws */}
        {[
          [-0.145, 0.265],
          [0.145, 0.265],
          [-0.145, -0.265],
          [0.145, -0.265],
        ].map(([sx, sy], i) => (
          <group key={i} position={[sx, sy, 0.002]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} material={brushedMetalMaterial}>
              <cylinderGeometry args={[0.013, 0.013, 0.024, 6]} />
            </mesh>
            <mesh position={[0, 0, 0.013]} rotation={[Math.PI / 2, 0, 0]} material={copperMaterial}>
              <cylinderGeometry args={[0.009, 0.009, 0.006, 10]} />
            </mesh>
          </group>
        ))}

        {/* Main ESP32 DevKit PCB */}
        <mesh position={[0, 0, 0.006]} material={materials.pcb} castShadow receiveShadow>
          <boxGeometry args={[0.305, 0.56, 0.016]} />
        </mesh>

        {/* ESP-WROOM-32 Metallic RF Shield Can (Distal-Center) */}
        <mesh position={[0, 0.115, 0.029]} material={materials.rfShield} castShadow receiveShadow>
          <boxGeometry args={[0.178, 0.195, 0.032]} />
        </mesh>
        {/* RF Module Sub-PCB base */}
        <mesh position={[0, 0.142, 0.018]} material={materials.icChip}>
          <boxGeometry args={[0.188, 0.255, 0.008]} />
        </mesh>

        {/* CP2102 USB-to-UART Bridge QFN Chip */}
        <mesh position={[0, -0.105, 0.021]} material={materials.icChip} castShadow>
          <boxGeometry args={[0.062, 0.062, 0.014]} />
        </mesh>

        {/* AMS1117 3.3V Voltage Regulator + Heatsink Tab */}
        <mesh position={[-0.065, -0.185, 0.021]} material={materials.icChip} castShadow>
          <boxGeometry args={[0.048, 0.068, 0.015]} />
        </mesh>
        <mesh position={[-0.065, -0.222, 0.019]} material={brushedMetalMaterial}>
          <boxGeometry args={[0.038, 0.016, 0.012]} />
        </mesh>

        {/* USB-C / Micro-USB Stainless Steel Port (Proximal -Y edge) */}
        <group position={[0, -0.268, 0.026]}>
          <mesh material={brushedMetalMaterial} castShadow>
            <boxGeometry args={[0.088, 0.056, 0.028]} />
          </mesh>
          <mesh position={[0, -0.024, 0]} material={materials.icChip}>
            <boxGeometry args={[0.070, 0.012, 0.018]} />
          </mesh>
        </group>

        {/* Tactile Micro-Switches: EN (Reset) & BOOT */}
        {[-0.068, 0.068].map((bx, i) => (
          <group key={i} position={[bx, -0.238, 0.020]}>
            <mesh material={brushedMetalMaterial}>
              <boxGeometry args={[0.034, 0.028, 0.012]} />
            </mesh>
            <mesh position={[0, 0, 0.009]} rotation={[Math.PI / 2, 0, 0]} material={materials.icChip}>
              <cylinderGeometry args={[0.009, 0.009, 0.008, 12]} />
            </mesh>
          </group>
        ))}

        {/* Power & Telemetry Status LED + Subtle Blue Hardware Glow */}
        <mesh position={[0.068, -0.165, 0.020]} material={materials.ledBlue}>
          <boxGeometry args={[0.016, 0.012, 0.010]} />
        </mesh>
        <pointLight ref={esp32LightRef} position={[0, -0.14, 0.14]} color="#38bdf8" intensity={0.45} distance={1.1} decay={2} />

        {/* Dual 16-Pin Header Black Polymer Strips */}
        <mesh position={[-0.125, -0.001, 0.019]} material={materials.icChip}>
          <boxGeometry args={[0.026, 0.415, 0.014]} />
        </mesh>
        <mesh position={[0.125, -0.001, 0.019]} material={materials.icChip}>
          <boxGeometry args={[0.026, 0.415, 0.014]} />
        </mesh>

        {/* 32 Gold-Plated GPIO Pins (Instanced) */}
        <instancedMesh ref={pinsMeshRef} args={[undefined, undefined, 32]}>
          <cylinderGeometry args={[0.0042, 0.0042, 0.024, 6]} />
          <meshStandardMaterial color="#e0b252" roughness={0.22} metalness={0.92} />
        </instancedMesh>

        {/* 5 Female DuPont Connector Housings plugged onto Left ADC Pins (G34..G25) */}
        {[0, 1, 2, 3, 4].map((idx) => (
          <group key={idx} position={[-0.125, 0.115 - idx * 0.027, 0.030]}>
            <mesh material={darkPolymerMaterial} castShadow>
              <boxGeometry args={[0.028, 0.022, 0.032]} />
            </mesh>
            <mesh position={[0, 0, 0.012]} material={cyanAccentMaterial}>
              <boxGeometry args={[0.016, 0.008, 0.009]} />
            </mesh>
          </group>
        ))}

        {/* Power & Audio Jumper Connector Blocks on Right/Bottom Rail */}
        <mesh position={[0.125, -0.145, 0.030]} material={materials.jstWhite} castShadow>
          <boxGeometry args={[0.028, 0.044, 0.028]} />
        </mesh>
        <mesh position={[0.125, 0.035, 0.030]} material={darkPolymerMaterial} castShadow>
          <boxGeometry args={[0.028, 0.044, 0.028]} />
        </mesh>
      </group>

      {/* 3. Li-Po BATTERY MODULE (Beside ESP32, Ulnar-Dorsal Wrist Side +X / +Z) */}
      <group
        position={[0.315, -0.52, 0.125]}
        rotation={[0, 0.96, -0.04]}
        {...bindInteractive('battery')}
      >
        {/* Protective Contour Cradle */}
        <mesh position={[0, 0, -0.012]} material={darkPolymerMaterial} castShadow receiveShadow>
          <boxGeometry args={[0.255, 0.44, 0.072]} />
        </mesh>
        {/* Brushed Aluminum Side Guard Rails */}
        <mesh position={[-0.128, 0, 0.008]} material={brushedMetalMaterial} castShadow>
          <boxGeometry args={[0.012, 0.42, 0.068]} />
        </mesh>
        <mesh position={[0.128, 0, 0.008]} material={brushedMetalMaterial} castShadow>
          <boxGeometry args={[0.012, 0.42, 0.068]} />
        </mesh>
        {/* Cyan Top Accent Strip */}
        <mesh
          position={[0, 0.215, 0.016]}
          material={isActive('battery') ? materials.highlightAccent : cyanAccentMaterial}
        >
          <boxGeometry args={[0.22, 0.010, 0.016]} />
        </mesh>
        {/* Li-Po Cell Body & Technical Rating Decal */}
        <mesh position={[0, -0.015, 0.022]} material={materials.batteryLabel} castShadow>
          <boxGeometry args={[0.228, 0.36, 0.048]} />
        </mesh>
        {/* Protection Circuit Module (PCM) Top Header + JST-PH 2-Pin Socket */}
        <mesh position={[0, 0.195, 0.026]} material={materials.icChip}>
          <boxGeometry args={[0.22, 0.036, 0.034]} />
        </mesh>
        <mesh position={[-0.045, 0.215, 0.032]} material={materials.jstWhite} castShadow>
          <boxGeometry args={[0.064, 0.042, 0.034]} />
        </mesh>
      </group>

      {/* 4. COMPACT AUDIO SPEAKER MODULE (Beside ESP32, Radial-Dorsal Wrist Side -X / +Z) */}
      <group
        position={[-0.315, -0.52, 0.125]}
        rotation={[0, -0.96, 0.04]}
        {...bindInteractive('speaker')}
      >
        {/* Contoured Acoustic Enclosure Base */}
        <mesh position={[0, 0, -0.010]} material={darkPolymerMaterial} castShadow receiveShadow>
          <boxGeometry args={[0.26, 0.36, 0.056]} />
        </mesh>
        {/* Circular Machined Aluminum Acoustic Housing */}
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.025, 0.022]} material={brushedMetalMaterial} castShadow>
          <cylinderGeometry args={[0.132, 0.140, 0.048, 32]} />
        </mesh>
        {/* Subtle Cyan Acoustic Bezel Ring */}
        <mesh
          position={[0, -0.025, 0.046]}
          material={isActive('speaker') ? materials.highlightAccent : materials.speakerBezelAccent}
        >
          <torusGeometry args={[0.120, 0.0065, 10, 36]} />
        </mesh>
        {/* Perforated Micro-Mesh Speaker Grille */}
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.025, 0.045]} material={materials.speakerGrille}>
          <cylinderGeometry args={[0.114, 0.114, 0.006, 32]} />
        </mesh>
        {/* Compact Class-D Amplifier PCB (MAX98357A style) at Top Edge */}
        <mesh position={[0, 0.138, 0.024]} material={materials.icChip} castShadow>
          <boxGeometry args={[0.155, 0.072, 0.018]} />
        </mesh>
        <mesh position={[0, 0.145, 0.036]} material={materials.icChip}>
          <boxGeometry args={[0.042, 0.042, 0.010]} />
        </mesh>
        {/* Audio JST Connector */}
        <mesh position={[0.048, 0.155, 0.038]} material={darkPolymerMaterial}>
          <boxGeometry args={[0.046, 0.034, 0.024]} />
        </mesh>
      </group>
    </group>
  );
}
