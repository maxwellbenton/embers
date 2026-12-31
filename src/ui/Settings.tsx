import { useGame } from '../game/store';
import { AiCard } from './AiCard';
import { Modal } from './Modal';

export function Settings() {
  const { openPanel, quitToTitle, phase } = useGame();
  return (
    <Modal title="Menu">
      <AiCard />
      <div className="row">
        <button className="primary" onClick={() => openPanel(null)}>Keep playing</button>
        <button onClick={quitToTitle}>Quit to title</button>
      </div>
      {phase === 'run' && <p className="hint">Quitting now loses this trip. Your camp is saved from before you left.</p>}
    </Modal>
  );
}
