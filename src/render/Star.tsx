import { useMemo } from 'react';
import * as THREE from 'three';
import { Sphere } from '@react-three/drei';
import type { Star as StarT } from '../sim/types';

/** A estrela central: esfera emissiva + halo + luz pontual que ilumina os planetas. */
export function Star({ star }: { star: StarT }) {
  // tamanho visual: comprime o raio (gigantes vermelhas são enormes)
  const size = useMemo(
    () => Math.max(3, Math.min(9, 3 + Math.log2(1 + star.radius) * 1.6)),
    [star.radius],
  );
  const color = new THREE.Color(star.color);

  return (
    <group>
      <pointLight position={[0, 0, 0]} intensity={3.2} distance={600} decay={0.6} color={color} />
      <ambientLight intensity={0.12} />
      {/* núcleo */}
      <Sphere args={[size, 32, 32]}>
        <meshBasicMaterial color={color} toneMapped={false} />
      </Sphere>
      {/* halo / glow */}
      <Sphere args={[size * 1.5, 24, 24]}>
        <meshBasicMaterial color={color} transparent opacity={0.18} toneMapped={false} side={THREE.BackSide} />
      </Sphere>
      <Sphere args={[size * 2.3, 24, 24]}>
        <meshBasicMaterial color={color} transparent opacity={0.07} toneMapped={false} side={THREE.BackSide} />
      </Sphere>
    </group>
  );
}
