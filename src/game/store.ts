import { create } from 'zustand';
import { Conversation } from '../ai/conversation';
import { useAi } from '../ai/manager';
import { aiQueue } from '../ai/queue';
import { greeting, replies, type Reply } from '../ai/scripted';
import { ARCHETYPE_DEFS } from '../data/archetypes';
import { campWorld, nearest, zoneWorld, type World } from '../world/world';
import { fuelCost, START_ZONES } from '../world/zones';
import { price, type Tradeable } from './barter';
import { capacity, count, findSpot, has, STRUCTURE_DEFS } from './build';
import { DAYS_ON_AIR_TO_WIN, endDay, type DayReport } from './day';
import { resolveTurn, type TalkContext } from './intents';
import { clampDisposition, createNpc, rememberFacts } from './npcs';
import { addTo, roomFor } from './pack';
import type { Archetype, Camp, NpcCard, NpcTurn, Pack, Resource, Resources, StructureType, Zone } from './types';

const SAVE_KEY = 'embers.save.v1';

export type Phase = 'title' | 'camp' | 'run' | 'lost' | 'won';
export type Panel = null | 'zones' | 'build' | 'pack' | 'talk' | 'report' | 'settings';

export interface Line {
  who: 'you' | 'them' | 'note';
  text: string;
}

interface Talk {
  npcId: string;
  lines: Line[];
  thinking: boolean;
  shift: number;
  used: Set<string>;
  trading: boolean;
  over: boolean;
  gave: boolean;
}

interface Saved {
  camp: Camp;
  resources: Resources;
  npcs: NpcCard[];
  zones: Zone[];
  hp: number;
  wentOut: boolean;
}

export interface GameState extends Saved {
  phase: Phase;
  panel: Panel;
  pack: Pack;
  dusk: number;
  prompt: string;
  toast: { id: number; text: string } | null;
  report: DayReport | null;
  talk: Talk | null;

  newGame: () => void;
  continueGame: () => boolean;
  quitToTitle: () => void;
  openPanel: (panel: Panel) => void;
  say: (text: string) => void;
  interact: () => void;

  startRun: (zoneId: string) => void;
  finishRun: (how: 'home' | 'carried') => void;
  hurt: (amount: number) => void;
  useAmmo: (amount: number) => void;
  drop: (resource: Resource) => void;

  build: (type: StructureType) => void;
  sleep: () => void;
  closeReport: () => void;

  openTalk: (npcId: string) => void;
  choose: (reply: Reply) => void;
  speak: (text: string) => Promise<void>;
  give: () => void;
  deliver: () => void;
  trade: (resource: Tradeable, amount: number, mode: 'buy' | 'sell') => void;
  setTrading: (trading: boolean) => void;
  closeTalk: () => void;
}

/** The moving parts live here, outside React. */
export const sim: { world: World } = { world: campWorld([]) };

let conversation: Conversation | null = null;

const freshGame = (): Saved => {
  const zones = START_ZONES;
  return {
    camp: { day: 1, morale: 55, hungryDays: 0, radioDays: 0, structures: [] },
    resources: { food: 10, water: 10, meds: 3, scrap: 15, parts: 3, fuel: 8, ammo: 20 },
    npcs: (['medic', 'mechanic', 'quartermaster'] as const).map((a) => createNpc(a, 'camp', zones)),
    zones,
    hp: 100,
    wentOut: false,
  };
};

export const home = (npcs: NpcCard[]) => npcs.filter((n) => n.location === 'camp');

export function hasSave(): boolean {
  try {
    return localStorage.getItem(SAVE_KEY) !== null;
  } catch {
    return false;
  }
}

