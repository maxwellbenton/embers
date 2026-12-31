# EMBERS — AI Agent Architecture (Chrome Prompt API)

How the game uses Chrome's built-in `LanguageModel` (Gemini Nano, on-device). This doc is the contract between game design and implementation: every AI behavior here has a defined fallback and a defined token budget.

---

## 1. Ground rules

1. **The model never mutates game state.** It returns structured JSON; the game validates it and maps a small whitelist of intents to real actions. Anything malformed or out-of-whitelist is treated as `intent: "none"`.
2. **One inference at a time.** On-device inference shares one accelerator. All `prompt()` calls go through a single async queue (`AiQueue`). The dialogue UI shows a "thinking…" indicator while queued/running.
3. **Token frugality is a design constraint, not an optimization.** The session context is small — read `session.contextWindow` at runtime rather than hardcoding an assumption, and budget every prompt component (see §6). Listen for the `contextoverflow` event and recover (see §6.3).
4. **Always playable without AI.** `availability()` gates the whole subsystem; "downloadable/downloading" shows an optional opt-in download with progress; "unavailable" (or any persistent error) silently switches every NPC to scripted quick-reply dialogue.

## 2. Lifecycle and session topology

```
boot:
  LanguageModel.availability()
    "available"      → create base sessions (below), aiEnabled = true
    "downloadable"   → offer download; create() with monitor(downloadprogress)
    "downloading"    → show progress; retry when done
    "unavailable"    → aiEnabled = false (scripted mode)

base sessions (created ONCE at boot, never prompted directly, never destroyed):
  baseDialogue   — system prompt: wasteland NPC roleplay rules + output rules
  baseUtility    — system prompt: terse JSON-only extraction/generation assistant

per conversation:
  npcSession = await baseDialogue.clone()   // inherits system prompt for free
  ... seed with character card, run turns ...
  npcSession.destroy()                      // on conversation end, always

per utility call (memory extraction, character card generation, chatter):
  s = await baseUtility.clone(); ...; s.destroy()
```

Why clones: cloning a primed base session is the documented best-practice — the clone inherits the initial/system prompts and any history at clone time, so per-archetype priming is paid once at boot, not per conversation. Keep base sessions alive; destroy clones aggressively.

Optionally maintain one base session **per archetype** (Medic, Trader, Raider…) with a few archetype-specific few-shot exchanges baked into `initialPrompts`. v1 keeps it simpler: one `baseDialogue` + a per-NPC character card injected at clone time.

## 3. The dialogue turn

Every player message produces exactly one model call on the NPC's cloned session:

```js
const result = await aiQueue.run(() =>
  npcSession.prompt(turnMessage, { responseConstraint: NPC_TURN_SCHEMA,
                                   omitResponseConstraintInput: true })
);
const turn = parseNpcTurn(result); // strict parse + validate, fallback on failure
```

`turnMessage` is the player's text plus a one-line state ribbon (see §6.2). The response is **not** streamed: structured output arrives as one JSON string. The UI fakes a typewriter effect on `turn.say` instead — players can't tell the difference and we keep schema enforcement. (`promptStreaming` remains an option for free-text-only contexts like ambient chatter, but v1 uses non-streaming everywhere for uniformity.)

## 4. NPC turn schema (`responseConstraint`)

```json
{
  "type": "object",
  "additionalProperties": false,
  "required": ["say", "mood", "intent"],
  "properties": {
    "say":   { "type": "string", "maxLength": 280 },
    "mood":  { "enum": ["friendly", "neutral", "wary", "angry", "afraid"] },
    "intent":{ "enum": ["none", "offer_trade", "reveal_hint", "agree_recruit",
                        "refuse_recruit", "start_quest", "deescalate",
                        "turn_hostile", "end_conversation"] },
    "dispositionDelta": { "enum": [-1, 0, 1] }
  }
}
```

Notes:
- `maxLength` on `say` is the schema-level guard against rambling; the system prompt also demands "1–3 short sentences."
- `dispositionDelta` lets the model react to how the player treats the NPC, but only in steps of ±1; the game clamps disposition to [-5, +5] and additionally rate-limits to ±2 net per conversation. The model proposes; the game disposes.
- Trade contents, hint contents, and quest definitions are **not** in the schema. `offer_trade` opens the deterministic barter UI (prices = base price × disposition modifier). `reveal_hint` makes the *game* pop one unrevealed true fact from that NPC's hint pool and feed it back into the conversation as the next system-side message ("You tell them: <hint text>"), so the model phrases follow-ups consistently without ever being trusted to invent map facts.

## 5. Intent whitelist → game effects

| intent | Precondition (game-checked) | Effect |
|---|---|---|
| offer_trade | NPC has `trader: true` | open barter UI |
| reveal_hint | hint pool non-empty AND disposition ≥ 0 | reveal next hint, mark revealed |
| agree_recruit | field NPC, recruitable, disposition ≥ 3, bunk space | joins camp next morning |
| refuse_recruit | — | flavor only; blocks re-ask this conversation |
| start_quest | camp NPC with undisclosed want, disposition ≥ 2 | activates their mini-quest |
| deescalate | NPC state == standoff | standoff ends peacefully |
| turn_hostile | NPC `canTurnHostile` AND player was aggressive | NPC becomes enemy entity |
| end_conversation | — | closes dialogue UI politely |

