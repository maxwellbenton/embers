import { useEffect, useRef } from 'react';
import { GameLoop } from './engine/loop';
import { useGameStore } from './game/store';
import { HUD } from './ui/HUD';
import { ZoneMap } from './ui/ZoneMap';
import { Inventory } from './ui/Inventory';
import { BuildMenu } from './ui/BuildMenu';
import { DayReport } from './ui/DayReport';
import { Dialogue } from './ui/Dialogue';
import './styles.css';

export function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameLoopRef = useRef<GameLoop | null>(null);
  const initGame = useGameStore((state) => state.initGame);
  const dayResult = useGameStore((state) => state.dayResult);
  const showDayReport = useGameStore((state) => state.ui.showDayReport);
  const closeDayReport = useGameStore((state) => state.closeDayReport);

  useEffect(() => {
    initGame();
  }, []);

  useEffect(() => {
    if (canvasRef.current && !gameLoopRef.current) {
      gameLoopRef.current = new GameLoop(canvasRef.current);
      gameLoopRef.current.start();
    }

    return () => {
      if (gameLoopRef.current) {
        gameLoopRef.current.stop();
        gameLoopRef.current = null;
      }
    };
  }, []);

  return (
    <div className="app">
      <HUD />
      <ZoneMap />
      <Inventory />
      <BuildMenu />
      <Dialogue />
      {showDayReport && <DayReport result={dayResult} onClose={closeDayReport} />}
      <div className="game-container">
        <canvas ref={canvasRef} className="game-canvas" />
      </div>
    </div>
  );
}
