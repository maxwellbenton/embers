// Scripted dialogue trees per archetype (fallback when AI is unavailable)

import type { NpcTurn, NpcCard, Archetype, NpcIntent, Mood } from '../game/types';

export interface DialogueOption {
  text: string;
  response: NpcTurn;
  nextNode?: string;
}

export interface DialogueNode {
  greeting?: string;
  options: DialogueOption[];
}

export interface DialogueTree {
  entry: DialogueNode;
  [nodeId: string]: DialogueNode;
}

// Generate greeting based on archetype and disposition
function getGreeting(npc: NpcCard): string {
  const { archetype, name, disposition } = npc;
  
  if (disposition >= 3) {
    switch (archetype) {
      case 'medic': return `${name} gives you a tired smile. "Back in one piece. Good."`;
      case 'mechanic': return `${name} looks up from their work. "Need something fixed?"`;
      case 'scout': return `${name} nods. "What's the word?"`;
      case 'quartermaster': return `${name} adjusts their ledger. "Trading day."`;
      case 'oldtimer': return `${name} waves you over. "Pull up a seat."`;
      case 'trader': return `${name} grins. "Good to see you, friend."`;
      case 'raider': return `${name} eyes you warily. "You've earned my respect."`;
      case 'wanderer': return `${name} pauses. "Didn't expect to see you again."`;
    }
  } else if (disposition <= -2) {
    switch (archetype) {
      case 'medic': return `${name} doesn't look up. "What do you want?"`;
      case 'mechanic': return `${name} scowls. "Make it quick."`;
      case 'scout': return `${name} keeps their distance. "State your business."`;
      case 'quartermaster': return `${name} crosses their arms. "Prices just went up."`;
      case 'oldtimer': return `${name} turns away. "Nothing to say to you."`;
      case 'trader': return `${name} narrows their eyes. "Cash only. No favors."`;
      case 'raider': return `${name} reaches for their weapon. "Wrong move, pal."`;
      case 'wanderer': return `${name} tenses. "Stay back."`;
    }
  } else {
    switch (archetype) {
      case 'medic': return `${name} looks up briefly. "You hurt?"`;
      case 'mechanic': return `${name} wipes grease from their hands. "Yeah?"`;
      case 'scout': return `${name} waits, neutral.`;
      case 'quartermaster': return `${name} eyes their inventory. "Buying or selling?"`;
      case 'oldtimer': return `${name} sits quietly, watching.`;
      case 'trader': return `${name} gestures at their goods. "Take a look."`;
      case 'raider': return `${name} watches you carefully. "Speak."`;
      case 'wanderer': return `${name} acknowledges you with a nod.`;
    }
  }
  
  return `${name} waits.`;
}

// Generate dialogue tree for an NPC based on their archetype
export function getFallbackTree(npc: NpcCard): DialogueTree {
  const { archetype, disposition, flags } = npc;
  
  const tree: DialogueTree = {
    entry: {
      greeting: getGreeting(npc),
      options: [],
    },
  };
  
  // Add common options based on flags and state
  
  // Trading
  if (flags.trader) {
    tree.entry.options.push({
      text: "Want to trade?",
      response: {
        say: disposition >= 0 
          ? "Sure. Let's see what you've got."
          : "Fine. But I'm not giving you any deals.",
        mood: disposition >= 0 ? 'neutral' : 'wary',
        intent: 'offer_trade',
        dispositionDelta: 0,
      },
    });
  }
  
  // Hints
  if (npc.hints.length > npc.revealedHints && disposition >= 0) {
    tree.entry.options.push({
      text: "Know anything useful about the area?",
      response: {
        say: "Might have heard something. Word isn't free, though... alright, fine.",
        mood: 'neutral',
        intent: 'reveal_hint',
        dispositionDelta: 0,
      },
    });
  }
  
  // Recruitment
  if (flags.recruitable && disposition >= 3) {
    tree.entry.options.push({
      text: "Want to join us at the camp?",
      response: {
        say: "Been thinking about it. Yeah, I'll come with you.",
        mood: 'friendly',
        intent: 'agree_recruit',
        dispositionDelta: 1,
      },
    });
  } else if (flags.recruitable && disposition >= 0) {
    tree.entry.options.push({
      text: "Ever thought about settling down?",
      response: {
        say: "Not with strangers. Maybe if I knew you better.",
        mood: 'neutral',
        intent: 'refuse_recruit',
        dispositionDelta: 0,
      },
    });
  }
  
  // Quest
  if (npc.location === 'camp' && disposition >= 2 && !flags.inStandoff) {
    tree.entry.options.push({
      text: "You need anything?",
      response: {
        say: `Actually... ${npc.want}. Think you could help with that?`,
        mood: 'neutral',
        intent: 'start_quest',
        dispositionDelta: 0,
      },
    });
  }
  
  // Standoff / deescalate
  if (flags.inStandoff) {
    tree.entry.options.push({
      text: "Let's talk this out. No need for trouble.",
      response: {
        say: "...Fine. But watch yourself.",
        mood: 'wary',
        intent: 'deescalate',
        dispositionDelta: 1,
      },
    });
    tree.entry.options.push({
      text: "I'm not backing down.",
      response: {
        say: "Then we do this the hard way.",
        mood: 'angry',
        intent: 'turn_hostile',
        dispositionDelta: -1,
      },
    });
  }
  
  // Small talk / disposition builders
  if (!flags.inStandoff) {
    const smallTalkOptions = getSmallTalkOptions(npc);
    tree.entry.options.push(...smallTalkOptions);
  }
  
  // Always add goodbye option
  tree.entry.options.push({
    text: "I'll be going.",
    response: {
      say: disposition >= 2 ? "Stay safe out there." : disposition <= -2 ? "Good riddance." : "Yeah.",
      mood: disposition >= 2 ? 'friendly' : disposition <= -2 ? 'angry' : 'neutral',
      intent: 'end_conversation',
      dispositionDelta: 0,
    },
  });
  
  return tree;
}

