import Decimal from "decimal.js";
import { Attacker } from "../../Models/Attacker";
import { IStateRecord } from "../IStateRecord";

export class AttackerRecord implements IStateRecord{
    
    public zhuGongCreatureId:number;  //攻击者id
    public damage:Decimal;  //伤害
    public isZhuGongFlag:boolean; //是否助攻
    public time:Date;  //时间
    //added by musa
    public timeFrame:number;
    /**
     * 记录状态
     */
     record(data:Attacker):void{
        if(data.zhuGongCreature){
            this.zhuGongCreatureId = data.zhuGongCreature.entityId;
        }
        this.damage = data.damage;
        this.isZhuGongFlag = data.isZhuGongFlag;
        this.time = data.time;
        this.timeFrame = data.timeFrame;
    }

}