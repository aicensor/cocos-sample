/**
 * [PERF Pkg-P] Deterministic AI tick striping.
 *
 * The expensive part of an AI tick is the per-creature "look around the
 * world" pass — SearchTarget() and equivalent range-check loops. These
 * walk orderedCreatureList every logic frame (20 Hz), doing O(N)
 * distance + range work per creature. With ~80 minions / towers /
 * crystals all running this each tick, that's the dominant CPU cost
 * of the lockstep simulation.
 *
 * Striping spreads the heavy work across N consecutive frames. On any
 * given frame, only entities whose stripe slot matches the current frame
 * actually run their heavy search; the rest reuse their cached target /
 * aiState. The action loop (movement, attack execution, animation,
 * state-machine transitions) keeps running every frame using the cached
 * decision, so movement and attack speeds are unchanged.
 *
 * Behavioural cost: target re-acquisition latency goes from 0 (immediate
 * next tick) to up to (STRIPE_COUNT - 1) ticks. At 20 Hz that's:
 *   N=1  → 0 ms penalty (gate is a no-op; default).
 *   N=2  → up to 50 ms — imperceptible.
 *   N=3  → up to 100 ms — still fine.
 *   N=4  → up to 150 ms — pushing it; tower / crystal immunity may
 *           visibly flicker.
 *
 * Determinism property: the stripe slot is computed from `entityId`
 * (stable across all clients in a lockstep match) and `frameId` (the
 * logic frame, also identical across clients). Every client picks the
 * exact same entity to run on the exact same frame, so the cached
 * targets evolve identically. Lockstep is preserved.
 *
 * Defaults: ENABLED=false, STRIPE_COUNT=1. Committing this package as-is
 * is a bit-for-bit no-op — the gate function returns true on every call
 * until you flip both flags from the perf panel.
 */
export class AITickStripeOpt {
  /**
   * Master flag. When false, shouldRunHeavy() always returns true and
   * the per-AI gate is a single boolean check. Zero behaviour change.
   */
  public static ENABLED: boolean = false;

  /**
   * Stripe count. 1 = no striping (gate always runs). 2 = half rate.
   * 3 = third rate. 4 = quarter rate. Set via the panel dropdown.
   *
   * Runtime-mutable: changing this mid-match is safe — entities will
   * just start using the new schedule from the next tick onward. Their
   * cached targets carry over.
   */
  public static STRIPE_COUNT: number = 1;

  /**
   * Predicate: should this entity run its heavy search this tick?
   *
   * Returns true when:
   *   - the package is disabled, OR
   *   - the stripe count is 1 (degenerate — every frame is a stripe), OR
   *   - this entity's slot matches the current frame.
   *
   * `entityId + frameId` are both non-negative deterministic integers,
   * so the modulo is well-defined and identical on every client.
   *
   * Cost when off: one boolean read + early return. When on: 1 modulo,
   * 1 compare. Way cheaper than the SearchTarget body it gates.
   */
  public static shouldRunHeavy(entityId: number, frameId: number): boolean {
    if (!AITickStripeOpt.ENABLED) return true;
    const n = AITickStripeOpt.STRIPE_COUNT;
    if (n <= 1) return true;
    // (entityId + frameId) % n === 0 distributes entities evenly across
    // the stripe slots — entities with adjacent ids end up on adjacent
    // frames, so no single frame ever gets the bulk of the work.
    return ((entityId + frameId) % n) === 0;
  }
}

// Expose globally so DevTools can flip / inspect:
//   AITickStripeOpt.ENABLED = true
//   AITickStripeOpt.STRIPE_COUNT = 2
if (typeof (globalThis as any) !== "undefined") {
  (globalThis as any).AITickStripeOpt = AITickStripeOpt;
}
