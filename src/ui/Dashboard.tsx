import { useCosmos } from '../state/store';
import { ERA_LABEL } from '../sim/civilization';
import { fmtYears, fmtNum } from './format';

const STAR_CLASS_DESC: Record<string, string> = {
  O: 'Azul, gigante e efêmera', B: 'Azul-branca, muito quente',
  A: 'Branca', F: 'Branco-amarelada', G: 'Amarela (tipo Sol)',
  K: 'Laranja, longeva', M: 'Anã vermelha, a mais comum',
};

export function Dashboard() {
  const star = useCosmos((s) => s.star);
  const stats = useCosmos((s) => s.stats);
  useCosmos((s) => s.version);
  if (!star || !stats) return null;

  return (
    <div className="panel dashboard">
      <h1>✦ {star.name}</h1>
      <div className="sub">
        Estrela classe <b>{star.starClass}</b> · {STAR_CLASS_DESC[star.starClass]}
      </div>
      <div className="phase-badge" data-phase={stats.starPhase}>{stats.starPhase}</div>

      <table>
        <tbody>
          <tr><td>Idade do sistema</td><td>{fmtYears(stats.year)}</td></tr>
          <tr><td>Massa estelar</td><td>{fmtNum(star.mass)} M☉</td></tr>
          <tr><td>Luminosidade</td><td>{fmtNum(star.luminosity)} L☉</td></tr>
          <tr><td>Zona habitável</td><td>{fmtNum(star.habitableInner)}–{fmtNum(star.habitableOuter)} UA</td></tr>
          <tr><td>Expectativa de vida</td><td>{fmtNum(star.lifespanGy)} Bi anos</td></tr>
        </tbody>
      </table>

      <h2>Sistema</h2>
      <table>
        <tbody>
          <tr><td>Planetas</td><td>{stats.planetCount}</td></tr>
          <tr><td>Mundos habitáveis</td><td className={stats.habitablePlanets > 0 ? 'good' : ''}>{stats.habitablePlanets}</td></tr>
          <tr><td>Com vida</td><td className={stats.planetsWithLife > 0 ? 'good' : ''}>{stats.planetsWithLife}</td></tr>
          <tr><td>Espécies inteligentes</td><td className={stats.intelligentSpecies > 0 ? 'good' : ''}>{stats.intelligentSpecies}</td></tr>
          <tr><td>Civilizações</td><td className={stats.civilizations > 0 ? 'civ' : ''}>{stats.civilizations}</td></tr>
          <tr><td>Era mais avançada</td><td className="civ">{stats.highestEra ? ERA_LABEL[stats.highestEra] : '—'}</td></tr>
          <tr><td>Escala de Kardashev</td><td>{stats.highestKardashev > 0 ? `K ${stats.highestKardashev.toFixed(2)}` : '—'}</td></tr>
          <tr><td>Mundos colonizados</td><td>{stats.colonizedWorlds}</td></tr>
          <tr><td>Extinções</td><td className={stats.extinctions > 0 ? 'bad' : ''}>{stats.extinctions}</td></tr>
        </tbody>
      </table>
    </div>
  );
}
