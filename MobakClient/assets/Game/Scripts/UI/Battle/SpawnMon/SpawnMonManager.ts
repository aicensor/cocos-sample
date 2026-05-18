import { _decorator, Component, Node, Vec3, instantiate } from 'cc';
import { CharacterDefine } from '../../../Data/CharacterDefine';
import { Creature } from '../Enities/Creature';
import { CreatureType } from '../enums/CreatureType';
import { TeamType2 } from '../enums/TeamType2';
import { CreatureManager } from '../Managers/CreatureManager';
import { IStateRollback } from '../StateRecord/IStateRollback';
import { SpawnMonManagerRecord } from '../StateRecord/SpawnMon/SpawnMonManagerRecord';
import { Spawn } from './Spawn';
const { ccclass, property } = _decorator;
/**
 * 刷怪管理器
 */
export class SpawnMonManager implements IStateRollback{

    public static Instance: SpawnMonManager = new SpawnMonManager();

    public spawns:Array<Spawn> = [];
    private idx:number=0;

    // [PERF Pkg-I] Deferred-spawn queue. Pkg-H showed frame 20 burning
    // 342 ms (4x throttle) because 14 Spawn objects called RefreshMon()
    // synchronously inside one OnHandlerFrame. The fix: collect spawn
    // intent into this queue, then drain at most MAX_SPAWNS_PER_FRAME
    // entries per logic frame. Queue order is FIFO and driven entirely
    // by deterministic spawn.idx insertion order, so every client pops
    // the same idx on the same frame.
    //
    // What's stored: spawn.idx values, not Spawn refs. Lets us roundtrip
    // the queue through state-record / rollback without serialising
    // component pointers; on drain we re-resolve via getSpawn(idx).
    // First Pkg-I test (4× throttle) showed each drained spawn costs ~30 ms,
    // so N=3 produced 3 drain frames just over the 80 ms heavy-threshold
    // (80-100 ms each). Lowering to N=2 keeps every drain frame at ~60 ms
    // — comfortably sub-threshold, no startup heavy entries at all. Trade-off:
    // 14 spawns now spread over 7 frames instead of 5, adding ~66 ms of
    // total spawn-in time (~0.07 s — imperceptible).
    public static readonly MAX_SPAWNS_PER_FRAME: number = 2;
    private _spawnQueue: number[] = [];

    public Clear(){
        this.spawns = [];
        this.idx=0;
        this._spawnQueue.length = 0;
    }

    /**
     * [PERF Pkg-I] Public state-record accessor. Returns a snapshot copy
     * (not the live array) so SpawnMonManagerRecord can JSON.stringify
     * it without worrying about subsequent mutation between record and
     * stringify within the same frame.
     */
    public getSpawnQueueSnapshot(): number[] {
        return this._spawnQueue.slice();
    }

    /**
     * [PERF Pkg-I] Setter used by rollback. Replaces the live queue.
     * Defensive against legacy records that don't have the field yet.
     */
    public restoreSpawnQueue(queue: number[] | undefined): void {
        this._spawnQueue.length = 0;
        if (!queue) return;
        for (let i = 0; i < queue.length; i++) this._spawnQueue.push(queue[i]);
    }

    /**
     * [PERF Pkg-I] Spawn-side hook. Replaces the direct RefreshMon()
     * calls in Spawn.OnSpawnInit and Spawn.LogicUpdate. The Spawn's
     * own bookkeeping (lastFrameId / lastWaveNum / isStartRefreshMon)
     * is updated immediately so it doesn't try to re-queue itself
     * next frame; only the actual creature creation is deferred.
     */
    public queueSpawn(spawn: Spawn): void {
        this._spawnQueue.push(spawn.idx);
    }

    /**
     * [PERF Pkg-I] Drain up to MAX_SPAWNS_PER_FRAME entries from the
     * queue. Called from LogicUpdate after iterating all Spawn ticks.
     */
    private _drainSpawnQueue(): void {
        const cap = SpawnMonManager.MAX_SPAWNS_PER_FRAME;
        let popped = 0;
        while (this._spawnQueue.length > 0 && popped < cap) {
            const idx = this._spawnQueue.shift();
            const spawn = this.getSpawn(idx);
            if (spawn) {
                spawn.RefreshMon();
            }
            popped++;
        }
    }

    public AddSpawn(spawn:Spawn){
      this.idx++;
        console.log('AddSpawn='+spawn.node.name+' idx='+this.idx)
        spawn.idx = this.idx;
        this.spawns.push(spawn);
    }

    public getSpawn(idx:number):Spawn{
      for(let spawn of this.spawns){
        if(spawn.idx == idx){
            return spawn;
        }
      }
      return null;
    }


    /** 
     * 逻辑更新
     * @param frameId 
     */
    public LogicUpdate(frameId: number) {
       for(let spawn of this.spawns){
         spawn.LogicUpdate(frameId);
       }
       // [PERF Pkg-I] Drain at most MAX_SPAWNS_PER_FRAME deferred spawns.
       // Each Spawn that triggered above has already updated its own
       // lastFrameId / lastWaveNum / isStartRefreshMon and pushed its
       // idx onto the queue — here we actually call RefreshMon() at a
       // bounded rate per frame.
       this._drainSpawnQueue();
    }

    /**
     * 回滚状态
     */
    rollback(data: SpawnMonManagerRecord): void {
      for(let spawnRecord of data.spawns){
          let spawn = this.getSpawn(spawnRecord.idx);
          if(spawn){
            spawn.rollback(spawnRecord);
          }
        }
      // [PERF Pkg-I] Restore the deferred-spawn queue. Without this, a
      // mid-burst snapshot would replay with the queued creatures
      // never created, drifting from the lockstep state on the other
      // (non-rejoining) clients.
      this.restoreSpawnQueue((data as any).pendingSpawnQueue);
    }

}


