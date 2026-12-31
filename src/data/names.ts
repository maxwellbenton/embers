// Names for NPC generation

export const FIRST_NAMES = [
  'Ash', 'Blake', 'Casey', 'Dakota', 'Eden', 'Finley', 'Gray', 'Harper',
  'Indigo', 'Juno', 'Kai', 'Lane', 'Morgan', 'Nova', 'Oakley', 'Parker',
  'Quinn', 'Reese', 'Sage', 'Taylor', 'Uri', 'Val', 'West', 'Zephyr',
  'Raven', 'Phoenix', 'Storm', 'River', 'Sky', 'Wren', 'Rowan', 'Ash',
];

export const LAST_NAMES = [
  'Vask', 'Cross', 'Stone', 'Reyes', 'Chen', 'Kane', 'Wolfe', 'Reed',
  'Hayes', 'Mills', 'Frost', 'Cruz', 'Lane', 'Ford', 'Wade', 'Cole',
  'Hart', 'Flynn', 'Black', 'Steele', 'Holt', 'Marsh', 'Ridge', 'Ashe',
];

export function generateName(seed?: number): string {
  const rng = seed !== undefined ? seed : Math.random();
  const firstIdx = Math.floor(rng * FIRST_NAMES.length) % FIRST_NAMES.length;
  const lastIdx = Math.floor(rng * 10000) % LAST_NAMES.length;
  return `${FIRST_NAMES[firstIdx]} ${LAST_NAMES[lastIdx]}`;
}
