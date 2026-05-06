import { SpawnMonManager } from "../../SpawnMon/SpawnMonManager";
import { IStateRecord } from "../IStateRecord";
import { SpawnRecord } from "./SpawnRecord";

export class SpawnMonManagerRecord implements IStateRecord{

    public spawns:Array<SpawnRecord> = [];


    /**
     * 记录状态
     */
    record(data: SpawnMonManager): void {
        for (let spawn of data.spawns) {
            let spawnRecord = new SpawnRecord();
            spawnRecord.record(spawn);
            this.spawns.push(spawnRecord);
        }
    }

    // added by kky1106 for ram test
    clear() {
        this.spawns = [];
    }
    // ---end

}