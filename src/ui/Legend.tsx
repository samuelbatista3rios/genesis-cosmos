import { PLANET_TYPE_COLOR, PLANET_TYPE_LABEL } from '../sim/habitability';
import type { PlanetType } from '../sim/types';

const SHOWN: PlanetType[] = ['terrano', 'oceano', 'tundra', 'deserto', 'rochoso', 'lava', 'venusiano', 'gelo', 'gigante_gasoso', 'gigante_gelo', 'anao'];

export function Legend() {
  return (
    <div className="panel legend">
      <div className="leg-title">Tipos de mundo</div>
      <div className="leg-grid">
        {SHOWN.map((t) => (
          <div key={t} className="leg-item">
            <span className="dot" style={{ background: PLANET_TYPE_COLOR[t] }} />
            {PLANET_TYPE_LABEL[t]}
          </div>
        ))}
      </div>
      <div className="leg-note">🟡 anel dourado = civilização · brilho verde = vida</div>
    </div>
  );
}
