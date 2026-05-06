import { DataManager } from "../../../../Managers/DataManager";
import { BuffManager } from "../../Managers/BuffManager";
import { Buff } from "../../Models/Buff";
import { IStateRecord } from "../IStateRecord";
import { BuffRecord } from "../Models/BuffRecord";

export class BuffManagerRecord implements IStateRecord{
    
    public Buffs=new Array<BuffRecord>();
    public idx:number = 1;

    /**
     * 记录状态
     */
    record(data: BuffManager): void {
      for(let buff of data.Buffs){
        let buffRecord = new BuffRecord();
        buffRecord.record(buff);
        this.Buffs.push(buffRecord);
      }
      this.idx = data.idx;
    }


}