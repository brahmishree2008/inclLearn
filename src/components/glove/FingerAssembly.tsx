import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { createFlexRibbonGeometry, createPhalanxGeometry } from '../../three/handGeometry';
import type { GloveTextures } from '../../three/textures';
import type { FingerBendMap, FingerSpec, HardwareComponentId } from '../../types/glove';

interface FingerAssemblyProps {
  spec: FingerSpec;
  targetBend: number; // 0..1
  animateDemo: boolean;
  demoBendsRef: RefObject<FingerBendMap>;
  actualBendsRef: RefObject<FingerBendMap>;
  textures: GloveTextures;
  fabricMaterial: THREE.MeshStandardMaterial;
  ribbedJointMaterial: THREE.MeshStandardMaterial;
  siliconeGripMaterial: THREE.MeshStandardMaterial;
  copperMaterial: THREE.MeshStandardMaterial;
  darkPolymerMaterial: THREE.MeshStandardMaterial;
  cyanAccentMaterial: THREE.MeshStandardMaterial;
  isSensorHighlighted: boolean;
  onSelectComponent: (id: HardwareComponentId) => void;
  onHoverComponent: (id: HardwareComponentId | null) => void;
}

const SEGMENTS = 36;

export function FingerAssembly({
  spec,
  targetBend,
  animateDemo,
  demoBendsRef,
  actualBendsRef,
  textures,
  fabricMaterial,
  ribbedJointMaterial,
  siliconeGripMaterial,
  copperMaterial,
  darkPolymerMaterial,
  cyanAccentMaterial,
  isSensorHighlighted,
  onSelectComponent,
  onHoverComponent,
}: FingerAssemblyProps) {
  const mcpRef = useRef<THREE.Group>(null);
  const pipRef = useRef<THREE.Group>(null);
  const dipRef = useRef<THREE.Group>(null);
  const currentBendRef = useRef(targetBend);
  const lastUpdatedBendRef = useRef(-1);

  const [L0, L1, L2] = spec.lengths;
  const [r0, r1, r2, r3] = spec.radii;
  const [maxMcp, maxPip, maxDip] = spec.maxAngles;

  // Sculpted phalanx geometries
  const geometries = useMemo(() => {
    const prox = createPhalanxGeometry(L0, r0, r1, false);
    const mid = createPhalanxGeometry(L1, r1, r2, false);
    const dist = createPhalanxGeometry(L2, r2, r3, true);
    const ribbon = createFlexRibbonGeometry(SEGMENTS);
    return { prox, mid, dist, ribbon };
  }, [L0, L1, L2, r0, r1, r2, r3]);

  useEffect(() => {
    return () => {
      geometries.prox.dispose();
      geometries.mid.dispose();
      geometries.dist.dispose();
      geometries.ribbon.dispose();
    };
  }, [geometries]);

  // Dedicated flex sensor material with conductive ink & subtle cyan emissive segments
  const flexMaterial = useMemo(() => {
    return new THREE.MeshStandardMaterial({
      map: textures.flexSensorMap,
      emissiveMap: textures.flexSensorEmissiveMap,
      emissive: new THREE.Color('#22d3ee'),
      emissiveIntensity: 0.82,
      roughness: 0.34,
      metalness: 0.25,
    });
  }, [textures]);

  useEffect(() => {
    flexMaterial.emissiveIntensity = isSensorHighlighted ? 1.7 : 0.82;
  }, [flexMaterial, isSensorHighlighted]);

  useEffect(() => {
    return () => {
      flexMaterial.dispose();
    };
  }, [flexMaterial]);

  const handleSensorClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onSelectComponent('flex-sensors');
  };

  const handleSensorOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    onHoverComponent('flex-sensors');
  };

  const handleSensorOut = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    onHoverComponent(null);
  };

  // Pre-allocated curve & scratch objects (zero GC in useFrame)
  const curveScratch = useMemo(() => {
    const pts = Array.from({ length: 8 }, () => new THREE.Vector3());
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.4);
    const pt = new THREE.Vector3();
    const tan = new THREE.Vector3();
    const normal = new THREE.Vector3();
    return { pts, curve, pt, tan, normal };
  }, []);

  const d0 = r0 * 0.94 + 0.011;
  const d1 = r1 * 0.94 + 0.010;
  const d2 = r2 * 0.94 + 0.009;
  const d3 = r3 * 0.92 + 0.006;

  // Sensor strip half-width & thickness scaled to finger width
  const stripHalfW = Math.min(0.032, r1 * 0.38);
  const stripHalfH = 0.0045;

  const updateFlexRibbon = (bend: number) => {
    const mcpAngle = bend * maxMcp;
    const pipAngle = bend * maxPip;
    const dipAngle = bend * maxDip;

    const c0 = Math.cos(mcpAngle);
    const s0 = Math.sin(mcpAngle);
    const a01 = mcpAngle + pipAngle;
    const c01 = Math.cos(a01);
    const s01 = Math.sin(a01);
    const a012 = a01 + dipAngle;
    const c012 = Math.cos(a012);
    const s012 = Math.sin(a012);

    // Joint origins in finger-root local Y-Z plane
    const pipY = L0 * c0;
    const pipZ = -L0 * s0;
    const dipY = pipY + L1 * c01;
    const dipZ = pipZ - L1 * s01;

    const { pts, curve, pt, tan, normal } = curveScratch;

    // 0: Proximal base boot on metacarpal back
    pts[0].set(0, -0.105, d0 + 0.002);
    // 1: Over MCP knuckle arc
    pts[1].set(0, d0 * Math.sin(mcpAngle * 0.45), d0 * Math.cos(mcpAngle * 0.45) + 0.003);
    // 2: Mid proximal phalanx dorsal surface
    pts[2].set(0, L0 * 0.52 * c0 + ((d0 + d1) * 0.5) * s0, -L0 * 0.52 * s0 + ((d0 + d1) * 0.5) * c0);
    // 3: Over PIP knuckle arc
    const pipMidA = mcpAngle + pipAngle * 0.5;
    pts[3].set(0, pipY + d1 * Math.sin(pipMidA), pipZ + d1 * Math.cos(pipMidA) + 0.002);
    // 4: Mid middle phalanx dorsal surface
    pts[4].set(0, pipY + L1 * 0.5 * c01 + ((d1 + d2) * 0.5) * s01, pipZ - L1 * 0.5 * s01 + ((d1 + d2) * 0.5) * c01);
    // 5: Over DIP joint arc
    const dipMidA = a01 + dipAngle * 0.5;
    pts[5].set(0, dipY + d2 * Math.sin(dipMidA), dipZ + d2 * Math.cos(dipMidA) + 0.001);
    // 6: Mid distal phalanx
    pts[6].set(0, dipY + L2 * 0.35 * c012 + d2 * 0.96 * s012, dipZ - L2 * 0.35 * s012 + d2 * 0.96 * c012);
    // 7: Distal sensor tip pad (stops cleanly before fingernail tip)
    pts[7].set(0, dipY + L2 * 0.68 * c012 + d3 * s012, dipZ - L2 * 0.68 * s012 + d3 * c012);

    const posAttr = geometries.ribbon.getAttribute('position') as THREE.BufferAttribute;
    const normAttr = geometries.ribbon.getAttribute('normal') as THREE.BufferAttribute;
    const posArr = posAttr.array as Float32Array;
    const normArr = normAttr.array as Float32Array;

    for (let i = 0; i <= SEGMENTS; i++) {
      const t = i / SEGMENTS;
      curve.getPoint(t, pt);
      curve.getTangent(t, tan);
      normal.set(0, -tan.z, tan.y).normalize();

      const ny = normal.y;
      const nz = normal.z;

      const base = i * 4 * 3;
      // 0: top-left (-X, +normal)
      posArr[base + 0] = -stripHalfW;
      posArr[base + 1] = pt.y + ny * stripHalfH;
      posArr[base + 2] = pt.z + nz * stripHalfH;
      // 1: top-right (+X, +normal)
      posArr[base + 3] = stripHalfW;
      posArr[base + 4] = pt.y + ny * stripHalfH;
      posArr[base + 5] = pt.z + nz * stripHalfH;
      // 2: bottom-right (+X, -normal)
      posArr[base + 6] = stripHalfW;
      posArr[base + 7] = pt.y - ny * stripHalfH;
      posArr[base + 8] = pt.z - nz * stripHalfH;
      // 3: bottom-left (-X, -normal)
      posArr[base + 9] = -stripHalfW;
      posArr[base + 10] = pt.y - ny * stripHalfH;
      posArr[base + 11] = pt.z - nz * stripHalfH;

      for (let v = 0; v < 4; v++) {
        const nb = base + v * 3;
        normArr[nb + 0] = 0;
        normArr[nb + 1] = ny;
        normArr[nb + 2] = nz;
      }
    }

    posAttr.needsUpdate = true;
    normAttr.needsUpdate = true;
    geometries.ribbon.computeBoundingSphere();
  };

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const desired = animateDemo ? demoBendsRef.current[spec.id] : targetBend;
    let nextBend = THREE.MathUtils.damp(currentBendRef.current, desired, 10.0, dt);
    if (Math.abs(nextBend - desired) < 0.0005) {
      nextBend = desired;
    }
    currentBendRef.current = nextBend;
    actualBendsRef.current[spec.id] = nextBend;

    const targetEmissive = (isSensorHighlighted ? 1.55 : 0.65) + nextBend * 0.95;
    if (Math.abs(flexMaterial.emissiveIntensity - targetEmissive) > 0.01) {
      flexMaterial.emissiveIntensity = targetEmissive;
    }

    if (Math.abs(nextBend - lastUpdatedBendRef.current) > 0.0003 || lastUpdatedBendRef.current < 0) {
      lastUpdatedBendRef.current = nextBend;
      if (mcpRef.current) mcpRef.current.rotation.x = -nextBend * maxMcp;
      if (pipRef.current) pipRef.current.rotation.x = -nextBend * maxPip;
      if (dipRef.current) dipRef.current.rotation.x = -nextBend * maxDip;
      updateFlexRibbon(nextBend);
    }
  });

  const bootY = -0.105;
  const bootZ = d0 + 0.002;

  return (
    <group position={spec.basePosition} rotation={spec.baseRotation}>
      {/* Proximal Flex Sensor FPC Strain-Relief Boot & Solder Header */}
      <group
        position={[0, bootY, bootZ]}
        onClick={handleSensorClick}
        onPointerOver={handleSensorOver}
        onPointerOut={handleSensorOut}
      >
        <mesh material={darkPolymerMaterial} castShadow receiveShadow>
          <boxGeometry args={[stripHalfW * 2.45, 0.058, 0.022]} />
        </mesh>
        {/* Cyan sensor channel status collar */}
        <mesh position={[0, 0.018, 0.009]} material={cyanAccentMaterial}>
          <boxGeometry args={[stripHalfW * 1.9, 0.007, 0.007]} />
        </mesh>
        {/* Dual gold crimp terminals exiting toward wrist wire */}
        <mesh position={[-stripHalfW * 0.5, -0.032, 0.002]} material={copperMaterial}>
          <cylinderGeometry args={[0.0055, 0.0055, 0.016, 8]} />
        </mesh>
        <mesh position={[stripHalfW * 0.5, -0.032, 0.002]} material={copperMaterial}>
          <cylinderGeometry args={[0.0055, 0.0055, 0.016, 8]} />
        </mesh>
      </group>

      {/* Dynamically Articulated Flex Sensor Strip (stays flush along dorsal finger back) */}
      <mesh
        geometry={geometries.ribbon}
        material={flexMaterial}
        onClick={handleSensorClick}
        onPointerOver={handleSensorOver}
        onPointerOut={handleSensorOut}
        castShadow
        receiveShadow
      />

      {/* Articulated Finger Joint Hierarchy: MCP -> PIP -> DIP */}
      <group ref={mcpRef}>
        {/* MCP Knuckle Joint Sphere & Ribbed Flex Gusset */}
        <mesh material={ribbedJointMaterial} scale={[1.04, 0.9, 0.96]} castShadow receiveShadow>
          <sphereGeometry args={[r0 * 1.01, 22, 16]} />
        </mesh>
        <mesh
          position={[0, 0.01, 0.01]}
          rotation={[Math.PI * 0.5, 0, 0]}
          material={ribbedJointMaterial}
          castShadow
        >
          <torusGeometry args={[r0 * 0.92, 0.013, 8, 22, Math.PI]} />
        </mesh>

        {/* Proximal Phalanx */}
        <mesh geometry={geometries.prox} material={fabricMaterial} castShadow receiveShadow />

        {/* Stitched Fabric Sensor Guide Loop on Proximal Phalanx */}
        <group position={[0, L0 * 0.52, ((d0 + d1) * 0.5) - 0.002]}>
          <mesh material={darkPolymerMaterial} castShadow>
            <boxGeometry args={[stripHalfW * 2.55, 0.034, 0.018]} />
          </mesh>
          <mesh position={[0, 0, 0.007]} material={cyanAccentMaterial}>
            <boxGeometry args={[stripHalfW * 2.1, 0.005, 0.006]} />
          </mesh>
        </group>

        {/* PIP Joint */}
        <group ref={pipRef} position={[0, L0, 0]}>
          <mesh material={ribbedJointMaterial} scale={[1.04, 0.92, 0.94]} castShadow receiveShadow>
            <sphereGeometry args={[r1 * 0.98, 20, 14]} />
          </mesh>
          <mesh
            position={[0, 0, 0.008]}
            rotation={[Math.PI * 0.5, 0, 0]}
            material={ribbedJointMaterial}
          >
            <torusGeometry args={[r1 * 0.89, 0.011, 8, 20, Math.PI]} />
          </mesh>

          {/* Middle Phalanx */}
          <mesh geometry={geometries.mid} material={fabricMaterial} castShadow receiveShadow />

          {/* Stitched Fabric Sensor Guide Loop on Middle Phalanx */}
          <group position={[0, L1 * 0.5, ((d1 + d2) * 0.5) - 0.002]}>
            <mesh material={darkPolymerMaterial} castShadow>
              <boxGeometry args={[stripHalfW * 2.45, 0.028, 0.016]} />
            </mesh>
          </group>

          {/* DIP Joint */}
          <group ref={dipRef} position={[0, L1, 0]}>
            <mesh material={ribbedJointMaterial} scale={[1.04, 0.92, 0.94]} castShadow receiveShadow>
              <sphereGeometry args={[r2 * 0.97, 18, 14]} />
            </mesh>

            {/* Distal Phalanx */}
            <mesh geometry={geometries.dist} material={fabricMaterial} castShadow receiveShadow />

            {/* Textured Silicone Grip Pad on Palmar Fingertip (-Z) */}
            <mesh
              position={[0, L2 * 0.56, -r2 * 0.78]}
              rotation={[0.08, 0, 0]}
              scale={[1.0, 1.45, 0.36]}
              material={siliconeGripMaterial}
              castShadow
            >
              <sphereGeometry args={[r3 * 0.86, 16, 12]} />
            </mesh>

            {/* Distal Flex Sensor Retention Clip */}
            <mesh
              position={[0, L2 * 0.64, d3 - 0.002]}
              material={darkPolymerMaterial}
              castShadow
            >
              <boxGeometry args={[stripHalfW * 2.25, 0.024, 0.013]} />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  );
}
