import { isTrader } from './npcs';
import type { NpcCard, NpcIntent, NpcTurn } from './types';

export const RECRUIT_AT = 2;
export const QUEST_AT = 2;
const MAX_SHIFT = 2; // one conversation can move someone's opinion this far

export interface TalkContext {
  /** Net change in disposition so far in this conversation. */
  shift: number;
  hasRoom: boolean;
}

/** The game's rules for each thing a character might decide to do. */
const ALLOWED: Record<NpcIntent, (npc: NpcCard, ctx: TalkContext) => boolean> = {
  none: () => true,
  refuse_recruit: () => true,
  end_conversation: () => true,
  offer_trade: (npc) => isTrader(npc) && !npc.inStandoff,
  reveal_hint: (npc) => npc.disposition >= 0 && npc.revealedHints < npc.hints.length && !npc.inStandoff,
  agree_recruit: (npc, ctx) =>
    npc.location === 'field' && !npc.inStandoff && npc.disposition >= RECRUIT_AT && ctx.hasRoom,
  start_quest: (npc) => npc.location === 'camp' && npc.disposition >= QUEST_AT && !npc.quest,
  deescalate: (npc) => npc.inStandoff && npc.disposition >= 0,
  turn_hostile: (npc) => npc.location === 'field' && (npc.inStandoff || npc.disposition <= -2),
};

const WHY_NOT: Partial<Record<NpcIntent, string>> = {
  offer_trade: 'They have nothing to trade.',
  agree_recruit: "They aren't ready to come with you.",
  deescalate: "They haven't lowered the gun yet.",
};

export const allowedIntents = (npc: NpcCard, ctx: TalkContext) =>
  (Object.keys(ALLOWED) as NpcIntent[]).filter((intent) => ALLOWED[intent](npc, ctx));

export interface ResolvedTurn {
  say: string;
  mood: NpcTurn['mood'];
  intent: NpcIntent;
  delta: number;
  note?: string;
}

/**
 * Turns what a character wants to do into what the game lets them do. Scripted and AI
 * dialogue both pass through here, so neither can break the rules.
 */
export function resolveTurn(npc: NpcCard, turn: NpcTurn, ctx: TalkContext): ResolvedTurn {
  const target = Math.max(-MAX_SHIFT, Math.min(MAX_SHIFT, ctx.shift + turn.dispositionDelta));
  const delta = target - ctx.shift;
  const after = { ...npc, disposition: npc.disposition + delta };
  const ok = ALLOWED[turn.intent](after, ctx);
  const full = turn.intent === 'agree_recruit' && !ctx.hasRoom;
  return {
    say: turn.say,
    mood: turn.mood,
    intent: ok ? turn.intent : 'none',
    delta,
    note: ok || (npc.location === 'camp' && turn.intent === 'agree_recruit') ? undefined : full ? 'The camp has no spare bunk.' : WHY_NOT[turn.intent],
  };
}
