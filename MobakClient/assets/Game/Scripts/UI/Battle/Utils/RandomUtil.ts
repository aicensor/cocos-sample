import { random } from "cc";
import { DesyncDetector } from "./DesyncDetector";

/**
 * 按照随机数种子的随机数类
 */
export class RandomUtil{

    public static seed:number=5;

    // Diagnostic counter: total number of seeded RNG steps since match start.
    // Reset to 0 wherever `seed` is reassigned (room start / state recovery).
    // Two clients in lockstep should always have identical counts at the same
    // authoritative frame; if not, the difference is the exact number of extra
    // calls one client made.
    public static cumulativeCalls:number = 0;

    // [DESYNC-TEST] Diagnostic-only frame tag. Updated by BattleManager.
    // OnHandlerFrame right before each frame's game logic runs. Does NOT
    // affect RNG output — only used to label entries in rngTrace.
    public static currentFrameDiag:number = -1;

    // [DESYNC-TEST] In-memory call trace. Each entry: cumulativeCalls index,
    // frame id at time of call, seed AFTER the LCG step, top 4 stack frames.
    // Capped to TRACE_MAX entries so the suspect window (frames 0..~1200) is
    // fully captured without unbounded memory growth. Dump via
    //     RandomUtil.dumpRngTrace()
    // from DevTools after reproducing the desync; the dump is saved to
    // localStorage under a per-tab key so each tab's trace is isolated.
    private static readonly TRACE_MAX:number = 4000;
    public static rngTrace:Array<{c:number,f:number,s:number,t:string}> = [];

    public static setCurrentFrameDiag(frameId:number): void {
        RandomUtil.currentFrameDiag = frameId;
    }

    /**
     * Dump the in-memory rngTrace into localStorage so it survives a tab
     * close. Call from DevTools console on each tab after reproducing the
     * reload-rejoin desync scenario:
     *
     *     RandomUtil.dumpRngTrace()
     *
     * Then read back with:
     *
     *     localStorage.getItem('moba-rng-trace-' + DesyncDetector.clientId)
     */
    public static dumpRngTrace(): void {
        try {
            const dd:any = (globalThis as any).DesyncDetector;
            const cid:string = dd && dd.clientId ? dd.clientId : 'unknown';
            const key:string = 'moba-rng-trace-' + cid;
            const payload = {
                clientId: cid,
                exportedAt: Date.now(),
                entries: RandomUtil.rngTrace,
            };
            localStorage.setItem(key, JSON.stringify(payload));
            console.log('[RNG-TRACE] dumped', RandomUtil.rngTrace.length,
                'entries to localStorage["' + key + '"]');
        } catch (e) {
            console.error('[RNG-TRACE] dump failed:', e);
        }
    }
    /**
     * 获取一个区间的随机数（注意此方法是战斗中用的，非战斗功能勿用）
     * @param $from 最小值
     * @param $end 最大值
     * @returns {number}
     */
    public static limitBattle($from:number, $end:number):number {
        $from = Math.min($from, $end);
        $end = Math.max($from, $end);
        // var range:number = $end - $from;
        // return $from + Math.random() * range;

        this.seed = (this.seed * 9301 + 49297) % 233280;
        this.cumulativeCalls++;

        // [DESYNC-TEST] Append to in-memory rngTrace, capped at TRACE_MAX.
        // We slice the top 4 stack frames (skip the Error line and the
        // limitBattle line itself) so the trace stays compact but still
        // identifies which game-logic function originated the call.
        //
        // Master-switch gate: `new Error().stack` is by far the most
        // expensive piece of instrumentation in the entire battle loop
        // (allocates an Error, formats the V8 stack, splits and joins it on
        // every single RNG call — and `limitBattle` is called hundreds of
        // times per frame). Skip the whole block unless the diagnostic
        // module is explicitly enabled.
        if (DesyncDetector.enabled && this.rngTrace.length < RandomUtil.TRACE_MAX) {
            try {
                const raw = (new Error()).stack;
                let top4 = '';
                if (raw) {
                    const lines = raw.split('\n');
                    // Skip line 0 ("Error") and line 1 (limitBattle itself);
                    // take the next 4 frames which are the caller chain.
                    top4 = lines.slice(2, 6).map(s => s.trim()).join(' | ');
                }
                this.rngTrace.push({
                    c: this.cumulativeCalls,
                    f: this.currentFrameDiag,
                    s: this.seed,
                    t: top4,
                });
            } catch (e) {
                // Never let trace-gathering break the game.
            }
        }

        var rnd = this.seed / 233280.0;
        return  $from + rnd * ($end - $from) ;
    }

    /**
     * 获取一个区间的随机数(整数)（注意此方法是战斗中用的，非战斗功能勿用）
     * @param $from 最小值
     * @param $end 最大值
     * @returns {number}
     */
    public static limitIntegerBattle($from:number, $end:number):number {
        return Math.round(this.limitBattle($from, $end));
    }

    /**
     * 在一个数组中随机获取一个元素（注意此方法是战斗中用的，非战斗功能勿用）
     * @param arr 数组
     * @returns {any} 随机出来的结果
     */
     public static randomArraySeed(arr:Array<any>):any {
        if(!arr || arr.length < 1){
            return null;
        }
        var index:number = this.limitIntegerBattle(0, arr.length - 1);
        return arr[index];
    }

    /**
     * 在一个数组中随机获取一个元素（不按随机数种子来）
     * @param arr 数组
     * @returns {any} 随机出来的结果
     */
    public static randomArray(arr:Array<any>):any {
        var index:number = Math.floor(Math.random() * arr.length);
        return arr[index];
    }

    /**
     * 获取一个区间的随机数（不按随机数种子来）
     * @param $from 最小值
     * @param $end 最大值
     * @returns {number}
     */
    public static limit2($from:number, $end:number):number {
        $from = Math.min($from, $end);
        $end = Math.max($from, $end);
        var range:number = $end - $from;
        return $from + Math.random() * range;
    }
}

// [DESYNC-TEST] Expose RandomUtil globally so DevTools can call
// RandomUtil.dumpRngTrace() and inspect RandomUtil.rngTrace directly.
if (typeof (globalThis as any) !== 'undefined') {
    (globalThis as any).RandomUtil = RandomUtil;
}
