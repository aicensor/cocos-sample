/**
 * [DIAG] Runtime perf-flags panel.
 *
 * In-game DOM overlay that exposes every performance / diagnostic flag
 * we've accumulated (Pkg-G through Pkg-N + the diag overlays) as a row
 * of checkboxes (and a dropdown, for numeric params like RENDER_SCALE).
 * Lets us flip features on/off mid-match without an editor rebuild —
 * invaluable when bisecting which package is causing a subjective
 * playability regression.
 *
 * Why DOM, not Cocos UI:
 *   - Existing diag tools (CullDiagOverlay, DesyncDetector) are already
 *     DOM banners outside the Cocos canvas. Same pattern: no prefab,
 *     no scene wiring, reachable from any module.
 *   - Survives scene transitions / battle restarts (the element lives
 *     on document.body, not in the Cocos tree).
 *   - Visible regardless of the camera / render-target state, which
 *     matters when we're debugging rendering bugs.
 *
 * State persistence:
 *   - On open, each spec's *current value* is read and reflected in
 *     the matching control.
 *   - On toggle/select, the underlying flag is mutated AND the new
 *     value is written to localStorage under PERF_FLAGS_KEY.
 *   - On battle start, applyPersistedFlags() reads localStorage and
 *     restores the user's last-session preferences before the panel UI
 *     is ever shown. Lets you keep "FREEZE_OFFSCREEN_ANIM = on" across
 *     reloads without re-toggling.
 *
 * Keyboard:
 *   - Backtick (`) toggles panel visibility.
 *
 * Spec kinds:
 *   - 'bool'   → renders as a checkbox. set() takes boolean.
 *   - 'number' → renders as a <select> with explicit `options`. set()
 *                takes number. Used for RENDER_SCALE today; trivially
 *                reusable for future numeric params.
 *
 * Cost when collapsed: a single fixed-position div with a button.
 * Zero per-frame work — the panel only reacts to user input.
 */

import { Creature } from "../Enities/Creature";
import { UIWorldElementManager } from "../UIWorldElementManager";
import { BattleGlobal } from "./BattleGlobal";
import { ChasingBudgetOpt } from "./ChasingBudgetOpt";
import { CullDiagOverlay } from "./CullDiagOverlay";
import { DesyncDetector } from "./DesyncDetector";
import { LogicFrameDiagOpt } from "./LogicFrameDiagOpt";
import { RenderScaleOpt } from "./RenderScaleOpt";
import { VisibilityLODOpt } from "./VisibilityLODOpt";
import { AITickStripeOpt } from "./AITickStripeOpt";
// Imported only for the runtime camera reference used by RenderScale's
// reapply path. This creates a module cycle (BattleManager → this file
// → BattleManager), which is fine: the BattleManager identifier is only
// read inside a deferred callback (the user clicking a control), by
// which time both modules are fully loaded.
import { BattleManager } from "../Managers/BattleManager";

/**
 * Common metadata for any spec — bool or number.
 */
interface BaseSpec {
    /** localStorage key — must be stable across versions. */
    key: string;
    /** Human-readable label shown on the row. */
    label: string;
    /** One-line tooltip explaining the spec. */
    hint: string;
}

interface BoolSpec extends BaseSpec {
    kind: "bool";
    get: () => boolean;
    set: (v: boolean) => void;
}

interface NumSpec extends BaseSpec {
    kind: "number";
    /**
     * Discrete options shown in the <select>. Keeping it discrete
     * (rather than free-form input) prevents typos / out-of-range
     * nonsense values without needing input validation logic.
     */
    options: number[];
    get: () => number;
    set: (v: number) => void;
}

type Spec = BoolSpec | NumSpec;

export class PerfFlagsPanel {
    private static readonly PERF_FLAGS_KEY = "moba.perfFlags.v1";
    private static readonly PANEL_ID = "moba-perf-flags-panel";

