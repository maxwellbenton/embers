import type { Archetype, Resource, StructureType } from '../game/types';

/** Little pixel pictures. Each letter is a colour, a dot is empty. */
interface Sprite {
  rows: string[];
  colors: Record<string, string>;
}

const SKIN = '#c79a72';

const person = (coat: string, hat: string): Sprite => ({
  rows: ['..hhhh..', '..hssh..', '..ssss..', '.cccccc.', 'sccccccs', '..cccc..', '..l..l..', '..l..l..'],
  colors: { h: hat, s: SKIN, c: coat, l: '#23231d' },
});

export const PLAYER = person('#d9803a', '#4a3526');

export const PEOPLE: Record<Archetype, Sprite> = {
  medic: person('#d8d3c3', '#7a4a3a'),
  mechanic: person('#4f6f8a', '#c9a33b'),
  scout: person('#6d7f45', '#3d4a28'),
  quartermaster: person('#7c6a91', '#a9a28e'),
  oldtimer: person('#6b5a48', '#cfcabb'),
  trader: person('#a8843a', '#5b3b22'),
  raider: person('#7a2e22', '#1c1c18'),
  wanderer: person('#77776a', '#54483a'),
};

export const DOG: Sprite = {
  rows: ['........', '......d.', '.....ddd', 'd....der', '.dddddd.', '.dddddd.', '.d.d.d.d', '.d.d.d.d'],
  colors: { d: '#6a4a3a', e: '#e8a03a', r: '#2a1d16' },
};

const CRATE = (mark: string): Sprite => ({
  rows: ['........', '........', '.bbbbbb.', '.bwwwwb.', '.bwmmwb.', '.bwmmwb.', '.bbbbbb.', '........'],
  colors: { b: '#4d3b26', w: '#7d6340', m: mark },
});

export const LOOT: Record<Resource, Sprite> = {
  food: CRATE('#c9742e'),
  water: CRATE('#5b93b8'),
  meds: CRATE('#d8d3c3'),
  scrap: CRATE('#8b8b80'),
  parts: CRATE('#c9a33b'),
  fuel: CRATE('#a33a2a'),
  ammo: CRATE('#3d4a28'),
};

export const EXIT: Sprite = {
  rows: ['...f....', '..fff...', '..fyf...', '...w....', '...w....', '...w....', '...w....', '..www...'],
  colors: { f: '#e8833a', y: '#f7d27a', w: '#6b5236' },
};

export const HEARTH_FRAMES: Sprite[] = [
  ['...f....', '..ff.f..', '..fyff..', '.ffyyf..', '.fyyyff.', 'sfyyyyfs', 'swwwwwws', '.ssssss.'],
  ['....f...', '..f.ff..', '..ffyf..', '..fyyff.', '.ffyyyf.', 'sfyyyyfs', 'swwwwwws', '.ssssss.'],
].map((rows) => ({ rows, colors: { f: '#e0702c', y: '#f7d27a', w: '#5b3b22', s: '#77776a' } }));

export const STRUCTURES: Record<StructureType, Sprite> = {
  garden: {
    rows: ['........', '.g..g..g', '.gg.gg.g', 'bbbbbbbb', 'g..g..g.', 'gg.gg.g.', 'bbbbbbbb', '........'],
    colors: { g: '#7a9a45', b: '#4a3526' },
  },
  still: {
    rows: ['...ss...', '..ssss..', '..swws..', '..swws.p', '..swwspp', '..ssss.p', '..k..k.p', '..k..k.u'],
    colors: { s: '#8b8b80', w: '#5b93b8', p: '#a8843a', k: '#3a3228', u: '#5b93b8' },
  },
  bunk: {
    rows: ['k......k', 'kwbbbbbk', 'kkkkkkkk', 'k......k', 'kwbbbbbk', 'kkkkkkkk', 'k......k', '........'],
    colors: { k: '#6b5236', w: '#d8d3c3', b: '#7a4a3a' },
  },
  barricade: {
    rows: ['........', 'w..w..w.', 'ww.ww.ww', 'kkkkkkkk', 'ww.ww.ww', 'kkkkkkkk', 'ww.ww.ww', 'w..w..w.'],
    colors: { w: '#7d6340', k: '#54412b' },
  },
  workshop: {
    rows: ['rrrrrrrr', 'rrrrrrrr', 'wwwwwwww', 'wllwwyyw', 'wllwwyyw', 'wwwwwwww', 'wddwwwww', 'wddwwwww'],
    colors: { r: '#6d3d2a', w: '#7d6a52', l: '#2f4a5e', y: '#f0c060', d: '#3a2a1c' },
  },
  infirmary: {
    rows: ['cccccccc', 'cccrcccc', 'ccrrrccc', 'cccrcccc', 'wwwwwwww', 'wyywwddw', 'wyywwddw', 'wwwwwddw'],
    colors: { c: '#cfcabb', r: '#b4452d', w: '#a9a28e', y: '#f0c060', d: '#3a2a1c' },
  },
  radio: {
    rows: ['.s.r.s..', '...m....', '..mmm...', '...m....', '..m.m...', '..mmm...', '.m...m..', '.mmmmm..'],
    colors: { m: '#a9a28e', r: '#e8432a', s: '#7fb069' },
  },
};

const cache = new Map<Sprite, HTMLCanvasElement>();

/** Draws each sprite once at its native size, then lets the canvas scale it. */
export function spriteImage(sprite: Sprite): HTMLCanvasElement {
  let image = cache.get(sprite);
  if (!image) {
    image = document.createElement('canvas');
    image.width = sprite.rows[0].length;
    image.height = sprite.rows.length;
    const ctx = image.getContext('2d')!;
    sprite.rows.forEach((row, y) =>
      [...row].forEach((c, x) => {
        if (c === '.') return;
        ctx.fillStyle = sprite.colors[c];
        ctx.fillRect(x, y, 1, 1);
      }),
    );
    cache.set(sprite, image);
  }
  return image;
}
