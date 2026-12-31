import { Structure, StructureType, MapData } from './types';

export interface StructureDef {
  type: StructureType;
  name: string;
  description: string;
  cost: {
    parts: number;
    scrap: number;
  };
  size: { width: number; height: number };
  effects: {
    capacity?: number;
    waterPerDay?: number;
    foodPerDay?: number;
    moraleBonus?: number;
    defense?: number;
    unlocksCrafting?: boolean;
    discoversZones?: boolean;
    healsInjured?: boolean;
  };
}

export const STRUCTURE_DEFS: Record<StructureType, StructureDef> = {
  bunk: {
    type: 'bunk',
    name: 'Bunk',
    description: '+1 survivor capacity',
    cost: { parts: 4, scrap: 10 },
    size: { width: 1, height: 1 },
    effects: { capacity: 1 },
  },
  still: {
    type: 'still',
    name: 'Water Still',
    description: '+2 water per day',
    cost: { parts: 6, scrap: 15 },
    size: { width: 1, height: 1 },
    effects: { waterPerDay: 2 },
  },
  garden: {
    type: 'garden',
    name: 'Garden Plot',
    description: '+1 food per day (slow but steady)',
    cost: { parts: 3, scrap: 8 },
    size: { width: 1, height: 1 },
    effects: { foodPerDay: 1 },
  },
  workshop: {
    type: 'workshop',
    name: 'Workshop',
    description: 'Unlocks crafting recipes',
    cost: { parts: 8, scrap: 20 },
    size: { width: 2, height: 2 },
    effects: { unlocksCrafting: true, moraleBonus: 5 },
  },
  radio: {
    type: 'radio',
    name: 'Radio Mast',
    description: 'Reveals new zones, attracts wanderers',
    cost: { parts: 10, scrap: 30 },
    size: { width: 1, height: 2 },
    effects: { discoversZones: true, moraleBonus: 10 },
  },
  barricade: {
    type: 'barricade',
    name: 'Barricade',
    description: '+5 raid defense per segment',
    cost: { parts: 2, scrap: 6 },
    size: { width: 1, height: 1 },
    effects: { defense: 5 },
  },
  infirmary: {
    type: 'infirmary',
    name: 'Infirmary',
    description: 'Heals injured overnight (requires Medic)',
    cost: { parts: 8, scrap: 25 },
    size: { width: 2, height: 2 },
    effects: { healsInjured: true, moraleBonus: 5 },
  },
};

// Check if a structure can be placed at position
export function canPlaceStructure(
  map: MapData,
  structures: Structure[],
  type: StructureType,
  x: number,
  y: number
): boolean {
  const def = STRUCTURE_DEFS[type];
  
  // Check bounds
  if (x < 0 || y < 0 || x + def.size.width > map.width || y + def.size.height > map.height) {
    return false;
  }
  
  // Check tiles are walkable/floor
  for (let dy = 0; dy < def.size.height; dy++) {
    for (let dx = 0; dx < def.size.width; dx++) {
      const tileX = x + dx;
      const tileY = y + dy;
      const tile = map.tiles[tileY * map.width + tileX];
      
      if (tile !== 'floor' && tile !== 'grass') {
        return false;
      }
    }
  }
  
  // Check no overlapping structures
  for (const structure of structures) {
    const sDef = STRUCTURE_DEFS[structure.type];
    
    // Simple AABB collision
    if (
      x < structure.x + sDef.size.width &&
      x + def.size.width > structure.x &&
      y < structure.y + sDef.size.height &&
      y + def.size.height > structure.y
    ) {
      return false;
    }
  }
  
  return true;
}

// Calculate total structure effects
export function calculateStructureEffects(structures: Structure[]) {
  const effects = {
    capacity: 0,
    waterPerDay: 0,
    foodPerDay: 0,
    moraleBonus: 0,
    defense: 0,
    unlocksCrafting: false,
    discoversZones: false,
    healsInjured: false,
  };
  
  for (const structure of structures) {
    if (!structure.built) continue;
    
    const def = STRUCTURE_DEFS[structure.type];
    effects.capacity += def.effects.capacity || 0;
    effects.waterPerDay += def.effects.waterPerDay || 0;
    effects.foodPerDay += def.effects.foodPerDay || 0;
    effects.moraleBonus += def.effects.moraleBonus || 0;
    effects.defense += def.effects.defense || 0;
    effects.unlocksCrafting = effects.unlocksCrafting || def.effects.unlocksCrafting || false;
    effects.discoversZones = effects.discoversZones || def.effects.discoversZones || false;
    effects.healsInjured = effects.healsInjured || def.effects.healsInjured || false;
  }
  
  return effects;
}