// Generate small talk options based on NPC archetype
function getSmallTalkOptions(npc: NpcCard): DialogueOption[] {
  const { archetype, disposition } = npc;
  const options: DialogueOption[] = [];
  
  switch (archetype) {
    case 'medic':
      options.push({
        text: "How are supplies holding up?",
        response: {
          say: "Could always use more meds. But we're managing.",
          mood: 'neutral',
          intent: 'none',
          dispositionDelta: 0,
        },
      });
      break;
      
    case 'mechanic':
      options.push({
        text: "What are you working on?",
        response: {
          say: "Trying to keep this junk running. Not easy with what we've got.",
          mood: 'neutral',
          intent: 'none',
          dispositionDelta: 0,
        },
      });
      break;
      
    case 'scout':
      options.push({
        text: "Seen anything out there lately?",
        response: {
          say: "Same old wasteland. Quiet, which is good. Quiet means no trouble.",
          mood: 'neutral',
          intent: 'none',
          dispositionDelta: 0,
        },
      });
      break;
      
    case 'quartermaster':
      options.push({
        text: "How's our inventory?",
        response: {
          say: "Tight. Always tight. We need more runs if we want to last.",
          mood: 'wary',
          intent: 'none',
          dispositionDelta: 0,
        },
      });
      break;
      
    case 'oldtimer':
      options.push({
        text: "Tell me about the old days.",
        response: {
          say: "Old days are gone. This is what we got now.",
          mood: 'neutral',
          intent: 'none',
          dispositionDelta: 1,
        },
      });
      break;
      
    case 'trader':
      options.push({
        text: "Where do you get your goods?",
        response: {
          say: "I've got my sources. Caravans come through sometimes.",
          mood: 'neutral',
          intent: 'none',
          dispositionDelta: 0,
        },
      });
      break;
      
    case 'raider':
      options.push({
        text: "You used to run with a gang?",
        response: {
          say: disposition >= 0
            ? "Used to. That life catches up with you."
            : "None of your business.",
          mood: disposition >= 0 ? 'wary' : 'angry',
          intent: 'none',
          dispositionDelta: disposition >= 0 ? 1 : -1,
        },
      });
      break;
      
    case 'wanderer':
      options.push({
        text: "Where are you headed?",
        response: {
          say: "Nowhere. Everywhere. Does it matter?",
          mood: 'neutral',
          intent: 'none',
          dispositionDelta: 0,
        },
      });
      break;
  }
  
  return options;
}

// Get fallback dialogue turn (when AI fails or is unavailable)
export function getFallbackResponse(npc: NpcCard, playerInput: string): NpcTurn {
  // Simple keyword matching for common phrases
  const input = playerInput.toLowerCase();
  
  if (input.includes('trade') || input.includes('buy') || input.includes('sell')) {
    if (npc.flags.trader) {
      return {
        say: "Let's trade.",
        mood: 'neutral',
        intent: 'offer_trade',
        dispositionDelta: 0,
      };
    }
    return {
      say: "I'm not a trader.",
      mood: 'neutral',
      intent: 'none',
      dispositionDelta: 0,
    };
  }
  
  if (input.includes('join') || input.includes('recruit') || input.includes('come with')) {
    if (npc.flags.recruitable && npc.disposition >= 3) {
      return {
        say: "Alright, I'll join you.",
        mood: 'friendly',
        intent: 'agree_recruit',
        dispositionDelta: 1,
      };
    }
    return {
      say: "Not interested.",
      mood: 'wary',
      intent: 'refuse_recruit',
      dispositionDelta: 0,
    };
  }
  
  // Default hedge
  return {
    say: "...",
    mood: 'neutral',
    intent: 'none',
    dispositionDelta: 0,
  };
}
