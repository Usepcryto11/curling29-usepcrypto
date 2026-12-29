# 🏮 Lentera Sheet — Senja Curling Club

![make.fun bounty](https://make.fun/badge/best-curling-game-20261228-2125.svg)
![rank](https://make.fun/badge/best-curling-game-20261228-2125/Usepcryto11/curling29-usepcrypto/rank.svg)
![reward](https://make.fun/badge/best-curling-game-20261228-2125/Usepcryto11/curling29-usepcrypto/reward.svg)

An original top-down curling game for the [make.fun best curling game bounty](https://make.fun/bounty/best-curling-game-20261228-2125), played under the lanterns of a dusk curling club. You throw **Ruby**; the club skip (AI) throws **Gold**.

## How to play

Open `game/index.html` in a desktop browser — no build step, no network, no assets to load. Everything (ice, stones, sweepers, crowd, sound) is drawn and synthesised in code.

- **Aim** with the mouse. The dotted line shows the stone's predicted path, bending with your curl.
- **Curl** with `A` (bend up-screen) and `D` (bend down-screen). Curl grows as the stone slows, so stones bend late onto the button.
- **Weight**: hold the mouse button or `Space` to charge the weight meter — guard low, draw in the middle, takeout high — then release to throw.
- **Sweep**: hold `Space` or the mouse while your stone slides. The two sweepers' brushes leave a polished trail, the stone runs farther, and its line straightens.
- **Keys**: `R` restart, `M` mute, `H` help, `1`–`4` choose a 2, 4, 6 or 8 end match on the title screen.

## The curling

Real ends, real scoring: eight stones each per end, alternating throws, and only the team with the stone closest to the button scores — one point for every stone inside the house that beats the other team's best. The **hammer** (last stone) is shown on the scoreboard at all times; score and you give it up, blank the end and you keep it. Stones that stop short of the hog line are burned, stones driven through the back line or out the sides are gone, and stone-on-stone hits are elastic — square hits transfer nearly everything for the takeout, glancing hits roll the shooter aside.

The Gold skip reads the house every turn: centre guards to hide a counting stone, freezes against your shot stone, takeouts when you are counting, and careful hammer draws with the last stone — with human-sized error, so ends stay winnable.

## Source layout

- `game/src/sheet-layout.js` — sheet geometry, house, hog line, team colours
- `game/src/ice-rink.js` — pebbled glossy ice, house rings, boards, crowd, stones
- `game/src/stones-physics.js` — friction, curl, collisions, hog-line rule, end scoring
- `game/src/sweeping.js` — brush trail, ice dust, the two sweepers
- `game/src/ai-opponent.js` — the Gold skip's shot choice
- `game/src/scoreboard.js` — end/hammer/score HUD, weight meter, title and result cards
- `game/src/sound.js` — WebAudio granite rumble, clicks, brush swish, crowd cheer
- `game/src/main.js` — match state machine, input, demo states (`?demo=house|sweep|aim|score`)

`main.ts` hands the entry in: it copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library.
