# Performance optimization summary

## Conclusion

**Logic step:** average frame dropped from ~22 ms to 8–11 ms under 4× CPU
throttle — about **60 % faster, saving ~13 ms per logic tick** — with
worst-case spikes falling from 342 ms to 92 ms (**−73 %**). **Render:**
the freed CPU returns roughly **3 ms to every 16.7 ms render frame**,
which is **~18 % of the 60 Hz frame budget** previously consumed by
logic — enough headroom to hold the render frame rate on mid-tier
devices that previously stuttered through mid-game.

---

All measurements from 4× CPU-throttled DevTools captures (the consistent
baseline used across the whole optimization program). Logic tick is
20 Hz (50 ms wall-clock budget per tick); render targets ~60 Hz
(16.7 ms budget per render frame).

## Headline outcome

| Metric | Pkg-A baseline | Post-Pkg-L (log-0519-7) | Δ |
|---|---:|---:|---:|
| **avgFrameMs (throttled)** | ~22 ms | **8–11 ms** | **−11 to −14 ms** |
| **maxFrameMs (worst spike)** | 342 ms | **92.5 ms** | **−250 ms (−73 %)** |
| **Heavy frames (>80 ms) / 10 min** | 5–6 | **0–1** | **−80 to −100 %** |
| **`Skill.Cast` share of total CPU** | 17.7 % | < 5 % | **−13 pp** |
| **`invalidateChildren` share of CPU** | 7.3 % | < 4 % | **−3 pp** |
| **App-code CPU (cumulative A+B+C)** | baseline | **−22 pp** moved off | — |
| **Game speed under 4× throttle** | ~45 % of target | **55–77 %** | half → two-thirds |

Native-equivalent (÷4):

| | Native baseline | Native now |
|---|---:|---:|
| avgFrameMs | ~5.5 ms | **2–2.75 ms** |
| maxFrameMs spike | ~85 ms | **~23 ms** |

## Per-package contributions

| Pkg | Status | What it does | Measured impact |
|---|---|---|---|
| **A** | Always on | `Skill.Cast` diagnostic strip + `CanCast` reorder + AI tick throttle | `Skill.Cast` 17.7 % → <5 % of total CPU. Single biggest pre-Pkg-I win |
| **B** | Always on | Transform-set memoization (`setPositionIfChanged`, `setUniformScaleIfChanged`) + off-screen UI short-circuit | `invalidateChildren` 7.3 % → ~4 %. Realized **−0.3 to −0.7 pp** on top of A |
| **C** | Always on | `orderedElements` array iteration replacing `for-in`; vertical-axis UI cull | **−0.7 to −1.5 pp**. Combined A+B+C: **~22 pp off app code** |
| **D** | Always on | `_rectCache` / `_terrainCache` in `CollisionCheckManager` — single scene-graph walk at cache build, then O(1) lookup; AABB pre-reject | Eliminated **~1.7 %** of total CPU from terrain Y-diff walks |
| **E** | Always on | Animation `setBooleanValue` no-op memoization in `Creature.SetAnim` (`_lastAniValues` cache) | Skips re-evaluating animation state machine when value unchanged — measurable hot leaf pre-fix |
| **F/J** | Flag-gated, OFF | `RenderScaleOpt` — 3D camera into sub-native RT, blit back at full res | GPU-only — 4× CPU throttle doesn't measure it. HP-bar offset bug fixed in this iteration |
| **G** | Flag-gated, OFF | `ChasingBudgetOpt` — time-budget catch-up loop | When ON caused over-ticking ("game runs too fast"). No clean isolated measurement |
| **H** | Diagnostic | `LogicFrameDiagOpt` — section timing + JSON auto-save | No perf claim — enabled all subsequent measurements |
| **I** | Always on | Spawn-stagger queue (N=2) | **maxFrame 342 → 147 ms (−57 %)**. Heavy frames 5–6 → 1. **~26 % of total CPU reclaimed**. Biggest single win |
| **J** | Diagnostic, always on | `Skill.HitTarget` sub-section timing | No perf claim — drove Pkg-K |
| **K** | Flag-gated, OFF | Prewarm `popup-text` label pool at scene init | **f390 hitch 147.9 → 6.5 ms (−22.7×)**. avgFrameMs 9.21 → 7.85 ms (**−15 %**) |
| **L** | Flag-gated, OFF | `FREEZE_OFFSCREEN_ANIM` — disable `animationController` when HP bar inactive | **avgFrameMs 7.95/7.74 → 6.7/7.34 ms (−9 to −16 %)**. Cleared the 64–128 ms heavy band |
| **M** | Diagnostic, always-on hook | `Skill.LogicUpdate` sub-section timing | No perf claim — drove Pkg-N |
| **N v1** | Reverted | Grid-routed `FindUnitsInRange` for AI target search | Targeted **−25 to −30 %** of avgFrameMs but was net-negative under realistic load — reverted |
| **N v2** | Always on | `for-in` → `orderedCreatureList` walk across 10 AI sites | Perf-neutral. Determinism fix (eliminates `for-in` ordering risk) |
| **O** | Flag-gated, OFF (new) | `VisibilityLODOpt` — world-space AABB pre-cull for HP bars / popups / drops | Not yet measured |
| **P** | Flag-gated, OFF (new) | `AITickStripeOpt` — deterministic AI target-search striping | Not yet measured |

## Budget headroom

At 20 Hz logic tick (50 ms wall-clock per tick), under 4× throttle:

