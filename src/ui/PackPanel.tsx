import { MAX_WEIGHT, packWeight, WEIGHTS } from '../game/pack';
import { useGame } from '../game/store';
import { RESOURCES } from '../game/types';
import { Modal } from './Modal';

export function PackPanel() {
  const { pack, drop, openPanel } = useGame();
  const carried = RESOURCES.filter((r) => pack[r]);
  return (
    <Modal title="Your pack">
      <p>{packWeight(pack).toFixed(1)} of {MAX_WEIGHT} kg. Nothing is safe until you're home.</p>
      {carried.length === 0 && <p className="quiet">Empty</p>}
      <ul className="rows">
        {carried.map((r) => (
          <li key={r}>
            <span>{pack[r]} {r}</span>
            <span className="quiet">{((pack[r] ?? 0) * WEIGHTS[r]).toFixed(1)} kg</span>
            <button onClick={() => drop(r)} aria-label={`Drop ${r}`}>Drop</button>
          </li>
        ))}
      </ul>
      <button onClick={() => openPanel(null)}>Close</button>
    </Modal>
  );
}
