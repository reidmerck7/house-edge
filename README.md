# House Edge 0.5.0 · Night Shift

The approved 0.4.2 Balanced Preview with a full graphical overhaul: a new cabinet and reels, a square-by-square scoring count, new strikes, a tiered payout, a reel whir, and a calmer UI. Rules and balance are unchanged from 0.4.2. See the [changelog](CHANGELOG.md).

Edit the files in `src/`, then run `node build.mjs` to rebuild `index.html`. Run `node --test tests/*.test.cjs` to check the rules and the engine lock.

---

# House Edge 0.4.2 · Balanced Preview

A standalone buildcraft prototype based on the iPhone-capable 0.3.0 bomb-patch build. Download **index.html** from this branch and open it in a desktop browser, or serve this directory with `python3 -m http.server 8000`. It is not deployed to the live Pages site. The prototype uses a separate local save for solo runs and unlocks.

### What changed in 0.4.2

- Ordinary Star offers in Classic solo now use Uncommon odds. Focused drafting and each Star's scoring rules are unchanged.
- The scoring engine and board inspector now share pattern geometry.
- The separate 0.4.2 solo save and unlocks leave existing runs intact.
- [The final balance record](docs/final-balance.md) contains paired seeds, the audit, and its limits.

### What changed in 0.4.1

- Wrecking Crew trades Can and one Cherry for Wrench and Gear, so adjacency matters from the opening spin.
- The Classic solo campaign keeps the first four bills and softens bills five through nine. Star still pays for a Cosmic board, but its bonus is capped per scoring trigger in Classic solo.
- The cabinet, sounds, Moon/Sun retriggers, Daily rules, and Versus rules are unchanged. The lab has separate local solo saves and unlocks from the original and the 0.4.0 prototype.
- See [changelog](CHANGELOG.md) and [balance bench](docs/balance-lab.md) for rationale, commands, caveats, and what's next.

### Play the buildcraft loop

1. Start a Classic solo run and choose Orchard Ledger, Eclipse Circuit, or Wrecking Crew. Open Draft keeps the original mixed bag. The optional numeric seed makes experiments repeatable with the same setup, unlock pool, and decisions.
2. After Spin, inspect the board before Pay Out. Brass outlines show matches on the current board; the blue outline calls out a near match. A forecast is not a payout guarantee: eating, blasting, and other scoring effects can change it. After payout, open the receipt from the draft or machine.
3. After the first Collector, fit a rig on one reel and pick a draft focus. Guide can see the incoming Nudge symbol on its reel; Brake uses a Hold to pin one chosen piece; Fuse fires a landed explosive before the normal order once per shift. First drafts have one matching slot, and the Shop has one discounted matching slot.
4. Pick a two-shift route at each casino's first intermission. The route changes tools or rent, forecasts the boss, and still lets you choose a room. Solo Auditor caps one marked reel rather than silently deleting the top scorer. You can route your coin production elsewhere or spend a Nudge to move the cap. At higher Stakes, a House Seal marks a reel and temporarily crowds out one tile.
5. The end-of-run ledger records the seed, final bag/relics, per-shift earnings, and how much of a shift was carried by its biggest spin. Replay Setup fills in the last run's configuration; it does not restore an earlier unlock pool or reproduce different choices.

### Check the rules

- A Jackpot Line is at least five consecutive cells in one row sharing a tag, after scoring effects that can remove tiles. Wild substitutes. It adds multiplier rather than paying a fixed jackpot.
- Debt can be blasted off the current board but the Loan Shark still owns the debt. Temporary blasts and permanent destruction are counted separately. Fireworks counts removals made by scoring effects this spin, including temporary blasts.
- Copycat copies the final scoring ability of the active relic immediately to its right, not its passive or trigger effects.
- Solo quotas are experimental. Existing Daily and Versus do not use the starter, rig, route, or seal changes; shared correctness fixes still apply.

### Verification

```sh
node --test tests/engine.test.cjs
node tests/rig.cjs
node tests/balance.cjs index.html 20
```

The test suite uses the same rules bundled into index.html. The branch is a playable design prototype, not an assertion that every archetype is balanced across all nine shifts. Test physical iPhone layout and full-run balance before merging.
