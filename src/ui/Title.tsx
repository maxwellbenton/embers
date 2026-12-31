import { hasSave, useGame } from '../game/store';
import { AiCard } from './AiCard';

export function Title() {
  const { newGame, continueGame, say } = useGame();
  const saved = hasSave();
  return (
    <main className="title">
      <h1>Embers</h1>
      <p className="lede">
        The world went out. A few people still have a fire, and they're looking at you to keep it lit.
      </p>
      <div className="row">
        {saved && (
          <button className="primary" onClick={() => continueGame() || say("That save couldn't be read.")}>
            Continue
          </button>
        )}
        <button className={saved ? '' : 'primary'} onClick={newGame}>
          New game
        </button>
      </div>
      <AiCard />
      <dl className="controls">
        <div><dt>WASD or arrows</dt><dd>Move</dd></div>
        <div><dt>E</dt><dd>Talk, take, leave</dd></div>
        <div><dt>Space</dt><dd>Fight</dd></div>
        <div><dt>M, B, I</dt><dd>Map, build, pack</dd></div>
      </dl>
    </main>
  );
}
