/**
 * [PERF Pkg-H] Per-logic-frame diagnostics.
 *
 * Pkg-G capped the catch-up *queue* (no more multi-frame-loop hangs).
 * Pkg-H attacks the *intra-frame* problem: a single OnHandlerFrame can
 * still be expensive when many creatures act simultaneously — e.g.
 * teamfight ult-spam, minion spawn waves, multiple AoEs landing in the
 * same frame.
 *
 * Lockstep determinism rules out the obvious fix (you can't split one
 * logic frame's creature loop across multiple render ticks — every
 * client must compute the same state for the same frame). So before
 * optimising, we need to know **which** logic frames are heavy and
 * **what** game-state events are happening when they are.
 *
 * This module:
 *   1. Wraps each OnHandlerFrame in a performance.now() timing pair.
 *   2. Counts per-frame game-state events (skill casts, damage hits,
 *      creature spawns, creature deaths).
 *   3. When a frame's wall-clock cost exceeds HEAVY_THRESHOLD_MS,
 *      prints one log line summarising the frame:
 *
 *        [LogicFrameDiag] HEAVY frame 14237: 28.3ms
 *           casts=4 hits=9 spawns=12 deaths=0 creatures=40
 *
 *   4. Optionally prints a periodic summary every N seconds:
 *
 *        [LogicFrameDiag] summary: 1240 frames, avg 3.2ms,
 *           max 28.3ms, heavy 18 (1.5%)
 *
 *   5. Keeps an in-memory ring buffer of the last RING_SIZE heavy
 *      frames so post-match analysis can dump them all at once via
 *      `LogicFrameDiagOpt.dumpRing()`.
 *
 * All hooks are flag-gated. When ENABLED === false:
 *   - Every public method is a single boolean check + immediate return.
 *   - No counters increment, no Date.now()/performance.now() calls.
 *   - Effectively zero runtime cost.
 *
 * Once we have data on real device about which frames are heavy and
 * what the events look like, we'll know what Pkg-I should target:
 *   - Many casts in same frame  → visual-effect deferral queue
 *   - Many spawns in same frame → stagger minion respawn over N frames
 *   - Many hits in same frame   → batch DoHit + early-out dead targets
 *   - High creatures, few events → per-creature update is the cost
 *     itself, profile inside LogicUpdate for hot leaves
 */
export class LogicFrameDiagOpt {
  /**
   * MASTER FLAG — when false, all methods early-return. Bit-for-bit
   * identical to a build where Pkg-H was never compiled in.
   */
  public static readonly ENABLED: boolean = false;

  /**
   * Frames whose total OnHandlerFrame cost exceeds this threshold (ms)
   * are flagged "heavy" and logged. 20ms is the 60Hz frame budget — a
   * single logic frame eating more than that drops at least one render
   * frame, so it's the right threshold for "visibly bad".
   */
  public static readonly HEAVY_THRESHOLD_MS: number = 20;

  /**
   * When true, each heavy frame is logged immediately as a console.warn.
   * Useful during live testing on device. Turn off for quiet runs that
   * only print periodic summaries.
   */
  public static readonly LOG_EACH_HEAVY: boolean = true;

  /**
   * Interval (ms) between periodic summary logs. 0 disables periodic
   * logging. Useful to spot creeping regressions (slowly rising avg).
   */
  public static readonly LOG_PERIODIC_SUMMARY_MS: number = 5000;

  /**
   * How many recent heavy frames to keep in the in-memory ring buffer
   * for `dumpRing()`. Each entry is ~80 bytes so 100 entries = ~8 KB.
   */
  public static readonly RING_SIZE: number = 100;

  // ---------- per-frame state ----------
  private static _inFrame = false;
  private static _frameId = -1;
  private static _frameStartMs = 0;
  private static _creatureCount = 0;
  private static _skillCasts = 0;
  private static _damageEvents = 0;
  private static _spawns = 0;
  private static _deaths = 0;

  // ---------- aggregate stats ----------
  private static _totalFrames = 0;
  private static _heavyFrames = 0;
  private static _sumFrameMs = 0;
  private static _maxFrameMs = 0;
  private static _maxFrameId = -1;
  private static _lastSummaryMs = 0;

  // ---------- heavy-frame ring buffer ----------
  private static _ring: Array<HeavyFrameRecord> = [];

  /** Start a logic frame. Call at the very top of OnHandlerFrame. */
  public static frameStart(frameId: number, creatureCount: number): void {
    if (!LogicFrameDiagOpt.ENABLED) return;
    this._inFrame = true;
    this._frameId = frameId;
    this._creatureCount = creatureCount;
    this._skillCasts = 0;
    this._damageEvents = 0;
    this._spawns = 0;
    this._deaths = 0;
    this._frameStartMs = LogicFrameDiagOpt._now();
  }

