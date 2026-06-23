import { useCosmos } from '../state/store';
import { fmtYears } from './format';

const KIND_CLASS: Record<string, string> = {
  vida: 'ev-life', civilizacao: 'ev-civ', tecnologia: 'ev-tech',
  catastrofe: 'ev-cat', cosmico: 'ev-cosmic', expansao: 'ev-exp',
};

export function EventLog() {
  const events = useCosmos((s) => s.events);
  useCosmos((s) => s.version);
  if (events.length === 0) return null;
  return (
    <div className="panel event-log">
      <h2>📡 Crônica Cósmica</h2>
      <ul>
        {events.map((e, i) => (
          <li key={`${e.year}-${i}`} className={KIND_CLASS[e.kind]}>
            <span className="ev-year">{fmtYears(e.year)}</span>
            <span className="ev-text">{e.text}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