    private static _panelEl: HTMLElement | null = null;
    private static _bodyEl: HTMLElement | null = null;
    private static _bootstrapped: boolean = false;
    private static _keyBound: boolean = false;

    /**
     * Helper: re-apply RenderScale using the live battle camera, but
     * only when a BattleManager / camera reference is actually available.
     * Called whenever the ENABLED or RENDER_SCALE row changes. Safe to
     * call when nothing is set up — RenderScaleOpt.reset() is a no-op
     * before first apply, and apply() with a null camera just warns.
     */
    private static reapplyRenderScale(): void {
        const cam =
            BattleManager.Instance && BattleManager.Instance.cameraComponent;
        RenderScaleOpt.reapply(cam || null);
    }

    /**
     * Spec registry. Order here is the order of rows in the panel.
     * Grouped roughly by "what it does":
     *   - Diagnostics  (logging / overlays)
     *   - Perf toggles (gameplay-affecting optimisations)
     */
    private static readonly SPECS: Spec[] = [
        // ---- diagnostics ----
        {
            kind: "bool",
            key: "LogicFrameDiagOpt.ENABLED",
            label: "Frame timing log",
            hint: "Pkg-H section-timing instrumentation + JSON auto-save. Heavy when on.",
            get: () => LogicFrameDiagOpt.ENABLED,
            set: (v) => { LogicFrameDiagOpt.ENABLED = v; },
        },
        {
            kind: "bool",
            key: "CullDiagOverlay.ENABLED",
            label: "Cull overlay (top-right)",
            hint: "Top-right banner showing rendered / culled creature counts.",
            get: () => CullDiagOverlay.ENABLED,
            set: (v) => {
                CullDiagOverlay.ENABLED = v;
                // Tear down the banner immediately when turning off so
                // we don't leave a stale element on the page.
                if (!v) CullDiagOverlay.clear();
            },
        },
        {
            kind: "bool",
            key: "DesyncDetector.enabled",
            label: "Desync detector",
            hint: "Cross-tab BroadcastChannel desync probe + rngTrace capture. Hot-path heavy.",
            get: () => DesyncDetector.enabled,
            set: (v) => { DesyncDetector.setEnabled(v); },
        },
        // ---- perf toggles ----
        {
            kind: "bool",
            key: "ChasingBudgetOpt.ENABLED",
            label: "Catch-up budget (Pkg-G)",
            hint: "Time-budget catch-up loop. When on, game can over-tick beyond 30Hz target.",
            get: () => ChasingBudgetOpt.ENABLED,
            set: (v) => { ChasingBudgetOpt.ENABLED = v; },
        },
        {
            kind: "bool",
            key: "RenderScaleOpt.ENABLED",
            label: "Render scale (Pkg-J)",
            hint: "Sub-native render-target scaling for GPU savings. Mid-match toggle calls reapply() so it takes effect immediately.",
            get: () => RenderScaleOpt.ENABLED,
            set: (v) => {
                RenderScaleOpt.ENABLED = v;
                // Live re-apply: reset() then apply() with the current
                // battle camera. Without this, toggling ENABLED at
                // runtime does nothing because apply() is gated by the
                // _applied flag and was either never called or already
                // ran during BattleManager.start().
                PerfFlagsPanel.reapplyRenderScale();
            },
        },
        {
            kind: "number",
            key: "RenderScaleOpt.RENDER_SCALE",
            label: "Render scale factor",
            hint: "Multiplier applied to the 3D camera's RenderTexture. 1.0 = native, 0.7 = 49% of pixels, etc. Only matters when 'Render scale' is on.",
            // Discrete steps cover the doc-recommended ladder
            // (1.0 down to 0.25 emergency). Easy to extend.
            options: [1.0, 0.95, 0.9, 0.85, 0.8, 0.75, 0.7, 0.6, 0.5, 0.4, 0.3, 0.25],
            get: () => RenderScaleOpt.RENDER_SCALE,
            set: (v) => {
                RenderScaleOpt.RENDER_SCALE = v;
                // Re-apply only if the master switch is on; otherwise
                // we'd be tearing down something that isn't applied,
                // and apply() would early-return on ENABLED anyway.
                if (RenderScaleOpt.ENABLED) {
                    PerfFlagsPanel.reapplyRenderScale();
                }
            },
        },
        {
            kind: "bool",
            key: "Creature.FREEZE_OFFSCREEN_ANIM",
            label: "Freeze off-screen anim (Pkg-L)",
            hint: "Disable AnimationController on creatures whose HP bar is hidden.",
            get: () => Creature.FREEZE_OFFSCREEN_ANIM,
            set: (v) => {
                Creature.FREEZE_OFFSCREEN_ANIM = v;
                // When turning OFF mid-match, un-freeze every creature
                // the cull had paused. Otherwise the per-frame freeze
                // block in Creature.update() never runs again to flip
                // them back on, leaving frozen-looking creatures on
                // screen even though the flag is off.
                if (!v) Creature.UnfreezeAll();
            },
        },
        {
            kind: "bool",
            key: "UIWorldElementManager.PREWARM_POPUP_POOL",
            label: "Prewarm popup pool (Pkg-K)",
            hint: "Prewarm damage-popup label pool at battle start. Toggle applies next battle.",
            get: () => UIWorldElementManager.PREWARM_POPUP_POOL,
            set: (v) => { UIWorldElementManager.PREWARM_POPUP_POOL = v; },
        },
        {
            kind: "bool",
            key: "VisibilityLODOpt.ENABLED",
            label: "Visibility LOD (Pkg-O)",
            hint: "Skip convertToUINode for HP bars / damage popups / drops whose owner is off-camera. Pure render-side, no lockstep impact.",
            get: () => VisibilityLODOpt.ENABLED,
            set: (v) => { VisibilityLODOpt.ENABLED = v; },
        },
        {
            kind: "bool",
            key: "AITickStripeOpt.ENABLED",
            label: "AI tick striping (Pkg-P)",
            hint: "Stripe heavy AI target-search across multiple ticks (minions / towers / crystals). Lockstep-safe — stripe slot is derived from entityId + frameId. Adjust the stripe count below.",
            get: () => AITickStripeOpt.ENABLED,
            set: (v) => { AITickStripeOpt.ENABLED = v; },
        },
        {
            kind: "number",
            key: "AITickStripeOpt.STRIPE_COUNT",
            label: "AI stripe count",
            hint: "How many ticks to spread target search across. 1 = run every tick (no effect). 2 = half rate (50 ms latency at 20 Hz). 3 = third rate. Only consulted when AI tick striping is on.",
            options: [1, 2, 3, 4],
            get: () => AITickStripeOpt.STRIPE_COUNT,
            set: (v) => { AITickStripeOpt.STRIPE_COUNT = Math.max(1, Math.round(v)); },
        },
        {
            // [PERF DIAG] Single-client perf-bisection flag. When ticked,
            // minions skip their own collision pass AND are skipped by
            // other creatures' collision loops. Big CPU saving (large N)
            // at the cost of simulation determinism — DESYNCS multiplayer.
            //
            // Polarity is INVERTED relative to the underlying field so
            // the "experimental / dangerous" state is `true` and the
            // safe default is `false`. This way the "All OFF" button
            // resets everything (including this) back to the bit-for-bit
            // baseline build. Underlying field:
            //   colliderIsOnForMinions = true  → row checkbox unticked
            //   colliderIsOnForMinions = false → row checkbox TICKED
            kind: "bool",
            key: "DisableMinionCollision",
            label: "Disable minion collision (DESYNC)",
            hint: "Tick to skip collision for minions (perf test). DESYNCS multiplayer — single-client diagnostic only. Minions will pile through each other and through heroes/towers.",
            get: () => !BattleGlobal.colliderIsOnForMinions,
            set: (v) => { BattleGlobal.colliderIsOnForMinions = !v; },
        },
    ];

