import { Creature } from "../Enities/Creature";
import Decimal from "decimal.js";
import { IStateRollback } from "../StateRecord/IStateRollback";
import { AttackerRecord } from "../StateRecord/Models/AttackerRecord";
import { DeseTypeConve } from "../Utils/DeseTypeConve";

/**
 * 攻击者
 */
export class Attacker implements IStateRollback{
    
    public zhuGongCreature:Creature;  //攻击者
    public damage:Decimal;  //伤害
    public isZhuGongFlag:boolean; //是否助攻
    public time:Date;  //时间
    public timeFrame:number; // added by musa for frame synchronization fix.

    constructor(zhuGongCreature:Creature, damage:Decimal, isZhuGongFlag:boolean, timeFrame:number, time?:Date){
        this.zhuGongCreature = zhuGongCreature;
        this.damage = damage;
        this.isZhuGongFlag = isZhuGongFlag;
        if(time){
            this.time = DeseTypeConve.conveDate(time);
        }else{
            this.time = new Date();
        }
        this.timeFrame = timeFrame;
    }

   /**
    * 回滚状态
    */
    rollback(data:AttackerRecord):void{
        this.damage = DeseTypeConve.conveDecimal(data.damage);
        this.isZhuGongFlag = data.isZhuGongFlag;
        this.time = DeseTypeConve.conveDate(data.time);
        this.timeFrame = data.timeFrame;
    }
 
 
}