  /** End a logic frame. Call just before OnHandlerFrame returns. */
  public static frameEnd(): void {
    if (!LogicFrameDiagOpt.ENABLED) return;
    if (!this._inFrame) return;
    this._inFrame = false;

    const elapsed = LogicFrameDiagOpt._now() - this._frameStartMs;
    this._totalFrames++;
    this._sumFrameMs += elapsed;
    if (elapsed > this._maxFrameMs) {
      this._maxFrameMs = elapsed;
      this._maxFrameId = this._frameId;
    }

    if (elapsed > LogicFrameDiagOpt.HEAVY_THRESHOLD_MS) {
      this._heavyFrames++;
      const rec: HeavyFrameRecord = {
        frameId: this._frameId,
        ms: elapsed,
        casts: this._skillCasts,
        hits: this._damageEvents,
        spawns: this._spawns,
        deaths: this._deaths,
        creatures: this._creatureCount,
      };
      if (LogicFrameDiagOpt.LOG_EACH_HEAVY) {
        console.warn(
          "[LogicFrameDiag] HEAVY frame " +
            rec.frameId +
            ": " +
            rec.ms.toFixed(1) +
            "ms" +
            "  casts=" +
            rec.casts +
            " hits=" +
            rec.hits +
            " spawns=" +
            rec.spawns +
            " deaths=" +
            rec.deaths +
            " creatures=" +
            rec.creatures
        );
      }
      this._ring.push(rec);
      if (this._ring.length > LogicFrameDiagOpt.RING_SIZE) {
        this._ring.shift();
      }
    }

    if (LogicFrameDiagOpt.LOG_PERIODIC_SUMMARY_MS > 0) {
      const now = LogicFrameDiagOpt._now();
      if (now - this._lastSummaryMs > LogicFrameDiagOpt.LOG_PERIODIC_SUMMARY_MS) {
        this._lastSummaryMs = now;
        this._logPeriodicSummary();
      }
    }
  }

  /** A skill Cast started this frame. */
  public static noteSkillCast(): void {
    if (!LogicFrameDiagOpt.ENABLED) return;
    if (this._inFrame) this._skillCasts++;
  }

  /** A damage / hit landed this frame. */
  public static noteDamageEvent(): void {
    if (!LogicFrameDiagOpt.ENABLED) return;
    if (this._inFrame) this._damageEvents++;
  }

  /** A creature was added this frame. */
  public static noteSpawn(): void {
    if (!LogicFrameDiagOpt.ENABLED) return;
    if (this._inFrame) this._spawns++;
  }

  /** A creature was removed this frame. */
  public static noteDeath(): void {
    if (!LogicFrameDiagOpt.ENABLED) return;
    if (this._inFrame) this._deaths++;
  }

  /** Dump the full heavy-frame ring to the console. */
  public static dumpRing(): void {
    if (!LogicFrameDiagOpt.ENABLED) {
      console.log("[LogicFrameDiag] disabled — nothing to dump");
      return;
    }
    console.log(
      "[LogicFrameDiag] heavy-frame ring (" +
        this._ring.length +
        " entries):"
    );
    for (const e of this._ring) {
      console.log(
        "  f=" +
          e.frameId +
          " " +
          e.ms.toFixed(1) +
          "ms" +
          "  casts=" +
          e.casts +
          " hits=" +
          e.hits +
          " spawns=" +
          e.spawns +
          " deaths=" +
          e.deaths +
          " creatures=" +
          e.creatures
      );
    }
    this._logPeriodicSummary();
  }

  /**
   * Quick check used by hot-path call sites to skip extra allocation
   * when diagnostics are disabled. Most internals already early-return
   * on !ENABLED, but exposing this lets callers also bypass cheap
   * computations they only need when diagnostics are on.
   */
  public static isEnabled(): boolean {
    return LogicFrameDiagOpt.ENABLED;
  }

  // ---------- internals ----------

  private static _logPeriodicSummary(): void {
    if (this._totalFrames === 0) return;
    const avg = this._sumFrameMs / this._totalFrames;
    const pctHeavy = (this._heavyFrames / this._totalFrames) * 100;
    console.log(
      "[LogicFrameDiag] summary: " +
        this._totalFrames +
        " frames, avg " +
        avg.toFixed(1) +
        "ms, max " +
        this._maxFrameMs.toFixed(1) +
        "ms (frame " +
        this._maxFrameId +
        "), heavy " +
        this._heavyFrames +
        " (" +
        pctHeavy.toFixed(1) +
        "%)"
    );
  }

  private static _now(): number {
    return typeof performance !== "undefined" && performance.now
      ? performance.now()
      : Date.now();
  }
}

interface HeavyFrameRecord {
  frameId: number;
  ms: number;
  casts: number;
  hits: number;
  spawns: number;
  deaths: number;
  creatures: number;
}

// Convenience global hook for post-match debugging from the console:
//   window.dumpLogicFrameDiag()
if (typeof window !== "undefined") {
  (window as any).dumpLogicFrameDiag = () => LogicFrameDiagOpt.dumpRing();
}
