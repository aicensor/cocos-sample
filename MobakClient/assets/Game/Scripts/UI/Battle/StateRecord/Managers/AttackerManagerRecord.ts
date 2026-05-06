import { AttackerManager } from "../../Managers/AttackerManager";
import { CreatureManager } from "../../Managers/CreatureManager";
import { Attacker } from "../../Models/Attacker";
import { IStateRecord } from "../IStateRecord";
import { AttackerRecord } from "../Models/AttackerRecord";

export class AttackerManagerRecord implements IStateRecord{

    public Attackers=new Array<AttackerRecord>();

    public lastAttackHeroId:number = null;  //最后攻击的英雄id

     /**
     * 记录状态
     */
      record(data:AttackerManager):void{
        for(let attacker of data.Attackers){
            let attackerRecord = new AttackerRecord();
            attackerRecord.record(attacker);
            this.Attackers.push(attackerRecord);
        }
        if(data.lastAttackHero){
            this.lastAttackHeroId = data.lastAttackHero.entityId;
        }
      }

}