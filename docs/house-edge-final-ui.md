# Final UI pass · playtest handoff

Reid approved the separate **0.4.2 Balanced Preview** and asked to keep its pinned version unchanged: `106bea045f871646c0d4d423cd5fa9c9ab88403e`. The campaign/UI pass should originate from those tested rules on its own branch. It should not replace the user-approved preview or live 0.3.0.

## Main problem

While playing 0.4.0, too many layers demanded attention at once. Fix both the resting HUD and the *new choices between spins*. Do not delete build agency to achieve a cleaner screen. Graphics pilots are not the final campaign UI.

- **Ready / next spin:** focus on the reels, rent progress, resources needed right now, and Spin. Show available Hold on the reels; reserve the gear drawer, full paytable, history, and help for on-demand use.
- **After the reels stop:** show Pay Out plus eligible Nudge, Hold or active interactions when applicable in their current phase. Put costs directly on their controls. Show a pattern preview by the affected tiles. Do not promise a match based on hidden reserve information.
- **After payout:** show a short result, then a single draft choice surface. Keep add, reroll, skip, and the useful reason to choose each visible together. Make the detailed receipt a drill-down, not a compulsory modal.
- **Between shifts:** show one checkpoint decision at a time. Keep rig fitting, draft focus, and route selection distinct and preserve shop, relic and room choices. Provide a short review of commitments before next shift, not several stacked panels.
- **Phone:** preserve one clear primary action and tappable secondary actions without requiring a hover. Context panels cannot cover the reel action or hide the decision that advances the run.

## Acceptance playtest

Start a Classic run on desktop and a physical iPhone. Follow one seed until after the first Collector, using Hold, Nudge, a draft reroll, rig choice, route choice and a shop. At each checkpoint, a new player should know what they can do, what it costs and how to return to the board. Verify all choices still reach their original engine functions and preserve the approved seed outcomes. Check focus return, escape behavior, screen reader labels, rotation, readable controls and whether the user can explain their build after the first shop.
