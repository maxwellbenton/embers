import { has } from '../game/build';
import { useGame } from '../game/store';
import { fuelCost, ZONE_DEFS } from '../world/zones';
import { Modal } from './Modal';

export function ZoneMap() {
  const { zones, resources, npcs, startRun, openPanel, wentOut } = useGame();
  const hidden = zones.filter((z) => !z.discovered).length;
  return (
    <Modal title="Go out">
      {wentOut && <p>You've already been out today. End the day to go again.</p>}
      <ul className="cards">
        {zones.filter((z) => z.discovered).map((zone) => {
          const cost = fuelCost(zone, has(npcs, 'mechanic'));
          const loot = [...ZONE_DEFS[zone.biome].loot].sort((a, b) => b.weight - a.weight).slice(0, 3);
          return (
            <li key={zone.id}>
              <h3>{zone.name}</h3>
              <p>{ZONE_DEFS[zone.biome].description}. {zone.distance} km away.</p>
              <p className="quiet">Mostly {loot.map((l) => l.resource).join(', ')}</p>
              <button className="primary" onClick={() => startRun(zone.id)} disabled={wentOut || resources.fuel < cost}>
                {cost ? `Go, using ${cost} fuel` : 'Go on foot'}
              </button>
            </li>
          );
        })}
      </ul>
      {hidden > 0 && <p className="hint">{hidden} more {hidden === 1 ? 'place' : 'places'} to find. Ask around.</p>}
      <button onClick={() => openPanel(null)}>Stay here</button>
    </Modal>
  );
}
