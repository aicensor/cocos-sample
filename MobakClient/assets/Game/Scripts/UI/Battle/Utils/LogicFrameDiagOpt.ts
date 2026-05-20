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
   *
   * Runtime-mutable so PerfFlagsPanel can toggle it mid-match. (Was
   * `readonly` for inlining hints; flipping at runtime is more useful
   * than the micro-optimisation here.)
   */
  public static ENABLED: boolean = false;

  /**
   * Frames whose total OnHandlerFrame cost exceeds this threshold (ms)
   * are flagged "heavy" and logged.
   *
   * Tightened to 50 ms for the next throttled run. Rationale:
   *   - 50 ms at 4× throttle ≈ 12.5 ms unthrottled
   *   - That's under the 16.7 ms 60Hz frame budget on a real low-end
   *     device, but it's the level where DevTools' "long task" report
   *     starts flagging frames as jittery
   *   - The previous 7-min run at threshold=80 captured 0 heavies on
   *     both tabs but the histogram showed ~14 frames per tab in the
   *     32-64 ms band; tightening to 50 will surface those as exact
   *     heavyFrames records (with section context) instead of
   *     histogram-bucket estimates
   *
   * Drop back to 20 for native-PC profiling, 80 for relaxed 4×
   * throttled capture, or 50 for strict 4× throttled capture.
   */
  public static readonly HEAVY_THRESHOLD_MS: number = 50;

  /**
   * When true, each heavy frame is logged immediately as a console.warn.
   * OFF for throttled long-capture runs — every console.warn is itself
   * ~0.1-0.5 ms under throttle, so logging hundreds of heavies adds
   * measurable perturbation to the data we're trying to record. Flip
   * back to true for live ad-hoc debugging on native PC.
   */
  public static readonly LOG_EACH_HEAVY: boolean = false;

  /**
   * Interval (ms) between periodic summary logs. 0 disables periodic
   * logging. OFF for throttled capture runs (same reasoning as
   * LOG_EACH_HEAVY — every log perturbs the run); the auto-saved JSON
   * snapshot contains the same data and more.
   */
  public static readonly LOG_PERIODIC_SUMMARY_MS: number = 0;

  /**
   * How many recent heavy frames to keep in the in-memory ring buffer
   * for `dumpRing()`. Sized for the worst-case 10-minute throttled run:
   * ~20000 logic frames at 4× throttle can easily produce ~1000 heavies
   * at HEAVY_THRESHOLD_MS=80 in busy fights. Each entry is ~80 bytes
   * so 1000 entries = ~80 KB — still small.
   */
  public static readonly RING_SIZE: number = 1000;

  /**
   * When true, automatically triggers a browser download of the full
   * diagnostic JSON when the battle scene is torn down (BattleManager.
   * onDestroy). No manual copy/paste needed — the file appears in your
   * browser's Downloads folder named `LogicFrameDiag_<timestamp>.json`.
   *
   * On Android remote-debug the download lands in the device's
   * Downloads folder (find via the phone's file manager).
   */
  public static readonly AUTO_SAVE_ON_BATTLE_END: boolean = true;

  /**
   * Periodic auto-save every N ms (in addition to AUTO_SAVE_ON_BATTLE_END).
   * Set > 0 to protect against match crashes / app kills before the
   * battle-end save runs. 0 disables.
   *
   * ON (60s) for long throttled capture runs — a 10-minute throttled
   * session is enough wall-clock time that a tab crash mid-run is a
   * real concern, and we don't want to lose 9 minutes of data. Each
   * save is a separate timestamped file in Downloads. Flip back to 0
   * for short ad-hoc runs where only the battle-end save matters.
   */
  public static readonly AUTO_SAVE_INTERVAL_MS: number = 60000;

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
  private static _sessionStartMs = 0;
  private static _lastAutoSaveMs = 0;

  // ---------- cumulative event counters (across the whole session) ----------
  private static _cumCasts = 0;
  private static _cumHits = 0;
  private static _cumSpawns = 0;
  private static _cumDeaths = 0;

  // ---------- frame-time histogram (full distribution, cheap to maintain) ----------
  // Bucket upper bounds in ms (inclusive). Index N = "frames with elapsed <= BUCKETS[N]".
  // Last entry catches everything above.
  //
  // Extended past 128 ms to keep the high tail resolvable under 4×
  // throttle, where catastrophic hitches can land in the 200-500 ms
  // range. Buckets are doubling-style so log-scale plots come out tidy.
  private static readonly _BUCKET_UB: ReadonlyArray<number> = [
    1, 2, 4, 8, 16, 32, 64, 128, 256, 512, Infinity,
  ];
  private static readonly _BUCKET_LABELS: ReadonlyArray<string> = [
    "<=1ms",
    "1-2ms",
    "2-4ms",
    "4-8ms",
    "8-16ms",
    "16-32ms",
    "32-64ms",
    "64-128ms",
    "128-256ms",
    "256-512ms",
    ">512ms",
  ];
  private static _histogram: number[] = new Array(11).fill(0);

  // ---------- heavy-frame ring buffer ----------
  private static _ring: Array<HeavyFrameRecord> = [];

  /** Start a logic frame. Call at the very top of OnHandlerFrame. */
  public static frameStart(frameId: number, creatureCount: number): void {
    if (!LogicFrameDiagOpt.ENABLED) return;
    if (this._sessionStartMs === 0) {
      this._sessionStartMs = LogicFrameDiagOpt._now();
      this._lastAutoSaveMs = this._sessionStartMs;
    }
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

    // Histogram update — cheap O(log n) bucket lookup via tiny linear scan.
    for (let i = 0; i < LogicFrameDiagOpt._BUCKET_UB.length; i++) {
      if (elapsed <= LogicFrameDiagOpt._BUCKET_UB[i]) {
        this._histogram[i]++;
        break;
      }
    }

    // Cumulative session totals.
    this._cumCasts += this._skillCasts;
    this._cumHits += this._damageEvents;
    this._cumSpawns += this._spawns;
    this._cumDeaths += this._deaths;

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

    if (LogicFrameDiagOpt.AUTO_SAVE_INTERVAL_MS > 0) {
      const now = LogicFrameDiagOpt._now();
      if (now - this._lastAutoSaveMs > LogicFrameDiagOpt.AUTO_SAVE_INTERVAL_MS) {
        this._lastAutoSaveMs = now;
        LogicFrameDiagOpt.saveJson("LogicFrameDiag_interval");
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

  // ====================================================================
  // [PERF Pkg-J] Section-timing API.
  // --------------------------------------------------------------------
  // Per-frame totals (the original Pkg-H feature) tell us *which* frames
  // are heavy. Section timing tells us *which line inside the hot path*
  // burned the time. Designed for the f390/391 mystery: a one-shot
  // ~145 ms hitch on the first damage event of a match — almost
  // certainly a first-call cascade (VFX warmup, Decimal init, popup
  // pool, shader compile). The data we need is "for each call to
  // HitTarget / DoDamage / PlayEffect etc., how long did it take, and
  // what was the first call that exceeded threshold."
  //
  // Usage pattern at the call site:
  //
  //     const _t = LogicFrameDiagOpt.beginSection();
  //     ...do work...
  //     LogicFrameDiagOpt.endSection('HitTarget.PlayEffect', _t);
  //
  // beginSection() returns the start timestamp (or 0 when disabled, so
  // endSection can early-out cheaply). When disabled, the entire pair
  // costs one boolean check + one immediate return per call.
  //
  // Capture: per name we keep {count, totalMs, maxMs, maxFrameId, plus
  // the FIRST measurement that exceeded SECTION_HEAVY_THRESHOLD_MS}.
  // The "firstHeavy" snapshot is what pinpoints the one-shot warmup
  // case — once the section warms up, subsequent calls are fast, so
  // tracking the first-heavy frame tells us exactly where to focus.
  // ====================================================================

  /** Threshold (ms) above which a single section call is captured into
   *  firstHeavy. 5 ms is small enough to catch sub-frame warmups but
   *  large enough not to flood with noise. Tune for the 4× throttled
   *  run — 5 ms throttled ≈ 1.25 ms unthrottled. */
  public static readonly SECTION_HEAVY_THRESHOLD_MS: number = 5;

  private static _sectionStats: Map<string, SectionStats> = new Map();

  /** Returns a start timestamp; pass back to endSection. */
  public static beginSection(): number {
    if (!LogicFrameDiagOpt.ENABLED) return 0;
    return LogicFrameDiagOpt._now();
  }

  /** Records the elapsed time under `name`. No-op when startMs is 0
   *  (which means beginSection() was called while disabled — endSection
   *  doesn't need to know about that case explicitly). */
  public static endSection(name: string, startMs: number): void {
    if (!LogicFrameDiagOpt.ENABLED) return;
    if (startMs === 0) return;
    const ms = LogicFrameDiagOpt._now() - startMs;
    let stats = this._sectionStats.get(name);
    if (!stats) {
      stats = {
        count: 0,
        totalMs: 0,
        maxMs: 0,
        maxFrameId: -1,
        firstHeavyMs: 0,
        firstHeavyFrameId: -1,
        firstHeavyElapsedMs: 0,
      };
      this._sectionStats.set(name, stats);
    }
    stats.count++;
    stats.totalMs += ms;
    if (ms > stats.maxMs) {
      stats.maxMs = ms;
      stats.maxFrameId = this._frameId;
    }
    if (
      stats.firstHeavyMs === 0 &&
      ms > LogicFrameDiagOpt.SECTION_HEAVY_THRESHOLD_MS
    ) {
      stats.firstHeavyMs = ms;
      stats.firstHeavyFrameId = this._frameId;
      stats.firstHeavyElapsedMs =
        this._sessionStartMs > 0
          ? LogicFrameDiagOpt._now() - this._sessionStartMs
          : 0;
    }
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

  /**
   * Build a complete JSON snapshot of the diagnostic state and trigger
   * a browser download. Call from BattleManager.onDestroy via
   * onBattleEnd() for automatic capture, or invoke directly at any time
   * via the global `saveLogicFrameDiag()` for ad-hoc dumps.
   *
   * Filename: `<prefix>_<ISO-timestamp>.json`. Default prefix is
   * "LogicFrameDiag". Lands in your browser's Downloads folder (or, on
   * remote-debugged Android, the device's Downloads).
   */
  public static saveJson(prefix: string = "LogicFrameDiag"): void {
    if (!LogicFrameDiagOpt.ENABLED) {
      console.log("[LogicFrameDiag] disabled — nothing to save");
      return;
    }
    if (typeof window === "undefined" || !window.document) {
      console.warn("[LogicFrameDiag] no DOM available; saveJson is a no-op");
      return;
    }

    const now = LogicFrameDiagOpt._now();
    const durationMs =
      this._sessionStartMs > 0 ? now - this._sessionStartMs : 0;
    const avgFrameMs =
      this._totalFrames > 0 ? this._sumFrameMs / this._totalFrames : 0;
    const heavyPct =
      this._totalFrames > 0
        ? (this._heavyFrames / this._totalFrames) * 100
        : 0;

    // Histogram as a plain { label: count } object for readable JSON.
    const histogramObj: { [k: string]: number } = {};
    for (let i = 0; i < LogicFrameDiagOpt._BUCKET_LABELS.length; i++) {
      histogramObj[LogicFrameDiagOpt._BUCKET_LABELS[i]] = this._histogram[i];
    }

    // [PERF Pkg-J] Section aggregates. One entry per instrumented section
    // name. firstHeavy* identifies the one-shot-warmup call that's
    // typically responsible for early-match hitches.
    const sectionsObj: { [k: string]: any } = {};
    const sectionEntries: Array<[string, SectionStats]> = [];
    this._sectionStats.forEach((stats, name) => sectionEntries.push([name, stats]));
    // Sort by maxMs desc so the JSON reads "worst first" — easier
    // skim-through when there are many sections.
    sectionEntries.sort((a, b) => b[1].maxMs - a[1].maxMs);
    for (const [name, stats] of sectionEntries) {
      sectionsObj[name] = {
        count: stats.count,
        totalMs: Number(stats.totalMs.toFixed(2)),
        avgMs:
          stats.count > 0
            ? Number((stats.totalMs / stats.count).toFixed(3))
            : 0,
        maxMs: Number(stats.maxMs.toFixed(2)),
        maxFrameId: stats.maxFrameId,
        firstHeavyMs: Number(stats.firstHeavyMs.toFixed(2)),
        firstHeavyFrameId: stats.firstHeavyFrameId,
        firstHeavyElapsedMs: Number(stats.firstHeavyElapsedMs.toFixed(0)),
      };
    }

    const data = {
      meta: {
        savedAtIso: new Date().toISOString(),
        sessionStartMs: this._sessionStartMs,
        sessionDurationMs: durationMs,
        sessionDurationS: Number((durationMs / 1000).toFixed(1)),
        heavyThresholdMs: LogicFrameDiagOpt.HEAVY_THRESHOLD_MS,
        sectionHeavyThresholdMs: LogicFrameDiagOpt.SECTION_HEAVY_THRESHOLD_MS,
        ringSize: LogicFrameDiagOpt.RING_SIZE,
        userAgent:
          typeof navigator !== "undefined" ? navigator.userAgent : "n/a",
      },
      aggregate: {
        totalFrames: this._totalFrames,
        heavyFrames: this._heavyFrames,
        heavyPct: Number(heavyPct.toFixed(2)),
        avgFrameMs: Number(avgFrameMs.toFixed(2)),
        maxFrameMs: Number(this._maxFrameMs.toFixed(2)),
        maxFrameId: this._maxFrameId,
      },
      cumulativeCounters: {
        casts: this._cumCasts,
        hits: this._cumHits,
        spawns: this._cumSpawns,
        deaths: this._cumDeaths,
      },
      histogram: histogramObj,
      heavyFrames: this._ring.slice(),
      sections: sectionsObj,
    };

    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const ts = new Date()
      .toISOString()
      .replace(/[:.]/g, "-")
      .replace("T", "_")
      .slice(0, 19);
    const filename = prefix + "_" + ts + ".json";

    try {
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.style.display = "none";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      console.log(
        "[LogicFrameDiag] saved " +
          filename +
          " — " +
          (json.length / 1024).toFixed(1) +
          " KB, " +
          this._ring.length +
          " heavy frames, " +
          this._totalFrames +
          " total frames"
      );
    } catch (e) {
      console.warn("[LogicFrameDiag] saveJson failed", e);
    } finally {
      // Free the blob URL after a short delay (the browser needs a tick
      // to start the download before we revoke).
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  }

  /**
   * Hook for BattleManager.onDestroy(). Auto-saves the diag JSON if
   * AUTO_SAVE_ON_BATTLE_END is true, then resets all state so the next
   * battle starts with a clean slate.
   */
  public static onBattleEnd(): void {
    if (!LogicFrameDiagOpt.ENABLED) return;
    if (LogicFrameDiagOpt.AUTO_SAVE_ON_BATTLE_END && this._totalFrames > 0) {
      LogicFrameDiagOpt.saveJson("LogicFrameDiag_battleEnd");
    }
    LogicFrameDiagOpt._resetSession();
  }

  // ---------- internals ----------

  private static _resetSession(): void {
    this._inFrame = false;
    this._frameId = -1;
    this._frameStartMs = 0;
    this._creatureCount = 0;
    this._skillCasts = 0;
    this._damageEvents = 0;
    this._spawns = 0;
    this._deaths = 0;
    this._totalFrames = 0;
    this._heavyFrames = 0;
    this._sumFrameMs = 0;
    this._maxFrameMs = 0;
    this._maxFrameId = -1;
    this._lastSummaryMs = 0;
    this._sessionStartMs = 0;
    this._lastAutoSaveMs = 0;
    this._cumCasts = 0;
    this._cumHits = 0;
    this._cumSpawns = 0;
    this._cumDeaths = 0;
    this._histogram = new Array(LogicFrameDiagOpt._BUCKET_UB.length).fill(0);
    this._ring.length = 0;
    // [PERF Pkg-J] Clear section aggregates so a new match starts fresh.
    this._sectionStats.clear();
  }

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

// [PERF Pkg-J] Per-section aggregate. `firstHeavy*` captures the FIRST
// call that exceeded SECTION_HEAVY_THRESHOLD_MS — useful for one-shot
// warmup detection (first VFX spawn, first Decimal init, etc.).
interface SectionStats {
  count: number;
  totalMs: number;
  maxMs: number;
  maxFrameId: number;
  firstHeavyMs: number;       // 0 = never exceeded threshold
  firstHeavyFrameId: number;
  firstHeavyElapsedMs: number; // wall-clock ms since session start
}

// Convenience global hooks for post-match debugging from the console:
//   dumpLogicFrameDiag()        — print heavy-frame ring to console
//   saveLogicFrameDiag()        — download the full JSON snapshot now
if (typeof window !== "undefined") {
  (window as any).dumpLogicFrameDiag = () => LogicFrameDiagOpt.dumpRing();
  (window as any).saveLogicFrameDiag = (prefix?: string) =>
    LogicFrameDiagOpt.saveJson(prefix);
}
