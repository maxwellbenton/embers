import { useGameStore } from '../game/store';
import { calculateWeight, MAX_CARRY_WEIGHT } from '../game/inventory';

export function Inventory() {
  const showInventory = useGameStore((state) => state.ui.showInventory);
  const toggleInventory = useGameStore((state) => state.toggleInventory);
  const runInventory = useGameStore((state) => state.run.inventory);
  const inRun = useGameStore((state) => state.run.inRun);
  const endRun = useGameStore((state) => state.endRun);

  if (!showInventory) return null;

  const weight = calculateWeight(runInventory);

  return (
    <div className="modal-overlay">
      <div className="modal inventory-modal">
        <h2 className="modal-title">Inventory</h2>
        
        <div className="inventory-weight">
          <span>Carry Weight:</span>
          <span className={weight > MAX_CARRY_WEIGHT * 0.8 ? 'weight-warning' : ''}>
            {weight.toFixed(1)} / {MAX_CARRY_WEIGHT}
          </span>
        </div>

        {runInventory.length === 0 ? (
          <p className="inventory-empty">Empty</p>
        ) : (
          <div className="inventory-list">
            {runInventory.map((item, index) => (
              <div key={`${item.id}_${index}`} className="inventory-item">
                <span className="item-name">{item.name}</span>
                <span className="item-stack">×{item.stackSize}</span>
                <span className="item-weight">
                  {(item.weight * item.stackSize).toFixed(1)}kg
                </span>
              </div>
            ))}
          </div>
        )}

        <div className="inventory-actions">
          {inRun && (
            <button onClick={() => endRun(false)} className="extract-button">
              Extract (Return to Base)
            </button>
          )}
          <button onClick={toggleInventory}>Close</button>
        </div>
      </div>
    </div>
  );
}
