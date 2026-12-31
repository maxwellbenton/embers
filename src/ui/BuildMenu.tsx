import { count, STRUCTURE_DEFS } from '../game/build';
import { useGame } from '../game/store';
import type { StructureType } from '../game/types';
import { Modal } from './Modal';

export function BuildMenu() {
  const { resources, camp, build, openPanel } = useGame();
  return (
    <Modal title="Build" className="wide">
      <p className="hint">You have {resources.parts} parts and {resources.scrap} scrap. Things go up next to where you're standing.</p>
      <ul className="cards">
        {(Object.keys(STRUCTURE_DEFS) as StructureType[]).map((type) => {
          const { name, description, cost, limit } = STRUCTURE_DEFS[type];
          const owned = count(camp.structures, type);
          const done = limit !== undefined && owned >= limit;
          return (
            <li key={type}>
              <h3>{name}{owned > 0 && <small> {owned} built</small>}</h3>
              <p>{description}</p>
              <button onClick={() => build(type)} disabled={done || resources.parts < cost.parts || resources.scrap < cost.scrap}>
                {done ? 'Built' : `${cost.parts} ${cost.parts === 1 ? 'part' : 'parts'}, ${cost.scrap} scrap`}
              </button>
            </li>
          );
        })}
      </ul>
      <button onClick={() => openPanel(null)}>Close</button>
    </Modal>
  );
}
