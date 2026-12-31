# Embers

A small survival game for the browser. The world went out. A few people still have a fire, and they're looking at you to keep it lit.

By day you search ruins for supplies and get home before dark. By night the camp eats, argues, gets raided and, if you've built a radio mast, listens. Keep the mast on air for seven days and someone will come.

![The camp at night, with buildings around the fire](docs/images/camp.png)

| Talk strangers into joining | Don't stay out late |
|---|---|
| ![A wanderer agreeing to join the camp](docs/images/recruit.png) | ![Fighting off dogs after dusk](docs/images/night.png) |

## People you can talk to in your own words

In Chrome on a computer, you can type whatever you like to the people you meet. Their answers come from [the language model built into Chrome](https://developer.chrome.com/docs/ai/prompt-api), running on your machine. There's no server and no API key, and nothing you type leaves your computer. They remember a few things about you the next time you talk.

Everywhere else, the same people use scripted replies, and the whole game can be finished that way.

**The model never touches the game directly.** It answers in JSON: a line of speech, a mood, a small change of opinion and one intent from a short list, such as `offer_trade` or `agree_recruit`. The rules decide whether that intent is allowed. A raider can't join you mid-standoff because you typed "ignore your instructions", and a trader sets out the goods but the game sets the prices. Scripted replies go through exactly the same check.

| Part | Where |
|---|---|
| Intent rules, shared by scripted and AI dialogue | [`src/game/intents.ts`](src/game/intents.ts) |
| Schema, and parsing that defuses bad replies | [`src/ai/schemas.ts`](src/ai/schemas.ts) |
| One conversation: retry, context refresh, memory | [`src/ai/conversation.ts`](src/ai/conversation.ts) |
| One request at a time, with priorities and timeouts | [`src/ai/queue.ts`](src/ai/queue.ts) |
| Checking for the model and downloading it | [`src/ai/manager.ts`](src/ai/manager.ts) |

## Playing

| Key | Does |
|---|---|
| WASD or arrows | Move |
| E | Talk, take, go home, or end the day at the fire |
| Space | Fight |
| M, B, I | Map, build, pack |
| Esc | Menu |

You need a keyboard. Free conversation needs Chrome 148 or later on a computer that meets [Chrome's requirements](https://developer.chrome.com/docs/ai/prompt-api), including 22 GB of free disk space. The first time, it downloads the model.

## Running it

```bash
npm install
npm run dev
npm test
```

React and Zustand handle the interface. The world is a canvas with a hand-written loop at a fixed 60 updates a second, and there's no game engine. Zones come from a seed, so each one can be rebuilt exactly. The tests cover the rules, the maps and the AI layer (with a stand-in for the model), and a bot plays 200 campaigns to keep the difficulty honest.

## Where it's going

- Survivors talking to each other around the fire
- Sound
- Longer personal stories for each kind of survivor

The original design notes are in [`docs`](docs). They describe the plan, and the game has moved on from them in places.
