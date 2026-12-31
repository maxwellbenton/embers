import { INTENTS, MOODS, type Mood, type NpcIntent, type NpcTurn } from '../game/types';

const MAX_SAY = 280;

export const NPC_TURN_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['say', 'mood', 'intent', 'dispositionDelta'],
  properties: {
    say: { type: 'string', maxLength: MAX_SAY },
    mood: { type: 'string', enum: MOODS },
    intent: { type: 'string', enum: INTENTS },
    dispositionDelta: { type: 'integer', enum: [-1, 0, 1] },
  },
};

export const FACTS_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['facts'],
  properties: {
    facts: { type: 'array', maxItems: 3, items: { type: 'string', maxLength: 90 } },
  },
};

function parseObject(raw: string): Record<string, unknown> | null {
  try {
    const value: unknown = JSON.parse(raw);
    return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/**
 * Reads a model reply. Without usable speech it returns null. Anything else that's off falls
 * back to the harmless value, so a strange reply can only ever be flavour text.
 */
export function parseNpcTurn(raw: string): NpcTurn | null {
  const value = parseObject(raw);
  if (!value || typeof value.say !== 'string') return null;
  const say = value.say.replace(/\s+/g, ' ').trim().slice(0, MAX_SAY);
  if (!say) return null;
  return {
    say,
    mood: MOODS.includes(value.mood as Mood) ? (value.mood as Mood) : 'neutral',
    intent: INTENTS.includes(value.intent as NpcIntent) ? (value.intent as NpcIntent) : 'none',
    dispositionDelta: value.dispositionDelta === 1 || value.dispositionDelta === -1 ? value.dispositionDelta : 0,
  };
}

export function parseFacts(raw: string): string[] {
  const value = parseObject(raw);
  if (!value || !Array.isArray(value.facts)) return [];
  return value.facts
    .filter((f): f is string => typeof f === 'string')
    .map((f) => f.replace(/\s+/g, ' ').trim().slice(0, 90))
    .filter(Boolean)
    .slice(0, 3);
}
