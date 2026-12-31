import { useEffect, useState } from 'react';
import { capacity } from '../game/build';
import { MAX_WEIGHT, packWeight } from '../game/pack';
import { home, useGame } from '../game/store';
import { RESOURCES } from '../game/types';

export function HUD() {
  const { camp, resources, npcs, hp, phase, pack, dusk, prompt, panel, wentOut, openPanel, sleep } = useGame();
  const inRun = phase === 'run';
  const people = home(npcs).length;

  return (
    <div className="hud">
      <div className="hud-top">
        <section>
          <h2>Day {camp.day}</h2>
          <p>People {people}/{capacity(camp.structures)}</p>
          <p>Morale {camp.morale}</p>
          <p className={hp <= 30 ? 'bad' : ''}>Health {hp}</p>
          {camp.radioDays > 0 && <p className="signal">On air {camp.radioDays}/7 days</p>}
        </section>
        <section>
          <h2>{inRun ? 'Your pack' : 'Stores'}</h2>
          <dl>
            {RESOURCES.map((r) => (
              <div key={r}>
                <dt>{r}</dt>
                <dd className={!inRun && (r === 'food' || r === 'water') && resources[r] < people ? 'bad' : ''}>
                  {inRun && r !== 'ammo' ? pack[r] ?? 0 : resources[r] + (inRun ? pack[r] ?? 0 : 0)}
                </dd>
              </div>
            ))}
          </dl>
          {inRun && <p>{packWeight(pack).toFixed(0)} of {MAX_WEIGHT} kg</p>}
        </section>
        <nav>
          {inRun ? (
            <button onClick={() => openPanel('pack')}>Pack [I]</button>
          ) : (
            <>
              <button onClick={() => openPanel('zones')} disabled={wentOut}>Go out [M]</button>
              <button onClick={() => openPanel('build')}>Build [B]</button>
              <button onClick={sleep}>End the day</button>
            </>
          )}
          <button onClick={() => openPanel('settings')}>Menu [Esc]</button>
        </nav>
      </div>
      {inRun && (
        <div className="dusk" role="meter" aria-label="Daylight left" aria-valuenow={dusk} aria-valuemin={0} aria-valuemax={100}>
          <span style={{ width: `${dusk}%` }} className={dusk < 25 ? 'low' : ''} />
        </div>
      )}
      <div className="hud-bottom">
        <Toast />
        {prompt && !panel && <p className="prompt"><kbd>E</kbd> {prompt}</p>}
      </div>
    </div>
  );
}

function Toast() {
  const toast = useGame((s) => s.toast);
  const [shown, setShown] = useState(toast);
  useEffect(() => {
    setShown(toast);
    const timer = setTimeout(() => setShown(null), 4500);
    return () => clearTimeout(timer);
  }, [toast]);
  return <p className="toast" role="status">{shown?.text}</p>;
}
