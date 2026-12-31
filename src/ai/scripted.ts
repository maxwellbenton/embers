import { isTrader } from '../game/npcs';
import { QUEST_AT, RECRUIT_AT } from '../game/intents';
import type { Archetype, NpcCard, NpcTurn } from '../game/types';

export interface Reply {
  id: string;
  text: string;
  turn: NpcTurn;
}

const GREETINGS: Record<Archetype, { warm: string; neutral: string; cold: string }> = {
  medic: { warm: '"Back in one piece. Good."', neutral: '"You hurt?"', cold: '"What do you want?"' },
  mechanic: { warm: '"Need something fixed?"', neutral: 'wipes the grease from their hands. "Yeah?"', cold: '"Make it quick."' },
  scout: { warm: 'nods. "What\'s the word?"', neutral: 'waits for you to speak.', cold: '"State your business."' },
  quartermaster: { warm: 'closes the ledger. "Trading day."', neutral: '"Buying or selling?"', cold: '"Prices just went up."' },
  oldtimer: { warm: '"Pull up a seat."', neutral: 'watches you quietly.', cold: '"Nothing to say to you."' },
  trader: { warm: '"Good to see you, friend."', neutral: '"Take a look."', cold: '"Scrap up front. No favors."' },
  raider: { warm: '"You\'ve earned some respect."', neutral: 'watches you carefully. "Speak."', cold: '"Wrong move, pal."' },
  wanderer: { warm: '"Didn\'t expect to see you again."', neutral: 'gives you a nod.', cold: '"Stay back."' },
};

export function greeting(npc: NpcCard): string {
  if (npc.inStandoff) return `${npc.name} has a gun on you. "That's close enough."`;
  const { warm, neutral, cold } = GREETINGS[npc.archetype];
  const line = npc.disposition >= 3 ? warm : npc.disposition <= -2 ? cold : neutral;
  return line.startsWith('"') ? line : `${npc.name} ${line}`;
}

const SMALL_TALK: Record<Archetype, [ask: string, answer: string]> = {
  medic: ['How are supplies holding up?', 'Could always use more meds. But we manage. Thanks for asking.'],
  mechanic: ['What are you working on?', "Trying to keep this junk running. Not easy with what we've got."],
  scout: ['Seen anything out there lately?', 'Same old wasteland. Quiet, which is good. Quiet means no trouble.'],
  quartermaster: ['How do you keep it all straight?', 'I count everything twice. Three times if you carried it in.'],
  oldtimer: ['Tell me about the old days.', 'Lights in every window. You could drive all night and never see the dark.'],
  trader: ['Where do you get your goods?', 'I walk. I listen. People leave more behind than you think.'],
  raider: ['You used to run with a gang?', 'Used to. That life catches up with you.'],
  wanderer: ['Where are you headed?', 'Nowhere. Everywhere. Somewhere with a fire, if I can find one.'],
};

const turn = (say: string, intent: NpcTurn['intent'], dispositionDelta: NpcTurn['dispositionDelta'] = 0, mood: NpcTurn['mood'] = 'neutral'): NpcTurn => ({ say, intent, dispositionDelta, mood });

/** Quick replies. They work with no model at all, and stay on offer beside free text when there is one. */
export function replies(npc: NpcCard, used: Set<string>): Reply[] {
  const list: Reply[] = [];
  const add = (id: string, text: string, result: NpcTurn) => {
    if (!used.has(id)) list.push({ id, text, turn: result });
  };

  if (npc.inStandoff) {
    add('calm', "Easy. I'm not here for trouble.", turn("...That's what they all say.", 'none', 1, 'wary'));
    add('lower', 'Put the gun down and we both walk away.', turn(npc.disposition >= -1 ? 'Fine. But watch yourself.' : "Don't tell me what to do.", 'deescalate', npc.disposition >= -1 ? 1 : 0, 'wary'));
    add('fight', "I'm not backing down.", turn('Then we do this the hard way.', 'turn_hostile', -1, 'angry'));
    return list;
  }

  const [ask, answer] = SMALL_TALK[npc.archetype];
  add('smalltalk', ask, turn(npc.disposition <= -2 ? 'None of your business.' : answer, 'none', npc.disposition <= -2 ? 0 : 1));
  if (isTrader(npc)) add('trade', 'Want to trade?', turn(npc.disposition >= 0 ? "Sure. Let's see what you've got." : "Fine. But you're paying full price.", 'offer_trade'));
  if (npc.revealedHints < npc.hints.length && npc.disposition >= 0) {
    add('hint', 'Know any good places to look?', turn('Might have heard something.', 'reveal_hint'));
  }
  if (npc.location === 'field') {
    add(
      `join-${npc.disposition >= RECRUIT_AT}`,
      'We have a camp. Come back with me.',
      npc.disposition >= RECRUIT_AT
        ? turn("Been a while since anyone asked. All right. I'm in.", 'agree_recruit', 0, 'friendly')
        : turn('I barely know you. Ask me again when that changes.', 'refuse_recruit'),
    );
  }
  if (npc.location === 'camp' && !npc.quest) {
    add(
      `need-${npc.disposition >= QUEST_AT}`,
      'Do you need anything?',
      npc.disposition >= QUEST_AT ? turn('Since you ask, there is something.', 'start_quest') : turn("I'm fine.", 'none'),
    );
  }
  return list;
}
