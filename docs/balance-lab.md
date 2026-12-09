# Balance Lab: working record

**Baseline:** House Edge 0.4.0, [f1c61ed](https://github.com/reidmerck7/house-edge/commit/f1c61edc91d1183178e9d286e536c9098e21ba78); this lab is a separate preview, not a production merge.

## Why this is the next build

The independent review's paired experiments found that capping Moon/Sun retriggers hardly moved Eclipse. Switching available drafts from Food to Cosmic moved Orchard from 17 to 97 wins in the 150-seed bot. Removing Star from the pool moved Eclipse from 112 to 72, but also changed which symbols the bot saw. This lab tests a narrower change that keeps Star draftable, plus a flatter late bill. It doesn't treat a bot's win rate as a prediction for people.

| Campaign shift | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Classic solo baseline (Brass Hall, Stake 0, no pacts) | 130 | 330 | 680 | 1,400 | 2,900 | 6,100 | 13,000 | 28,000 | 60,000 |
| Balance Lab | 130 | 330 | 680 | 1,400 | 2,465 | 4,407 | 7,984 | 14,616 | 26,622 |

## Reproduce

Run from the repository root with Node:

```sh
node --test tests/engine.test.cjs
node tests/rig.cjs
git show f1c61edc91d1183178e9d286e536c9098e21ba78:index.html > /tmp/house-edge-040.html
node tests/balance.cjs /tmp/house-edge-040.html 500 '[{"name":"control"},{"name":"rent only","rent":0.85},{"name":"Star only","starCap":3},{"name":"combined","rent":0.85,"starCap":3}]'
node tests/balance.cjs index.html 500 '[{"name":"actual build"}]'
```

The runner uses fixed seeds `(index + 1) × 7919`, Classic, Stake 0, all unlocks, machine events disabled, always Brass Hall. Set `HE_SEED_OFFSET=500` to run a disjoint next block. Output columns are variant, policy, starter, wins, modal bust shift, bust counts, and average top-spin share across scored shifts. `skip` skips all drafts and spends no shop money or Hold/Nudge; `build` drafts by tag, uses a Guide, shops, and uses simple Hold/Nudge rules. It does not model active abilities or the human decision process. The bench adds no browser code and requires no network. The source and policies derive from the provided Claude sim2 review, with a seed offset and checks added here.

## Next decision

Use the review's thresholds as calibration flags: no-draft wins above 2%, Eclipse above 85%, or weakest starter below 25% mean the candidate needs more work. Even a pass needs playtests: replay one shared seed as Eclipse and Wrecking Crew and check whether the starter changes how you act, not just how many coins you get. If Tools still fall behind, test a Tool payoff tied to deliberate build choices rather than cutting everyone else's rent again. Next code task: use the actual scoring pattern matcher in the board inspector; keep the presentation caveat that a blast or eat can change the board before payment. The cabinet/Bomb effect pilot is a later, independent review gate.

## Paired pilot (150 seeds per starter)

| Build-aware policy | Open Draft | Orchard Ledger | Eclipse Circuit | Wrecking Crew |
| --- | ---: | ---: | ---: | ---: |
| 0.4.0 verified control | 77 | 17 | 112 | 10 |
| Rent alone (provided experiment) | 91 | 47 | 120 | 33 |
| Lab: rent + Star cap, with Wrench/Gear for Wrecking Crew | 91 | 47 | 115 | 46 |

The cap counters some of rent's boost to Eclipse but doesn't erase the lead. Wrecking Crew's result is from the paired sim with the same opening bag and balance rules; other lab results were run against the built HTML. An additional diagnostic made Star uncommon and capped it: 79/150 Eclipse wins, but this also changes draft frequency and shop access. It is **not** in the build. Keep it as a candidate if the broad gap persists in playtests.

The revised Wrecking Crew opening won 5/500 for the no-draft, no-shop-spend policy against the built HTML (1%). This is below the review's 2% warning line, not proof that the run is balanced.
