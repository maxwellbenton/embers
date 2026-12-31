export const RESOURCES = ['food', 'water', 'meds', 'scrap', 'parts', 'fuel', 'ammo'] as const;
export type Resource = (typeof RESOURCES)[number];
export type Resources = Record<Resource, number>;
/** What the player is carrying on a run. */
export type Pack = Partial<Resources>;

export type Archetype =
  | 'medic'
  | 'mechanic'
  | 'scout'
  | 'quartermaster'
  | 'oldtimer'
  | 'trader'
  | 'raider'
  | 'wanderer';

export const MOODS = ['friendly', 'neutral', 'wary', 'angry', 'afraid'] as const;
export type Mood = (typeof MOODS)[number];

/** Everything a conversation can do to the game. Nothing else a character says has any effect. */
export const INTENTS = [
  'none',
  'offer_trade',
  'reveal_hint',
  'agree_recruit',
  'refuse_recruit',
  'start_quest',
  'deescalate',
  'turn_hostile',
  'end_conversation',
] as const;
export type NpcIntent = (typeof INTENTS)[number];

export interface Hint {
  text: string;
  zoneId: string;
}

export interface Quest {
  resource: Resource;
  amount: number;
  done: boolean;
}

export interface NpcCard {
  id: string;
  name: string;
  archetype: Archetype;
  traits: [string, string];
  want: string;
  secret: string;
  disposition: number; // -5 to 5
  facts: string[]; // what they remember about the player, newest last
  hints: Hint[];
  revealedHints: number;
  quest: Quest | null;
  inStandoff: boolean;
  location: 'camp' | 'field';
}

export interface NpcTurn {
  say: string;
  mood: Mood;
  intent: NpcIntent;
  dispositionDelta: -1 | 0 | 1;
}

export type StructureType =
  | 'bunk'
  | 'still'
  | 'garden'
  | 'workshop'
  | 'radio'
  | 'barricade'
  | 'infirmary';

export interface Structure {
  id: string;
  type: StructureType;
  x: number;
  y: number;
}

export interface Camp {
  day: number;
  morale: number; // 0 to 100
  hungryDays: number;
  radioDays: number;
  structures: Structure[];
}

export type Biome = 'mall' | 'motor' | 'grain' | 'clinic' | 'rail';

export interface Zone {
  id: string;
  name: string;
  biome: Biome;
  distance: number; // km, sets fuel cost and danger
  discovered: boolean;
  seed: number;
}

export type Tile = 'floor' | 'wall' | 'door' | 'grass' | 'rubble' | 'water' | 'hazard';

export interface MapData {
  width: number;
  height: number;
  tiles: Tile[];
}

export interface Point {
  x: number;
  y: number;
}

/** Positions are tile coordinates of the entity's centre. */
export interface Entity extends Point {
  id: string;
  kind: 'npc' | 'dog' | 'raider' | 'loot' | 'exit' | 'hearth';
  hp?: number;
  cooldown?: number;
  npcId?: string;
  loot?: { resource: Resource; amount: number };
  target?: Point;
  wait?: number;
}
