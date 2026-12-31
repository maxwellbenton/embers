import { useState } from 'react';
import { useGameStore } from '../game/store';
import { STRUCTURE_DEFS, StructureDef } from '../game/build';
import { StructureType } from '../game/types';

export function BuildMenu() {
  const showBuildMenu = useGameStore((state) => state.ui.showBuildMenu);
  const toggleBuildMenu = useGameStore((state) => state.toggleBuildMenu);
  const resources = useGameStore((state) => state.resources);
  const [selectedType, setSelectedType] = useState<StructureType | null>(null);

  if (!showBuildMenu) return null;

  const structures = Object.values(STRUCTURE_DEFS);

  const canAfford = (def: StructureDef) => {
    return resources.parts >= def.cost.parts && resources.scrap >= def.cost.scrap;
  };

  return (
    <div className="modal-overlay">
      <div className="modal build-menu-modal">
        <h2 className="modal-title">Build</h2>
        
        <div className="build-list">
          {structures.map((def) => {
            const affordable = canAfford(def);
            
            return (
              <div
                key={def.type}
                className={`build-item ${!affordable ? 'unaffordable' : ''}`}
              >
                <div className="build-header">
                  <h3>{def.name}</h3>
                  <div className="build-cost">
                    <span>Parts: {def.cost.parts}</span>
                    <span>Scrap: {def.cost.scrap}</span>
                  </div>
                </div>
                <p className="build-description">{def.description}</p>
                <button
                  onClick={() => {
                    if (affordable) {
                      setSelectedType(def.type);
                      // In a full implementation, this would enter "placement mode"
                      // For M2, we'll auto-place or just deduct resources
                      toggleBuildMenu();
                      useGameStore.getState().buildStructure(def.type);
                    }
                  }}
                  disabled={!affordable}
                >
                  Build
                </button>
              </div>
            );
          })}
        </div>

        <button onClick={toggleBuildMenu} className="modal-close">
          Cancel
        </button>
      </div>
    </div>
  );
}
