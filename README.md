# 🌻 Sunpatch Allotment

[![Competition](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![Rank](https://make.fun/badge/best-gardening-game-20261201-2200/diboyy/best-gardening-game-20261201-2200-entry/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![Reward](https://make.fun/badge/best-gardening-game-20261201-2200/diboyy/best-gardening-game-20261201-2200-entry/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

A tiny gardening game for the [Make the best gardening game](https://make.fun/bounty/best-gardening-game-20261201-2200) bounty on make.fun — free entry, $100 prize pool, top 50 paid.

## The game

You inherit a small allotment and one spring: **14 days** to turn seeds into coins.

- **Plant** five original crops on 24 beds — fast Ruby Radishes, steady Butter Lettuce, sweet Sun Carrots, slow Lantern Tomatoes, and the late-season star, the Moon Pumpkin (worth +15 coins from day 12).
- **Water** with the can in hand. Soil moisture carries between days, so watering today grows tomorrow — but the can holds only 6 splashes a day and refills at dawn.
- **Pick** what ripens into your harvest basket, and mind the weeds and aphids that stall growth until you pull them.
- **End each day** to grow the garden, then face the **Harvest Festival on day 14**, when every harvest pays +25%.

## Play

Open `game/index.html` in desktop Chrome (or serve `game/` with any static server). No network, no build step.

- Mouse: click a seed card to pick it, click a bed to plant / water / harvest / weed.
- Keys: `1–5` pick a seed · `W` watering can · `H` harvest · `X` weed puller · `Space` end day · `R` new season.

## Layout

- `main.ts` — hands the game in (copies `game/` + `screenshots/`, writes `dossier.json`)
- `game/index.html` — the page
- `game/src/config.js` — crops, season, layout and palette
- `game/src/random.js` — seeded random numbers
- `game/src/world.js` — garden state and rules (plant, water, harvest, days)
- `game/src/input.js` — mouse and keyboard, hit-tested against the drawn UI
- `game/src/render.js` — all canvas drawing: beds, crops at every stage, calendar, shop, basket
- `game/src/audio.js` — synthesised WebAudio blips
- `game/src/shots.js` — staged screenshot scenes that play the real rules
- `game/src/main.js` — boot and the game loop
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## License

MIT — see [LICENSE](LICENSE).
