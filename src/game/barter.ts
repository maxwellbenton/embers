// Barter/trading system

import { Resource, NpcCard } from './types';

export interface TradeOffer {
  offered: { resource: Resource; amount: number }[];
  requested: { resource: Resource; amount: number }[];
}

// Base prices for resources (in "scrap" equivalent)
const BASE_PRICES: Record<Resource, number> = {
  food: 2,
  water: 2,
  meds: 5,
  scrap: 1,
  parts: 3,
  fuel: 3,
  ammo: 2,
};

// Calculate price with disposition modifier
export function calculatePrice(
  resource: Resource,
  amount: number,
  disposition: number
): number {
  const basePrice = BASE_PRICES[resource] * amount;
  
  // Disposition modifier: -5 (hostile) = 2x price, +5 (friendly) = 0.5x price
  const modifier = 1 - (disposition / 10);
  return Math.max(1, Math.floor(basePrice * modifier));
}

// Generate a random trade offer from NPC
export function generateTradeOffer(
  npc: NpcCard,
  availableResources: Resource[]
): TradeOffer {
  // Simple: NPC offers 1-2 random resources for 1 resource they want
  const numOffered = Math.random() < 0.5 ? 1 : 2;
  const offered: { resource: Resource; amount: number }[] = [];
  
  for (let i = 0; i < numOffered; i++) {
    const resource = availableResources[Math.floor(Math.random() * availableResources.length)];
    const amount = Math.floor(Math.random() * 5) + 1;
    offered.push({ resource, amount });
  }
  
  // Request something useful
  const commonNeeds: Resource[] = ['food', 'water', 'meds', 'ammo'];
  const requested = [
    {
      resource: commonNeeds[Math.floor(Math.random() * commonNeeds.length)],
      amount: Math.floor(Math.random() * 3) + 1,
    },
  ];
  
  return { offered, requested };
}

// Check if player can afford a trade
export function canAffordTrade(
  trade: TradeOffer,
  playerResources: Record<Resource, number>
): boolean {
  for (const req of trade.requested) {
    if (playerResources[req.resource] < req.amount) {
      return false;
    }
  }
  return true;
}

// Execute a trade (returns new resource state)
export function executeTrade(
  trade: TradeOffer,
  playerResources: Record<Resource, number>
): Record<Resource, number> {
  const newResources = { ...playerResources };
  
  // Deduct requested
  for (const req of trade.requested) {
    newResources[req.resource] -= req.amount;
  }
  
  // Add offered
  for (const off of trade.offered) {
    newResources[off.resource] += off.amount;
  }
  
  return newResources;
}
