import { useEffect, useRef } from 'react';
import { useAi } from './ai/manager';
import { startLoop } from './engine/loop';
import { useGame } from './game/store';
import { BuildMenu } from './ui/BuildMenu';
import { DayReport } from './ui/DayReport';
import { Dialogue } from './ui/Dialogue';
import { Ending } from './ui/Ending';
import { HUD } from './ui/HUD';
import { PackPanel } from './ui/PackPanel';
import { Settings } from './ui/Settings';
import { Title } from './ui/Title';
import { ZoneMap } from './ui/ZoneMap';

export function App() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const phase = useGame((s) => s.phase);
  const panel = useGame((s) => s.panel);

  useEffect(() => startLoop(canvas.current!), []);
  useEffect(() => void useAi.getState().init(), []);

  return (
    <>
      <canvas ref={canvas} className="game" />
      {phase === 'title' && <Title />}
      {(phase === 'camp' || phase === 'run') && <HUD />}
      {panel === 'zones' && <ZoneMap />}
      {panel === 'build' && <BuildMenu />}
      {panel === 'pack' && <PackPanel />}
      {panel === 'talk' && <Dialogue />}
      {panel === 'settings' && <Settings />}
      {panel === 'report' && <DayReport />}
      {(phase === 'lost' || phase === 'won') && panel !== 'report' && <Ending />}
    </>
  );
}
