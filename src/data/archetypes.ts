// Archetype definitions for NPCs

import type { Archetype, Resource } from '../game/types';

export interface ArchetypeDef {
  description: string;
  skillBonus: string;
  commonWants: string[];
  commonSecrets: string[];
  /** What they ask for once they trust you. */
  asks: { resource: Resource; amount: number };
}

export const ARCHETYPE_DEFS: Record<Archetype, ArchetypeDef> = {
  medic: {
    description: 'Former medical professional',
    skillBonus: 'With an infirmary, heals you fully overnight',
    commonWants: ['something for a bad knee', 'medical textbooks', 'antibiotics'],
    commonSecrets: ['lost a patient', 'hides how bad the knee is', 'unlicensed practice'],
    asks: { resource: 'meds', amount: 3 },
  },
  mechanic: {
    description: 'Vehicle and equipment repair specialist',
    skillBonus: 'Runs cost a quarter less fuel, and the workshop makes more parts',
    commonWants: ['proper tools', 'spare parts', 'engineering manual'],
    commonSecrets: ['sabotaged a rival', 'stole from employer', 'caused an accident'],
    asks: { resource: 'parts', amount: 5 },
  },
  scout: {
    description: 'Knows the wasteland routes',
    skillBonus: 'Points out a new zone on joining',
    commonWants: ['good boots', 'binoculars', 'maps'],
    commonSecrets: ['abandoned a team', 'knows a hidden stash', 'double-crossed raiders'],
    asks: { resource: 'water', amount: 6 },
  },
  quartermaster: {
    description: 'Supply management expert',
    skillBonus: 'Trades, and stretches the food by 1 a day',
    commonWants: ['inventory ledger', 'scales', 'lock picks'],
    commonSecrets: ['embezzled supplies', 'black market deals', 'hoards food'],
    asks: { resource: 'scrap', amount: 15 },
  },
  oldtimer: {
    description: 'Survivor from before the collapse',
    skillBonus: 'Steadies the camp: +1 morale a day',
    commonWants: ['old photos', 'a radio', 'coffee'],
    commonSecrets: ['knows what caused it', 'lost their family', 'was military'],
    asks: { resource: 'food', amount: 6 },
  },
  trader: {
    description: 'Merchant with connections',
    skillBonus: 'Trades at better prices once at camp',
    commonWants: ['trade goods', 'protection', 'a permanent spot'],
    commonSecrets: ['cons people', 'smuggles contraband', 'owes someone big'],
    asks: { resource: 'fuel', amount: 5 },
  },
  raider: {
    description: 'Wasteland bandit',
    skillBonus: 'Adds to raid defense',
    commonWants: ['ammo', 'food', 'a way out'],
    commonSecrets: ['left someone behind', 'fleeing their gang', 'looking for revenge'],
    asks: { resource: 'ammo', amount: 10 },
  },
  wanderer: {
    description: 'Drifter with no ties',
    skillBonus: 'One more pair of hands: +1 scrap a day',
    commonWants: ['safety', 'purpose', 'a bed'],
    commonSecrets: ['running from the past', 'witnessed something', 'lost everyone'],
    asks: { resource: 'food', amount: 4 },
  },
};
