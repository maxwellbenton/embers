import { InventoryItem, Resource } from './types';

export const MAX_CARRY_WEIGHT = 50;

export interface InventoryState {
  items: InventoryItem[];
  carriedWeight: number;
}

export function createInventoryItem(
  id: string,
  name: string,
  type: Resource | "tool" | "weapon" | "misc",
  weight: number,
  stackSize: number = 1
): InventoryItem {
  return { id, name, type, weight, stackSize };
}

export function calculateWeight(inventory: InventoryItem[]): number {
  return inventory.reduce((total, item) => total + item.weight * item.stackSize, 0);
}

export function canAddItem(inventory: InventoryItem[], item: InventoryItem): boolean {
  const currentWeight = calculateWeight(inventory);
  const newWeight = item.weight * item.stackSize;
  return currentWeight + newWeight <= MAX_CARRY_WEIGHT;
}

export function addItem(inventory: InventoryItem[], item: InventoryItem): InventoryItem[] {
  // Try to stack with existing item of same type
  const existingIndex = inventory.findIndex(
    (i) => i.type === item.type && i.name === item.name
  );
  
  if (existingIndex >= 0) {
    const newInventory = [...inventory];
    newInventory[existingIndex] = {
      ...newInventory[existingIndex],
      stackSize: newInventory[existingIndex].stackSize + item.stackSize,
    };
    return newInventory;
  }
  
  // Add as new item
  return [...inventory, item];
}

export function removeItem(inventory: InventoryItem[], itemId: string, amount: number = 1): InventoryItem[] {
  const itemIndex = inventory.findIndex((i) => i.id === itemId);
  if (itemIndex < 0) return inventory;
  
  const item = inventory[itemIndex];
  if (item.stackSize <= amount) {
    // Remove completely
    return inventory.filter((_, i) => i !== itemIndex);
  }
  
  // Reduce stack
  const newInventory = [...inventory];
  newInventory[itemIndex] = {
    ...item,
    stackSize: item.stackSize - amount,
  };
  return newInventory;
}

export function transferItems(
  fromInventory: InventoryItem[],
  toInventory: InventoryItem[],
  itemId: string,
  amount: number
): { from: InventoryItem[]; to: InventoryItem[] } {
  const item = fromInventory.find((i) => i.id === itemId);
  if (!item) return { from: fromInventory, to: toInventory };
  
  const transferAmount = Math.min(amount, item.stackSize);
  const transferItem = { ...item, stackSize: transferAmount };
  
  if (!canAddItem(toInventory, transferItem)) {
    return { from: fromInventory, to: toInventory };
  }
  
  return {
    from: removeItem(fromInventory, itemId, transferAmount),
    to: addItem(toInventory, transferItem),
  };
}

// Helper to create resource items from loot
export function createResourceItem(resource: Resource, amount: number): InventoryItem {
  const weights: Record<Resource, number> = {
    food: 1,
    water: 2,
    meds: 0.5,
    scrap: 3,
    parts: 2,
    fuel: 2.5,
    ammo: 0.2,
  };
  
  return createInventoryItem(
    `${resource}_${Date.now()}`,
    resource,
    resource,
    weights[resource],
    amount
  );
}
