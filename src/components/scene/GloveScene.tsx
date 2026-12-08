import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { CAMERA_PRESETS } from '../../three/handSpecs';
import { HARDWARE_COMPONENTS } from '../../three/hardwareSpecs';
import type {
  CameraPresetId,
  DemoPlaybackState,
  Esp32ProcessingStatus,
  FingerBendMap,
  GestureId,
  HardwareComponentId,
} from '../../types/glove';
import { SmartGloveModel } from '../glove/SmartGloveModel';

interface GloveSceneProps {
  fingerBends: FingerBendMap;
  animateDemo: boolean;
  cameraPreset: CameraPresetId;
  presetTrigger: number;
  showLabels: boolean;
  selectedComponent: HardwareComponentId | null;
  processPulseTrigger: number;
  esp32ProcessingStatus: Esp32ProcessingStatus;
  isSpeaking: boolean;
  demonstratingGestureId: GestureId | null;
  demoPlaybackState: DemoPlaybackState;
  demoReplayTrigger: number;
  onSelectComponent: (id: HardwareComponentId | null) => void;
  onLiveBendsChange?: (bends: FingerBendMap) => void;
}

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function StudioEnvironment() {
  const { gl, scene } = useThree();

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;

    return () => {
      scene.environment = null;
      envTarget.dispose();
      roomEnv.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);

  return null;
}

