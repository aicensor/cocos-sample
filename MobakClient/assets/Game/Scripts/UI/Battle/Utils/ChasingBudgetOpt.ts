/**
 * [PERF Pkg-G] Budgeted catch-up for the lockstep ChasingFrame loop.
 *
 * Today `BattleManager.ChasingFrame()` runs at most ONE OnHandlerFrame per
 * render tick (60Hz max). That gives a maximum catch-up rate of 3× the
 * normal 20Hz logic rate — fine for small network hiccups, slow to recover
 * from severe lag, and unable to exploit headroom on fast frames.
 *
 * Trace evidence (Trace-20260517T075724, "Longest 50 main-thread tasks"):
 *   #1  RunTask 2,797 ms / FunctionCall 2,772 ms      ← multi-second freezes
 *   #2  RunTask 2,462 ms / FunctionCall 1,978 ms
 *   …
 * At 4× DevTools throttle. On a real 6-8× slow Android these scale to
 * 5-10 second freezes — gameplay-breaking for a MOBA.
 *
 * Pkg-G changes ChasingFrame's inner shape:
 *
 *   while (isChasingFrameFlag) {
 *     await OnHandlerFrame();
 *     if (performance.now() - start > BUDGET_MS) break;  // yield to renderer
 *     if (++processed >= MAX_FRAMES_PER_TICK) break;     // safety cap
 *   }
 *
 * Properties:
 *   - On healthy frames: catches up multiple logic frames in one render tick
 *     (faster recovery from jitter).
 *   - On heavy frames: bails out the moment the budget would be exceeded,
 *     so the render loop never blocks longer than BUDGET_MS.
 *   - Determinism preserved: same frames processed in the same order, just
 *     spread across more / fewer render ticks. Lockstep is unchanged.
 *
 * Defaults:
 *   ENABLED              = false  (safe rollout — flip for A/B test build)
 *   BUDGET_MS            = 12     (leaves ~4ms for render @ 60Hz target)
 *   MAX_FRAMES_PER_TICK  = 10     (hard ceiling regardless of budget)
 *   LOG_WHEN_BUDGET_HIT  = false  (turn on for tuning)
 *
 * Tuning guide:
 *   - 60Hz target:  BUDGET_MS = 10..12
 *   - 30Hz target:  BUDGET_MS = 22..26
 *   - 120Hz target: BUDGET_MS = 5..6 (rarely worth it on low-end)
 *   - Increase MAX_FRAMES_PER_TICK if you observe slow recovery from
 *     severe lag spikes — but watch task length to make sure budget
 *     still bites first.
 */
export class ChasingBudgetOpt {
  /**
   * MASTER FLAG — set to `false` to bypass Pkg-G entirely.
   *
   * When false:
   *   - shouldUseBudgetedLoop() returns false on every call.
   *   - BattleManager.ChasingFrame() takes its legacy fast path
   *     (exactly 1 OnHandlerFrame per render tick).
   *   - Frame-by-frame behavior is bit-for-bit identical to a build
   *     where Pkg-G was never compiled in.
   *
   * Use this for the legacy A/B baseline on real devices. Production
   * builds should ship with whatever value performs best for the target
   * hardware fleet (probably true).
   */
  // Runtime-mutable (was `readonly`). Flipped by PerfFlagsPanel.
  public static ENABLED: boolean = false;

  /**
   * Time budget (ms) for the catch-up loop per render tick. The loop
   * processes one OnHandlerFrame then yields the moment cumulative time
   * since loop start exceeds this. Only consulted when ENABLED === true.
   */
  public static readonly BUDGET_MS: number = 12;

  /**
   * Hard ceiling on logic frames processed in one render tick, regardless
   * of budget. Defends against pathological cases where OnHandlerFrame is
   * unusually cheap (e.g., NoFrameData returns) — without this we could
   * spin and starve the render thread of CPU even though we're "under
   * budget". 10 frames × 50ms = 500ms of game time per tick of real time
   * is plenty of recovery.
   */
  public static readonly MAX_FRAMES_PER_TICK: number = 10;

  /**
   * When true, log a throttled summary every second of how often the
   * budget was hit and how many frames were processed in the loop. Useful
   * during tuning on a real device. Off by default — pure performance
   * cost when on, even if no budget is ever hit.
   */
  public static readonly LOG_WHEN_BUDGET_HIT: boolean = false;

  // ---------- diagnostic counters (only ticked when LOG_WHEN_BUDGET_HIT) ----------
  private static _ticks = 0;
  private static _framesProcessed = 0;
  private static _budgetHits = 0;
  private static _maxFramesInTick = 0;
  private static _maxElapsedMs = 0;
  private static _lastLogMs = 0;

  /** Fast path — call once at the top of ChasingFrame to decide which branch. */
  public static shouldUseBudgetedLoop(): boolean {
    return ChasingBudgetOpt.ENABLED;
  }

  /** Constants exposed as getters so callers don't import the class twice. */
  public static getBudgetMs(): number {
    return ChasingBudgetOpt.BUDGET_MS;
  }

  public static getMaxFramesPerTick(): number {
    return ChasingBudgetOpt.MAX_FRAMES_PER_TICK;
  }

  /**
   * Called once per render tick after the loop exits, with:
   *   framesProcessed - how many OnHandlerFrames ran this tick
   *   elapsedMs       - wall-clock duration of the loop
   *   budgetHit       - true iff we exited because of BUDGET_MS, not the
   *                     natural "isChasingFrameFlag turned off" exit
   */
  public static onTickEnd(
    framesProcessed: number,
    elapsedMs: number,
    budgetHit: boolean
  ): void {
    if (!ChasingBudgetOpt.LOG_WHEN_BUDGET_HIT) return;
    this._ticks++;
    this._framesProcessed += framesProcessed;
    if (budgetHit) this._budgetHits++;
    if (framesProcessed > this._maxFramesInTick) {
      this._maxFramesInTick = framesProcessed;
    }
    if (elapsedMs > this._maxElapsedMs) this._maxElapsedMs = elapsedMs;

    const now =
      typeof performance !== "undefined" && performance.now
        ? performance.now()
        : Date.now();
    if (now - this._lastLogMs > 1000) {
      const avgFrames =
        this._ticks > 0 ? this._framesProcessed / this._ticks : 0;
      console.log(
        "[ChasingBudget] ticks=" +
          this._ticks +
          " budgetHits=" +
          this._budgetHits +
          " avgFramesPerTick=" +
          avgFrames.toFixed(2) +
          " maxFramesInTick=" +
          this._maxFramesInTick +
          " maxElapsedMs=" +
          this._maxElapsedMs.toFixed(1)
      );
      this._ticks = 0;
      this._framesProcessed = 0;
      this._budgetHits = 0;
      this._maxFramesInTick = 0;
      this._maxElapsedMs = 0;
      this._lastLogMs = now;
    }
  }

  /**
   * Cheap monotonic clock — falls back to Date.now() when performance.now()
   * isn't available (e.g., some embedded WebViews). Kept here so all Pkg-G
   * timing reads from one consistent source.
   */
  public static now(): number {
    return typeof performance !== "undefined" && performance.now
      ? performance.now()
      : Date.now();
  }
}