    /**
     * Idempotent. Call once at battle start (BattleManager.onLoad).
     * First call reads localStorage, applies persisted values to every
     * registered spec, builds the DOM panel, and binds the toggle hotkey.
     * Subsequent calls are no-ops.
     */
    public static ensureCreated(): void {
        if (PerfFlagsPanel._bootstrapped) return;
        if (typeof document === "undefined" || !document.body) {
            // Not in a browser-ish environment (native build?). Skip.
            return;
        }
        PerfFlagsPanel._bootstrapped = true;

        PerfFlagsPanel.applyPersistedFlags();
        PerfFlagsPanel.buildPanel();
        PerfFlagsPanel.bindHotkey();
    }

    /**
     * Reads localStorage and writes any saved values into the live
     * fields. Safe to call before the panel UI exists — used to restore
     * preferences across page reloads.
     *
     * Type-checks each saved value against the spec's kind before
     * applying, so a stored boolean for what is now a number spec (or
     * vice-versa, after a schema bump) is ignored rather than crashing.
     *
     * Failures (no storage, JSON parse error, etc.) are swallowed —
     * persistence is best-effort, never a correctness requirement.
     */
    private static applyPersistedFlags(): void {
        let raw: string | null = null;
        try {
            raw = window.localStorage.getItem(PerfFlagsPanel.PERF_FLAGS_KEY);
        } catch (_) { /* storage unavailable */ }
        if (!raw) return;
        let saved: { [k: string]: boolean | number } = {};
        try {
            saved = JSON.parse(raw);
        } catch (_) { return; }
        for (const spec of PerfFlagsPanel.SPECS) {
            const v = saved[spec.key];
            if (v === undefined) continue;
            try {
                if (spec.kind === "bool" && typeof v === "boolean") {
                    spec.set(v);
                } else if (spec.kind === "number" && typeof v === "number") {
                    spec.set(v);
                }
                // mismatched type → silently skip
            } catch (_) {
                /* keep going — one bad spec shouldn't break others */
            }
        }
    }

