// Archetype definitions for NPCs

import { Archetype } from '../game/types';

export interface ArchetypeDef {
  archetype: Archetype;
  description: string;
  skillBonus: string;
  commonWants: string[];
  commonSecrets: string[];
}

export const ARCHETYPE_DEFS: Record<Archetype, ArchetypeDef> = {
  medic: {
    archetype: 'medic',
    description: 'Former medical professional',
    skillBonus: 'Can heal injured survivors in infirmary',
    commonWants: ['morphine for chronic pain', 'medical textbooks', 'antibiotics'],
    commonSecrets: ['lost a patient', 'addicted to painkillers', 'unlicensed practice'],
  },
  mechanic: {
    archetype: 'mechanic',
    description: 'Vehicle and equipment repair specialist',
    skillBonus: 'Reduces fuel consumption on runs',
    commonWants: ['proper tools', 'spare parts', 'engineering manual'],
    commonSecrets: ['sabotaged a rival', 'stole from employer', 'caused an accident'],
  },
  scout: {
    archetype: 'scout',
    description: 'Knows the wasteland routes',
    skillBonus: 'Reveals adjacent zones when recruited',
    commonWants: ['good boots', 'binoculars', 'maps'],
    commonSecrets: ['abandoned a team', 'knows a hidden stash', 'double-crossed raiders'],
  },
  quartermaster: {
    archetype: 'quartermaster',
    description: 'Supply management expert',
    skillBonus: 'Increases food/water production by 25%',
    commonWants: ['inventory ledger', 'scales', 'lock picks'],
    commonSecrets: ['embezzled supplies', 'black market deals', 'hoards food'],
  },
  oldtimer: {
    archetype: 'oldtimer',
    description: 'Survivor from before the collapse',
    skillBonus: 'Provides hints about world lore',
    commonWants: ['old photos', 'a radio', 'coffee'],
    commonSecrets: ['knows what caused it', 'lost their family', 'was military'],
  },
  trader: {
    archetype: 'trader',
    description: 'Merchant with connections',
    skillBonus: '20% discount on barter prices',
    commonWants: ['trade goods', 'protection', 'a permanent spot'],
    commonSecrets: ['cons people', 'smuggles contraband', 'owes someone big'],
  },
  raider: {
    archetype: 'raider',
    description: 'Wasteland bandit',
    skillBonus: 'Can be talked down or recruited if desperate',
    commonWants: ['ammo', 'food', 'a way out'],
    commonSecrets: ['killed for less', 'fleeing their gang', 'looking for revenge'],
  },
  wanderer: {
    archetype: 'wanderer',
    description: 'Drifter with no ties',
    skillBonus: 'Flexible role, adapts to camp needs',
    commonWants: ['safety', 'purpose', 'a bed'],
    commonSecrets: ['running from the past', 'witnessed something', 'lost everyone'],
  },
};
