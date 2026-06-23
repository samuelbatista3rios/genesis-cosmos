import { useCosmos } from '../state/store';
import { PLANET_TYPE_LABEL, PLANET_TYPE_COLOR } from '../sim/habitability';
import { ERA_LABEL } from '../sim/civilization';
import { kToC, fmtNum, fmtPop, fmtYears } from './format';
import type { LifeStage } from '../sim/types';

const LIFE_LABEL: Record<LifeStage, string> = {
  nenhuma: 'Sem vida', microbiana: '🦠 Microbiana', complexa: '🐚 Complexa (multicelular)',
  inteligente: '🧠 Inteligente', civilizacao: '🏛️ Civilização', extinta: '🌑 Extinta',
};

const GAS_LABEL: Record<string, string> = {
  N2: 'Nitrogênio', O2: 'Oxigênio', CO2: 'Gás carbônico', CH4: 'Metano',
  H2O: 'Vapor d\'água', H2: 'Hidrogênio', He: 'Hélio',
};

function Bar({ value, color = '#4a9d5b' }: { value: number; color?: string }) {
  return (
    <div className="bar"><div className="bar-fill" style={{ width: `${Math.max(0, Math.min(100, value))}%`, background: color }} /></div>
  );
}

export function PlanetPanel() {
  const id = useCosmos((s) => s.selectedId);
  useCosmos((s) => s.version);
  const close = useCosmos((s) => s.select);
  const p = useCosmos((s) => (id != null ? s.getPlanet(id) : undefined));
  if (id == null || !p) return null;

  const atm = p.atmosphere;
  const comp = atm
    ? Object.entries(atm.composition).filter(([, v]) => v > 0.0005).sort((a, b) => b[1] - a[1])
    : [];

  return (
    <div className="panel planet-panel">
      <button className="close" onClick={() => close(null)}>✕</button>
      <h1>
        <span className="dot" style={{ background: PLANET_TYPE_COLOR[p.type] }} /> {p.name}
      </h1>
      <div className="sub">{PLANET_TYPE_LABEL[p.type]}{p.colonizedByOrigin >= 0 && ' · colônia'}</div>

      <h2>Órbita</h2>
      <table><tbody>
        <tr><td>Distância da estrela</td><td>{fmtNum(p.semiMajorAxisAU)} UA</td></tr>
        <tr><td>Período orbital</td><td>{fmtNum(p.orbitalPeriodYears)} anos</td></tr>
        <tr><td>Dia (rotação)</td><td>{fmtNum(p.rotationHours)} h</td></tr>
        <tr><td>Inclinação do eixo</td><td>{Math.round(p.axialTiltDeg)}°</td></tr>
      </tbody></table>

      <h2>Físico</h2>
      <table><tbody>
        <tr><td>Massa</td><td>{fmtNum(p.massEarth)} M⊕</td></tr>
        <tr><td>Raio</td><td>{fmtNum(p.radiusEarth)} R⊕</td></tr>
        <tr><td>Gravidade</td><td>{fmtNum(p.gravityG)} g</td></tr>
        <tr><td>Densidade</td><td>{fmtNum(p.densityGcc)} g/cm³</td></tr>
        <tr><td>Velocidade de escape</td><td>{fmtNum(p.escapeVelocity)} km/s</td></tr>
        <tr><td>Luas</td><td>{p.moons.length}</td></tr>
      </tbody></table>

      <h2>Ambiente</h2>
      <table><tbody>
        <tr><td>Temperatura</td><td>{kToC(p.tempSurfaceK)} ({Math.round(p.tempSurfaceK)} K)</td></tr>
        <tr><td>Água líquida</td><td>{Math.round(p.waterFraction * 100)}% da superfície</td></tr>
        <tr><td>Magnetosfera</td><td>{p.hasMagnetosphere ? 'Sim 🛡️' : 'Não'}</td></tr>
        <tr><td>Atmosfera</td><td>{atm ? `${fmtNum(atm.pressureAtm)} atm` : 'Nenhuma'}</td></tr>
      </tbody></table>
      {atm && comp.length > 0 && (
        <div className="composition">
          {comp.map(([gas, frac]) => (
            <div key={gas} className="comp-row">
              <span>{GAS_LABEL[gas] ?? gas}</span>
              <span className="muted">{(frac * 100).toFixed(frac < 0.01 ? 3 : 1)}%</span>
            </div>
          ))}
        </div>
      )}

      <h2>Habitabilidade</h2>
      <Bar value={p.habitability * 100} color={p.habitability > 0.5 ? '#4a9d5b' : p.habitability > 0.25 ? '#d8a85a' : '#a05050'} />
      <div className="muted small">Índice {(p.habitability * 100).toFixed(0)}/100</div>

      <h2>Vida</h2>
      <div className="life-stage">{LIFE_LABEL[p.life]}</div>
      {p.life !== 'nenhuma' && p.life !== 'extinta' && (
        <>
          <div className="muted small">Complexidade da biosfera</div>
          <Bar value={p.biosphereComplexity} color="#3ad17a" />
          {p.lifeStartedYear >= 0 && <div className="muted small">Surgiu há {fmtYears(useCosmos.getState().stats!.year - p.lifeStartedYear)}</div>}
        </>
      )}

      {p.civilization && (
        <>
          <h2>Civilização</h2>
          <table><tbody>
            <tr><td>Era tecnológica</td><td className="civ">{ERA_LABEL[p.civilization.era]}</td></tr>
            <tr><td>Avanço tecnológico</td><td>{p.civilization.techLevel.toFixed(0)}/100</td></tr>
            <tr><td>População</td><td>{fmtPop(p.civilization.population)}</td></tr>
            <tr><td>Kardashev</td><td>K {p.civilization.kardashev.toFixed(2)}</td></tr>
            <tr><td>Mundos colonizados</td><td>{p.civilization.colonizedBodies.length}</td></tr>
            <tr><td>Colapsos sofridos</td><td className={p.civilization.collapses > 0 ? 'bad' : ''}>{p.civilization.collapses}</td></tr>
          </tbody></table>
        </>
      )}

      <h2>Recursos</h2>
      <div className="muted small">Minerais</div><Bar value={p.minerals} color="#b08d57" />
      <div className="muted small">Energia</div><Bar value={p.energyPotential} color="#5aa0d8" />

      {p.notableFacts.length > 0 && (
        <>
          <h2>Notável</h2>
          <ul className="facts">{p.notableFacts.map((f, i) => <li key={i}>{f}</li>)}</ul>
        </>
      )}
    </div>
  );
}
