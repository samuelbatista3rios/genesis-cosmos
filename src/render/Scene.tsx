import { useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import { useCosmos } from '../state/store';
import { Starfield } from './Starfield';
import { Star } from './Star';
import { Orbits } from './Orbits';
import { Planets } from './Planets';
import { makeOrbitScale } from './layout';

function SystemContents() {
  const star = useCosmos((s) => s.star);
  const planets = useCosmos((s) => s.planets);
  useCosmos((s) => s.version);
  const select = useCosmos((s) => s.select);

  const { radii, hzInner, hzOuter } = useMemo(() => {
    const scale = makeOrbitScale(planets);
    return {
      radii: planets.map((p, i) => scale(p.semiMajorAxisAU) + i * 0.5),
      hzInner: star ? scale(star.habitableInner) : 0,
      hzOuter: star ? scale(star.habitableOuter) : 0,
    };
  }, [planets, star]);

  if (!star) return null;
  return (
    <group onPointerMissed={() => select(null)}>
      <Star star={star} />
      <Orbits radii={radii} hzInner={hzInner} hzOuter={hzOuter} />
      <Planets />
    </group>
  );
}

/** Cena 3D do sistema estelar, com bloom (glow) para estrela e civilizações. */
export function Scene() {
  return (
    <Canvas
      camera={{ position: [0, 70, 95], fov: 50, near: 0.1, far: 2000 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      style={{ position: 'absolute', inset: 0 }}
    >
      <color attach="background" args={['#04060d']} />
      <Starfield />
      <SystemContents />
      <OrbitControls
        enablePan
        minDistance={15}
        maxDistance={400}
        maxPolarAngle={Math.PI / 1.9}
        dampingFactor={0.08}
      />
      <EffectComposer>
        <Bloom luminanceThreshold={0.55} luminanceSmoothing={0.32} intensity={0.85} mipmapBlur radius={0.7} />
      </EffectComposer>
    </Canvas>
  );
}
