import { Entity, EntityType, MapData, Tile } from '../game/types';
import { SeededRandom } from './mapgen';

// Entity movement and AI ticks

export interface MovementComponent {
  vx: number;
  vy: number;
  speed: number;
}

export function createEntity(
  id: string,
  type: EntityType,
  x: number,
  y: number,
  additionalProps: Partial<Entity> = {}
): Entity {
  return {
    id,
    type,
    x,
    y,
    ...additionalProps,
  };
}

// Simple enemy chase AI (greedy, not A*)
export function updateEnemyAI(
  enemy: Entity,
  playerX: number,
  playerY: number,
  map: MapData,
  dt: number
): void {
  if (!enemy.hostile) return;
  
  const dx = playerX - enemy.x;
  const dy = playerY - enemy.y;
  const distance = Math.sqrt(dx * dx + dy * dy);
  
  // Only chase if within range
  if (distance > 10) return;
  
  // Normalize direction
  const moveX = dx / distance;
  const moveY = dy / distance;
  
  // Try to move (simple, discrete for now)
  const speed = 0.5; // Slower than player
  const newX = enemy.x + moveX * speed * dt * 60; // Scale by dt
  const newY = enemy.y + moveY * speed * dt * 60;
  
  // Basic collision check (simplified)
  const tileX = Math.floor(newX);
  const tileY = Math.floor(newY);
  
  if (tileX >= 0 && tileX < map.width && tileY >= 0 && tileY < map.height) {
    const tile = map.tiles[tileY * map.width + tileX];
    if (tile === 'floor' || tile === 'grass') {
      enemy.x = newX;
      enemy.y = newY;
    }
  }
}

// Check for collision between two entities
export function checkCollision(e1: Entity, e2: Entity, radius = 0.5): boolean {
  const dx = e1.x - e2.x;
  const dy = e1.y - e2.y;
  const distance = Math.sqrt(dx * dx + dy * dy);
  return distance < radius * 2;
}

// Spawn loot nodes in a zone
export function spawnLootNodes(
  map: MapData,
  count: number,
  rng: SeededRandom,
  lootType: string = 'generic'
): Entity[] {
  const lootNodes: Entity[] = [];
  
  for (let i = 0; i < count; i++) {
    // Find a walkable position
    for (let attempt = 0; attempt < 50; attempt++) {
      const x = rng.nextInt(1, map.width - 2);
      const y = rng.nextInt(1, map.height - 2);
      
      const tile = map.tiles[y * map.width + x];
      if (tile === 'floor' || tile === 'grass') {
        lootNodes.push(
          createEntity(`loot_${i}`, 'loot', x, y, {
            // Store loot data in a generic way for now
          })
        );
        break;
      }
    }
  }
  
  return lootNodes;
}

// Spawn enemies in a zone
export function spawnEnemies(
  map: MapData,
  count: number,
  rng: SeededRandom
): Entity[] {
  const enemies: Entity[] = [];
  
  for (let i = 0; i < count; i++) {
    for (let attempt = 0; attempt < 50; attempt++) {
      const x = rng.nextInt(1, map.width - 2);
      const y = rng.nextInt(1, map.height - 2);
      
      const tile = map.tiles[y * map.width + x];
      if (tile === 'floor' || tile === 'grass') {
        enemies.push(
          createEntity(`enemy_${i}`, 'enemy', x, y, {
            hp: 50,
            maxHp: 50,
            hostile: true,
          })
        );
        break;
      }
    }
  }
  
  return enemies;
}
