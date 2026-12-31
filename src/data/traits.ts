import { pick, type Rng } from '../game/rng';

// Personality traits for NPCs

const PERSONALITY_TRAITS = [
  'blunt', 'cautious', 'cynical', 'faithful', 'generous', 'greedy',
  'hot-headed', 'paranoid', 'pragmatic', 'reckless', 'stoic', 'superstitious',
  'tactical', 'trusting', 'vengeful', 'witty', 'anxious', 'cheerful',
  'cold', 'empathetic', 'grumpy', 'hopeful', 'impatient', 'loyal',
  'observant', 'optimistic', 'pessimistic', 'quiet', 'sarcastic', 'suspicious',
];

export function generateTraits(rng: Rng): [string, string] {
  const first = pick(rng, PERSONALITY_TRAITS);
  const second = pick(rng, PERSONALITY_TRAITS.filter((trait) => trait !== first));
  return [first, second];
}
