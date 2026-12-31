import { pick, type Rng } from '../game/rng';

const FIRST_NAMES = [
  'Ash', 'Blake', 'Casey', 'Dakota', 'Eden', 'Finley', 'Gray', 'Harper',
  'Indigo', 'Juno', 'Kai', 'Lane', 'Morgan', 'Nova', 'Oakley', 'Parker',
  'Quinn', 'Reese', 'Sage', 'Taylor', 'Uri', 'Val', 'West', 'Zephyr',
  'Raven', 'Phoenix', 'Storm', 'River', 'Sky', 'Wren', 'Rowan',
];

const LAST_NAMES = [
  'Vask', 'Cross', 'Stone', 'Reyes', 'Chen', 'Kane', 'Wolfe', 'Reed',
  'Hayes', 'Mills', 'Frost', 'Cruz', 'Ford', 'Wade', 'Cole',
  'Hart', 'Flynn', 'Black', 'Steele', 'Holt', 'Marsh', 'Ridge',
];

export const generateName = (rng: Rng) => `${pick(rng, FIRST_NAMES)} ${pick(rng, LAST_NAMES)}`;