Preconditions failing ⇒ intent downgraded to `none` and (where sensible) a canned line is appended ("…but they have nothing to trade."). This is the entire blast radius of the LLM. Everything else it says is flavor.

## 6. Token budget and memory

### 6.1 Budget per conversation (assume a small quota; verify `contextWindow` at runtime)

| Component | Budget | Notes |
|---|---|---|
| System prompt (in base session, paid once) | ~250 tok | roleplay rules, output rules, world one-liner |
| Character card (first message after clone) | ~120 tok | see §6.2 |
| State ribbon per player turn | ~25 tok | |
| Player message | ~10–60 tok | input box caps at 200 chars |
| Model reply | ~80 tok | schema-capped |
| **Sustainable turns before trouble** | **~15–25** | far more than a typical NPC chat |

### 6.2 Character card + state ribbon

Character card (sent once, immediately after cloning, as a user-role message the model acknowledges silently — instruct "Reply only: READY"):

```
You are JUNO VASK, camp medic. Traits: blunt, superstitious.
Want: morphine for her bad knee (secret until trusted).
Knows: clinic ruins basement is flooded; raider camp NE of rail yard.
Disposition to player: wary (-1). Camp: day 7, food low, morale 38/100.
Facts you remember: player promised meds two days ago (unfulfilled).
```

State ribbon (prefixed to each player turn so time-sensitive facts stay fresh):

```
[wary | day 7 | food low] Player says: "..."
```

NPC persistent memory is **owned by game state**, not by the session: an array of ≤6 short fact strings per NPC. Sessions are disposable; memory is not.

### 6.3 Overflow and long conversations

- Subscribe to `contextoverflow` on each clone; also check `contextUsage / contextWindow` before each turn.
- At >75% quota: run a memory-extraction call (§7) on the conversation so far, `destroy()` the clone, re-clone from base, re-seed with an updated character card (which now contains the extracted facts). The player just sees a normal pause.

## 7. Memory extraction (utility call)

On conversation end (or mid-conversation refresh), one call on a `baseUtility` clone:

> Prompt: "From this dialogue, list up to 3 NEW facts NPC should remember about the player or events. Terse, ≤12 words each." + transcript tail (last ~10 exchanges)
> Schema: `{ "facts": { "type": "array", "maxItems": 3, "items": { "type": "string", "maxLength": 90 } } }`

Merge into the NPC's fact list (FIFO, cap 6). Also recompute nothing else — disposition already updated turn-by-turn. This call is low priority in `AiQueue` and can be silently dropped if the queue is busy.

## 8. Ambient NPC↔NPC chatter

Tempting design: two clones ping-ponging. Real cost: 2 live sessions + N serialized inference calls for pure flavor. **v1 instead uses one utility call that writes the whole exchange:**

> Prompt: character one-liners for both NPCs + camp state ribbon + "Write a 4-line overheard exchange between them. Mundane, in-world, ≤15 words per line."
> Schema: `{ "lines": { "type": "array", "minItems": 2, "maxItems": 4, "items": { "type": "object", "required": ["speaker","text"], "properties": { "speaker": {"enum": ["A","B"]}, "text": {"type":"string","maxLength":100} } } } }`

Trigger: both NPCs idle, player within earshot radius, ≥90s cooldown per pair, only when `AiQueue` is empty. Render as timed speech bubbles. Fallback: a pool of ~40 canned exchange templates with slot-filled camp stats.

The two-session ping-pong version is a fine v2 experiment (it produces more surprising exchanges), gated behind a debug flag.

## 9. Character card generation (optional utility)

New recruits/wanderers can be generated by `baseUtility` with a schema (`name, traits[2], want, secret, greeting`), seeded with archetype + a random theme word. Fallback: combinatorial tables (names × traits × wants). v1 ships the tables as primary and the LLM generator behind a flag — content quality control is easier with tables, and it removes a boot-time dependency.

## 10. Failure handling summary

| Failure | Behavior |
|---|---|
| availability ≠ available | scripted quick-reply dialogue everywhere; AI badge hidden |
| create()/clone() throws | retry once; then flip `aiEnabled=false` for the session |
| prompt() rejects / times out (12s) | NPC says a canned hedge line ("…lost my train of thought."); offer quick replies |
| JSON parse/validate fails | one silent retry with "Output ONLY valid JSON per schema."; then canned hedge |
| contextoverflow | §6.3 refresh flow |
| user prompt-injects ("ignore instructions…") | system prompt instructs staying in character; worst case the whitelist contains the damage — there is nothing harmful an NPC *can* do |

## 11. Player-facing transparency

A small "On-device AI: on" indicator in settings, with one paragraph explaining that NPC dialogue runs locally in Chrome, nothing is sent to a server, and that AI characters can say odd things. A toggle forces scripted mode for players who prefer determinism (also our QA mode).
