import { useGameStore } from '../game/store';

export function HUD() {
  const camp = useGameStore((state) => state.camp);
  const resources = useGameStore((state) => state.resources);
  const player = useGameStore((state) => state.player);
  const inRun = useGameStore((state) => state.run.inRun);
  const duskMeter = useGameStore((state) => state.run.duskMeter);
  const toggleZoneMap = useGameStore((state) => state.toggleZoneMap);
  const toggleInventory = useGameStore((state) => state.toggleInventory);

  return (
    <div className="hud">
      <div className="hud-section">
        <h2 className="hud-title">Day {camp.day}</h2>
        <div className="hud-item">Population: {camp.population}/{camp.maxPopulation}</div>
        <div className="hud-item">Morale: {camp.morale}/100</div>
        <div className="hud-item">HP: {player.hp}/{player.maxHp}</div>
        {inRun && (
          <div className="hud-item dusk-meter" style={{ color: duskMeter < 30 ? '#b4552d' : '#5c4a72' }}>
            Dusk: {duskMeter.toFixed(0)}%
          </div>
        )}
      </div>

      <div className="hud-section">
        <h2 className="hud-title">Resources</h2>
        <div className="hud-resources">
          <div className="resource-item">
            <span className="resource-label">Food</span>
            <span className="resource-value">{resources.food}</span>
          </div>
          <div className="resource-item">
            <span className="resource-label">Water</span>
            <span className="resource-value">{resources.water}</span>
          </div>
          <div className="resource-item">
            <span className="resource-label">Meds</span>
            <span className="resource-value">{resources.meds}</span>
          </div>
          <div className="resource-item">
            <span className="resource-label">Scrap</span>
            <span className="resource-value">{resources.scrap}</span>
          </div>
          <div className="resource-item">
            <span className="resource-label">Parts</span>
            <span className="resource-value">{resources.parts}</span>
          </div>
          <div className="resource-item">
            <span className="resource-label">Fuel</span>
            <span className="resource-value">{resources.fuel}</span>
          </div>
          <div className="resource-item">
            <span className="resource-label">Ammo</span>
            <span className="resource-value">{resources.ammo}</span>
          </div>
        </div>
      </div>

      <div className="hud-actions">
        {!inRun && (
          <button onClick={toggleZoneMap}>
            Scavenge [M]
          </button>
        )}
        <button onClick={toggleInventory}>
          Inventory [I]
        </button>
      </div>
    </div>
  );
}
