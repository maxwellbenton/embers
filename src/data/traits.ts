// Personality traits for NPCs

export const PERSONALITY_TRAITS = [
  'blunt', 'cautious', 'cynical', 'faithful', 'generous', 'greedy',
  'hot-headed', 'paranoid', 'pragmatic', 'reckless', 'stoic', 'superstitious',
  'tactical', 'trusting', 'vengeful', 'witty', 'anxious', 'cheerful',
  'cold', 'empathetic', 'grumpy', 'hopeful', 'impatient', 'loyal',
  'observant', 'optimistic', 'pessimistic', 'quiet', 'sarcastic', 'suspicious',
];

export function generateTraits(seed: number): [string, string] {
  const idx1 = Math.floor(seed * 1000) % PERSONALITY_TRAITS.length;
  let idx2 = Math.floor(seed * 10000) % PERSONALITY_TRAITS.length;
  
  // Ensure different traits
  if (idx2 === idx1) {
    idx2 = (idx2 + 1) % PERSONALITY_TRAITS.length;
  }
  
  return [PERSONALITY_TRAITS[idx1], PERSONALITY_TRAITS[idx2]];
}
