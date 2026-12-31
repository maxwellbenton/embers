import type { TalkContext } from '../game/intents';
import type { NpcCard, NpcTurn } from '../game/types';
import { characterCard, factsPrompt, playerTurn, type CampSnapshot } from './prompts';
import { QueueBusyError, type AiQueue } from './queue';
import { FACTS_SCHEMA, NPC_TURN_SCHEMA, parseFacts, parseNpcTurn } from './schemas';

export interface BaseSessions {
  dialogue: LanguageModelSession;
  utility: LanguageModelSession;
}

const HEDGES = ['...Lost my train of thought.', "Hm. Say that again?", 'Long day. What was that?'];
const REFRESH_AT = 0.75;

/**
 * One conversation with one character. It works on a clone of the base session, which is thrown
 * away at the end. What lasts is a few short facts, kept in the game's own state.
 */
export class Conversation {
  private session: Promise<LanguageModelSession>;
  private transcript: string[] = [];
  private notes: string[] = [];
  private closed = false;
  /** Consecutive replies that couldn't be used. */
  failures = 0;

  constructor(
    private bases: BaseSessions,
    private queue: AiQueue,
    private getNpc: () => NpcCard,
    private getCamp: () => CampSnapshot,
    greeting: string,
    private onFacts: (facts: string[]) => void,
  ) {
    this.session = this.open(greeting);
    this.session.catch(() => {}); // reported by the first say()
  }

  private async open(greeting: string): Promise<LanguageModelSession> {
    const session = await this.bases.dialogue.clone();
    await session.append([{ role: 'user', content: characterCard(this.getNpc(), this.getCamp(), greeting) }]);
    return session;
  }

  /** Tells the character about something the game did, such as a gift or a trade. */
  note(text: string) {
    this.notes.push(text);
    this.transcript.push(`(${text})`);
  }

  async say(text: string, ctx: TalkContext): Promise<NpcTurn> {
    const message = playerTurn(this.getNpc(), ctx, text, this.notes);
    this.transcript.push(`Player: ${text}`);
    let turn: NpcTurn | null = null;
    try {
      turn = await this.queue.run(async (signal) => {
        const session = await this.session;
        const ask = (input: string) =>
          session.prompt(input, { responseConstraint: NPC_TURN_SCHEMA, omitResponseConstraintInput: true, signal });
        return parseNpcTurn(await ask(message)) ?? parseNpcTurn(await ask('Answer again, as valid JSON only.'));
      }, 'dialogue');
    } catch (error) {
      if (!this.closed) console.warn('On-device model:', error);
    }

    if (!turn) {
      this.failures++;
      return { say: HEDGES[this.failures % HEDGES.length], mood: 'neutral', intent: 'none', dispositionDelta: 0 };
    }
    this.failures = 0;
    this.notes = [];
    this.transcript.push(`${this.getNpc().name}: ${turn.say}`);
    await this.refreshIfFull();
    return turn;
  }

  /** Starts a fresh clone before the context window fills up, carrying the memory across. */
  private async refreshIfFull() {
    const session = await this.session;
    if (this.closed || session.contextUsage / session.contextWindow < REFRESH_AT) return;
    await this.extractFacts();
    session.destroy();
    this.session = this.open(`You were already talking. The last few lines: ${this.transcript.slice(-4).join(' / ')}`);
    this.session.catch(() => {});
  }

  private async extractFacts() {
    try {
      const raw = await this.queue.run(async (signal) => {
        const session = await this.bases.utility.clone();
        try {
          return await session.prompt(factsPrompt(this.getNpc(), this.transcript), { responseConstraint: FACTS_SCHEMA, signal });
        } finally {
          session.destroy();
        }
      }, 'background');
      this.onFacts(parseFacts(raw));
    } catch (error) {
      if (!(error instanceof QueueBusyError)) console.warn('On-device model:', error);
    }
  }

  /** Ends the conversation and, if anything was said, works out what they'll remember. */
  async close() {
    if (this.closed) return;
    this.closed = true;
    const spoke = this.transcript.some((line) => line.startsWith('Player: '));
    const session = await this.session.catch(() => null);
    session?.destroy();
    if (spoke) await this.extractFacts();
  }
}