    /** Serialize current values for every spec into localStorage. */
    private static persistFlags(): void {
        const out: { [k: string]: boolean | number } = {};
        for (const spec of PerfFlagsPanel.SPECS) {
            try { out[spec.key] = spec.get(); }
            catch (_) { /* ignore */ }
        }
        try {
            window.localStorage.setItem(
                PerfFlagsPanel.PERF_FLAGS_KEY,
                JSON.stringify(out),
            );
        } catch (_) { /* ignore */ }
    }

    /** Build the panel DOM and append it to body. */
    private static buildPanel(): void {
        // Wrapper — fixed bottom-right so we don't fight CullDiagOverlay
        // (top-right) or the DesyncDetector banner (top-full-width).
        const panel = document.createElement("div");
        panel.id = PerfFlagsPanel.PANEL_ID;
        panel.style.cssText = [
            "position:fixed",
            "right:8px",
            "bottom:8px",
            "z-index:2147483647",
            "background:rgba(0,0,0,0.82)",
            "color:#e8e8e8",
            "font:12px/1.4 ui-monospace,Menlo,Consolas,monospace",
            "padding:0",
            "border-radius:6px",
            "min-width:240px",
            "max-width:340px",
            "box-shadow:0 4px 14px rgba(0,0,0,0.5)",
            "user-select:none",
        ].join(";");

        // Header bar — click toggles body. Always visible so the panel
        // stays discoverable even when collapsed.
        const header = document.createElement("div");
        header.textContent = "▾ Perf Flags";
        header.style.cssText = [
            "padding:6px 10px",
            "font-weight:bold",
            "cursor:pointer",
            "background:rgba(80,160,255,0.18)",
            "border-top-left-radius:6px",
            "border-top-right-radius:6px",
        ].join(";");

        const body = document.createElement("div");
        body.style.cssText = "padding:6px 10px 8px;";

        // Tip line at the top of the body — explains the hotkey.
        const tip = document.createElement("div");
        tip.textContent = "Hotkey: ` to toggle panel";
        tip.style.cssText = "color:#888;font-size:11px;margin-bottom:6px;";
        body.appendChild(tip);

        // One row per spec — type-dispatched on kind.
        for (const spec of PerfFlagsPanel.SPECS) {
            if (spec.kind === "bool") {
                body.appendChild(PerfFlagsPanel.makeBoolRow(spec));
            } else {
                body.appendChild(PerfFlagsPanel.makeNumRow(spec));
            }
        }

        // Reset-to-all-off helper. Resets bool flags to false (number
        // params are left alone — they have no obvious "off" value;
        // toggling RenderScale.ENABLED off is sufficient to neuter the
        // scale anyway).
        const allOff = document.createElement("button");
        allOff.textContent = "All OFF";
        allOff.style.cssText = [
            "margin-top:6px",
            "padding:4px 8px",
            "background:#333",
            "color:#eee",
            "border:1px solid #555",
            "border-radius:4px",
            "font:11px ui-monospace,Menlo,Consolas,monospace",
            "cursor:pointer",
        ].join(";");
        allOff.onclick = (e) => {
            e.stopPropagation();
            for (const spec of PerfFlagsPanel.SPECS) {
                if (spec.kind !== "bool") continue;
                try { spec.set(false); } catch (_) { /* skip */ }
            }
            PerfFlagsPanel.persistFlags();
            PerfFlagsPanel.refreshControls();
        };
        body.appendChild(allOff);

        header.onclick = () => {
            const collapsed = body.style.display === "none";
            body.style.display = collapsed ? "block" : "none";
            header.textContent = (collapsed ? "▾" : "▸") + " Perf Flags";
        };

        panel.appendChild(header);
        panel.appendChild(body);
        document.body.appendChild(panel);

        PerfFlagsPanel._panelEl = panel;
        PerfFlagsPanel._bodyEl = body;
    }

