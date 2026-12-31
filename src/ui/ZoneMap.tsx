import { useGameStore } from '../game/store';
import { ZONE_DEFS } from '../world/zones';

export function ZoneMap() {
  const zones = useGameStore((state) => state.zones);
  const startRun = useGameStore((state) => state.startRun);
  const toggleZoneMap = useGameStore((state) => state.toggleZoneMap);
  const showZoneMap = useGameStore((state) => state.ui.showZoneMap);
  const fuel = useGameStore((state) => state.resources.fuel);

  if (!showZoneMap) return null;

  return (
    <div className="modal-overlay">
      <div className="modal zone-map-modal">
        <h2 className="modal-title">Select Zone</h2>
        <div className="zone-list">
          {zones
            .filter((z) => z.discovered)
            .map((zone) => {
              const zoneDef = ZONE_DEFS[zone.biome];
              const fuelCost = Math.ceil(zone.distance / 2);
              const canAfford = fuel >= fuelCost;

              return (
                <div key={zone.id} className="zone-item">
                  <div className="zone-header">
                    <h3>{zone.name}</h3>
                    <span className="zone-distance">{zone.distance}km</span>
                  </div>
                  <p className="zone-description">{zoneDef.description}</p>
                  <div className="zone-footer">
                    <span className="zone-cost">Fuel: {fuelCost}</span>
                    <button
                      onClick={() => startRun(zone.id)}
                      disabled={!canAfford}
                    >
                      Depart
                    </button>
                  </div>
                </div>
              );
            })}
        </div>
        <button onClick={toggleZoneMap} className="modal-close">
          Cancel
        </button>
      </div>
    </div>
  );
}
