import { useMemo } from 'react';
import * as THREE from 'three';

/** Anéis das órbitas (linhas finas). Destaca a zona habitável como disco verde. */
export function Orbits({ radii, hzInner, hzOuter }: { radii: number[]; hzInner: number; hzOuter: number }) {
  const rings = useMemo(() => {
    return radii.map((r) => {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 96; i++) {
        const a = (i / 96) * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r));
      }
      return new THREE.BufferGeometry().setFromPoints(pts);
    });
  }, [radii]);

  return (
    <group>
      {rings.map((g, i) => (
        <line key={i}>
          <primitive object={g} attach="geometry" />
          <lineBasicMaterial color="#3a4a66" transparent opacity={0.5} />
        </line>
      ))}
      {/* zona habitável (anel verde translúcido) */}
      {hzOuter > hzInner && (
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[hzInner, hzOuter, 96]} />
          <meshBasicMaterial color="#3ad17a" transparent opacity={0.07} side={THREE.DoubleSide} />
        </mesh>
      )}
    </group>
  );
}