    /**
     * Build a single checkbox row. The row stores its spec.key on the
     * input element as a data attribute so refreshControls() can find
     * it on bulk update.
     */
    private static makeBoolRow(spec: BoolSpec): HTMLElement {
        const row = document.createElement("label");
        row.title = spec.hint;
        row.style.cssText = [
            "display:flex",
            "align-items:flex-start",
            "gap:6px",
            "padding:3px 0",
            "cursor:pointer",
        ].join(";");

        const cb = document.createElement("input");
        cb.type = "checkbox";
        cb.checked = !!safeGetBool(spec);
        cb.dataset.specKey = spec.key;
        cb.style.cssText = "margin:2px 0 0 0;";
        cb.onchange = () => {
            try { spec.set(cb.checked); }
            catch (err) {
                // Roll back the checkbox so UI stays consistent with the
                // actual flag state.
                cb.checked = !cb.checked;
                console.warn("[PerfFlagsPanel] toggle failed for " + spec.key, err);
                return;
            }
            PerfFlagsPanel.persistFlags();
        };

        const text = document.createElement("span");
        text.textContent = spec.label;
        text.style.cssText = "flex:1;";

        row.appendChild(cb);
        row.appendChild(text);
        return row;
    }

    /**
     * Build a labeled-dropdown row for a numeric spec. The <select>
     * stores its spec.key on a data attribute, matching the bool row
     * pattern so refreshControls() can update both.
     */
    private static makeNumRow(spec: NumSpec): HTMLElement {
        const row = document.createElement("div");
        row.title = spec.hint;
        row.style.cssText = [
            "display:flex",
            "align-items:center",
            "gap:6px",
            "padding:3px 0",
        ].join(";");

        const text = document.createElement("span");
        text.textContent = spec.label;
        text.style.cssText = "flex:1;";

        const sel = document.createElement("select");
        sel.dataset.specKey = spec.key;
        sel.style.cssText = [
            "background:#222",
            "color:#eee",
            "border:1px solid #555",
            "border-radius:3px",
            "padding:2px 4px",
            "font:11px ui-monospace,Menlo,Consolas,monospace",
        ].join(";");

        const cur = safeGetNum(spec);
        // Build option list, marking the current value as selected.
        // We accept the current value even if it's not in spec.options
        // (e.g. someone hand-edited the file to 0.55) by inserting an
        // extra option for it so the select doesn't visually lie.
        const opts = spec.options.slice();
        if (opts.indexOf(cur) === -1) opts.push(cur);
        // Sort descending so 1.0 is at the top — matches reading order
        // "best quality → emergency" the file docs use.
        opts.sort((a, b) => b - a);
        for (const v of opts) {
            const o = document.createElement("option");
            o.value = String(v);
            o.textContent = v.toFixed(2);
            if (v === cur) o.selected = true;
            sel.appendChild(o);
        }

        sel.onchange = () => {
            const v = parseFloat(sel.value);
            if (!isFinite(v)) {
                sel.value = String(safeGetNum(spec));
                return;
            }
            try { spec.set(v); }
            catch (err) {
                sel.value = String(safeGetNum(spec));
                console.warn("[PerfFlagsPanel] set failed for " + spec.key, err);
                return;
            }
            PerfFlagsPanel.persistFlags();
        };

        row.appendChild(text);
        row.appendChild(sel);
        return row;
    }

