// Hint system - NPCs can reveal true facts about the world

import { Zone, Biome } from './types';

export interface Hint {
  id: string;
  text: string;
  revealed: boolean;
}

// Generate hints about zones for an NPC
export function generateHintsForNpc(zones: Zone[], npcSeed: number): Hint[] {
  const hints: Hint[] = [];
  
  // Select 3-5 zones to give hints about
  const numHints = 3 + (npcSeed % 3);
  const selectedZones = [...zones]
    .sort(() => (npcSeed * 13 + npcSeed * 7) % 1000 - 500)
    .slice(0, numHints);
  
  for (const zone of selectedZones) {
    const hintTexts = getHintTextsForZone(zone);
    const hintIdx = Math.floor(npcSeed * 17) % hintTexts.length;
    
    hints.push({
      id: `hint_${zone.id}_${hintIdx}`,
      text: hintTexts[hintIdx],
      revealed: false,
    });
  }
  
  return hints;
}

// Get hint texts for a specific zone
function getHintTextsForZone(zone: Zone): string[] {
  const biomeHints: Record<Biome, string[]> = {
    mall: [
      `The ${zone.name} basement is flooded — bring extra fuel to dry off.`,
      `Saw raiders camped near ${zone.name}. Be ready.`,
      `${zone.name} has food stores if you can reach the second floor.`,
    ],
    motor: [
      `${zone.name} has fuel tanks still intact, worth the trip.`,
      `Watch for fires at ${zone.name}, lots of oil spills.`,
      `Parts galore at ${zone.name}, but tough to extract.`,
    ],
    grain: [
      `${zone.name} silos still have grain, but rats are bad.`,
      `${zone.name} is stable for now, good for beginners.`,
      `The access road to ${zone.name} is clear.`,
    ],
    clinic: [
      `${zone.name} is radioactive in the east wing. Avoid it.`,
      `Meds at ${zone.name}, but the building is unstable.`,
      `${zone.name} pharmacy was looted, but OR still has supplies.`,
    ],
    rail: [
      `${zone.name} has military freight — ammo and weapons.`,
      `Raiders control ${zone.name} during the day. Go at dusk.`,
      `${zone.name} derailment site, careful of twisted metal.`,
    ],
  };
  
  return biomeHints[zone.biome];
}

// Reveal the next unrevealed hint
export function revealNextHint(hints: Hint[]): { hints: Hint[]; revealed: string | null } {
  const nextUnrevealed = hints.find((h) => !h.revealed);
  
  if (!nextUnrevealed) {
    return { hints, revealed: null };
  }
  
  const newHints = hints.map((h) =>
    h.id === nextUnrevealed.id ? { ...h, revealed: true } : h
  );
  
  return { hints: newHints, revealed: nextUnrevealed.text };
}
