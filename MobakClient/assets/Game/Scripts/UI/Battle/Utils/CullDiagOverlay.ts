/**
 * [PERF Pkg-L diag] Real-time on-screen overlay showing how many
 * creatures are currently rendered vs animation-frozen by Pkg-L's
 * off-screen cull.
 *
 * Why we need this:
 *   - To verify the cull is firing when the camera is panned (counts
 *     should climb on the culled side as creatures go off-screen).
 *   - To diagnose the "visible creatures freezing" bug — if the overlay
 *     says "culled = 12" but you can clearly see 12 creatures on
 *     screen, the cull predicate is wrong (e.g. HP bar hidden by game
 *     logic, not by viewport).
 *   - To watch how cull coverage tracks player camera behaviour over a
 *     real session.
 *
 * Implementation matches DesyncDetector — a fixed-position DOM banner
 * outside the Cocos canvas, so no UI prefab / Cocos node creation
 * needed. Updates throttled to 10 Hz so the cost is negligible even
 * with 100+ creatures.
 *
 * Flag-gated. When ENABLED = false, the static methods are a single
 * boolean check + immediate return.
 */
export class CullDiagOverlay {
    /**
     * Master flag. Flip to false to remove the overlay entirely
     * (zero runtime cost — every public method early-returns on this
     * check).
     */
    // Runtime-mutable (was `readonly`). Flipped by PerfFlagsPanel.
    public static ENABLED: boolean = false;

    /** How often the on-screen text is refreshed (ms). 10 Hz is more
     *  than enough for human perception. */
    public static readonly UPDATE_INTERVAL_MS: number = 100;

    private static _el: HTMLElement | null = null;
    private static _lastUpdateMs: number = 0;

    /** Rolling peaks across the session — useful for "what's the most
     *  aggressive cull we hit this match" diagnostic. */
    private static _peakCulled: number = 0;
    private static _peakTotal: number = 0;

    /**
     * Called once per render frame from BattleManager.lateUpdate (after
     * UIWorldElementManager.updateRendering, so the visibility flags
     * are fresh). The caller passes the three counts. We rate-limit
     * the DOM write to UPDATE_INTERVAL_MS so the overlay doesn't itself
     * become a frame cost.
     */
    public static report(rendered: number, culled: number, total: number): void {
        if (!CullDiagOverlay.ENABLED) return;
        if (typeof document === "undefined" || !document.body) return;

        if (culled > this._peakCulled) this._peakCulled = culled;
        if (total > this._peakTotal) this._peakTotal = total;

        const nowMs = Date.now();
        if (nowMs - this._lastUpdateMs < CullDiagOverlay.UPDATE_INTERVAL_MS) return;
        this._lastUpdateMs = nowMs;

        if (!this._el) {
            this._el = document.createElement("div");
            this._el.id = "moba-cull-overlay";
            // Positioned top-right so it doesn't conflict with the
            // DesyncDetector banner (top-left full-width when active).
            this._el.style.cssText = [
                "position:fixed",
                "top:0",
                "right:0",
                "z-index:2147483646",
                "background:rgba(0,0,0,0.72)",
                "color:#7fff7f",
                "font:bold 12px/1.4 ui-monospace,Menlo,Consolas,monospace",
                "padding:6px 10px",
                "pointer-events:none",
                "min-width:170px",
                "text-align:left",
                "white-space:pre",
                "border-bottom-left-radius:6px",
            ].join(";");
            document.body.appendChild(this._el);
        }

        const cullPct = total > 0 ? (culled / total) * 100 : 0;
        // Color shift: green when most creatures animate; yellow-orange
        // when half culled; reddish when heavily culled (useful at a
        // glance — high cull % is the perf-win sweet spot but also
        // the regime where the bug we're debugging shows up).
        let color = "#7fff7f";
        if (cullPct > 70) color = "#ff8888";
        else if (cullPct > 40) color = "#ffcc66";
        this._el.style.color = color;

        this._el.textContent =
            `Creatures total : ${total}\n` +
            `  rendered     : ${rendered}\n` +
            `  culled       : ${culled}  (${cullPct.toFixed(0)}%)\n` +
            `peak culled    : ${this._peakCulled}\n` +
            `peak total     : ${this._peakTotal}`;
    }

    /** Manual reset between matches (clears the peak watermarks). */
    public static clear(): void {
        this._peakCulled = 0;
        this._peakTotal = 0;
        this._lastUpdateMs = 0;
        if (this._el && this._el.parentNode) {
            this._el.parentNode.removeChild(this._el);
        }
        this._el = null;
    }
}

// Expose globally so it's reachable from DevTools (CullDiagOverlay.clear() etc.)
if (typeof (globalThis as any) !== "undefined") {
    (globalThis as any).CullDiagOverlay = CullDiagOverlay;
}
