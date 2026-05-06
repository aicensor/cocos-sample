import { IStateRecord } from "../IStateRecord";
import { LevelManager } from "../../Managers/LevelManager";

export class LevelManagerRecord implements IStateRecord{

  public level: number;
  public exp : number;

  record(data : LevelManager):void{
    this.level = data.level;
    this.exp = data.exp;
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