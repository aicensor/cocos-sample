import { Creature } from "../Enities/Creature";
import { AIBase } from "./AIBase";
import { AIFyt } from "./AIFyt";
import { AISoldier } from "./AISoldier";
import { AIShuiJin } from "./AIShuiJin";
import { AIBossPassive } from "./AIBossPassive";
import { DamageInfo } from "../Vo/DamageInfo";
import { CreatureType } from "../enums/CreatureType";
import { AIHeroDefault } from "./AIHeroDefault";
import { IStateRollback } from "../StateRecord/IStateRollback";
import { AIAgentRecord } from "../StateRecord/AI/AIAgentRecord";
import { AICallMonster } from "./AICallMonster";
import { Constant } from "../../../../../Scripts/Utils/Constant";
import { BattleGlobal } from "../Utils/BattleGlobal";
import { AINatural } from "./AINatural";
import { AIHome } from "./AIHome";

/**
 * ai代理
 */
export class AIAgent implements IStateRollback{

    private owner:Creature;
    public ai:AIBase;

    constructor(owner:Creature) {
        this.owner = owner;

        let ainame = owner.characterDefine.AI;
        if (!ainame){
          if(owner.creatureType == CreatureType.Character &&  BattleGlobal.playingMethod == Constant.PlayingMethod.ThreeVsThree){  //英雄，默认ai，3v3走ai
            // if(owner.user.isRobot){  //机器人，走ai
              this.ai = new AIHeroDefault(owner); 
            // }
          }
          return;
        }
        switch (ainame) {
            case AIFyt.ID:  //ai防御塔 (aiAA)
                this.ai = new AIFyt(owner);
                break;
            case AIShuiJin.ID: //ai水晶 (aiAA)
                this.ai = new AIShuiJin(owner);
                break;
            case AISoldier.ID:  //ai小兵 (aiAA)
                this.ai = new AISoldier(owner);
                break;
            case AIBossPassive.ID:  //ai boss被动怪 (ai BossAAAA)
                this.ai = new AIBossPassive(owner);
                break;    
            case AICallMonster.ID:  //ai召唤怪物    (ai AAAAAA)
                this.ai = new AICallMonster(owner);
                break;
            case AINatural.ID:
                this.ai = new AINatural(owner);
                break;
            case AIHome.ID:
                this.ai = new AIHome(owner);
                break;    
        }
    }

    public LogicUpdate(frameId: number) {
      if(this.ai){
        this.ai.LogicUpdate(frameId);
      }
    }

    /**
     * 受到伤害
     * @param damage 
     * @param caster 
     */
     public DoDamage(damage: DamageInfo, caster: Creature) {
       if(this.ai){
         this.ai.DoDamage(damage, caster);
       }
     }


     /**
     * 死亡
     * @param caster 
     */
      public DoDeath(caster: Creature) {
        if(this.ai){
          this.ai.DoDeath(caster);
        }
      }

      /**
     * 回滚状态
     */
   rollback(data:AIAgentRecord):void{
    if(this.ai){
      this.ai.rollback(data.ai);
    }
  }
}