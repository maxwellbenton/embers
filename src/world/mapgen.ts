import { MapData, Tile, Entity, Biome } from '../game/types';
import { isTileWalkable } from './tiles';
import { ZONE_DEFS, weightedRandom } from './zones';
import { spawnLootNodes, spawnEnemies } from './entities';

// Base map is a fixed 24x16 layout
const BASE_MAP_WIDTH = 24;
const BASE_MAP_HEIGHT = 16;

// Zone maps are larger 40x40
const ZONE_MAP_WIDTH = 40;
const ZONE_MAP_HEIGHT = 40;

// Simple base map layout (for M0, just a basic enclosed area)
const BASE_MAP_LAYOUT = `
########################
#......................#
#......................#
#......................#
#.........##...........#
#.........##...........#
#......................#
#......................#
#......................#
#.........##...........#
#.........##...........#
#......................#
#......................#
#......................#
#......................#
########################
`;

function charToTile(char: string): Tile {
  switch (char) {
    case '#': return 'wall';
    case '.': return 'floor';
    case '+': return 'door';
    case '~': return 'water';
    case '%': return 'rubble';
    case 'X': return 'hazard';
    default: return 'grass';
  }
}

export function generateBaseMap(): MapData {
  const lines = BASE_MAP_LAYOUT.trim().split('\n');
  const tiles: Tile[] = [];
  
  for (const line of lines) {
    for (const char of line) {
      tiles.push(charToTile(char));
    }
  }
  
  return {
    width: BASE_MAP_WIDTH,
    height: BASE_MAP_HEIGHT,
    tiles,
    entities: [],
  };
}

// Generate a procedural zone map
export function generateZoneMap(biome: Biome, seed: number): MapData {
  const rng = new SeededRandom(seed);
  const zoneDef = ZONE_DEFS[biome];
  
  // Create base tiles
  const tiles: Tile[] = new Array(ZONE_MAP_WIDTH * ZONE_MAP_HEIGHT);
  
  // Fill with floor/grass
  const baseTile: Tile = biome === 'mall' ? 'floor' : 'grass';
  tiles.fill(baseTile);
  
  // Add walls around perimeter
  for (let x = 0; x < ZONE_MAP_WIDTH; x++) {
    tiles[x] = 'wall';
    tiles[(ZONE_MAP_HEIGHT - 1) * ZONE_MAP_WIDTH + x] = 'wall';
  }
  for (let y = 0; y < ZONE_MAP_HEIGHT; y++) {
    tiles[y * ZONE_MAP_WIDTH] = 'wall';
    tiles[y * ZONE_MAP_WIDTH + (ZONE_MAP_WIDTH - 1)] = 'wall';
  }
  
  // Add some random rooms/obstacles
  const numRooms = rng.nextInt(5, 10);
  for (let i = 0; i < numRooms; i++) {
    const roomW = rng.nextInt(3, 8);
    const roomH = rng.nextInt(3, 8);
    const roomX = rng.nextInt(2, ZONE_MAP_WIDTH - roomW - 2);
    const roomY = rng.nextInt(2, ZONE_MAP_HEIGHT - roomH - 2);
    
    // Draw room walls
    for (let y = roomY; y < roomY + roomH; y++) {
      for (let x = roomX; x < roomX + roomW; x++) {
        if (x === roomX || x === roomX + roomW - 1 || 
            y === roomY || y === roomY + roomH - 1) {
          tiles[y * ZONE_MAP_WIDTH + x] = 'wall';
        }
      }
    }
    
    // Add a door
    const doorSide = rng.nextInt(0, 3);
    let doorX = roomX, doorY = roomY;
    if (doorSide === 0) doorX = roomX + rng.nextInt(1, roomW - 2);
    else if (doorSide === 1) { doorX = roomX + roomW - 1; doorY = roomY + rng.nextInt(1, roomH - 2); }
    else if (doorSide === 2) { doorY = roomY + roomH - 1; doorX = roomX + rng.nextInt(1, roomW - 2); }
    else { doorY = roomY + rng.nextInt(1, roomH - 2); }
    
    tiles[doorY * ZONE_MAP_WIDTH + doorX] = 'door';
  }
  
  // Add biome-specific hazards
  const numHazards = Math.floor(zoneDef.hazardDensity * 30);
  for (let i = 0; i < numHazards; i++) {
    const x = rng.nextInt(1, ZONE_MAP_WIDTH - 2);
    const y = rng.nextInt(1, ZONE_MAP_HEIGHT - 2);
    
    // Only place on walkable tiles
    if (tiles[y * ZONE_MAP_WIDTH + x] === baseTile) {
      if (biome === 'mall') {
        tiles[y * ZONE_MAP_WIDTH + x] = 'water';
      } else if (biome === 'clinic' || biome === 'rail') {
        tiles[y * ZONE_MAP_WIDTH + x] = 'hazard';
      } else {
        tiles[y * ZONE_MAP_WIDTH + x] = 'rubble';
      }
    }
  }
  
  const map: MapData = {
    width: ZONE_MAP_WIDTH,
    height: ZONE_MAP_HEIGHT,
    tiles,
    entities: [],
  };
  
  // Spawn loot nodes
  const numLoot = rng.nextInt(8, 15);
  const lootNodes = spawnLootNodes(map, numLoot, rng);
  
  // Spawn enemies
  const numEnemies = rng.nextInt(3, 8);
  const enemies = spawnEnemies(map, numEnemies, rng);
  
  map.entities = [...lootNodes, ...enemies];
  
  return map;
}

// Seeded RNG for zone generation (M1)
export class SeededRandom {
  private seed: number;

  constructor(seed: number) {
    this.seed = seed;
  }

  next(): number {
    this.seed = (this.seed * 9301 + 49297) % 233280;
    return this.seed / 233280;
  }

  nextInt(min: number, max: number): number {
    return Math.floor(this.next() * (max - min + 1)) + min;
  }

  nextBool(probability = 0.5): boolean {
    return this.next() < probability;
  }
}

// Check if a position is walkable on the map
export function isWalkable(map: MapData, x: number, y: number): boolean {
  if (x < 0 || x >= map.width || y < 0 || y >= map.height) {
    return false;
  }
  
  const tile = map.tiles[y * map.width + x];
  if (!isTileWalkable(tile)) {
    return false;
  }
  
  // Check for blocking entities
  for (const entity of map.entities) {
    if (entity.x === x && entity.y === y) {
      if (entity.type === 'wall' || entity.type === 'structure') {
        return false;
      }
    }
  }
  
  return true;
}

// Find a random walkable position
export function findWalkablePosition(map: MapData, rng?: SeededRandom): { x: number; y: number } {
  const random = rng || { next: () => Math.random() };
  
  for (let attempt = 0; attempt < 100; attempt++) {
    const x = Math.floor(random.next() * map.width);
    const y = Math.floor(random.next() * map.height);
    
    if (isWalkable(map, x, y)) {
      return { x, y };
    }
  }
  
  // Fallback to center-ish
  return { x: Math.floor(map.width / 2), y: Math.floor(map.height / 2) };
}