function StudioGroundShadow() {
  const shadowTexture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.65)');
    grad.addColorStop(0.5, 'rgba(3, 10, 22, 0.28)');
    grad.addColorStop(1, 'rgba(8, 11, 16, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);

  useEffect(() => {
    return () => {
      shadowTexture.dispose();
    };
  }, [shadowTexture]);

  return (
    <group position={[0, -1.44, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[4.4, 4.4]} />
        <meshBasicMaterial map={shadowTexture} transparent depthWrite={false} />
      </mesh>
      {/* Subtle studio turntable reference ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
        <ringGeometry args={[1.05, 1.065, 64]} />
        <meshBasicMaterial color="#1e3a5f" transparent opacity={0.35} depthWrite={false} />
      </mesh>
    </group>
  );
}

interface CameraRigProps {
  cameraPreset: CameraPresetId;
  presetTrigger: number;
  isSoftwareGl: boolean;
}

function CameraRig({ cameraPreset, presetTrigger, isSoftwareGl }: CameraRigProps) {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();
  const transitioningRef = useRef(false);
  const desiredPosRef = useRef(new THREE.Vector3(-2.85, 0.78, 4.75));
  const desiredTargetRef = useRef(new THREE.Vector3(0, 0.24, 0));

  useEffect(() => {
    const preset = CAMERA_PRESETS.find((p) => p.id === cameraPreset) ?? CAMERA_PRESETS[0];
    desiredPosRef.current.set(...preset.position);
    desiredTargetRef.current.set(...preset.target);
    transitioningRef.current = true;
  }, [cameraPreset, presetTrigger]);

  useFrame((_, delta) => {
    if (!transitioningRef.current || !controlsRef.current) return;
    const dt = Math.min(delta, 0.05);
    const lambda = 6.5;

    camera.position.x = THREE.MathUtils.damp(camera.position.x, desiredPosRef.current.x, lambda, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, desiredPosRef.current.y, lambda, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, desiredPosRef.current.z, lambda, dt);

    const tgt = controlsRef.current.target;
    tgt.x = THREE.MathUtils.damp(tgt.x, desiredTargetRef.current.x, lambda, dt);
    tgt.y = THREE.MathUtils.damp(tgt.y, desiredTargetRef.current.y, lambda, dt);
    tgt.z = THREE.MathUtils.damp(tgt.z, desiredTargetRef.current.z, lambda, dt);

    controlsRef.current.update();

    if (
      camera.position.distanceTo(desiredPosRef.current) < 0.015 &&
      tgt.distanceTo(desiredTargetRef.current) < 0.015
    ) {
      transitioningRef.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping={!isSoftwareGl}
      dampingFactor={0.07}
      enablePan={false}
      minDistance={1.65}
      maxDistance={7.6}
      minPolarAngle={0.08}
      maxPolarAngle={Math.PI - 0.08}
      target={[0, 0.24, 0]}
      onStart={() => {
        transitioningRef.current = false;
      }}
    />
  );
}

export function GloveScene({
  fingerBends,
  animateDemo,
  cameraPreset,
  presetTrigger,
  showLabels,
  selectedComponent,
  processPulseTrigger,
  esp32ProcessingStatus,
  isSpeaking,
  demonstratingGestureId,
  demoPlaybackState,
  demoReplayTrigger,
  onSelectComponent,
  onLiveBendsChange,
}: GloveSceneProps) {
  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);
  const [contextLost, setContextLost] = useState(false);
  const [hoveredComponent, setHoveredComponent] = useState<HardwareComponentId | null>(null);
  const labelRefs = useRef<Partial<Record<HardwareComponentId, HTMLDivElement | null>>>({});

  useEffect(() => {
    document.body.style.cursor = hoveredComponent ? 'pointer' : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [hoveredComponent]);

  if (contextLost) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#080b10] text-slate-300">
        <div className="max-w-sm border border-slate-800 bg-[#0d121a] p-6 text-center">
          <p className="text-sm font-medium text-slate-100">3D Graphics Context Suspended</p>
          <p className="mt-2 text-xs text-slate-400">
            WebGL rendering was interrupted. Reload to restore the interactive smart glove model.
          </p>
          <button
            type="button"
            onClick={() => setContextLost(false)}
            className="mt-4 bg-sky-600 px-4 py-2 text-xs font-medium text-white hover:bg-sky-500 transition-colors"
          >
            Restore Viewport
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full">
      <Canvas
        shadows={!isSoftwareGl}
        dpr={isSoftwareGl ? 1 : [1, 2]}
        camera={{ position: [-2.85, 0.78, 4.75], fov: 40, near: 0.1, far: 45 }}
        gl={{
          antialias: !isSoftwareGl,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.15,
          outputColorSpace: THREE.SRGBColorSpace,
        }}
        onPointerMissed={() => onSelectComponent(null)}
        onCreated={({ gl }) => {
          const canvas = gl.domElement;
          canvas.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
            setContextLost(true);
          });
          canvas.addEventListener('webglcontextrestored', () => {
            setContextLost(false);
          });
        }}
        className="h-full w-full"
      >
        <color attach="background" args={['#080b10']} />
        <fogExp2 attach="fog" args={['#080b10', 0.048]} />

        <StudioEnvironment />

        {/* Three-Point Product Studio Lighting + Electric-Blue Rim Highlights */}
        <hemisphereLight args={['#a5c4e8', '#151c28', 0.85]} />

        {/* Warm Key Light */}
        <directionalLight
          position={[3.6, 4.8, 4.2]}
          intensity={2.25}
          color="#fff6eb"
          castShadow={!isSoftwareGl}
          shadow-mapSize={[1024, 1024]}
          shadow-camera-near={0.5}
          shadow-camera-far={16}
          shadow-camera-left={-2.4}
          shadow-camera-right={2.4}
          shadow-camera-top={2.6}
          shadow-camera-bottom={-2.4}
          shadow-bias={-0.0005}
          shadow-normalBias={0.02}
        />

        {/* Cool Palmar Fill Light (keeps palm side crisp and legible on 180-deg rotation) */}
        <directionalLight position={[-3.2, 1.4, -3.8]} intensity={1.1} color="#bfd9ff" />

        {/* Subtle Blue Silhouette Rim Lights */}
        <directionalLight position={[1.2, 3.0, -4.4]} intensity={1.35} color="#38bdf8" />
        <directionalLight position={[-3.8, 2.2, 1.6]} intensity={0.85} color="#60a5fa" />

        <SmartGloveModel
          fingerBends={fingerBends}
          animateDemo={animateDemo}
          showLabels={showLabels}
          selectedComponent={selectedComponent}
          hoveredComponent={hoveredComponent}
          processPulseTrigger={processPulseTrigger}
          esp32ProcessingStatus={esp32ProcessingStatus}
          isSpeaking={isSpeaking}
          demonstratingGestureId={demonstratingGestureId}
          demoPlaybackState={demoPlaybackState}
          demoReplayTrigger={demoReplayTrigger}
          onSelectComponent={onSelectComponent}
          onHoverComponent={setHoveredComponent}
          onLiveBendsChange={onLiveBendsChange}
          labelRefs={labelRefs}
        />

        <StudioGroundShadow />

        <CameraRig
          cameraPreset={cameraPreset}
          presetTrigger={presetTrigger}
          isSoftwareGl={isSoftwareGl}
        />
      </Canvas>

      {/* Projected 3D Hardware Callout Labels (Standard React DOM — avoids nested createRoot unmounts) */}
      {showLabels && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {HARDWARE_COMPONENTS.map((comp) => {
            const active = selectedComponent === comp.id || hoveredComponent === comp.id;
            return (
              <div
                key={comp.id}
                ref={(el) => {
                  labelRefs.current[comp.id] = el;
                }}
                className="pointer-events-auto absolute top-0 left-0 z-[15]"
                style={{ transform: 'translate3d(-9999px, -9999px, 0)' }}
              >
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectComponent(comp.id);
                  }}
                  onMouseEnter={() => setHoveredComponent(comp.id)}
                  onMouseLeave={() => setHoveredComponent(null)}
                  className={`-translate-x-1/2 -translate-y-1/2 cursor-pointer whitespace-nowrap rounded-md border px-2.5 py-1 text-[11px] font-medium tracking-wide transition-colors focus-visible:outline-2 focus-visible:outline-sky-400 ${
                    active
                      ? 'border-sky-300 bg-[#0d1828]/95 text-sky-200 shadow-lg'
                      : 'border-sky-500/35 bg-[#0b1018]/95 text-slate-200 hover:border-sky-400/70 hover:text-white'
                  }`}
                >
                  {comp.label}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
