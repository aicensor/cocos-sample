/**
 * Cross-tab desync detector for local multi-client testing.
 *
 * Uses the BroadcastChannel Web API so 2-3 Chrome tabs/windows on the same
 * origin can post their per-frame {seed, alive, calls} to each other. As
 * soon as any peer's seed disagrees with this client's seed for the same
 * frame, an error log is emitted on every client that sees the mismatch.
 *
 * When a desync is detected, the detector also paints a big red banner over
 * the page and updates the tab's title bar, so you don't have to keep the
 * DevTools console open to know it happened. State is mirrored to
 * localStorage so you can inspect the event history after the fact via:
 *
 *   JSON.parse(localStorage.getItem('moba-desync-log'))
 *
 * Scope: same browser, same origin only. Does NOT cross processes or
 * machines. Intended purely as a diagnostic — does not touch RandomUtil.seed
 * or any game-logic state.
 */

interface PeerReport {
    id: string;
    frame: number;
    seed: number;
    alive: number;
    calls: number;          // RandomUtil.cumulativeCalls at this frame
    roomId: number;         // User.Instance.room.id — same value => same match
}

interface DesyncEvent {
    timestamp: number;
    frame: number;
    mySeed: number;
    peerSeed: number;
    myAlive: number | undefined;
    peerAlive: number | undefined;
    myCalls: number | undefined;
    peerCalls: number | undefined;
    myRoomId: number;
    peerRoomId: number;
    peerId: string;
    myId: string;
}

class DesyncDetectorImpl {
    /**
     * Master switch for the desync-diagnostic module.
     *
     * When false (default), the entire detection pipeline is short-circuited:
     *   - report() returns immediately — no per-frame alive-count loop, no
     *     BroadcastChannel postMessage, no console [SEED] spam.
     *   - ensureInit() does nothing — no BroadcastChannel opened, no clientId
     *     generated, no DOM overlay constructed.
     *   - RandomUtil.limitBattle skips the expensive `new Error().stack`
     *     capture used by rngTrace — the single most costly piece of
     *     instrumentation in the hot path.
     *
     * Flip to true to instrument a debug session. Toggle either statically
     * (edit the initializer below) or at runtime via DevTools:
     *
     *     DesyncDetector.setEnabled(true)    // turn on
     *     DesyncDetector.setEnabled(false)   // turn off
     *
     * Single source of truth — every other module reads this property
     * (RandomUtil, BattleManager) rather than carrying its own flag.
     */
    public enabled: boolean = false;

    private channel: BroadcastChannel | null = null;
    private clientId: string = '';
    private initialized: boolean = false;
    // Runtime-disabled state (BroadcastChannel API unavailable). Distinct from
    // `enabled` above: `enabled` is the user-controlled master switch;
    // `disabled` is set when the platform can't support cross-tab messaging.
    private disabled: boolean = false;

    // Sliding windows. Keep last MAX_HISTORY frames per peer (and for self).
    private mySeed: Map<number, number> = new Map();
    private myAlive: Map<number, number> = new Map();
    private myCalls: Map<number, number> = new Map();
    private myRoomId: number = -1;
    private peerSeed: Map<string, Map<number, number>> = new Map();
    private peerAlive: Map<string, Map<number, number>> = new Map();
    private peerCalls: Map<string, Map<number, number>> = new Map();
    private peerRoomId: Map<string, number> = new Map();
    private warnedFrames: Set<number> = new Set();

    // UI / persistence state
    private overlayEl: HTMLElement | null = null;
    private firstEvent: DesyncEvent | null = null;
    private lastEvent: DesyncEvent | null = null;
    private firstCallsDivergedSaved: boolean = false;
    private eventCount: number = 0;
    private originalTitle: string = '';
    private titleTimer: number | null = null;

    // Big enough to cover a full match (~10 min at 30Hz = 18000 frames).
    // The previous value of 600 was too small: if one tab fell more than
    // ~20s behind the other, late peer reports for old frames were dropped
    // silently, so we missed the *first* divergence and only caught the
    // accumulated drift hundreds of frames later.
    private static readonly MAX_HISTORY = 100000;
    private static readonly CHANNEL_NAME = 'moba-desync';
    private static readonly STORAGE_KEY = 'moba-desync-log';
    private static readonly STORAGE_FIRST_KEY = 'moba-desync-first';
    // First frame where RandomUtil.cumulativeCalls disagrees between peers,
    // even if RandomUtil.seed still happens to match. This is the true
    // origin of any seed-divergence and is the most useful clue for
    // tracking down the rogue RNG call.
    private static readonly STORAGE_FIRST_CALLS_KEY = 'moba-desync-first-calls';
    private static readonly STORAGE_MAX = 5000;

