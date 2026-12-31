import { home, useGame } from '../game/store';
import { Modal } from './Modal';

export function Ending() {
  const { phase, camp, npcs, newGame, quitToTitle } = useGame();
  const won = phase === 'won';
  return (
    <Modal title={won ? 'Someone answered' : 'The fire went out'}>
      <p>
        {won
          ? `On day ${camp.day}, headlights came over the ridge. A convoy had followed your broadcast. ${home(npcs).map((n) => n.name).join(', ')} and you are going with them.`
          : `The camp lasted ${camp.day - 1} days. There is no one left to tend the fire.`}
      </p>
      <div className="row">
        <button className="primary" onClick={newGame}>Start again</button>
        <button onClick={quitToTitle}>Back to title</button>
      </div>
    </Modal>
  );
}
