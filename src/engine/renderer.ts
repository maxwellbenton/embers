import { STRUCTURE_DEFS } from '../game/build';
import type { NpcCard, Point, Structure } from '../game/types';
import { HEARTH } from '../world/mapgen';
import { tileAt, tileColor, TILE_SIZE as T } from '../world/tiles';
import type { World } from '../world/world';
import { DOG, EXIT, HEARTH_FRAMES, LOOT, PEOPLE, PLAYER, spriteImage, STRUCTURES } from './sprites';

type SpriteOf = Parameters<typeof spriteImage>[0];

export class Renderer {
  private ctx: CanvasRenderingContext2D;
  private shade = document.createElement('canvas');
  private observer: ResizeObserver;
  private width = 0;
  private height = 0;
  private camera: Point = { x: 0, y: 0 };

  constructor(private canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d', { alpha: false })!;
    this.observer = new ResizeObserver(this.resize);
    this.observer.observe(canvas);
    this.resize();
  }

  stop() {
    this.observer.disconnect();
  }

  private resize = () => {
    const ratio = window.devicePixelRatio || 1;
    this.width = this.canvas.clientWidth;
    this.height = this.canvas.clientHeight;
    this.canvas.width = Math.round(this.width * ratio);
    this.canvas.height = Math.round(this.height * ratio);
    this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    this.ctx.imageSmoothingEnabled = false;
    this.shade.width = Math.ceil(this.width / 4);
    this.shade.height = Math.ceil(this.height / 4);
  };

  draw(world: World, structures: Structure[], npcs: NpcCard[], time: number) {
    if (!this.width || !this.height) return;
    const { ctx } = this;
    const { map, player } = world;
    const follow = (target: number, view: number, size: number) =>
      view >= size * T ? (size * T - view) / 2 : Math.max(0, Math.min(target * T - view / 2, size * T - view));
    this.camera = { x: Math.round(follow(player.x, this.width, map.width)), y: Math.round(follow(player.y, this.height, map.height)) };

    ctx.fillStyle = '#0f0f0b';
    ctx.fillRect(0, 0, this.width, this.height);
    this.drawMap(world, time);

    for (const s of structures) {
      const [w, h] = STRUCTURE_DEFS[s.type].size;
      ctx.drawImage(spriteImage(STRUCTURES[s.type]), s.x * T - this.camera.x, s.y * T - this.camera.y, w * T, h * T);
    }

    // Lower on the screen means nearer, so draw it later
    const bodies = [...world.entities, { ...player, kind: 'player' as const, npcId: undefined, loot: undefined, hp: undefined }].sort((a, b) => a.y - b.y);
    for (const e of bodies) {
      if (e.kind === 'player') {
        const walking = Math.sin(time * 12) > 0 ? 1 : 0;
        this.sprite(PLAYER, e, 0.9, player.facing < 0, walking);
        if (player.hurt) this.tint(e, 'rgba(200, 50, 30, 0.45)');
      } else if (e.kind === 'npc') {
        const npc = npcs.find((n) => n.id === e.npcId);
        if (npc) {
          this.sprite(PEOPLE[npc.archetype], e, 0.9);
          if (npc.inStandoff) this.label('!', e, '#e8433a');
          else if (npc.quest && !npc.quest.done) this.label('?', e, '#f7d27a');
        }
      } else if (e.kind === 'dog') this.sprite(DOG, e, 0.8, player.x < e.x);
      else if (e.kind === 'raider') this.sprite(PEOPLE.raider, e, 0.9);
      else if (e.kind === 'loot' && e.loot) this.sprite(LOOT[e.loot.resource], e, 0.75);
      else if (e.kind === 'exit') this.sprite(EXIT, e, 1);
      else if (e.kind === 'hearth') this.sprite(HEARTH_FRAMES[Math.floor(time * 5) % 2], e, 1.4);
    }

    ctx.strokeStyle = '#f7d27a';
    ctx.lineWidth = 2;
    for (const { from, to } of world.shots) {
      ctx.beginPath();
      ctx.moveTo(from.x * T - this.camera.x, from.y * T - this.camera.y);
      ctx.lineTo(to.x * T - this.camera.x, to.y * T - this.camera.y);
      ctx.stroke();
    }

    this.drawLight(world, structures, time);
  }

