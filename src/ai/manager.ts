import { create } from 'zustand';
import type { BaseSessions } from './conversation';
import { DIALOGUE_SYSTEM, UTILITY_SYSTEM } from './prompts';

export type AiStatus =
  | 'checking'
  | 'unsupported' // this browser has no Prompt API
  | 'unavailable' // the browser has it, but this device can't run the model
  | 'downloadable'
  | 'downloading'
  | 'ready'
  | 'off' // ready, but the player chose scripted dialogue
  | 'failed';

const PREFERENCE = 'embers.ai';
const LANGUAGE: LanguageModelOptions = {
  expectedInputs: [{ type: 'text', languages: ['en'] }],
  expectedOutputs: [{ type: 'text', languages: ['en'] }],
};

interface AiState {
  status: AiStatus;
  progress: number;
  bases: BaseSessions | null;
  /** Checks the browser. Never starts a download by itself. */
  init: () => Promise<void>;
  /** Must be called from a click, because Chrome asks for one before downloading. */
  enable: () => Promise<void>;
  disable: () => void;
}

const wantsOff = () => {
  try {
    return localStorage.getItem(PREFERENCE) === 'off';
  } catch {
    return false;
  }
};

const setPreference = (value: 'on' | 'off') => {
  try {
    localStorage.setItem(PREFERENCE, value);
  } catch {
    // Storage is blocked. The choice lasts until the page closes.
  }
};

export const useAi = create<AiState>((set, get) => {
  const load = async () => {
    if (get().bases) return set({ status: 'ready' });
    if (typeof LanguageModel === 'undefined') return set({ status: 'unsupported' });
    try {
      const monitor = (m: EventTarget) =>
        m.addEventListener('downloadprogress', (e) => set({ progress: (e as ProgressEvent).loaded }));
      const dialogue = await LanguageModel.create({
        ...LANGUAGE,
        initialPrompts: [{ role: 'system', content: DIALOGUE_SYSTEM }],
        monitor,
      });
      const utility = await LanguageModel.create({
        ...LANGUAGE,
        initialPrompts: [{ role: 'system', content: UTILITY_SYSTEM }],
      });
      set({ bases: { dialogue, utility }, status: wantsOff() ? 'off' : 'ready' });
    } catch (error) {
      console.warn('On-device model:', error);
      set({ status: 'failed' });
    }
  };

  return {
    status: 'checking',
    progress: 0,
    bases: null,

    init: async () => {
      if (typeof LanguageModel === 'undefined') return set({ status: 'unsupported' });
      try {
        const availability = await LanguageModel.availability(LANGUAGE);
        if (availability === 'available') await load();
        else set({ status: availability === 'unavailable' ? 'unavailable' : 'downloadable' });
      } catch {
        set({ status: 'unavailable' });
      }
    },

    enable: async () => {
      setPreference('on');
      if (!get().bases) set({ status: 'downloading', progress: 0 });
      await load();
    },

    disable: () => {
      setPreference('off');
      set({ status: 'off' });
    },
  };
});
