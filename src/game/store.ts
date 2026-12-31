import { create } from 'zustand';
import { PlayerState, ResourceState, CampState, MapData, Entity, Zone, Biome, InventoryItem, Structure, StructureType, NpcCard, NpcIntent, Archetype } from './types';
import { generateBaseMap, generateZoneMap, findWalkablePosition } from '../world/mapgen';
import { calculateWeight, MAX_CARRY_WEIGHT } from './inventory';
import { STRUCTURE_DEFS, canPlaceStructure, calculateStructureEffects } from './build';
import { tickDay, DayResult, isGameLost } from './day';
import { getRandomEvent, GameEvent } from '../data/events';
import { generateName } from '../data/names';
import { generateTraits } from '../data/traits';
import { ARCHETYPE_DEFS } from '../data/archetypes';

interface MetaState {
  aiEnabled: boolean;
  debugMode: boolean;
  paused: boolean;
}

interface RunState {
  inRun: boolean;
  currentZoneId: string | null;
  duskMeter: number;
  inventory: InventoryItem[];
}

interface UIState {
  showInventory: boolean;
  showBuildMenu: boolean;
  showDialogue: boolean;
  showZoneMap: boolean;
  showDayReport: boolean;
  dialogueNpcId: string | null;
}

interface GameState {
  // Meta
  meta: MetaState;
  setAiEnabled: (enabled: boolean) => void;
  setDebugMode: (enabled: boolean) => void;
  setPaused: (paused: boolean) => void;

  // Player
  player: PlayerState;
  movePlayer: (dx: number, dy: number) => void;
  damagePlayer: (amount: number) => void;

  // Resources
  resources: ResourceState;
  addResource: (type: keyof ResourceState, amount: number) => void;

  // Camp
  camp: CampState;
  dayResult: DayResult | null;
  gameOver: boolean;
  advanceDay: () => void;
  buildStructure: (type: StructureType) => void;

  // Zones
  zones: Zone[];
  discoverZone: (zoneId: string) => void;

  // NPCs
  npcs: NpcCard[];
  spawnNpc: (archetype: Archetype, location: "camp" | { zoneId: string }) => string;
  updateNpcDisposition: (npcId: string, delta: -1 | 0 | 1) => void;
  addNpcFact: (npcId: string, fact: string) => void;
  recruitNpc: (npcId: string) => boolean;
  removeNpc: (npcId: string) => void;
  executeIntent: (npcId: string, intent: NpcIntent) => void;

  // World
  map: MapData;
  entities: Entity[];

  // Run
  run: RunState;
  startRun: (zoneId: string) => void;
  endRun: (died?: boolean) => void;
  tickDusk: (amount: number) => void;
  collectLoot: (lootId: string) => void;

  // UI
  ui: UIState;
  toggleInventory: () => void;
  toggleBuildMenu: () => void;
  closeDayReport: () => void;

  // Save/Load
  saveGame: () => void;
  loadGame: () => boolean;
  toggleZoneMap: () => void;
  openDialogue: (npcId: string) => void;
  closeDialogue: () => void;

  // Init
  initGame: () => void;
}

// Initial zones (5 zones, only first is discovered)
const INITIAL_ZONES: Zone[] = [
  { id: 'mall_1', name: 'Flooded Mall', biome: 'mall', x: -2, y: 3, distance: 5, discovered: true, seed: 12345 },
  { id: 'motor_1', name: 'Motor Pool', biome: 'motor', x: 4, y: -1, distance: 8, discovered: false, seed: 23456 },
  { id: 'grain_1', name: 'Grain Elevator', biome: 'grain', x: -3, y: -4, distance: 6, discovered: false, seed: 34567 },
  { id: 'clinic_1', name: 'Clinic Ruins', biome: 'clinic', x: 1, y: 5, distance: 10, discovered: false, seed: 45678 },
  { id: 'rail_1', name: 'Rail Yard', biome: 'rail', x: 6, y: 2, distance: 12, discovered: false, seed: 56789 },
];

