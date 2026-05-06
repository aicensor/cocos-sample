import { ItemManager } from "../../../../Managers/ItemManager";
import { BattleItemManager } from "../../Managers/BattleItemManager";
import { AttackerManager } from "../../Managers/AttackerManager";
import { CreatureManager } from "../../Managers/CreatureManager";
import { Attacker } from "../../Models/Attacker";
import { IStateRecord } from "../IStateRecord";
import { AttackerRecord } from "../Models/AttackerRecord";

export class BattleItemManagerRecord implements IStateRecord{

    public ownItems : number[];

      record(data : BattleItemManager):void{
        this.ownItems = data.getItems();
    //     for(let attacker of data.I){
    //         let attackerRecord = new AttackerRecord();
    //         attackerRecord.record(attacker);
    //         this.Attackers.push(attackerRecord);
    //     }
    //     if(data.lastAttackHero){
    //         this.lastAttackHeroId = data.lastAttackHero.entityId;
    //     }
      }
}