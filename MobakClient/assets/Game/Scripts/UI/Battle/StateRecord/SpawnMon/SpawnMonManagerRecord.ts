import { SpawnMonManager } from "../../SpawnMon/SpawnMonManager";
import { IStateRecord } from "../IStateRecord";
import { SpawnRecord } from "./SpawnRecord";

export class SpawnMonManagerRecord implements IStateRecord{

    public spawns:Array<SpawnRecord> = [];

    // [PERF Pkg-I] Snapshot of SpawnMonManager._spawnQueue at record
    // time. Without persisting this, a mid-burst rejoin would see the
    // queued spawns dropped, then never created — the rejoined client
    // would have fewer creatures than its peers and the lockstep would
    // diverge from the very next frame.
    public pendingSpawnQueue: number[] = [];


    /**
     * 记录状态
     */
    record(data: SpawnMonManager): void {
        for (let spawn of data.spawns) {
            let spawnRecord = new SpawnRecord();
            spawnRecord.record(spawn);
            this.spawns.push(spawnRecord);
        }
        // [PERF Pkg-I] Capture the deferred-spawn queue. Snapshot copy
        // so a later mutation (e.g. another spawn queuing this frame)
        // can't reach back into the record before JSON.stringify runs.
        this.pendingSpawnQueue = data.getSpawnQueueSnapshot();
    }

    // added by kky1106 for ram test
    clear() {
        this.spawns = [];
        this.pendingSpawnQueue = [];
    }
    // ---end

}