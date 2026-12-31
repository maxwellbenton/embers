import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useAi } from '../ai/manager';
import { replies } from '../ai/scripted';
import { useGame, type Line } from '../game/store';
import { BarterPanel } from './BarterPanel';

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const attitude = (d: number) => (d >= 3 ? ['▲', 'Friendly'] : d <= -2 ? ['▼', 'Hostile'] : ['■', 'Neutral']);

export function Dialogue() {
  const { talk, npcs, resources, pack, phase, choose, speak, give, deliver, closeTalk } = useGame();
  const aiReady = useAi((s) => s.status === 'ready');
  const [draft, setDraft] = useState('');
  const log = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);

  useEffect(() => {
    (field.current ?? panel.current)?.focus();
  }, []);
  const toBottom = () => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  };
  useEffect(toBottom, [talk?.lines.length, talk?.thinking]);

  const npc = npcs.find((n) => n.id === talk?.npcId);
  if (!talk || !npc) return null;

  const [glyph, feeling] = attitude(npc.disposition);
  const food = phase === 'run' ? pack.food ?? 0 : resources.food;
  const owed = npc.quest && !npc.quest.done ? npc.quest : null;
  const busy = talk.thinking;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!draft.trim() || busy) return;
    void speak(draft);
    setDraft('');
  };

  return (
    <div className="overlay talk">
      <div ref={panel} className="handset" role="dialog" aria-modal="true" aria-label={`Talking to ${npc.name}`} tabIndex={-1}>
        <header>
          <h2>{npc.name}</h2>
          <span>{npc.archetype === 'oldtimer' ? 'old timer' : npc.archetype}, {npc.traits.join(' and ')}</span>
          <span title={feeling} aria-label={feeling}>{glyph}</span>
        </header>

        <div className="log" ref={log} role="log">
          {talk.lines.map((line, i) => (
            <p key={i} className={line.who}>
              <Spoken line={line} animate={i === talk.lines.length - 1} onGrow={toBottom} />
            </p>
          ))}
          {busy && <p className="them thinking" aria-label={`${npc.name} is thinking`}><i /><i /><i /></p>}
        </div>

        {talk.trading && !talk.over ? (
          <BarterPanel npc={npc} />
        ) : (
          <>
            {!talk.over && aiReady && (
              <form onSubmit={submit}>
                <input
                  ref={field}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  maxLength={200}
                  placeholder={`Say something to ${npc.name.split(' ')[0]}`}
                  aria-label="What you say"
                  autoComplete="off"
                />
                <button className="primary" disabled={busy || !draft.trim()}>Say it</button>
              </form>
            )}
            <div className="choices">
              {!talk.over && (
                <>
                  {owed && (
                    <button onClick={deliver} disabled={busy || resources[owed.resource] < owed.amount}>
                      Hand over {owed.amount} {owed.resource} (you have {resources[owed.resource]})
                    </button>
                  )}
                  {replies(npc, talk.used).map((reply) => (
                    <button key={reply.id} onClick={() => choose(reply)} disabled={busy}>{reply.text}</button>
                  ))}
                  {!talk.gave && <button onClick={give} disabled={busy || food < 1}>Offer some food ({food})</button>}
                </>
              )}
              <button onClick={closeTalk}>{talk.over ? 'Close' : npc.inStandoff ? 'Walk away (they will attack)' : 'Leave'}</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/** Types out the newest line of speech. Everything else, and reduced motion, shows at once. */
function Spoken({ line, animate, onGrow }: { line: Line; animate: boolean; onGrow: () => void }) {
  const [shown, setShown] = useState(() => (line.who === 'them' && !reducedMotion() ? 0 : line.text.length));
  useEffect(() => {
    if (!animate) setShown(line.text.length);
    if (!animate || shown >= line.text.length) return;
    const timer = setTimeout(() => setShown(shown + 2), 24);
    return () => clearTimeout(timer);
  }, [animate, shown, line.text]);
  useEffect(onGrow, [shown]);
  return (
    <>
      <span aria-hidden="true">{line.text.slice(0, shown)}</span>
      <span className="sr-only">{line.text}</span>
    </>
  );
}
