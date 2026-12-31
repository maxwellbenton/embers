import { sim, useGame, type Panel } from '../game/store';
import { nearest, step } from '../world/world';
import { Input } from './input';
import { Renderer } from './renderer';

const STEP = 1 / 60;

/** Fixed 60 Hz updates, drawn once per frame. The world holds still while a panel is open. */
export function startLoop(canvas: HTMLCanvasElement): () => void {
  const renderer = new Renderer(canvas);
  const input = new Input(press);
  let frame = 0;
  let last = performance.now();
  let behind = 0;

  const playing = () => {
    const { phase, panel } = useGame.getState();
    return (phase === 'camp' || phase === 'run') && panel === null;
  };

  function press(code: string) {
    const { phase, panel, openPanel, interact, closeTalk, closeReport } = useGame.getState();
    if (phase !== 'camp' && phase !== 'run') return;
    if (code === 'Escape') {
      if (panel === 'talk') closeTalk();
      else if (panel === 'report') closeReport();
      else openPanel(panel ? null : 'settings');
      return;
    }
    const toggles: Record<string, Panel> = phase === 'camp' ? { KeyM: 'zones', KeyB: 'build' } : { KeyI: 'pack' };
    const target = toggles[code];
    if (target && (panel === null || panel === target)) return openPanel(panel ? null : target);
    if (code === 'KeyE' && panel === null) interact();
  }

  const unsubscribe = useGame.subscribe((state, before) => {
    if (state.panel === before.panel) return;
    input.release();
    // Otherwise Space, which fights, would press the button that was clicked last
    if (state.panel === null && document.activeElement instanceof HTMLElement) document.activeElement.blur();
  });

  function update() {
    const store = useGame.getState();
    const result = step(sim.world, input.read(), STEP, store.resources.ammo);
    if (result.ammoUsed) store.useAmmo(result.ammoUsed);
    if (result.duskFell) store.say("It's dark. They're coming. Get out now.");
    if (result.damage) store.hurt(result.damage);

    // Only touch React when what it shows has changed
    const target = nearest(sim.world);
    const npc = target?.npcId ? store.npcs.find((n) => n.id === target.npcId) : undefined;
    const prompt = !target
      ? ''
      : npc
        ? `Talk to ${npc.name}`
        : target.loot
          ? `Take ${target.loot.amount} ${target.loot.resource}`
          : target.kind === 'hearth'
            ? 'End the day'
            : 'Head home';
    const dusk = Math.ceil(sim.world.dusk);
    if (prompt !== store.prompt || dusk !== store.dusk) useGame.setState({ prompt, dusk });
  }

  function tick(now: number) {
    frame = requestAnimationFrame(tick);
    behind += Math.min((now - last) / 1000, 0.25);
    last = now;
    while (behind >= STEP) {
      if (playing()) update();
      behind -= STEP;
    }
    const { camp, npcs, phase } = useGame.getState();
    renderer.draw(sim.world, phase === 'run' ? [] : camp.structures, npcs, now / 1000);
  }

  input.start();
  frame = requestAnimationFrame(tick);
  return () => {
    cancelAnimationFrame(frame);
    unsubscribe();
    input.stop();
    renderer.stop();
  };
}