    private ensureInit(): void {
        if (!this.enabled) return;
        if (this.initialized || this.disabled) return;
        this.initialized = true;

        if (typeof (globalThis as any).BroadcastChannel === 'undefined') {
            console.warn('[DESYNC] BroadcastChannel API unavailable; cross-tab detection disabled');
            this.disabled = true;
            return;
        }

        // Non-deterministic id is fine here — purely diagnostic, never feeds
        // into game logic or RandomUtil.seed.
        this.clientId =
            'c' + Date.now().toString(36) +
            '-' + Math.floor(Math.random() * 0xffff).toString(36);

        try {
            this.channel = new BroadcastChannel(DesyncDetectorImpl.CHANNEL_NAME);
            this.channel.onmessage = (ev: MessageEvent) => this.onPeer(ev.data as PeerReport);
            console.log(`[DESYNC] detector init clientId=${this.clientId}`);
        } catch (e) {
            console.warn('[DESYNC] BroadcastChannel construction failed; disabled', e);
            this.disabled = true;
        }

        if (typeof document !== 'undefined' && document.title) {
            this.originalTitle = document.title;
        }
    }

    /**
     * Called once per authoritative lockstep frame from BattleManager.
     * Posts {frame, seed, alive, calls} to peer tabs and immediately compares
     * against any peer report already buffered for that frame.
     */
    public report(frame: number, seed: number, alive: number, calls: number, roomId: number): void {
        // Master switch: when off, this is the entire body of report(). Keeps
        // the per-frame call site in BattleManager truly zero-cost in
        // production builds.
        if (!this.enabled) return;
        this.ensureInit();
        this.myRoomId = roomId;
        if (this.disabled || !this.channel) {
            // Still log locally so single-tab runs are inspectable.
            console.log(`[SEED] frame=${frame} seed=${seed} alive=${alive} calls=${calls} roomId=${roomId}`);
            return;
        }

        this.mySeed.set(frame, seed);
        this.myAlive.set(frame, alive);
        this.myCalls.set(frame, calls);
        this.trimMap(this.mySeed);
        this.trimMap(this.myAlive);
        this.trimMap(this.myCalls);

        // Compare against any already-received peer values for this frame.
        for (const [peerId, hist] of this.peerSeed) {
            const peerSeed = hist.get(frame);
            if (peerSeed !== undefined && peerSeed !== seed && !this.warnedFrames.has(frame)) {
                const peerAliveMap = this.peerAlive.get(peerId);
                const peerCallsMap = this.peerCalls.get(peerId);
                this.recordDesync(
                    frame, seed, peerSeed,
                    alive, peerAliveMap ? peerAliveMap.get(frame) : undefined,
                    calls, peerCallsMap ? peerCallsMap.get(frame) : undefined,
                    peerId,
                );
            }
            // ALSO detect the very first frame where call counts diverge,
            // even if seeds still happen to match. Save once to its own
            // localStorage key so we can inspect later.
            const peerCallsMap2 = this.peerCalls.get(peerId);
            const peerCallsAtFrame = peerCallsMap2 ? peerCallsMap2.get(frame) : undefined;
            if (peerCallsAtFrame !== undefined && peerCallsAtFrame !== calls && !this.firstCallsDivergedSaved) {
                this.saveFirstCallsDivergence(frame, calls, peerCallsAtFrame, seed, peerSeed ?? -1, alive, this.peerAlive.get(peerId)?.get(frame) ?? -1, peerId);
            }
        }

        // Plain trace so single-tab DevTools is still readable.
        console.log(`[SEED] frame=${frame} seed=${seed} alive=${alive} calls=${calls} roomId=${roomId}`);

        try {
            this.channel.postMessage({
                id: this.clientId,
                frame,
                seed,
                alive,
                calls,
                roomId,
            } as PeerReport);
        } catch (e) {
            // postMessage can throw if channel was closed during teardown.
        }
    }

