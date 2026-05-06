import { HashMap } from "../../../../../../Scripts/Utils/HashMap";
import { CreatureManager } from "../../Managers/CreatureManager";
import { EffectManager } from "../../Managers/EffectManager";
import { Buff } from "../../Models/Buff";
import { Effect } from "../../Models/Effect";
import { IStateRecord } from "../IStateRecord";
import { EffectRecord } from "../Models/EffectRecord";

export class EffectManagerRecord implements IStateRecord{
    
  
    //key：BuffEffect  value：number
    public Effects = new HashMap();
    public Effects2 = new Array<EffectRecord>();
  
    public dispSpeed: number = 0;  //逻辑帧位移速度
    public dirDegree: number = 0; //角度
    //已经造成伤害的目标 key=>entintyId  value=>1
    public hitArr: Array<number>;
    
    /**
     * 记录状态
     */
    record(data: EffectManager): void {
        this.Effects = data.Effects;
        for(let effects2 of data.Effects2){
            let effectRecord = new EffectRecord();
            effectRecord.record(effects2);
            this.Effects2.push(effectRecord);
        }
        this.dispSpeed = data.dispSpeed;
        this.dirDegree = data.dirDegree;
        if(data.hitArr){
            this.hitArr = [];
            for(let c of data.hitArr){
                this.hitArr.push(c.entityId);
            }
        }
    }
}