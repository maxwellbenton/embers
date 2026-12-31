// Core types for Last Signal - write these first, import everywhere

export type Resource = "food" | "water" | "meds" | "scrap" | "parts" | "fuel" | "ammo";

export type Archetype = 
  | "medic" 
  | "mechanic" 
  | "scout" 
  | "quartermaster" 
  | "oldtimer" 
  | "trader" 
  | "raider" 
  | "wanderer";

export type Mood = "friendly" | "neutral" | "wary" | "angry" | "afraid";

export type NpcIntent =
  | "none"
  | "offer_trade"
  | "reveal_hint"
  | "agree_recruit"
  | "refuse_recruit"
  | "start_quest"
  | "deescalate"
  | "turn_hostile"
  | "end_conversation";

export interface NpcCard {
  id: string;
  name: string;
  archetype: Archetype;
  traits: [string, string];
  want: string;
  secret: string;
  disposition: number; // clamped [-5, 5]
  facts: string[]; // ≤6, FIFO
  hints: string[];
  revealedHints: number;
  flags: {
    trader: boolean;
    recruitable: boolean;
    canTurnHostile: boolean;
    inStandoff: boolean;
  };
  location: "camp" | { zoneId: string };
}

export interface NpcTurn {
  say: string;
  mood: Mood;
  intent: NpcIntent;
  dispositionDelta: -1 | 0 | 1;
}

// Additional game state types

export interface PlayerState {
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  speed: number;
  injured: boolean;
}

export interface ResourceState {
  food: number;
  water: number;
  meds: number;
  scrap: number;
  parts: number;
  fuel: number;
  ammo: number;
}

export interface InventoryItem {
  id: string;
  name: string;
  type: Resource | "tool" | "weapon" | "misc";
  weight: number;
  stackSize: number;
}

export interface CampState {
  population: number;
  maxPopulation: number;
  morale: number; // 0-100
  day: number;
  structures: Structure[];
}

export interface Structure {
  id: string;
  type: StructureType;
  x: number;
  y: number;
  built: boolean;
}

export type StructureType = 
  | "bunk" 
  | "still" 
  | "garden" 
  | "workshop" 
  | "radio" 
  | "barricade" 
  | "infirmary";

export interface Zone {
  id: string;
  name: string;
  biome: Biome;
  x: number;
  y: number;
  distance: number; // affects fuel cost
  discovered: boolean;
  seed: number;
}

export type Biome = "mall" | "motor" | "grain" | "clinic" | "rail";

export interface Entity {
  id: string;
  type: EntityType;
  x: number;
  y: number;
  hp?: number;
  maxHp?: number;
  hostile?: boolean;
  npcCard?: NpcCard;
  data?: Record<string, any>; // For additional type-specific data
}

export type EntityType = "player" | "npc" | "enemy" | "loot" | "structure";

export type Tile = 
  | "floor" 
  | "wall" 
  | "door" 
  | "grass" 
  | "rubble" 
  | "water" 
  | "hazard";

export interface MapData {
  width: number;
  height: number;
  tiles: Tile[];
  entities: Entity[];
}

export interface GameInput {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  interact: boolean;
  inventory: boolean;
  build: boolean;
}
