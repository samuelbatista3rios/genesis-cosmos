import { useMemo } from 'react';
import * as THREE from 'three';

/** Campo de estrelas de fundo (pontos numa casca esférica distante). */
export function Starfield({ count = 2500 }: { count?: number }) {
  const geo = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < count; i++) {
      // distribuição uniforme numa esfera
      const u = Math.random();
      const v = Math.random();
      const theta = 2 * Math.PI * u;
      const phi = Math.acos(2 * v - 1);
      const r = 400 + Math.random() * 400;
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi);
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
      const tint = 0.6 + Math.random() * 0.4;
      c.setHSL(0.55 + Math.random() * 0.1, 0.2, tint);
      colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return g;
  }, [count]);

  return (
    <points geometry={geo}>
      <pointsMaterial size={1.4} sizeAttenuation vertexColors transparent opacity={0.9} />
    </points>
  );
}