    private onPeer(msg: PeerReport): void {
        if (!msg || typeof msg.frame !== 'number' || msg.id === this.clientId) return;

        let seedHist = this.peerSeed.get(msg.id);
        if (!seedHist) {
            seedHist = new Map();
            this.peerSeed.set(msg.id, seedHist);
            console.log(`[DESYNC] saw peer ${msg.id} (first message at frame=${msg.frame} roomId=${msg.roomId})`);
        }
        seedHist.set(msg.frame, msg.seed);
        this.trimMap(seedHist);

        let aliveHist = this.peerAlive.get(msg.id);
        if (!aliveHist) { aliveHist = new Map(); this.peerAlive.set(msg.id, aliveHist); }
        aliveHist.set(msg.frame, msg.alive);
        this.trimMap(aliveHist);

        let callsHist = this.peerCalls.get(msg.id);
        if (!callsHist) { callsHist = new Map(); this.peerCalls.set(msg.id, callsHist); }
        callsHist.set(msg.frame, msg.calls);
        this.trimMap(callsHist);

        if (typeof msg.roomId === 'number') {
            this.peerRoomId.set(msg.id, msg.roomId);
        }

        const mySeed = this.mySeed.get(msg.frame);
        if (mySeed !== undefined && mySeed !== msg.seed && !this.warnedFrames.has(msg.frame)) {
            this.recordDesync(
                msg.frame, mySeed, msg.seed,
                this.myAlive.get(msg.frame), msg.alive,
                this.myCalls.get(msg.frame), msg.calls,
                msg.id,
            );
        }

        // First-calls-divergence check from the peer-receive side too.
        const myCallsAtFrame = this.myCalls.get(msg.frame);
        if (myCallsAtFrame !== undefined && myCallsAtFrame !== msg.calls && !this.firstCallsDivergedSaved) {
            this.saveFirstCallsDivergence(
                msg.frame, myCallsAtFrame, msg.calls,
                mySeed !== undefined ? mySeed : -1, msg.seed,
                this.myAlive.get(msg.frame) ?? -1, msg.alive,
                msg.id,
            );
        }
    }

    /**
     * Single sink for both detection paths. Logs to console, paints the
     * overlay, updates the tab title, and persists to localStorage.
     */
    private recordDesync(
        frame: number,
        mySeed: number,
        peerSeed: number,
        myAlive: number | undefined,
        peerAlive: number | undefined,
        myCalls: number | undefined,
        peerCalls: number | undefined,
        peerId: string,
    ): void {
        this.warnedFrames.add(frame);

        const event: DesyncEvent = {
            timestamp: Date.now(),
            frame, mySeed, peerSeed,
            myAlive, peerAlive,
            myCalls, peerCalls,
            myRoomId: this.myRoomId,
            peerRoomId: this.peerRoomId.get(peerId) ?? -1,
            peerId,
            myId: this.clientId,
        };
        this.eventCount++;
        if (!this.firstEvent) {
            this.firstEvent = event;
            // Persist the very first event to a separate localStorage key
            // that is NEVER overwritten by the rolling log. This guarantees
            // we always have the origin event even if the match runs for
            // thousands of frames.
            this.saveFirstEvent(event);
        }
        this.lastEvent = event;

        console.error(
            `[DESYNC] frame=${frame} mySeed=${mySeed} peerSeed=${peerSeed} ` +
            `myRoomId=${event.myRoomId} peerRoomId=${event.peerRoomId} ` +
            `peerId=${peerId} myId=${this.clientId} ` +
            `myAlive=${myAlive ?? '?'} peerAlive=${peerAlive ?? '?'} ` +
            `myCalls=${myCalls ?? '?'} peerCalls=${peerCalls ?? '?'}`,
        );

        this.appendToStorage(event);
        this.paintOverlay();
        this.flashTitle();
    }

    /**
     * Persist the very first frame on which RNG-call counts disagreed between
     * peers, with as much context as we have. This is the actual origin of
     * any subsequent seed-divergence: it locates the exact frame on which one
     * client made an extra RandomUtil.limitBattle() call the other did not.
     */
    private saveFirstCallsDivergence(
        frame: number,
        myCalls: number,
        peerCalls: number,
        mySeed: number,
        peerSeed: number,
        myAlive: number,
        peerAlive: number,
        peerId: string,
    ): void {
        this.firstCallsDivergedSaved = true;
        const payload = {
            timestamp: Date.now(),
            frame, mySeed, peerSeed,
            myCalls, peerCalls, delta: myCalls - peerCalls,
            myAlive, peerAlive,
            myRoomId: this.myRoomId,
            peerRoomId: this.peerRoomId.get(peerId) ?? -1,
            peerId, myId: this.clientId,
        };
        console.error(
            `[DESYNC-CALLS] FIRST call-count divergence at frame=${frame}: ` +
            `myCalls=${myCalls} peerCalls=${peerCalls} delta=${myCalls - peerCalls} ` +
            `mySeed=${mySeed} peerSeed=${peerSeed} ` +
            `myAlive=${myAlive} peerAlive=${peerAlive}`,
        );
        if (typeof localStorage === 'undefined') return;
        try {
            const existing = localStorage.getItem(DesyncDetectorImpl.STORAGE_FIRST_CALLS_KEY);
            if (!existing) {
                localStorage.setItem(DesyncDetectorImpl.STORAGE_FIRST_CALLS_KEY, JSON.stringify(payload));
            }
        } catch (e) {}
    }

