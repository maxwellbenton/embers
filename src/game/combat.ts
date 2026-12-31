// Combat system - hp, bump/ranged attack, enemy chase AI

import type { Entity, MapData } from './types';
import { getTileWalkable } from '../world/tiles';

export interface CombatResult {
  damage: number;
  killed: boolean;
  message?: string;
}

// Bump attack when entities collide
export function bumpAttack(attacker: Entity, target: Entity): CombatResult {
  const baseDamage = attacker.type === 'player' ? 20 : 15;
  const damage = baseDamage;
  
  const newHp = (target.hp ?? 100) - damage;
  target.hp = Math.max(0, newHp);
  
  return {
    damage,
    killed: target.hp <= 0,
    message: target.hp <= 0 ? `${target.type} defeated` : undefined,
  };
}

// Ranged attack (requires ammo for player)
export function rangedAttack(
  attacker: Entity,
  target: Entity,
  distance: number
): CombatResult | null {
  const maxRange = 5;
  
  if (distance > maxRange) {
    return null; // out of range
  }
  
  const baseDamage = 30;
  const damage = baseDamage;
  
  const newHp = (target.hp ?? 100) - damage;
  target.hp = Math.max(0, newHp);
  
  return {
    damage,
    killed: target.hp <= 0,
    message: target.hp <= 0 ? `${target.type} defeated` : undefined,
  };
}

// Simple chase AI for hostile entities
export function updateEnemyAI(enemy: Entity, playerX: number, playerY: number, map: MapData): void {
  if (!enemy.hostile) return;
  
  const dx = playerX - enemy.x;
  const dy = playerY - enemy.y;
  const distance = Math.sqrt(dx * dx + dy * dy);
  
  // Only chase if player is within detection range
  const detectionRange = 8;
  if (distance > detectionRange) return;
  
  // Greedy pathfinding - move toward player if tile is walkable
  let targetX = enemy.x;
  let targetY = enemy.y;
  
  if (Math.abs(dx) > Math.abs(dy)) {
    // Move horizontally
    targetX += dx > 0 ? 1 : -1;
  } else {
    // Move vertically
    targetY += dy > 0 ? 1 : -1;
  }
  
  // Check if target tile is walkable
  if (targetX >= 0 && targetX < map.width && targetY >= 0 && targetY < map.height) {
    const tileIndex = targetY * map.width + targetX;
    const tile = map.tiles[tileIndex];
    
    if (getTileWalkable(tile)) {
      enemy.x = targetX;
      enemy.y = targetY;
    }
  }
}

// Check if two entities are adjacent (for bump attack)
export function areAdjacent(e1: Entity, e2: Entity): boolean {
  const dx = Math.abs(e1.x - e2.x);
  const dy = Math.abs(e1.y - e2.y);
  return (dx === 1 && dy === 0) || (dx === 0 && dy === 1) || (dx === 1 && dy === 1);
}

// Calculate distance between two entities
export function getDistance(e1: Entity, e2: Entity): number {
  const dx = e1.x - e2.x;
  const dy = e1.y - e2.y;
  return Math.sqrt(dx * dx + dy * dy);
}

// Heal entity
export function healEntity(entity: Entity, amount: number): void {
  entity.hp = Math.min((entity.hp ?? 100), (entity.maxHp ?? 100));
  entity.hp += amount;
  entity.hp = Math.min(entity.hp, entity.maxHp ?? 100);
}
