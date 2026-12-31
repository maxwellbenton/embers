// Quest system - mini-quests for camp NPCs

import { NpcCard, Resource } from './types';

export interface Quest {
  id: string;
  npcId: string;
  title: string;
  description: string;
  state: 'offered' | 'active' | 'completed' | 'failed';
  objective: QuestObjective;
  reward: QuestReward;
}

export type QuestObjective =
  | { type: 'bring_item'; resource: Resource; amount: number }
  | { type: 'build_structure'; structureType: string }
  | { type: 'reach_zone'; zoneId: string };

export interface QuestReward {
  morale?: number;
  resources?: Partial<Record<Resource, number>>;
  unlocks?: string[];
}

// Generate a quest based on NPC want
export function generateQuest(npc: NpcCard): Quest {
  const questTypes: Array<{ objective: QuestObjective; title: string; description: string }> = [
    {
      objective: { type: 'bring_item', resource: 'meds', amount: 3 },
      title: 'Medical Supplies',
      description: `${npc.name} needs medical supplies urgently.`,
    },
    {
      objective: { type: 'bring_item', resource: 'parts', amount: 5 },
      title: 'Spare Parts',
      description: `${npc.name} wants spare parts for a project.`,
    },
    {
      objective: { type: 'build_structure', structureType: 'workshop' },
      title: 'Build a Workshop',
      description: `${npc.name} wants a proper workshop to work in.`,
    },
  ];
  
  const questType = questTypes[Math.floor(Math.random() * questTypes.length)];
  
  return {
    id: `quest_${npc.id}_${Date.now()}`,
    npcId: npc.id,
    title: questType.title,
    description: questType.description,
    state: 'offered',
    objective: questType.objective,
    reward: {
      morale: 10,
      resources: { scrap: 10, parts: 3 },
    },
  };
}

// Check if quest objective is met
export function isQuestComplete(
  quest: Quest,
  playerResources: Record<Resource, number>,
  structures: { type: string; built: boolean }[],
  zones: { id: string; discovered: boolean }[]
): boolean {
  if (quest.state !== 'active') return false;
  
  const obj = quest.objective;
  
  if (obj.type === 'bring_item') {
    return playerResources[obj.resource] >= obj.amount;
  }
  
  if (obj.type === 'build_structure') {
    return structures.some((s) => s.type === obj.structureType && s.built);
  }
  
  if (obj.type === 'reach_zone') {
    return zones.some((z) => z.id === obj.zoneId && z.discovered);
  }
  
  return false;
}

// Complete a quest (returns reward)
export function completeQuest(quest: Quest): Quest {
  return { ...quest, state: 'completed' };
}
