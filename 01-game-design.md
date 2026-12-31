# LAST SIGNAL — Game Design Document

Working title: **Last Signal**. A top-down, browser-based, post-apocalyptic rogue-lite about keeping a tiny settlement alive — where every survivor you meet is backed by an on-device LLM instead of a dialogue tree.

---

## 1. High concept

You are the de facto leader of a half-collapsed waystation in the wasteland. The settlement consumes food, water, and morale every day. To keep it alive you venture into procedurally generated scavenge zones, strip them for supplies, and get back before nightfall — or don't get back at all. The people you meet (at your base and in the field) are AI-driven: you talk to them in free text, they remember what you said, and their disposition toward you changes how the simulation treats you.

**The hook:** dialogue is not a menu. You can lie to a trader, talk a raider down, charm a doctor into joining your camp, or insult the wrong person and watch prices double — all in natural language, running locally in Chrome with zero server cost.

## 2. Design pillars

1. **The simulation is deterministic; the conversation is not.** All game rules (combat, hunger, build costs, loot tables) are classic deterministic systems. The LLM only ever influences the game through a small set of validated, bounded "intents." This keeps the game fair, debuggable, and fully playable when the model is unavailable.
2. **Words are a resource.** Talking is a core verb on par with shooting and building. Information (zone hints, recipes, NPC backstory) is loot you extract through conversation.
3. **Runs are cheap, the base is precious.** Rogue-lite structure: dying on a run loses your carried loot and the day, not your settlement. Losing the settlement (starvation, raid while undefended) is the true game over.
4. **Graceful degradation.** Every AI feature has a scripted fallback. The game must be 100% completable with `LanguageModel.availability() !== "available"`.

## 3. Core loop

```
MORNING (base)          DAY (field)                EVENING (base)
─────────────────       ─────────────────          ─────────────────
- consume supplies   →  - pick a zone on map    →  - unload loot
- assign survivors      - explore tile-by-tile     - talk to survivors
- build/repair          - scavenge, fight, talk    - build with parts
- talk to survivors     - inventory fills up       - random evening event
- buy from traders      - extract before dusk      - advance day, save
```

A full day is one loop. The pressure curve: supplies drain daily per survivor, so a growing camp demands riskier, deeper scavenging runs.

## 4. The base (persistent hub)

A fixed ~24×16 tile map. Buildable structures occupy tiles:

| Structure | Cost (parts/scrap) | Effect |
|---|---|---|
| Bunk | 4 / 10 | +1 survivor capacity |
| Water still | 6 / 15 | +N water/day |
| Garden plot | 3 / 8 | +N food/day (slow) |
| Workshop | 8 / 20 | Unlocks crafting (medkits, ammo, tools) |
| Radio mast | 10 / 30 | Reveals 1 new zone/day; attracts wanderers |
| Barricade | 2 / 6 | Raises raid defense per segment |
| Infirmary | 8 / 25 | Heals injured survivors overnight (requires a Medic) |

Resources: **food, water, meds, scrap, parts, fuel, ammo**. Food and water tick down daily per survivor. Morale (0–100, camp-wide) drifts down on hunger/deaths and up on comfort/successful runs; low morale causes survivors to leave (after an AI-driven confrontation conversation — see doc 02).

## 5. Scavenge runs (rogue-lite core)

- Player picks a discovered **zone** from the world map: e.g. *Flooded Mall, Motor Pool, Grain Elevator, Clinic Ruins, Rail Yard*. Each zone is a procedurally generated ~40×40 tile map with a biome-flavored loot table, hazard density, and 0–3 field NPCs.
- **Time pressure:** a run lasts a fixed number of turns/minutes ("dusk meter"). Extraction is at the entry edge. Overstaying spawns escalating threats.
- **Threats:** feral dogs, raiders, radiation pockets, collapsing floors. Combat is simple and deterministic: real-time-ish bump/shoot with HP, ammo scarcity doing the balancing.
- **Carry limit:** weight-based inventory forces choose-what-to-keep decisions at the moment of extraction.
- **Death:** drop everything carried, wake up at base injured (−morale, day lost). Hardcore mode (later): permadeath of the player character, continue as another survivor.
- **Depth scaling:** zones further from base have better loot tables and harsher hazards; fuel is the gating resource for reaching distant zones.

## 6. NPCs — the AI centerpiece

Two populations:

**Camp survivors (persistent).** Recruited over time, each has an archetype (Medic, Mechanic, Scout, Quartermaster, Old Timer), a generated character card (name, 2 personality traits, 1 secret, 1 want), a disposition score toward the player, and a small persistent memory (a handful of facts extracted from past conversations). Assigning them to structures gives passive bonuses; talking to them is how you discover their want/secret, raise morale, and unlock their personal mini-quest.

**Field NPCs (per-run).** Traders, wounded strangers, lone raiders, cultists. Encountered in zones. Conversations are short and high-stakes: barter, talk your way past a standoff, recruit them (if you have bunk space and they like you), or get information about other zones.

What conversation can mechanically do (the full whitelist of LLM "intents" — see doc 02 §5):

- Adjust disposition (small bounded steps)
- Open a barter offer (the *game* prices it; disposition applies a modifier)
- Reveal a hint (the game picks a true fact from a hint pool; the LLM phrases it)
- Accept/refuse recruitment
- Start/advance a personal mini-quest
- De-escalate or trigger hostility in a standoff
- End the conversation

**Ambient NPC↔NPC chatter:** when two camp survivors are near each other and the player is in earshot, they exchange a few lines reflecting current camp state ("third day on half rations…"). Pure flavor, no mechanical effect — which is exactly why it's safe to let the model improvise freely there.

## 7. Failure, win, and session shape

- **Game over:** camp population reaches 0, or the camp is overrun in a raid.
- **Victory (v1):** repair the Radio Mast to max and make contact with the "last signal" — a scripted endgame convoy event after ~20–30 in-game days.
- **Session shape:** one in-game day ≈ 8–12 real minutes. Auto-save at the start of each day (localStorage-equivalent persistence is handled by the app shell, not the artifact runtime — see doc 03 §2 for the constraint).

## 8. Presentation

- Top-down 2D tile rendering on `<canvas>`; chunky 16px tiles, limited palette, CRT-tinged wasteland aesthetic (full visual spec in doc 03 §9).
- All UI (inventory, build menu, dialogue) as React overlays on top of the canvas.
- Dialogue UI: portrait + name + disposition glyph, streamed/typewritten NPC text, free-text input plus 2–3 suggested quick replies (which double as the scripted fallback when AI is unavailable).

## 9. Scope guardrails for v1

In: one base map, 5 zone biomes, 5 survivor archetypes, ~10 structure types, simple combat, AI dialogue with the intent whitelist, ambient chatter, scripted fallback dialogue, win/lose conditions.

Out (v2+): factions, multi-tile vehicles, weather, hardcore permadeath, NPC-initiated conversations, audio dialogue, save slots/export.
