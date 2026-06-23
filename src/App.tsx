import { useEffect } from 'react';
import { Scene } from './render/Scene';
import { Dashboard } from './ui/Dashboard';
import { PlanetPanel } from './ui/PlanetPanel';
import { TimeControls } from './ui/TimeControls';
import { EventLog } from './ui/EventLog';
import { Legend } from './ui/Legend';
import { useCosmos } from './state/store';

export default function App() {
  const boot = useCosmos((s) => s.boot);
  useEffect(() => { boot(1337); }, [boot]);

  return (
    <div className="app">
      <Scene />
      <Dashboard />
      <TimeControls />
      <EventLog />
      <Legend />
      <PlanetPanel />
      <div className="hint">Arraste para girar · Scroll para zoom · Clique num planeta</div>
    </div>
  );
}
