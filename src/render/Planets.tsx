import { useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { useCosmos } from '../state/store';
import { orbitRadii, planetSize, angularSpeed } from './layout';
import { createPlanetMaterial, syncPlanetMaterial } from './planetMaterial';
import type { Planet } from '../sim/types';

/** Um planeta: superfície por shader, órbita, rotação, anel de civilização. */
function PlanetMesh({ planet, radius }: { planet: Planet; radius: number }) {
  const group = useRef<THREE.Group>(null);
  const surface = useRef<THREE.Mesh>(null);
  const select = useCosmos((s) => s.select);
  const selectedId = useCosmos((s) => s.selectedId);
  const speed = useMemo(() => angularSpeed(radius), [radius]);
  const size = planetSize(planet.radiusEarth);
  const selected = selectedId === planet.id;

  const material = useMemo(() => createPlanetMaterial(planet), [planet.id]);
  // velocidade de rotação própria (eixo) só estética
  const spin = useMemo(() => 0.15 + (planet.id % 5) * 0.05, [planet.id]);

  useFrame((state) => {
    const g = group.current;
    if (!g) return;
    const a = planet.phase0 + state.clock.elapsedTime * speed;
    g.position.set(Math.cos(a) * radius, Math.sin(planet.inclination) * radius * 0.15, Math.sin(a) * radius);
    if (surface.current) surface.current.rotation.y += spin * 0.01;
    syncPlanetMaterial(material, planet); // reflete evolução (tipo/civ/atmosfera)
  });

  const hasCiv = !!planet.civilization;

  return (
    <group ref={group}>
      <mesh
        ref={surface}
        onClick={(e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); select(planet.id); }}
        onPointerOver={() => (document.body.style.cursor = 'pointer')}
        onPointerOut={() => (document.body.style.cursor = 'auto')}
        material={material}
      >
        <sphereGeometry args={[size, 48, 48]} />
      </mesh>
      {/* civilização: anel dourado luminoso (brilha com bloom) */}
      {hasCiv && (
        <mesh rotation={[-Math.PI / 2.2, 0, 0]}>
          <ringGeometry args={[size * 1.45, size * 1.72, 48]} />
          <meshBasicMaterial color="#ffe08a" transparent opacity={0.9} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
      )}
      {selected && (
        <mesh>
          <sphereGeometry args={[size * 1.3, 16, 16]} />
          <meshBasicMaterial color="#ffffff" wireframe transparent opacity={0.35} />
        </mesh>
      )}
    </group>
  );
}

export function Planets() {
  const planets = useCosmos((s) => s.planets);
  useCosmos((s) => s.version);
  const radii = useMemo(() => orbitRadii(planets), [planets]);
  return (
    <group>
      {planets.map((p, i) => (
        <PlanetMesh key={p.id} planet={p} radius={radii[i]} />
      ))}
    </group>
  );
}