export const useGameStore = create<GameState>((set, get) => ({
  // Initial meta state
  meta: {
    aiEnabled: false,
    debugMode: false,
    paused: false,
  },

  setAiEnabled: (enabled) => set((state) => ({ 
    meta: { ...state.meta, aiEnabled: enabled } 
  })),

  setDebugMode: (enabled) => set((state) => ({ 
    meta: { ...state.meta, debugMode: enabled } 
  })),

  setPaused: (paused) => set((state) => ({ 
    meta: { ...state.meta, paused: paused } 
  })),

  // Initial player state
  player: {
    x: 12,
    y: 8,
    hp: 100,
    maxHp: 100,
    speed: 4,
    injured: false,
  },

  movePlayer: (dx, dy) => set((state) => {
    const newX = state.player.x + dx;
    const newY = state.player.y + dy;
    
    // Check walkability
    const map = state.map;
    if (newX < 0 || newX >= map.width || newY < 0 || newY >= map.height) {
      return state;
    }
    
    const tile = map.tiles[Math.floor(newY) * map.width + Math.floor(newX)];
    const walkable = ['floor', 'door', 'grass'].includes(tile);
    
    if (!walkable) {
      return state;
    }
    
    return {
      player: { ...state.player, x: newX, y: newY },
    };
  }),

  damagePlayer: (amount) => set((state) => ({
    player: {
      ...state.player,
      hp: Math.max(0, state.player.hp - amount),
    },
  })),

  // Initial resources
  resources: {
    food: 10,
    water: 10,
    meds: 5,
    scrap: 20,
    parts: 5,
    fuel: 10,
    ammo: 20,
  },

  addResource: (type, amount) => set((state) => ({
    resources: {
      ...state.resources,
      [type]: Math.max(0, state.resources[type] + amount),
    },
  })),

  // Initial camp state
  camp: {
    population: 3,
    maxPopulation: 4,
    morale: 50,
    day: 1,
    structures: [],
  },

  dayResult: null,
  gameOver: false,

  advanceDay: () => {
    const state = get();
    
    // Don't advance if game is over
    if (state.gameOver) return;
    
    // Run daily tick
    const { camp: newCamp, resources: newResources, result } = tickDay(
      state.camp,
      state.resources
    );
    
    // Apply random event
    const event = getRandomEvent();
    if (event) {
      result.events.push(event.description);
      
      // Apply event effects
      if (event.effects) {
        if (event.effects.resources) {
          for (const [key, value] of Object.entries(event.effects.resources)) {
            newResources[key as keyof ResourceState] = Math.max(
              0,
              newResources[key as keyof ResourceState] + value
            );
          }
        }
        if (event.effects.morale) {
          newCamp.morale = Math.max(0, Math.min(100, newCamp.morale + event.effects.morale));
        }
      }
    }
    
    // Update max population from structures
    const effects = calculateStructureEffects(newCamp.structures);
    newCamp.maxPopulation = 4 + effects.capacity;
    
    // Check game over
    const lost = isGameLost(newCamp);
    
    set({
      camp: newCamp,
      resources: newResources,
      dayResult: result,
      gameOver: lost,
      ui: { ...state.ui, showDayReport: true },
    });
    
    // Auto-save
    get().saveGame();
  },

  buildStructure: (type) => {
    const state = get();
    const def = STRUCTURE_DEFS[type];
    
    // Check resources
    if (state.resources.parts < def.cost.parts || state.resources.scrap < def.cost.scrap) {
      console.warn('Not enough resources to build!');
      return;
    }
    
    // Find a valid placement (simplified - just find first available spot)
    let placed = false;
    for (let y = 1; y < state.map.height - def.size.height - 1 && !placed; y++) {
      for (let x = 1; x < state.map.width - def.size.width - 1 && !placed; x++) {
        if (canPlaceStructure(state.map, state.camp.structures, type, x, y)) {
          const structureId = `${type}_${Date.now()}`;
          const newStructure: Structure = {
            id: structureId,
            type,
            x,
            y,
            built: true,
          };
          
          // Create entity for rendering
          const structureEntity: Entity = {
            id: structureId,
            type: 'structure',
            x,
            y,
            data: { structureType: type },
          };
          
          set({
            resources: {
              ...state.resources,
              parts: state.resources.parts - def.cost.parts,
              scrap: state.resources.scrap - def.cost.scrap,
            },
            camp: {
              ...state.camp,
              structures: [...state.camp.structures, newStructure],
            },
            entities: [...state.entities, structureEntity],
          });
          
          placed = true;
        }
      }
    }
    
    if (!placed) {
      console.warn('No valid placement found!');
    }
  },

  // Zones
  zones: INITIAL_ZONES,

  discoverZone: (zoneId) => set((state) => ({
    zones: state.zones.map((z) =>
      z.id === zoneId ? { ...z, discovered: true } : z
    ),
  })),

  // NPCs
  npcs: [],

  spawnNpc: (archetype, location) => {
    const state = get();
    const seed = Date.now() + state.npcs.length;
    
    const name = generateName(seed);
    const traits = generateTraits(seed);
    const archDef = ARCHETYPE_DEFS[archetype];
    
    // Pick random want and secret from archetype
    const want = archDef.commonWants[seed % archDef.commonWants.length];
    const secret = archDef.commonSecrets[seed % archDef.commonSecrets.length];
    
    const npcId = `npc_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const newNpc: NpcCard = {
      id: npcId,
      name,
      archetype,
      traits: [traits[0], traits[1]],
      want,
      secret,
      disposition: 0, // neutral
      facts: [],
      hints: [],
      revealedHints: 0,
      flags: {
        trader: archetype === 'trader' || archetype === 'quartermaster',
        recruitable: location !== 'camp',
        canTurnHostile: archetype === 'raider' || archetype === 'wanderer',
        inStandoff: false,
      },
      location,
    };
    
    // Create entity for rendering
    const entityPos = location === 'camp' 
      ? findWalkablePosition(state.map)
      : { x: Math.floor(Math.random() * 30) + 5, y: Math.floor(Math.random() * 30) + 5 };
    
    const npcEntity: Entity = {
      id: npcId,
      type: 'npc',
      x: entityPos.x,
      y: entityPos.y,
      hp: 100,
      maxHp: 100,
      hostile: false,
      npcCard: newNpc,
    };
    
    set({
      npcs: [...state.npcs, newNpc],
      entities: [...state.entities, npcEntity],
    });
    
    return npcId;
  },

  updateNpcDisposition: (npcId, delta) => set((state) => ({
    npcs: state.npcs.map((npc) =>
      npc.id === npcId
        ? { ...npc, disposition: Math.max(-5, Math.min(5, npc.disposition + delta)) }
        : npc
    ),
  })),

  addNpcFact: (npcId, fact) => set((state) => ({
    npcs: state.npcs.map((npc) => {
      if (npc.id !== npcId) return npc;
      
      const newFacts = [...npc.facts, fact];
      // Keep only last 6 facts (FIFO)
      if (newFacts.length > 6) {
        newFacts.shift();
      }
      
      return { ...npc, facts: newFacts };
    }),
  })),

  recruitNpc: (npcId) => {
    const state = get();
    const npc = state.npcs.find((n) => n.id === npcId);
    
    if (!npc || !npc.flags.recruitable) return false;
    if (npc.disposition < 3) return false;
    if (state.camp.population >= state.camp.capacity) return false;
    
    // Move NPC to camp
    set((prevState) => ({
      npcs: prevState.npcs.map((n) =>
        n.id === npcId
          ? { ...n, location: 'camp', flags: { ...n.flags, recruitable: false } }
          : n
      ),
      camp: {
        ...prevState.camp,
        population: prevState.camp.population + 1,
      },
    }));
    
    return true;
  },

  removeNpc: (npcId) => set((state) => ({
    npcs: state.npcs.filter((n) => n.id !== npcId),
    entities: state.entities.filter((e) => e.id !== npcId),
  })),

  executeIntent: (npcId, intent) => {
    const state = get();
    const npc = state.npcs.find((n) => n.id === npcId);
    if (!npc) return;
    
    switch (intent) {
      case 'offer_trade':
        // Open barter panel (set in UI state)
        break;
        
      case 'reveal_hint':
        if (npc.hints.length > npc.revealedHints && npc.disposition >= 0) {
          set((s) => ({
            npcs: s.npcs.map((n) =>
              n.id === npcId ? { ...n, revealedHints: n.revealedHints + 1 } : n
            ),
          }));
        }
        break;
        
      case 'agree_recruit':
        get().recruitNpc(npcId);
        break;
        
      case 'turn_hostile':
        if (npc.flags.canTurnHostile) {
          set((s) => ({
            entities: s.entities.map((e) =>
              e.id === npcId ? { ...e, type: 'enemy', hostile: true } : e
            ),
          }));
        }
        break;
        
      case 'deescalate':
        if (npc.flags.inStandoff) {
          set((s) => ({
            npcs: s.npcs.map((n) =>
              n.id === npcId ? { ...n, flags: { ...n.flags, inStandoff: false } } : n
            ),
          }));
        }
        break;
        
      case 'start_quest':
        // Quest system will be implemented separately
        break;
        
      case 'end_conversation':
        get().closeDialogue();
        break;
        
      default:
        break;
    }
  },

  // World
  map: generateBaseMap(),
  entities: [],

  // Run state
  run: {
    inRun: false,
    currentZoneId: null,
    duskMeter: 100,
    inventory: [],
  },

  startRun: (zoneId) => {
    const state = get();
    const zone = state.zones.find((z) => z.id === zoneId);
    if (!zone) return;

    // Consume fuel for travel
    const fuelCost = Math.ceil(zone.distance / 2);
    if (state.resources.fuel < fuelCost) {
      console.warn('Not enough fuel!');
      return;
    }

    set((state) => ({
      resources: { ...state.resources, fuel: state.resources.fuel - fuelCost },
    }));

    // Generate zone map
    const zoneMap = generateZoneMap(zone.biome, zone.seed);
    const startPos = findWalkablePosition(zoneMap);

    // Add player entity to zone
    const playerEntity: Entity = {
      id: 'player',
      type: 'player',
      x: startPos.x,
      y: startPos.y,
    };

    set({
      run: {
        inRun: true,
        currentZoneId: zoneId,
        duskMeter: 100,
        inventory: [],
      },
      map: zoneMap,
      entities: [playerEntity, ...zoneMap.entities],
      player: {
        ...state.player,
        x: startPos.x,
        y: startPos.y,
      },
      ui: { ...state.ui, showZoneMap: false },
    });
  },

  endRun: (died = false) => {
    const state = get();
    
    if (died) {
      // Drop carried loot, return injured
      set({
        run: {
          inRun: false,
          currentZoneId: null,
          duskMeter: 0,
          inventory: [],
        },
        player: {
          ...state.player,
          hp: Math.max(1, state.player.hp),
          injured: true,
        },
      });
    } else {
      // Transfer run inventory to base resources
      const runInventory = state.run.inventory;
      const newResources = { ...state.resources };
      
      for (const item of runInventory) {
        if (item.type in newResources) {
          newResources[item.type as keyof ResourceState] += item.stackSize;
        }
      }
      
      set({
        resources: newResources,
        run: {
          inRun: false,
          currentZoneId: null,
          duskMeter: 0,
          inventory: [],
        },
      });
    }

    // Return to base
    const baseMap = generateBaseMap();
    const startPos = findWalkablePosition(baseMap);
    
    const playerEntity: Entity = {
      id: 'player',
      type: 'player',
      x: startPos.x,
      y: startPos.y,
    };

    set({
      map: baseMap,
      entities: [playerEntity],
      player: {
        ...get().player,
        x: startPos.x,
        y: startPos.y,
      },
    });
  },

  tickDusk: (amount) => set((state) => {
    const newDusk = Math.max(0, state.run.duskMeter - amount);
    
    // If dusk reaches 0, force extraction with penalty
    if (newDusk === 0 && state.run.duskMeter > 0) {
      // This would trigger escalating threats, but for M1 we'll just warn
      console.warn('Dusk! Time to extract!');
    }
    
    return {
      run: { ...state.run, duskMeter: newDusk },
    };
  }),

  collectLoot: (lootId) => set((state) => {
    const lootEntity = state.entities.find((e) => e.id === lootId && e.type === 'loot');
    if (!lootEntity) return state;

    // Generate random loot item (simplified for M1)
    const resources: (keyof ResourceState)[] = ['food', 'water', 'meds', 'scrap', 'parts', 'fuel', 'ammo'];
    const randomResource = resources[Math.floor(Math.random() * resources.length)];
    const amount = Math.floor(Math.random() * 5) + 1;

    // Create inventory item
    const newItem: InventoryItem = {
      id: `${randomResource}_${Date.now()}`,
      name: randomResource,
      type: randomResource,
      weight: 1,
      stackSize: amount,
    };

    // Check carry weight
    const currentWeight = calculateWeight(state.run.inventory);
    if (currentWeight + newItem.weight * newItem.stackSize > MAX_CARRY_WEIGHT) {
      console.warn('Inventory full!');
      return state;
    }

    // Add to run inventory and remove loot entity
    return {
      run: {
        ...state.run,
        inventory: [...state.run.inventory, newItem],
      },
      entities: state.entities.filter((e) => e.id !== lootId),
    };
  }),

  // UI state
  ui: {
    showInventory: false,
    showBuildMenu: false,
    showDialogue: false,
    showZoneMap: false,
    showDayReport: false,
    dialogueNpcId: null,
  },

  toggleInventory: () => set((state) => ({
    ui: { ...state.ui, showInventory: !state.ui.showInventory },
  })),

  toggleBuildMenu: () => set((state) => ({
    ui: { ...state.ui, showBuildMenu: !state.ui.showBuildMenu },
  })),

  toggleZoneMap: () => set((state) => ({
    ui: { ...state.ui, showZoneMap: !state.ui.showZoneMap },
  })),

  openDialogue: (npcId) => set((state) => ({
    ui: { ...state.ui, showDialogue: true, dialogueNpcId: npcId },
  })),

  closeDialogue: () => set((state) => ({
    ui: { ...state.ui, showDialogue: false, dialogueNpcId: null },
  })),

  closeDayReport: () => set((state) => ({
    ui: { ...state.ui, showDayReport: false },
    dayResult: null,
  })),

  // Save/Load
  saveGame: () => {
    try {
      const state = get();
      const saveData = {
        player: state.player,
        resources: state.resources,
        camp: state.camp,
        zones: state.zones,
        meta: { day: state.camp.day },
      };
      localStorage.setItem('lastsignal.save.v1', JSON.stringify(saveData));
    } catch (error) {
      console.error('Failed to save game:', error);
    }
  },

  loadGame: () => {
    try {
      const saveDataStr = localStorage.getItem('lastsignal.save.v1');
      if (!saveDataStr) return false;
      
      const saveData = JSON.parse(saveDataStr);
      const state = get();
      
      set({
        player: saveData.player,
        resources: saveData.resources,
        camp: saveData.camp,
        zones: saveData.zones,
      });
      
      // Regenerate base map
      const map = generateBaseMap();
      const playerEntity: Entity = {
        id: 'player',
        type: 'player',
        x: saveData.player.x,
        y: saveData.player.y,
      };
      
      // Recreate structure entities from saved structures
      const structureEntities: Entity[] = saveData.camp.structures.map((s: Structure) => ({
        id: s.id,
        type: 'structure' as const,
        x: s.x,
        y: s.y,
        data: { structureType: s.type },
      }));
      
      set({
        map,
        entities: [playerEntity, ...structureEntities],
      });
      
      return true;
    } catch (error) {
      console.error('Failed to load game:', error);
      return false;
    }
  },

  // Initialize game
  initGame: () => {
    // Try to load saved game first
    const loaded = get().loadGame();
    if (loaded) {
      console.log('Loaded saved game');
      return;
    }
    
    // Otherwise start new game
    const map = generateBaseMap();
    const startPos = findWalkablePosition(map);
    
    set({
      map,
      player: {
        x: startPos.x,
        y: startPos.y,
        hp: 100,
        maxHp: 100,
        speed: 4,
        injured: false,
      },
      entities: [
        {
          id: 'player',
          type: 'player',
          x: startPos.x,
          y: startPos.y,
        },
      ],
    });
    
    // Spawn initial camp NPCs
    const { spawnNpc } = get();
    spawnNpc('medic', 'camp');
    spawnNpc('mechanic', 'camp');
    spawnNpc('quartermaster', 'camp');
  },
}));