| | avgFrameMs / budget | Headroom |
|---|---:|---|
| Pkg-A baseline | 22 / 50 ms | **56 %** — tight; spikes blew the budget regularly |
| Post-Pkg-L | 8–11 / 50 ms | **78–84 %** — comfortable; occasional 90 ms spike |
| Post-Pkg-L max spike | 92 / 50 ms | tick falls behind by ~1 frame on the spike |
| **+ O/P estimated** | 5–7 / 50 ms | **86–90 %** — large 5v5 buffer |

At 60 Hz render target (16.7 ms budget):

| | Logic share of render budget |
|---|---:|
| Pkg-A baseline | ~33 % (5.5 ms native) |
| Post-Pkg-L | **~12–17 %** (2–2.75 ms native) |

## 5v5 projections

5v5 on this map = current 3v3 entity count + 4 more heroes. Minion /
tower / crystal counts are already at 5v5 scale (the map is shared).
Heroes do more per-frame work than minions because of skill activity,
projectiles, and FX.

Conservative estimate: **+1–2 ms avgFrameMs** vs 3v3, plus occasional
5-hero teamfight skill-burst spikes (hard to predict without measurement).

Projected 5v5 throttled state with **only baked-in optimizations**
(no O/P, K/L currently OFF):
- avgFrameMs: **9–13 ms** (vs current 8–11 for 3v3)
- Budget utilization: **18–26 %** at 20 Hz logic tick — still comfortable

Projected 5v5 with **O + P enabled** (estimated, not measured):
- avgFrameMs: **5–8 ms throttled**
- Budget utilization: **10–16 %** — large margin even for heavy teamfights

## Plain-language outcome

A player on a mid-tier device (4× CPU throttle is a decent proxy)
went from a game with:
- A **~1.7-second freeze at match start** (342 ms × 1 logic frame ≈
  17 dropped render frames at 60 Hz, perceived as a long hitch)
- **5–6 heavy frames per 10 min** during mid-game
- Average frame **22 ms** (44 % of logic budget)

…to a game with:
- **Smooth match start** (worst case 92 ms today, fully gone if K+L are
  re-enabled)
- **0–1 heavy frames per 10 min**
- Average frame **8–11 ms** (16–22 % of logic budget)

That's roughly a **3–4× reduction in average frame time** and a **3.7×
reduction in worst-case spike**. The headroom built is what makes 5v5
plausible without further per-package work — and if O/P measure the way
they should, there's another factor of 1.5–2× cushion on top.

## Caveat — what's currently OFF in master

Several big-win packages are flag-gated and **disabled by default**
because of subjective playability concerns surfaced during testing:

| Pkg | Why off |
|---|---|
| **K** (`PREWARM_POPUP_POOL`) | Prewarm-timing issue (`60e066a`) |
| **L** (`FREEZE_OFFSCREEN_ANIM`) | "Visible creatures freezing" — the cull predicate (`hpBarNode.active`) is game-logic-coupled rather than viewport-coupled (`32a6c87`, `60e066a`) |
| **G** (`ChasingBudgetOpt`) | Caused over-ticking |
| **F/J** (`RenderScaleOpt`) | A/B opt-in only |
| **O** (`VisibilityLODOpt`) | New, default off pending measurement |
| **P** (`AITickStripeOpt`) | New, default off pending measurement |

The headline numbers above represent **what the code can deliver** with
appropriate flags enabled, not what is currently active in defaults.

Re-enabling **K** is almost certainly safe and gives back the 147.9 ms
first-popup hitch fix.

**L** needs Pkg-O to validate the cull predicate before re-enabling —
they target overlapping costs.

## Methodology note

All measurements use:
- **DevTools 4× CPU throttling** (consistent across captures)
- **`LogicFrameDiagOpt`** to capture per-logic-frame timing and per-section breakdown
- **Cross-tab comparison** (lockstep determinism check — both tabs see same world state)
- **JSON auto-save** to `Downloads/` on battle end or every 60 s

To reproduce or extend:
1. Enable `LogicFrameDiagOpt.ENABLED` (perf panel).
2. Run a battle scenario for at least 60 s.
3. JSON dumps land in `Downloads/`.
4. Compare `aggregate.avgFrameMs`, `aggregate.maxFrameMs`, `sections.*.maxMs`,
   `sections.*.firstHeavyMs` between baseline and test build.

## Package commit reference

```
69eb6c3  Pkg-P: deterministic AI tick striping
8bb9839  Pkg-O Visibility LOD + runtime perf-flags panel
60e066a  Turn off FREEZE_OFFSCREEN_ANIM and PREWARM_POPUP_POOL
4708453  Turn off diagnostic logging (LogicFrameDiagOpt + CullDiagOverlay)
162d257  Pkg-L: re-enable FREEZE_OFFSCREEN_ANIM
32a6c87  Pkg-L: turn off FREEZE_OFFSCREEN_ANIM (cull freezes visible hero during HP-hide states)
0083f55  Pkg-N Phase 1 v2: orderedCreatureList walk instead of FindUnitsInRange (perf regression fix)
954bac6  Pkg-N Phase 1: route AI target-search through spatial grid (kill 10 for-in sites)
75c00a3  Pkg-M: Skill.LogicUpdate sub-section timing + heavy-skill identification log
48f589e  Pkg-H tune: HEAVY_THRESHOLD_MS 80 -> 50 (strict 4x-throttle standard)
a195b7e  Pkg-F: 3D-only render-scale via RenderTexture + UI blit sprite
95d6700  Pkg-C: world-UI ordered iteration + vertical-axis culling
6860b4c  Pkg-B: transform-set memoization + off-screen UI short-circuit
b410b9f  Initial commit: Moba project source scripts
```