    private saveFirstEvent(event: DesyncEvent): void {
        if (typeof localStorage === 'undefined') return;
        try {
            const existing = localStorage.getItem(DesyncDetectorImpl.STORAGE_FIRST_KEY);
            if (!existing) {
                localStorage.setItem(DesyncDetectorImpl.STORAGE_FIRST_KEY, JSON.stringify(event));
            }
        } catch (e) {
            // ignore
        }
    }

    /**
     * Paint or update a fixed-position red banner across the top of the page.
     * Idempotent — only creates the DOM element once, then mutates textContent.
     */
    private paintOverlay(): void {
        if (typeof document === 'undefined' || !document.body) return;

        if (!this.overlayEl) {
            this.overlayEl = document.createElement('div');
            this.overlayEl.id = 'moba-desync-overlay';
            this.overlayEl.style.cssText = [
                'position:fixed',
                'top:0',
                'left:0',
                'right:0',
                'z-index:2147483647',                 // top of stacking context
                'background:rgba(200,30,30,0.95)',
                'color:#fff',
                'font:bold 14px/1.4 ui-monospace,Menlo,Consolas,monospace',
                'padding:10px 16px',
                'box-shadow:0 4px 12px rgba(0,0,0,0.5)',
                'white-space:pre',
                'pointer-events:none',                // never blocks game input
                'text-align:left',
            ].join(';');
            document.body.appendChild(this.overlayEl);
        }

        const f = this.firstEvent!;
        const l = this.lastEvent!;
        const fCallDelta = (f.myCalls !== undefined && f.peerCalls !== undefined)
            ? (f.myCalls - f.peerCalls) : '?';
        const lCallDelta = (l.myCalls !== undefined && l.peerCalls !== undefined)
            ? (l.myCalls - l.peerCalls) : '?';
        const sameRoom = (f.myRoomId === f.peerRoomId && f.myRoomId !== -1) ? 'SAME ROOM' : 'DIFF ROOM';
        const lines = [
            `⚠  DESYNC DETECTED   (${this.eventCount} event${this.eventCount === 1 ? '' : 's'})  [${sameRoom}]`,
            `room    mine=${f.myRoomId} peer=${f.peerRoomId}`,
            `first   frame=${f.frame}  alive ${f.myAlive ?? '?'}/${f.peerAlive ?? '?'}  calls ${f.myCalls ?? '?'}/${f.peerCalls ?? '?'}  Δ=${fCallDelta}`,
            `        seed mine=${f.mySeed} peer=${f.peerSeed}`,
            `latest  frame=${l.frame}  alive ${l.myAlive ?? '?'}/${l.peerAlive ?? '?'}  calls ${l.myCalls ?? '?'}/${l.peerCalls ?? '?'}  Δ=${lCallDelta}`,
            `peerId=${l.peerId}   myId=${this.clientId}`,
        ];
        this.overlayEl.textContent = lines.join('\n');
    }

    /**
     * Prepend a marker to the tab title, then briefly toggle it twice so the
     * change is visible even if the tab is unfocused.
     */
    private flashTitle(): void {
        if (typeof document === 'undefined') return;

        const baseTitle = this.originalTitle || document.title || '';
        const desyncTitle = `⚠ DESYNC×${this.eventCount} — ${baseTitle}`;
        document.title = desyncTitle;

        if (this.titleTimer !== null) {
            (globalThis as any).clearInterval(this.titleTimer);
        }
        let flipCount = 0;
        this.titleTimer = (globalThis as any).setInterval(() => {
            document.title = (flipCount++ & 1) ? baseTitle : desyncTitle;
            if (flipCount >= 6) {
                document.title = desyncTitle;
                (globalThis as any).clearInterval(this.titleTimer);
                this.titleTimer = null;
            }
        }, 500);
    }

