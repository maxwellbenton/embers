import { CampState, ResourceState } from './types';
import { calculateStructureEffects } from './build';

export interface DayResult {
  consumed: {
    food: number;
    water: number;
  };
  produced: {
    food: number;
    water: number;
  };
  moraleChange: number;
  events: string[];
  deaths: number;
}

// Daily consumption rates
const FOOD_PER_PERSON = 1;
const WATER_PER_PERSON = 1;
const MORALE_DRAIN_BASE = 2;
const MORALE_GAIN_BASE = 3;

export function tickDay(
  camp: CampState,
  resources: ResourceState
): { camp: CampState; resources: ResourceState; result: DayResult } {
  const effects = calculateStructureEffects(camp.structures);
  
  // Consumption
  const foodNeeded = camp.population * FOOD_PER_PERSON;
  const waterNeeded = camp.population * WATER_PER_PERSON;
  
  const foodConsumed = Math.min(resources.food, foodNeeded);
  const waterConsumed = Math.min(resources.water, waterNeeded);
  
  // Production
  const foodProduced = effects.foodPerDay;
  const waterProduced = effects.waterPerDay;
  
  // Update resources
  const newResources = {
    ...resources,
    food: resources.food - foodConsumed + foodProduced,
    water: resources.water - waterConsumed + waterProduced,
  };
  
  // Morale changes
  let moraleChange = 0;
  
  // Hunger/thirst penalties
  if (foodConsumed < foodNeeded) {
    moraleChange -= 10;
  }
  if (waterConsumed < waterNeeded) {
    moraleChange -= 15;
  }
  
  // Base morale drain
  moraleChange -= MORALE_DRAIN_BASE;
  
  // Structure bonuses
  moraleChange += effects.moraleBonus;
  
  // Comfort bonus if resources are good
  if (resources.food > foodNeeded * 3 && resources.water > waterNeeded * 3) {
    moraleChange += MORALE_GAIN_BASE;
  }
  
  const newMorale = Math.max(0, Math.min(100, camp.morale + moraleChange));
  
  // Deaths from starvation
  let deaths = 0;
  if (foodConsumed === 0 && waterConsumed === 0) {
    deaths = Math.floor(camp.population * 0.3); // 30% die from starvation
  } else if (foodConsumed < foodNeeded * 0.5) {
    deaths = 1; // 1 person dies from severe malnutrition
  }
  
  // Deaths from low morale (people leave)
  if (newMorale < 20) {
    deaths += 1;
  }
  
  const newPopulation = Math.max(0, camp.population - deaths);
  
  return {
    camp: {
      ...camp,
      population: newPopulation,
      morale: newMorale,
      day: camp.day + 1,
    },
    resources: newResources,
    result: {
      consumed: {
        food: foodConsumed,
        water: waterConsumed,
      },
      produced: {
        food: foodProduced,
        water: waterProduced,
      },
      moraleChange,
      events: [],
      deaths,
    },
  };
}

// Check if game is lost
export function isGameLost(camp: CampState): boolean {
  return camp.population <= 0;
}

// Check if game is won (for M6, but stub for now)
export function isGameWon(camp: CampState): boolean {
  // Win condition: radio mast at max level (for now just check if built)
  return camp.structures.some((s) => s.type === 'radio' && s.built);
}
