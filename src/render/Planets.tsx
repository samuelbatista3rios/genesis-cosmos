import { useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { useCosmos } from '../state/store';
import { PLANET_TYPE_COLOR } from '../sim/habitability';
import { orbitRadii, planetSize, angularSpeed } from './layout';
import type { Planet } from '../sim/types';

/** Um planeta: esfera orbitando, com brilho de vida e anel de civilização. */
function PlanetMesh({ planet, radius }: { planet: Planet; radius: number }) {
  const ref = useRef<THREE.Group>(null);
  const select = useCosmos((s) => s.select);
  const selectedId = useCosmos((s) => s.selectedId);
  const speed = useMemo(() => angularSpeed(radius), [radius]);
  const size = planetSize(planet.radiusEarth);
  const selected = selectedId === planet.id;

  useFrame((state) => {
    if (!ref.current) return;
    const a = planet.phase0 + state.clock.elapsedTime * speed;
    ref.current.position.set(Math.cos(a) * radius, Math.sin(planet.inclination) * radius * 0.15, Math.sin(a) * radius);
  });

  const color = PLANET_TYPE_COLOR[planet.type];
  const hasLife = planet.life !== 'nenhuma' && planet.life !== 'extinta';
  const hasCiv = !!planet.civilization;

  return (
    <group ref={ref}>
      <mesh
        onClick={(e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); select(planet.id); }}
        onPointerOver={() => (document.body.style.cursor = 'pointer')}
        onPointerOut={() => (document.body.style.cursor = 'auto')}
      >
        <sphereGeometry args={[size, 24, 24]} />
        <meshStandardMaterial
          color={color}
          roughness={0.8}
          metalness={0.1}
          emissive={hasLife ? new THREE.Color('#0d3') : new THREE.Color('#000')}
          emissiveIntensity={hasLife ? 0.18 : 0}
        />
      </mesh>
      {/* civilização: anel dourado luminoso */}
      {hasCiv && (
        <mesh rotation={[-Math.PI / 2.2, 0, 0]}>
          <ringGeometry args={[size * 1.4, size * 1.7, 32]} />
          <meshBasicMaterial color="#ffd86b" transparent opacity={0.85} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
      )}
      {/* seleção */}
      {selected && (
        <mesh>
          <sphereGeometry args={[size * 1.25, 16, 16]} />
          <meshBasicMaterial color="#ffffff" wireframe transparent opacity={0.4} />
        </mesh>
      )}
    </group>
  );
}

export function Planets() {
  const planets = useCosmos((s) => s.planets);
  useCosmos((s) => s.version); // re-render quando o estado muda
  const radii = useMemo(() => orbitRadii(planets), [planets]);
  return (
    <group>
      {planets.map((p, i) => (
        <PlanetMesh key={p.id} planet={p} radius={radii[i]} />
      ))}
    </group>
  );
}
