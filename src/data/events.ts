// Evening events that occur at end of day

export interface GameEvent {
  id: string;
  title: string;
  description: string;
  effects?: {
    resources?: {
      food?: number;
      water?: number;
      meds?: number;
      scrap?: number;
      parts?: number;
      fuel?: number;
      ammo?: number;
    };
    morale?: number;
  };
}

export const EVENING_EVENTS: GameEvent[] = [
  {
    id: 'scavenge_find',
    title: 'Lucky Find',
    description: 'Someone found a stash of supplies while clearing rubble.',
    effects: {
      resources: { scrap: 5, parts: 2 },
      morale: 2,
    },
  },
  {
    id: 'tool_break',
    title: 'Tool Breaks',
    description: 'A critical tool broke during repairs. Morale takes a hit.',
    effects: {
      morale: -3,
    },
  },
  {
    id: 'good_sleep',
    title: 'Restful Night',
    description: 'Everyone got a good night\'s sleep for once.',
    effects: {
      morale: 4,
    },
  },
  {
    id: 'argument',
    title: 'Argument',
    description: 'A heated argument broke out over rations.',
    effects: {
      morale: -5,
    },
  },
  {
    id: 'rain_collection',
    title: 'Rain Collection',
    description: 'A brief rain shower filled some containers.',
    effects: {
      resources: { water: 3 },
      morale: 1,
    },
  },
  {
    id: 'rat_infestation',
    title: 'Rat Infestation',
    description: 'Rats got into the food stores.',
    effects: {
      resources: { food: -2 },
      morale: -2,
    },
  },
  {
    id: 'campfire_story',
    title: 'Campfire Stories',
    description: 'Someone shared stories from before. Lifted everyone\'s spirits.',
    effects: {
      morale: 5,
    },
  },
  {
    id: 'medical_emergency',
    title: 'Medical Emergency',
    description: 'Someone got sick. Used some medical supplies.',
    effects: {
      resources: { meds: -1 },
      morale: -3,
    },
  },
  {
    id: 'repair_success',
    title: 'Successful Repair',
    description: 'Fixed something that\'s been broken for weeks.',
    effects: {
      morale: 3,
    },
  },
  {
    id: 'found_ammo',
    title: 'Ammunition Found',
    description: 'Found a box of ammunition in an old locker.',
    effects: {
      resources: { ammo: 8 },
      morale: 2,
    },
  },
];

// Get a random evening event
export function getRandomEvent(): GameEvent | null {
  // 40% chance of no event
  if (Math.random() < 0.4) {
    return null;
  }
  
  const index = Math.floor(Math.random() * EVENING_EVENTS.length);
  return EVENING_EVENTS[index];
}
