import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

/** Deterministic pseudo-random float in [0, 1). */
function rand(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

interface OrbSpec {
  position: [number, number, number];
  color: string;
  scale: number;
  speed: number;
  phase: number;
}

const COUNT = 42;

/** Constellation of orbs: teal cluster near the centre, a few orange outliers. */
function Orbs() {
  const group = useRef<THREE.Group>(null);

  const specs = useMemo<OrbSpec[]>(() => {
    const arr: OrbSpec[] = [];
    for (let i = 0; i < COUNT; i++) {
      // most orbs cluster around the mean; a few drift far out (the outliers)
      const outlier = i % 9 === 4;
      const spread = outlier ? 2.6 + rand(i * 3.3) * 1.2 : 1.7;
      arr.push({
        position: [
          (rand(i * 1.7) - 0.5) * spread * 2,
          (rand(i * 2.3) - 0.5) * spread * 1.4,
          (rand(i * 3.9) - 0.5) * spread * 1.6,
        ],
        color: outlier ? "#FF6A3B" : "#15857A",
        scale: outlier ? 0.13 : 0.08 + rand(i * 5.1) * 0.05,
        speed: 0.4 + rand(i * 7.7) * 0.6,
        phase: rand(i * 9.1) * Math.PI * 2,
      });
    }
    return arr;
  }, []);

  useFrame((state) => {
    if (!group.current) return;
    const t = state.clock.elapsedTime;
    group.current.rotation.y = t * 0.12;
    group.current.children.forEach((child, i) => {
      const spec = specs[i];
      if (spec) child.position.y = spec.position[1] + Math.sin(t * spec.speed + spec.phase) * 0.22;
    });
  });

  return (
    <group ref={group}>
      {specs.map((s, i) => (
        <mesh key={i} position={s.position} scale={s.scale}>
          <sphereGeometry args={[1, 24, 24]} />
          <meshStandardMaterial
            color={s.color}
            emissive={s.color}
            emissiveIntensity={0.35}
            roughness={0.35}
            metalness={0.1}
          />
        </mesh>
      ))}
    </group>
  );
}

/** Soft connecting lines hinting at the mean plane. */
function MeanPlane() {
  return (
    <mesh position={[0, -0.6, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[2.6, 48]} />
      <meshBasicMaterial color="#15857A" transparent opacity={0.08} side={THREE.DoubleSide} />
    </mesh>
  );
}

export function HeroOrbs() {
  return (
    <>
      <ambientLight intensity={0.55} />
      <directionalLight position={[4, 6, 4]} intensity={1.1} />
      <pointLight position={[-4, -2, 3]} intensity={0.6} color="#FF6A3B" />
      <Orbs />
      <MeanPlane />
    </>
  );
}
