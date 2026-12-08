import { useMemo, useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import * as THREE from 'three';
import { HARDWARE_COMPONENTS } from '../../three/hardwareSpecs';
import type { HardwareComponentId } from '../../types/glove';

interface ComponentLabelsProps {
  visible: boolean;
  selectedComponent: HardwareComponentId | null;
  hoveredComponent: HardwareComponentId | null;
  labelRefs: RefObject<Partial<Record<HardwareComponentId, HTMLDivElement | null>>>;
}

export function ComponentLabels({
  visible,
  selectedComponent,
  hoveredComponent,
  labelRefs,
}: ComponentLabelsProps) {
  const groupRef = useRef<THREE.Group>(null);
  const pointRefs = useRef<Partial<Record<HardwareComponentId, THREE.Group | null>>>({});

  const scratch = useMemo(
    () => ({
      worldPos: new THREE.Vector3(),
      camPos: new THREE.Vector3(),
      camDir: new THREE.Vector3(),
      delta: new THREE.Vector3(),
    }),
    [],
  );

  useFrame(({ camera, size }) => {
    if (!visible || !groupRef.current) return;

    groupRef.current.updateMatrixWorld(true);
    const widthHalf = size.width / 2;
    const heightHalf = size.height / 2;

    scratch.camPos.setFromMatrixPosition(camera.matrixWorld);
    camera.getWorldDirection(scratch.camDir);

    for (const comp of HARDWARE_COMPONENTS) {
      const el = labelRefs.current[comp.id];
      const ptObj = pointRefs.current[comp.id];
      if (!el || !ptObj) continue;

      scratch.worldPos.setFromMatrixPosition(ptObj.matrixWorld);
      scratch.delta.copy(scratch.worldPos).sub(scratch.camPos);
      const behind = scratch.delta.angleTo(scratch.camDir) > Math.PI / 2;

      if (behind) {
        el.style.opacity = '0';
        el.style.pointerEvents = 'none';
        continue;
      }

      const dist = scratch.delta.length();
      scratch.worldPos.project(camera);

      const x = scratch.worldPos.x * widthHalf + widthHalf;
      const y = -(scratch.worldPos.y * heightHalf) + heightHalf;

      // Map camera distance into z-index range [12, 18] (above z-10 callout, below z-20 panels)
      const zNorm = Math.max(0, Math.min(1, 1 - (dist - 1.5) / 8));
      const zIdx = Math.round(12 + zNorm * 6);

      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      el.style.opacity = '1';
      el.style.pointerEvents = 'auto';
      el.style.zIndex = String(zIdx);
    }
  });

  return (
    <group ref={groupRef} visible={visible}>
      {HARDWARE_COMPONENTS.map((comp) => {
        const active = selectedComponent === comp.id || hoveredComponent === comp.id;
        return (
          <group key={comp.id}>
            {/* Anchor Dot on 3D Hardware Surface */}
            <mesh position={comp.anchor}>
              <sphereGeometry args={[0.016, 12, 12]} />
              <meshBasicMaterial color={active ? '#7dd3fc' : '#38bdf8'} />
            </mesh>

            {/* Clean Connecting Leader Line */}
            <Line
              points={[comp.anchor, comp.elbow, comp.labelPos]}
              color={active ? '#7dd3fc' : '#0ea5e9'}
              lineWidth={active ? 1.8 : 1.25}
              transparent
              opacity={active ? 0.95 : 0.72}
            />

            {/* 3D World Position Anchor for Projected Label */}
            <group
              ref={(el) => {
                pointRefs.current[comp.id] = el;
              }}
              position={comp.labelPos}
            />
          </group>
        );
      })}
    </group>
  );
}
