import { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import type { Group, Mesh } from 'three';
import { useReducedMotion } from '@/hooks/useReducedMotion';

/*
 * Chrome-silver sphere cluster for the Capabilities band.
 * - Fixed, hand-packed layout (no random placement), always fully inside the frame: the group is scaled
 *   to the canvas size, so it is never cropped on phones or tablets.
 * - Reflections come from drei Lightformers (no network asset). One red sphere is the accent.
 * - Renders only while on screen; with reduced motion it draws a single still frame.
 */

interface SphereSpec {
  radius: number;
  position: readonly [number, number, number];
  phase: number;
  accent?: boolean;
}

// Extents of the cluster in world units: x -3.36..3.36, y -1.29..1.29, z -0.9..1.0 (spheres never touch).
const SPHERES: readonly SphereSpec[] = [
  { radius: 1.0, position: [0.29, -0.29, 0.0], phase: 0.0 },
  { radius: 0.74, position: [-2.09, 0.49, -0.3], phase: 1.4 },
  { radius: 0.62, position: [2.2, 0.62, 0.2], phase: 2.6, accent: true },
  { radius: 0.5, position: [-0.83, 0.79, 0.55], phase: 3.1 },
  { radius: 0.44, position: [1.79, -0.42, -0.25], phase: 4.2 },
  { radius: 0.4, position: [-1.16, -0.26, 0.4], phase: 5.0 },
  { radius: 0.34, position: [3.02, 0.03, -0.4], phase: 0.8 },
  { radius: 0.3, position: [-3.06, -0.02, -0.5], phase: 2.0 },
  { radius: 0.26, position: [1.26, 0.61, 0.7], phase: 3.7 },
];

const CLUSTER_HALF_WIDTH = 3.36;
const CLUSTER_HALF_HEIGHT = 1.29;
const CAMERA_FOV = 30;
const CAMERA_Z = 11;

function Cluster({ animate }: { animate: boolean }) {
  const group = useRef<Group>(null);
  const bodies = useRef<(Mesh | null)[]>([]);
  const pointer = useRef({ x: 0, y: 0 });
  const viewport = useThree((state) => state.viewport);

  // Largest scale at which the whole cluster (plus perspective margin) fits the canvas, capped for elegance.
  const fit = Math.min(
    1.35,
    viewport.height / (2 * CLUSTER_HALF_HEIGHT * 1.2),
    viewport.width / (2 * CLUSTER_HALF_WIDTH * 1.1),
  );

  useEffect(() => {
    if (!animate) return;
    const onMove = (event: PointerEvent) => {
      pointer.current.x = (event.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = (event.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [animate]);

  useFrame((state) => {
    const g = group.current;
    if (!g || !animate) return;
    g.rotation.y += (pointer.current.x * 0.18 - g.rotation.y) * 0.04;
    g.rotation.x += (pointer.current.y * 0.08 - g.rotation.x) * 0.04;

    const t = state.clock.elapsedTime;
    SPHERES.forEach((spec, index) => {
      const mesh = bodies.current[index];
      if (mesh) {
        mesh.position.y = spec.position[1] + Math.sin(t * 0.6 + spec.phase) * 0.07;
      }
    });
  });

  return (
    <group ref={group} scale={fit}>
      {SPHERES.map((spec, index) => (
        <mesh
          key={index}
          position={[spec.position[0], spec.position[1], spec.position[2]]}
          ref={(mesh) => {
            bodies.current[index] = mesh;
          }}
        >
          <sphereGeometry args={[spec.radius, 64, 64]} />
          <meshPhysicalMaterial
            clearcoat={0.3}
            clearcoatRoughness={0.2}
            color={spec.accent ? '#ff3b5c' : '#e9ebf2'}
            envMapIntensity={1.15}
            metalness={spec.accent ? 0.85 : 1}
            roughness={spec.accent ? 0.3 : 0.2}
          />
        </mesh>
      ))}
    </group>
  );
}

function detectWebGL(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const probe = document.createElement('canvas');
    return Boolean(probe.getContext('webgl2') || probe.getContext('webgl'));
  } catch {
    return false;
  }
}

export function SkillsSphereCanvas() {
  const reduced = useReducedMotion();
  const wrapRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  const [webgl] = useState<boolean>(detectWebGL);
  const [lite] = useState<boolean>(
    () => typeof document !== 'undefined' && document.documentElement.classList.contains('perf-lite'),
  );

  useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => setInView(entries.some((entry) => entry.isIntersecting)),
      { rootMargin: '160px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const animate = !reduced;

  return (
    <div aria-hidden="true" className="skills-sphere-canvas-wrap" ref={wrapRef}>
      {webgl ? (
        <Canvas
          camera={{ fov: CAMERA_FOV, position: [0, 0, CAMERA_Z] }}
          dpr={[1, lite ? 1.25 : 1.75]}
          frameloop={animate && inView ? 'always' : 'demand'}
          gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
        >
          <Environment resolution={256}>
            {/* top softbox */}
            <Lightformer color="#ffffff" form="rect" intensity={3} position={[0, 5.5, -4]} scale={[16, 4.5, 1]} />
            {/* cool left, warm right */}
            <Lightformer
              color="#cfd8ff"
              form="rect"
              intensity={1.8}
              position={[-7, 0.5, 1]}
              rotation={[0, Math.PI / 2, 0]}
              scale={[10, 7, 1]}
            />
            <Lightformer
              color="#fff0f3"
              form="rect"
              intensity={1.8}
              position={[7, 0.5, 1]}
              rotation={[0, -Math.PI / 2, 0]}
              scale={[10, 7, 1]}
            />
            {/* dim grey backdrop so chrome reads silver instead of black */}
            <Lightformer color="#9aa0b4" form="rect" intensity={0.55} position={[0, 0, -9]} scale={[34, 16, 1]} />
            {/* broad front fill */}
            <Lightformer
              color="#ffffff"
              form="rect"
              intensity={0.6}
              position={[0, 1.5, 9]}
              rotation={[0, Math.PI, 0]}
              scale={[18, 5, 1]}
            />
            {/* faint rose bounce from below */}
            <Lightformer
              color="#ff4a68"
              form="rect"
              intensity={0.32}
              position={[0, -6, 0]}
              rotation={[-Math.PI / 2, 0, 0]}
              scale={[16, 8, 1]}
            />
          </Environment>
          <Cluster animate={animate} />
        </Canvas>
      ) : null}
    </div>
  );
}

export default SkillsSphereCanvas;
