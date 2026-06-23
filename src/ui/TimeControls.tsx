import { useCosmos, SPEEDS } from '../state/store';
import { fmtYps } from './format';

export function TimeControls() {
  const { paused, speedIdx, togglePause, setSpeed, reseed, seed } = useCosmos();
  return (
    <div className="panel time-controls">
      <button className="reseed" onClick={() => reseed()} title="Gerar um novo sistema aleatório">✨ Novo sistema</button>
      <div className="divider" />
      <button onClick={togglePause}>{paused ? '▶' : '⏸'}</button>
      {SPEEDS.map((s, i) => (
        <button key={s.label} className={!paused && speedIdx === i ? 'active' : ''} onClick={() => setSpeed(i)} title={fmtYps(s.yps)}>
          {s.label}
        </button>
      ))}
      <div className="divider" />
      <span className="seed">seed {seed}</span>
    </div>
  );
}