export const useGame = create<GameState>((set, get) => {
  const toast = (text: string) => set({ toast: { id: Date.now() + Math.random(), text } });

  const save = () => {
    const { camp, resources, npcs, zones, hp, wentOut } = get();
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({ camp, resources, npcs: home(npcs), zones, hp, wentOut }));
    } catch {
      // Storage is blocked or full. The game still plays, it just won't be there next time.
    }
  };

  const forget = () => {
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch {
      // Nothing to clear.
    }
  };

  const enterCamp = (state: Partial<GameState>) => {
    set({ phase: 'camp', panel: null, talk: null, pack: {}, prompt: '', ...state });
    sim.world = campWorld(get().npcs);
  };

  const editNpc = (id: string, change: (npc: NpcCard) => NpcCard) =>
    set((s) => ({ npcs: s.npcs.map((n) => (n.id === id ? change(n) : n)) }));

  const editTalk = (change: Partial<Talk>) => set((s) => (s.talk ? { talk: { ...s.talk, ...change } } : s));

  const addLines = (...lines: Line[]) =>
    set((s) => (s.talk ? { talk: { ...s.talk, lines: [...s.talk.lines, ...lines] } } : s));

  const theOther = () => get().npcs.find((n) => n.id === get().talk?.npcId);

  const context = (): TalkContext => ({
    shift: get().talk?.shift ?? 0,
    hasRoom: home(get().npcs).length < capacity(get().camp.structures),
  });

  /** Shows what a character said and carries out whatever the rules allow. */
  const apply = (turn: NpcTurn) => {
    const npc = theOther();
    const talk = get().talk;
    if (!npc || !talk) return;
    const { say, intent, delta, note } = resolveTurn(npc, turn, context());

    editNpc(npc.id, (n) => ({ ...n, disposition: clampDisposition(n.disposition + delta) }));
    editTalk({ shift: talk.shift + delta });
    addLines({ who: 'them', text: say });
    if (delta) addLines({ who: 'note', text: delta > 0 ? `${npc.name} warms to you.` : `${npc.name} likes you less.` });
    if (note) addLines({ who: 'note', text: note });

    switch (intent) {
      case 'offer_trade':
        editTalk({ trading: true });
        break;
      case 'reveal_hint': {
        const hint = npc.hints[npc.revealedHints];
        editNpc(npc.id, (n) => ({ ...n, revealedHints: n.revealedHints + 1 }));
        set((s) => ({ zones: s.zones.map((z) => (z.id === hint.zoneId ? { ...z, discovered: true } : z)) }));
        addLines({ who: 'them', text: hint.text }, { who: 'note', text: 'Added to your map.' });
        conversation?.note(`You told them: ${hint.text}`);
        break;
      }
      case 'agree_recruit': {
        editNpc(npc.id, (n) => ({ ...n, location: 'camp', disposition: Math.max(2, n.disposition) }));
        sim.world.entities = sim.world.entities.filter((e) => e.npcId !== npc.id);
        addLines({ who: 'note', text: `${npc.name} sets off for the camp. ${ARCHETYPE_DEFS[npc.archetype].skillBonus}.` });
        if (npc.archetype === 'scout') {
          const next = get().zones.find((z) => !z.discovered);
          if (next) set((s) => ({ zones: s.zones.map((z) => (z === next ? { ...z, discovered: true } : z)) }));
        }
        editTalk({ over: true });
        break;
      }
      case 'start_quest': {
        const { asks } = ARCHETYPE_DEFS[npc.archetype];
        editNpc(npc.id, (n) => ({ ...n, quest: { ...asks, done: false } }));
        addLines({ who: 'note', text: `${npc.name} is after ${npc.want}. Bring them ${asks.amount} ${asks.resource}.` });
        conversation?.note(`You asked them for ${asks.amount} ${asks.resource}`);
        break;
      }
      case 'deescalate':
        editNpc(npc.id, (n) => ({ ...n, inStandoff: false }));
        addLines({ who: 'note', text: 'The gun comes down.' });
        conversation?.note('You lowered your gun');
        break;
      case 'turn_hostile':
        attack(npc);
        editTalk({ over: true });
        break;
      case 'end_conversation':
        editTalk({ over: true });
        break;
    }
  };

  const attack = (npc: NpcCard) => {
    editNpc(npc.id, (n) => ({ ...n, inStandoff: false, disposition: -5 }));
    sim.world.entities = sim.world.entities.map((e) =>
      e.npcId === npc.id ? { ...e, kind: 'raider', hp: 60, cooldown: 1, npcId: undefined } : e,
    );
  };

  return {
    ...freshGame(),
    phase: 'title',
    panel: null,
    pack: {},
    dusk: 100,
    prompt: '',
    toast: null,
    report: null,
    talk: null,

    newGame: () => {
      enterCamp(freshGame());
      save();
      toast('Keep the fire going. Talk to people, build, and go out for supplies.');
    },

    continueGame: () => {
      try {
        const saved = JSON.parse(localStorage.getItem(SAVE_KEY) ?? 'null') as Saved | null;
        if (!saved?.camp || !saved.npcs?.length) return false;
        enterCamp(saved);
        return true;
      } catch {
        return false;
      }
    },

    quitToTitle: () => {
      if (get().phase === 'camp') save();
      set({ phase: 'title', panel: null, talk: null });
    },

    openPanel: (panel) => set({ panel }),
    say: toast,

    interact: () => {
      const target = nearest(sim.world);
      if (!target) return;
      if (target.kind === 'npc' && target.npcId) return get().openTalk(target.npcId);
      if (target.kind === 'exit') return get().finishRun('home');
      if (target.kind === 'hearth') return get().sleep();
      if (target.loot) {
        const { resource, amount } = target.loot;
        const taken = roomFor(get().pack, resource, amount);
        if (!taken) return toast('Your pack is full. Drop something with I, or head back.');
        set((s) => ({ pack: { ...s.pack, [resource]: (s.pack[resource] ?? 0) + taken } }));
        if (taken < amount) target.loot.amount -= taken;
        else sim.world.entities = sim.world.entities.filter((e) => e !== target);
        toast(`Picked up ${taken} ${resource}`);
      }
    },

    startRun: (zoneId) => {
      const { zones, npcs, resources, camp, wentOut, phase } = get();
      const zone = zones.find((z) => z.id === zoneId);
      if (!zone?.discovered || wentOut || phase !== 'camp') return;
      const cost = fuelCost(zone, has(npcs, 'mechanic'));
      if (resources.fuel < cost) return toast('Not enough fuel to get there.');
      const { world, npcs: strangers } = zoneWorld(zone, camp.day, (a: Archetype) => createNpc(a, 'field', zones));
      sim.world = world;
      set({
        phase: 'run',
        panel: null,
        wentOut: true,
        resources: addTo(resources, { fuel: -cost }),
        npcs: [...npcs, ...strangers],
        pack: {},
        dusk: 100,
      });
      toast(`${zone.name}. Get back here before dark.`);
    },

    finishRun: (how) => {
      if (get().phase !== 'run') return;
      get().closeTalk();
      const { pack, resources, camp } = get();
      const haul = Object.entries(pack).filter(([, n]) => n).map(([r, n]) => `${n} ${r}`).join(', ');
      if (how === 'home') {
        enterCamp({ npcs: home(get().npcs), resources: addTo(resources, pack) });
        toast(haul ? `Brought back ${haul}` : 'Back at camp, empty handed.');
        save();
      } else {
        enterCamp({ npcs: home(get().npcs), hp: 25, camp: { ...camp, morale: Math.max(0, camp.morale - 8) } });
        toast('Someone dragged you home. Everything you were carrying is gone.');
        get().sleep();
      }
    },

    hurt: (amount) => {
      const hp = Math.max(0, get().hp - amount);
      set({ hp });
      if (hp === 0) get().finishRun('carried');
    },

    useAmmo: (amount) => set((s) => ({ resources: addTo(s.resources, { ammo: -amount }) })),

    drop: (resource) => set((s) => ({ pack: { ...s.pack, [resource]: 0 } })),

    build: (type) => {
      const { resources, camp } = get();
      const def = STRUCTURE_DEFS[type];
      if (resources.parts < def.cost.parts || resources.scrap < def.cost.scrap) return;
      if (def.limit && count(camp.structures, type) >= def.limit) return;
      const spot = findSpot(sim.world.map, camp.structures, type, sim.world.player);
      if (!spot) return toast('No room left to build that.');
      set({
        resources: addTo(resources, { parts: -def.cost.parts, scrap: -def.cost.scrap }),
        camp: { ...camp, structures: [...camp.structures, { id: `${type}-${Date.now()}`, type, ...spot }] },
        panel: null,
      });
      toast(`${def.name} built`);
      save();
    },

    sleep: () => {
      if (get().phase !== 'camp') return;
      const { result, report, ...next } = endDay(get());
      set({ ...next, report, wentOut: false, panel: 'report' });
      sim.world = campWorld(next.npcs);
      if (result === 'playing') save();
      else forget();
      if (result !== 'playing') set({ phase: result });
    },

    closeReport: () => set({ panel: null }),

    openTalk: (npcId) => {
      const npc = get().npcs.find((n) => n.id === npcId);
      if (!npc) return;
      const hello = greeting(npc);
      set({
        panel: 'talk',
        talk: { npcId, lines: [{ who: 'them', text: hello }], thinking: false, shift: 0, used: new Set(), trading: false, over: false, gave: false },
      });
      const { status, bases } = useAi.getState();
      if (status === 'ready' && bases) {
        conversation = new Conversation(
          bases,
          aiQueue,
          () => get().npcs.find((n) => n.id === npcId) ?? npc,
          () => {
            const { camp, resources, npcs } = get();
            return { day: camp.day, morale: camp.morale, food: resources.food, people: home(npcs).length };
          },
          hello,
          (facts) => {
            editNpc(npcId, (n) => ({ ...n, facts: rememberFacts(n.facts, facts) }));
            if (get().phase === 'camp') save();
          },
        );
      }
    },

    choose: (reply) => {
      const talk = get().talk;
      if (!talk || talk.over || talk.thinking) return;
      if (reply.id !== 'trade') editTalk({ used: new Set(talk.used).add(reply.id) });
      addLines({ who: 'you', text: reply.text });
      conversation?.note(`They said: ${reply.text} You answered: ${reply.turn.say}`);
      apply(reply.turn);
    },

    speak: async (text) => {
      const said = text.trim().slice(0, 200);
      const talk = get().talk;
      const current = conversation;
      if (!said || !talk || talk.over || talk.thinking || !current) return;
      addLines({ who: 'you', text: said });
      editTalk({ thinking: true });
      const turn = await current.say(said, context());
      if (conversation !== current) return; // they walked away while waiting
      editTalk({ thinking: false });
      apply(turn);
      if (current.failures >= 2) {
        useAi.setState({ status: 'failed' });
        addLines({ who: 'note', text: 'The on-device model stopped responding. You can still use the quick replies.' });
      }
    },

    give: () => {
      const { talk, phase, pack, resources } = get();
      const npc = theOther();
      if (!talk || !npc || talk.gave || talk.over || talk.thinking) return;
      const mine = phase === 'run' ? pack.food ?? 0 : resources.food;
      if (mine < 1) return;
      if (phase === 'run') set({ pack: { ...pack, food: mine - 1 } });
      else set({ resources: addTo(resources, { food: -1 }) });
      editTalk({ gave: true });
      addLines({ who: 'you', text: 'Here. You look like you could use this.' });
      conversation?.note('They gave you some of their food');
      apply({ say: npc.inStandoff ? '...Huh. Nobody does that.' : 'You sure? Thank you.', mood: 'friendly', intent: 'none', dispositionDelta: 1 });
    },

    deliver: () => {
      const npc = theOther();
      const { resources, camp, talk } = get();
      if (!npc?.quest || npc.quest.done || !talk || talk.over || resources[npc.quest.resource] < npc.quest.amount) return;
      const { resource, amount } = npc.quest;
      set({
        resources: addTo(resources, { [resource]: -amount }),
        camp: { ...camp, morale: Math.min(100, camp.morale + 10) },
      });
      editNpc(npc.id, (n) => ({ ...n, disposition: clampDisposition(n.disposition + 2), quest: { resource, amount, done: true } }));
      addLines(
        { who: 'you', text: `Here's the ${resource} you asked for.` },
        { who: 'them', text: "You actually did it. I won't forget this." },
        { who: 'note', text: 'Word gets around the camp. Morale +10.' },
      );
      conversation?.note(`They brought you the ${amount} ${resource} you asked for`);
      save();
    },

    trade: (resource, amount, mode) => {
      const npc = theOther();
      const { resources } = get();
      if (!npc || !get().talk?.trading) return;
      const cost = price(npc, resource, amount, mode);
      if (mode === 'buy' ? resources.scrap < cost : resources[resource] < amount) return;
      set({
        resources: addTo(resources, mode === 'buy' ? { scrap: -cost, [resource]: amount } : { scrap: cost, [resource]: -amount }),
      });
      addLines({ who: 'note', text: `${mode === 'buy' ? 'Bought' : 'Sold'} ${amount} ${resource} for ${cost} scrap.` });
      conversation?.note(`They ${mode === 'buy' ? 'bought' : 'sold you'} ${amount} ${resource}`);
    },

    setTrading: (trading) => editTalk({ trading }),

    closeTalk: () => {
      const npc = theOther();
      if (!get().talk) return;
      void conversation?.close();
      conversation = null;
      if (npc?.inStandoff) {
        attack(npc);
        toast(`${npc.name} attacks!`);
      }
      set({ talk: null, panel: null });
      if (get().phase === 'camp') save();
    },
  };
});

export { DAYS_ON_AIR_TO_WIN, replies };