  private drawMap(world: World, time: number) {
    const { ctx, camera } = this;
    const { map } = world;
    const left = Math.max(0, Math.floor(camera.x / T));
    const top = Math.max(0, Math.floor(camera.y / T));
    const right = Math.min(map.width - 1, Math.floor((camera.x + this.width) / T));
    const bottom = Math.min(map.height - 1, Math.floor((camera.y + this.height) / T));
    const px = T / 8;
    for (let y = top; y <= bottom; y++) {
      for (let x = left; x <= right; x++) {
        const tile = tileAt(map, x, y);
        const sx = x * T - camera.x;
        const sy = y * T - camera.y;
        ctx.fillStyle = tileColor(tile);
        ctx.fillRect(sx, sy, T, T);
        // A few fixed specks per tile keep the ground from looking flat
        const noise = (x * 73856093) ^ (y * 19349663);
        ctx.fillStyle = noise & 1 ? 'rgba(255, 255, 255, 0.035)' : 'rgba(0, 0, 0, 0.12)';
        for (let i = 0; i < 3; i++) {
          ctx.fillRect(sx + ((noise >> (i * 3)) & 7) * px, sy + ((noise >> (i * 3 + 9)) & 7) * px, px, px);
        }
        if (tile === 'wall' && tileAt(map, x, y + 1) !== 'wall') {
          ctx.fillStyle = '#4a463a';
          ctx.fillRect(sx, sy + T * 0.6, T, T * 0.4);
        } else if (tile === 'water') {
          ctx.fillStyle = 'rgba(160, 200, 220, 0.18)';
          ctx.fillRect(sx + ((Math.floor(time * 2 + x) & 3) + 1) * px, sy + 3 * px, px * 3, px / 2);
        } else if (tile === 'rubble') {
          ctx.fillStyle = '#403f37';
          ctx.fillRect(sx + px, sy + px * 4, px * 3, px * 3);
          ctx.fillRect(sx + px * 5, sy + px * 2, px * 2, px * 4);
        }
      }
    }
  }

  private sprite(sprite: SpriteOf, at: Point, size: number, flip = false, lift = 0) {
    const { ctx } = this;
    const s = size * T;
    const x = at.x * T - this.camera.x;
    const y = at.y * T - this.camera.y;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.fillRect(x - s * 0.35, y + s * 0.42, s * 0.7, 5);
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y - lift));
    if (flip) ctx.scale(-1, 1);
    ctx.drawImage(spriteImage(sprite), -s / 2, -s / 2, s, s);
    ctx.restore();
  }

  private tint(at: Point, color: string) {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(at.x * T - this.camera.x - T / 2, at.y * T - this.camera.y - T / 2, T, T);
  }

  private label(text: string, at: Point, color: string) {
    this.ctx.fillStyle = color;
    this.ctx.font = '600 22px "IBM Plex Mono", monospace';
    this.ctx.textAlign = 'center';
    this.ctx.fillText(text, at.x * T - this.camera.x, at.y * T - this.camera.y - T * 0.6);
  }

  /** Darkness with holes cut in it: around the fire at camp, around the player outside. */
  private drawLight(world: World, structures: Structure[], time: number) {
    const inCamp = world.place === 'camp';
    const darkness = inCamp ? 0.5 : 0.15 + 0.75 * (1 - world.dusk / 100);
    const shade = this.shade.getContext('2d')!;
    const k = this.shade.width / this.width;
    shade.globalCompositeOperation = 'source-over';
    shade.clearRect(0, 0, this.shade.width, this.shade.height);
    shade.fillStyle = `rgba(12, 10, 14, ${darkness})`;
    shade.fillRect(0, 0, this.shade.width, this.shade.height);
    shade.globalCompositeOperation = 'destination-out';
    const flicker = 1 + Math.sin(time * 7) * 0.015 + Math.sin(time * 13) * 0.01;
    const glow = (at: Point, tiles: number) => {
      const x = (at.x * T - this.camera.x) * k;
      const y = (at.y * T - this.camera.y) * k;
      const r = tiles * T * k * flicker;
      const gradient = shade.createRadialGradient(x, y, 0, x, y, r);
      gradient.addColorStop(0, 'rgba(0, 0, 0, 1)');
      gradient.addColorStop(0.35, 'rgba(0, 0, 0, 0.8)');
      gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
      shade.fillStyle = gradient;
      shade.fillRect(x - r, y - r, r * 2, r * 2);
    };
    if (inCamp) {
      glow(HEARTH, 8.5);
      for (const s of structures) if (s.type === 'workshop' || s.type === 'infirmary') glow({ x: s.x + 1, y: s.y + 1 }, 2.4);
    } else {
      const exit = world.entities.find((e) => e.kind === 'exit');
      if (exit) glow(exit, 3.5);
    }
    glow(world.player, inCamp ? 2.5 : 5.5);

    const { ctx } = this;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.shade, 0, 0, this.width, this.height);
    ctx.imageSmoothingEnabled = false;
    if (inCamp) {
      const x = HEARTH.x * T - this.camera.x;
      const y = HEARTH.y * T - this.camera.y;
      const warm = ctx.createRadialGradient(x, y, 0, x, y, T * 6 * flicker);
      warm.addColorStop(0, 'rgba(240, 130, 50, 0.28)');
      warm.addColorStop(1, 'rgba(240, 130, 50, 0)');
      ctx.fillStyle = warm;
      ctx.fillRect(0, 0, this.width, this.height);
    }
  }
}