    /**
     * Walk every control in the panel and sync it back to the spec's
     * current value. Used by "All OFF" and after applyPersistedFlags().
     */
    private static refreshControls(): void {
        if (!PerfFlagsPanel._bodyEl) return;
        const byKey: { [k: string]: Spec } = {};
        for (const spec of PerfFlagsPanel.SPECS) byKey[spec.key] = spec;

        const boxes = PerfFlagsPanel._bodyEl.querySelectorAll(
            "input[type='checkbox']",
        );
        boxes.forEach((node) => {
            const el = node as HTMLInputElement;
            const key = el.dataset.specKey;
            if (!key) return;
            const spec = byKey[key];
            if (!spec || spec.kind !== "bool") return;
            el.checked = !!safeGetBool(spec);
        });

        const sels = PerfFlagsPanel._bodyEl.querySelectorAll("select");
        sels.forEach((node) => {
            const el = node as HTMLSelectElement;
            const key = el.dataset.specKey;
            if (!key) return;
            const spec = byKey[key];
            if (!spec || spec.kind !== "number") return;
            el.value = String(safeGetNum(spec));
        });
    }

    /** Show/hide the panel. */
    public static toggleVisible(): void {
        if (!PerfFlagsPanel._panelEl) return;
        const el = PerfFlagsPanel._panelEl;
        el.style.display = el.style.display === "none" ? "block" : "none";
    }

    /** Backtick (`) toggles panel visibility. Bound once. */
    private static bindHotkey(): void {
        if (PerfFlagsPanel._keyBound) return;
        PerfFlagsPanel._keyBound = true;
        window.addEventListener("keydown", (ev) => {
            if (ev.key === "`") PerfFlagsPanel.toggleVisible();
        });
    }
}

/** Safe spec.get() for bool specs — never throws. */
function safeGetBool(spec: BoolSpec): boolean {
    try { return spec.get(); }
    catch (_) { return false; }
}

/** Safe spec.get() for number specs — falls back to 1.0 (the "no-op"
 *  value for RENDER_SCALE) on error. */
function safeGetNum(spec: NumSpec): number {
    try { return spec.get(); }
    catch (_) { return 1.0; }
}

// Expose globally so DevTools can drive this without re-importing:
//   PerfFlagsPanel.toggleVisible()
//   PerfFlagsPanel.ensureCreated()
if (typeof (globalThis as any) !== "undefined") {
    (globalThis as any).PerfFlagsPanel = PerfFlagsPanel;
}