    /**
     * Append the desync event to localStorage as a JSON array, capped at
     * STORAGE_MAX entries (FIFO). Lets the user inspect the history later
     * without keeping DevTools open during play.
     */
    private appendToStorage(event: DesyncEvent): void {
        if (typeof localStorage === 'undefined') return;
        try {
            const raw = localStorage.getItem(DesyncDetectorImpl.STORAGE_KEY);
            const arr: DesyncEvent[] = raw ? JSON.parse(raw) : [];
            arr.push(event);
            if (arr.length > DesyncDetectorImpl.STORAGE_MAX) {
                arr.splice(0, arr.length - DesyncDetectorImpl.STORAGE_MAX);
            }
            localStorage.setItem(DesyncDetectorImpl.STORAGE_KEY, JSON.stringify(arr));
        } catch (e) {
            // Quota exceeded or storage disabled — non-fatal.
        }
    }

    /**
     * Manual reset hook. Call from DevTools as
     *   DesyncDetector.clear()
     * to remove the overlay and clear the persisted log between test runs.
     */
    public clear(): void {
        if (this.overlayEl && this.overlayEl.parentNode) {
            this.overlayEl.parentNode.removeChild(this.overlayEl);
        }
        this.overlayEl = null;
        this.firstEvent = null;
        this.lastEvent = null;
        this.eventCount = 0;
        this.warnedFrames.clear();

        // [DESYNC-TEST] Wipe ALL per-frame history maps. Frame ids restart at
        // 0 every match, so any leftover entries from the previous match's
        // low frames would collide with the new match's frames and the
        // report()-time comparison would compare the new match's seed
        // against the previous match's stale peer seed for the same frame
        // number — producing phantom mirror-image mismatches at low frame
        // ids that "disappear" as soon as the new match outruns the old
        // match's max frame. Resetting these maps is the only way to make
        // clear() actually return the detector to a true zero state.
        this.mySeed.clear();
        this.myAlive.clear();
        this.myCalls.clear();
        this.peerSeed.clear();
        this.peerAlive.clear();
        this.peerCalls.clear();
        this.peerRoomId.clear();
        this.myRoomId = -1;

        if (typeof document !== 'undefined' && this.originalTitle) {
            document.title = this.originalTitle;
        }
        if (this.titleTimer !== null) {
            (globalThis as any).clearInterval(this.titleTimer);
            this.titleTimer = null;
        }
        this.firstCallsDivergedSaved = false;
        if (typeof localStorage !== 'undefined') {
            try {
                localStorage.removeItem(DesyncDetectorImpl.STORAGE_KEY);
                localStorage.removeItem(DesyncDetectorImpl.STORAGE_FIRST_KEY);
                localStorage.removeItem(DesyncDetectorImpl.STORAGE_FIRST_CALLS_KEY);
            } catch (e) {}
        }
    }

    /**
     * Runtime toggle for the master switch. Convenience for DevTools so
     * developers can flip detection on/off mid-match without rebuilding.
     *
     *   DesyncDetector.setEnabled(true)   — start detecting from this frame
     *   DesyncDetector.setEnabled(false)  — silence detection AND clear any
     *                                       accumulated state so the next
     *                                       enable starts from a clean slate
     */
    public setEnabled(v: boolean): void {
        const was = this.enabled;
        this.enabled = !!v;
        if (was && !this.enabled) {
            // Turning OFF: tear down so we leave no overlay / stale maps behind.
            this.clear();
        }
        console.log('[DESYNC] detection ' + (this.enabled ? 'ENABLED' : 'disabled'));
    }

    private trimMap(m: Map<number, number>): void {
        if (m.size <= DesyncDetectorImpl.MAX_HISTORY) return;
        // Keys here are frame ids — small integers, deterministic to sort.
        const keys = Array.from(m.keys()).sort((a, b) => a - b);
        const toRemove = keys.length - DesyncDetectorImpl.MAX_HISTORY;
        for (let i = 0; i < toRemove; i++) m.delete(keys[i]);
    }
}

export const DesyncDetector = new DesyncDetectorImpl();

// Expose globally so it's reachable from DevTools (DesyncDetector.clear() etc.)
if (typeof (globalThis as any) !== 'undefined') {
    (globalThis as any).DesyncDetector = DesyncDetector;
}
