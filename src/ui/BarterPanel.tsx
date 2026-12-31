import { useState } from 'react';
import { price, TRADEABLE, type Tradeable } from '../game/barter';
import { useGame } from '../game/store';
import type { NpcCard } from '../game/types';

export function BarterPanel({ npc }: { npc: NpcCard }) {
  const { resources, trade, setTrading } = useGame();
  const [amount, setAmount] = useState(1);
  return (
    <div className="barter">
      <p>
        You have {resources.scrap} scrap.{' '}
        <label>
          Amount{' '}
          <select value={amount} onChange={(e) => setAmount(Number(e.target.value))}>
            {[1, 3, 5, 10].map((n) => <option key={n}>{n}</option>)}
          </select>
        </label>
      </p>
      <ul className="rows">
        {TRADEABLE.map((r: Tradeable) => {
          const buy = price(npc, r, amount, 'buy');
          const sell = price(npc, r, amount, 'sell');
          return (
            <li key={r}>
              <span>{r} <small className="quiet">have {resources[r]}</small></span>
              <button onClick={() => trade(r, amount, 'buy')} disabled={resources.scrap < buy}>Buy, {buy}</button>
              <button onClick={() => trade(r, amount, 'sell')} disabled={resources[r] < amount || sell < 1}>Sell, {sell}</button>
            </li>
          );
        })}
      </ul>
      <button onClick={() => setTrading(false)}>Done trading</button>
    </div>
  );
}
