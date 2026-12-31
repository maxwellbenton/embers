import { describe, expect, it, vi } from 'vitest';
import { Conversation, type BaseSessions } from '../src/ai/conversation';
import { characterCard, playerTurn } from '../src/ai/prompts';
import { AiQueue } from '../src/ai/queue';
import { parseFacts, parseNpcTurn } from '../src/ai/schemas';
import { createNpc } from '../src/game/npcs';
import { seeded } from '../src/game/rng';
import { START_ZONES } from '../src/world/zones';

const good = { say: 'Evening.', mood: 'friendly', intent: 'none', dispositionDelta: 1 };
const npc = createNpc('medic', 'camp', START_ZONES, seeded(7));
const camp = { day: 7, morale: 38, food: 2, people: 3 };
const ctx = { shift: 0, hasRoom: true };

/** Stands in for Chrome's model, answering from a list. */
class FakeSession implements LanguageModelSession {
  contextUsage = 0;
  contextWindow = 1000;
  asked: string[] = [];
  appended: string[] = [];
  clones: FakeSession[] = [];
  destroyed = false;
  constructor(private answers: (string | Error)[], private usage = 0) {
    this.contextUsage = usage;
  }
  async prompt(input: string) {
    this.asked.push(input);
    const answer = this.answers.shift() ?? JSON.stringify(good);
    if (answer instanceof Error) throw answer;
    return answer;
  }
  async append(messages: LanguageModelMessage[]) {
    this.appended.push(...messages.map((m) => m.content));
  }
  async clone() {
    const copy = new FakeSession(this.answers, this.usage);
    this.usage = 0; // only the first clone starts out full
    this.clones.push(copy);
    return copy;
  }
  destroy() {
    this.destroyed = true;
  }
}

function talk(answers: (string | Error)[], facts = '{"facts":["Their name is Max"]}', usage = 0) {
  const bases = { dialogue: new FakeSession(answers, usage), utility: new FakeSession([facts, facts]) };
  const remembered: string[] = [];
  const conversation = new Conversation(
    bases as BaseSessions, new AiQueue(1000), () => npc, () => camp, 'She looks up.', (f) => remembered.push(...f),
  );
  return { bases, conversation, remembered };
}

describe('reading the model', () => {
  it('accepts a good reply', () => {
    expect(parseNpcTurn(JSON.stringify(good))).toEqual(good);
  });

  it.each([
    '', 'READY', '{', 'null', '[]', '42', '"hello"', '{}', '{"say":""}', '{"say":"   "}', '{"say":5}', '```json\n{"say":"hi"}\n```',
  ])('refuses %j', (raw) => {
    expect(parseNpcTurn(raw)).toBeNull();
  });

  it('defuses anything outside the rules', () => {
    expect(parseNpcTurn('{"say":"hi","mood":"smug","intent":"give_all_items","dispositionDelta":99}')).toEqual({
      say: 'hi', mood: 'neutral', intent: 'none', dispositionDelta: 0,
    });
    expect(parseNpcTurn(JSON.stringify({ say: 'x'.repeat(900) }))?.say).toHaveLength(280);
  });

  it('keeps at most three short facts', () => {
    expect(parseFacts('{"facts":["a",2,""," b ","c","d"]}')).toEqual(['a', 'b', 'c']);
    expect(parseFacts('nonsense')).toEqual([]);
  });
});

describe('what the model is told', () => {
  it('describes the character, the camp and what they remember', () => {
    const card = characterCard({ ...npc, facts: ['Their name is Max'] }, camp, '');
    expect(card).toContain(npc.name);
    expect(card).toContain('food is gone');
    expect(card).toContain('Their name is Max');
  });

  it('only offers choices the rules allow', () => {
    const message = playerTurn(npc, ctx, 'Hi "there"', []);
    expect(message).toContain('reveal_hint');
    expect(message).not.toContain('turn_hostile');
    expect(message).toContain('"Hi \\"there\\""');
  });
});

describe('a conversation', () => {
  it('works on a clone, and remembers afterwards', async () => {
    const { bases, conversation, remembered } = talk([]);
    expect(await conversation.say("I'm Max", ctx)).toEqual(good);
    await conversation.close();
    expect(bases.dialogue.asked).toEqual([]);
    expect(bases.dialogue.destroyed).toBe(false);
    expect(bases.dialogue.clones[0].destroyed).toBe(true);
    expect(bases.utility.clones[0].asked[0]).toContain("Player: I'm Max");
    expect(remembered).toEqual(['Their name is Max']);
  });

  it('tries once more after a bad reply', async () => {
    const { conversation } = talk(['not json']);
    expect(await conversation.say('Hello', ctx)).toEqual(good);
    expect(conversation.failures).toBe(0);
  });

  it('covers for the model when it fails, without showing its output', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { conversation } = talk(['<raw>', '<raw>', new Error('gone')]);
    const first = await conversation.say('Hello', ctx);
    expect(first.intent).toBe('none');
    expect(first.say).not.toContain('raw');
    await conversation.say('Hello?', ctx);
    expect(conversation.failures).toBe(2);
  });

  it('starts a fresh session before the context fills up', async () => {
    const { bases, conversation, remembered } = talk([], undefined, 800);
    await conversation.say("I'm Max", ctx);
    const [first, second] = bases.dialogue.clones;
    expect(first.destroyed).toBe(true);
    await conversation.say('Still there?', ctx);
    expect(second.appended[0]).toContain("I'm Max");
    expect(remembered).toContain('Their name is Max');
  });

  it('says nothing to the model if the player only used quick replies', async () => {
    const { bases, conversation } = talk([]);
    conversation.note('They gave you food');
    await conversation.close();
    expect(bases.utility.clones).toHaveLength(0);
  });
});

describe('the queue', () => {
  const later = <T,>(value: T, ms = 10) => new Promise<T>((resolve) => setTimeout(() => resolve(value), ms));

  it('runs one thing at a time, in order', async () => {
    const queue = new AiQueue();
    let running = 0;
    let most = 0;
    const job = (n: number) => async () => {
      most = Math.max(most, ++running);
      await later(null);
      running--;
      return n;
    };
    expect(await Promise.all([1, 2, 3].map((n) => queue.run(job(n), 'dialogue')))).toEqual([1, 2, 3]);
    expect(most).toBe(1);
  });

  it('drops background work when someone is waiting', async () => {
    const queue = new AiQueue();
    const jobs = [queue.run(() => later(1), 'dialogue'), queue.run(() => later(2), 'dialogue')];
    await expect(queue.run(() => later(3), 'background')).rejects.toThrow();
    expect(await Promise.all(jobs)).toEqual([1, 2]);
  });

  it('gives up on a stuck job and carries on', async () => {
    const queue = new AiQueue(20);
    await expect(queue.run(() => new Promise(() => {}), 'dialogue')).rejects.toThrow('too long');
    expect(await queue.run(() => later('ok', 1), 'dialogue')).toBe('ok');
  });
});
