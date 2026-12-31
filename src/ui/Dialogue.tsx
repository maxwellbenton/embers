// Dialogue UI - portrait, typewriter, quick replies (AI free-text input in M4)

import React, { useState, useEffect } from 'react';
import { useGameStore } from '../game/store';
import { getFallbackTree } from '../ai/fallback';
import { BarterPanel } from './BarterPanel';
import type { NpcTurn } from '../game/types';

export const Dialogue: React.FC = () => {
  const { ui, npcs, closeDialogue, updateNpcDisposition, executeIntent } = useGameStore();
  const { showDialogue, dialogueNpcId } = ui;
  
  const [displayedText, setDisplayedText] = useState('');
  const [fullText, setFullText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [currentTurn, setCurrentTurn] = useState<NpcTurn | null>(null);
  const [showBarter, setShowBarter] = useState(false);
  
  const npc = npcs.find((n) => n.id === dialogueNpcId);
  
  useEffect(() => {
    if (showDialogue && npc) {
      // Show greeting when dialogue opens
      const tree = getFallbackTree(npc);
      const greeting = tree.entry.greeting || `${npc.name} looks at you.`;
      typewriterEffect(greeting);
    }
  }, [showDialogue, dialogueNpcId]);
  
  useEffect(() => {
    if (currentTurn) {
      typewriterEffect(currentTurn.say);
    }
  }, [currentTurn]);
  
  const typewriterEffect = (text: string) => {
    setFullText(text);
    setDisplayedText('');
    setIsTyping(true);
    
    let index = 0;
    const speed = 30; // ms per character
    
    const interval = setInterval(() => {
      if (index < text.length) {
        setDisplayedText(text.substring(0, index + 1));
        index++;
      } else {
        setIsTyping(false);
        clearInterval(interval);
      }
    }, speed);
    
    // Cleanup
    return () => clearInterval(interval);
  };
  
  const handleOptionClick = (option: any) => {
    if (isTyping) {
      // Skip typewriter
      setDisplayedText(fullText);
      setIsTyping(false);
      return;
    }
    
    const response = option.response;
    
    // Update disposition
    if (response.dispositionDelta !== 0) {
      updateNpcDisposition(npc!.id, response.dispositionDelta);
    }
    
    // Handle special intents
    if (response.intent === 'offer_trade') {
      setShowBarter(true);
    }
    
    // Execute intent
    executeIntent(npc!.id, response.intent);
    
    // Show response
    setCurrentTurn(response);
  };
  
  const getDispositionGlyph = (disposition: number): string => {
    if (disposition >= 3) return '▲'; // friendly
    if (disposition <= -2) return '▼'; // hostile
    return '■'; // neutral
  };
  
  if (!showDialogue || !npc) return null;
  
  const tree = getFallbackTree(npc);
  
  return (
    <div className="modal-overlay" onClick={closeDialogue}>
      <div className="dialogue-panel" onClick={(e) => e.stopPropagation()}>
        {/* FREQ Header */}
        <div className="dialogue-header">
          <span className="freq-label">FREQ</span>
          <span className="npc-name">{npc.name}</span>
          <span className="disposition-glyph">{getDispositionGlyph(npc.disposition)}</span>
        </div>
        
        {/* Portrait placeholder */}
        <div className="dialogue-portrait">
          <div className="portrait-box">{npc.archetype.slice(0, 2).toUpperCase()}</div>
        </div>
        
        {/* Dialogue text with typewriter */}
        <div className="dialogue-text">
          {displayedText}
          {isTyping && <span className="cursor">_</span>}
        </div>
        
        {/* Barter panel if trading */}
        {showBarter && <BarterPanel />}
        
        {/* Quick reply options */}
        {!isTyping && !showBarter && (
          <div className="dialogue-options">
            {tree.entry.options.map((option, index) => (
              <button
                key={index}
                className="dialogue-option"
                onClick={() => handleOptionClick(option)}
              >
                {option.text}
              </button>
            ))}
          </div>
        )}
        
        {showBarter && (
          <button
            className="dialogue-option"
            onClick={() => setShowBarter(false)}
          >
            Done trading
          </button>
        )}
        
        {/* Scanline overlay */}
        <div className="scanline-overlay"></div>
      </div>
    </div>
  );
};
