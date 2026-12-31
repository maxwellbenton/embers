// Barter UI for trading with NPCs

import React, { useState } from 'react';
import { useGameStore } from '../game/store';
import { calculatePrice } from '../game/barter';
import type { Resource } from '../game/types';

export const BarterPanel: React.FC = () => {
  const { ui, npcs, resources, addResource } = useGameStore();
  const { dialogueNpcId } = ui;
  
  const [selectedResource, setSelectedResource] = useState<Resource>('food');
  const [quantity, setQuantity] = useState(1);
  const [isBuying, setIsBuying] = useState(true);
  
  const npc = npcs.find((n) => n.id === dialogueNpcId);
  
  if (!npc || !npc.flags.trader) return null;
  
  const resourceTypes: Resource[] = ['food', 'water', 'meds', 'scrap', 'parts', 'fuel', 'ammo'];
  
  const price = calculatePrice(selectedResource, npc.disposition);
  const totalCost = price * quantity;
  
  const canAfford = isBuying ? resources.scrap >= totalCost : true;
  
  const handleTrade = () => {
    if (isBuying) {
      if (resources.scrap >= totalCost) {
        addResource('scrap', -totalCost);
        addResource(selectedResource, quantity);
      }
    } else {
      if (resources[selectedResource] >= quantity) {
        addResource(selectedResource, -quantity);
        addResource('scrap', totalCost);
      }
    }
  };
  
  return (
    <div className="barter-panel">
      <h3>Trade with {npc.name}</h3>
      
      <div className="barter-mode">
        <button
          className={isBuying ? 'active' : ''}
          onClick={() => setIsBuying(true)}
        >
          Buy
        </button>
        <button
          className={!isBuying ? 'active' : ''}
          onClick={() => setIsBuying(false)}
        >
          Sell
        </button>
      </div>
      
      <div className="barter-selection">
        <label>Resource:</label>
        <select
          value={selectedResource}
          onChange={(e) => setSelectedResource(e.target.value as Resource)}
        >
          {resourceTypes.map((res) => (
            <option key={res} value={res}>
              {res}
            </option>
          ))}
        </select>
      </div>
      
      <div className="barter-quantity">
        <label>Quantity:</label>
        <input
          type="number"
          min="1"
          max="99"
          value={quantity}
          onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
        />
      </div>
      
      <div className="barter-price">
        <p>
          {isBuying ? 'Cost' : 'Sell for'}: {totalCost} scrap
        </p>
        <p className="barter-inventory">
          You have: {resources[selectedResource]} {selectedResource}, {resources.scrap} scrap
        </p>
      </div>
      
      <div className="barter-actions">
        <button
          className="trade-button"
          onClick={handleTrade}
          disabled={!canAfford}
        >
          {isBuying ? 'Buy' : 'Sell'}
        </button>
      </div>
    </div>
  );
};
