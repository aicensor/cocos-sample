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
import { Skill } from "../Models/Skill";
import { LogicRenderConvert } from "../Utils/LogicRenderConvert";
import { BattleContext } from "../Models/BattleContext";
import { MathUtil } from "../../../Utils/MathUtil";
import { BattleGlobal } from "../Utils/BattleGlobal";

/**
 * ai英雄技能向目标移动
 */
export class AIHeroSkillMoveTarget extends AIBase{
    
    private searchTargetAddRange:number = 3;  //搜索目标增加的范围
    private maxCastRangeLogic:number = 0;  //普攻最大释放范围逻辑值

    constructor(creature:Creature){
        super(creature);
    }

    public LogicUpdate(frameId: number) {
      if(this.isMoveTargetFlag){
        let isMoveEndFlag;
        if(this.inRangeSkill.Define.ExternalRadius) {
          isMoveEndFlag = super.DirTargetMove(undefined, undefined, this.maxCastRangeLogic - LogicRenderConvert.RenderToLogic_Value(this.inRangeSkill.Define.ExternalRadius) * 1.2);
        } else {
          isMoveEndFlag = super.DirTargetMove(undefined, undefined, this.maxCastRangeLogic);
        }
        // [PERF Pkg-A] Stripped per-frame "isMoveEndFlag" diagnostic — this
        // fired every frame any AI was in a "move to skill cast position"
        // state, costing argument coercion + IPC if devtools was attached.
        if(isMoveEndFlag){  //移动结束
          if(this.owner.lastSkillRotateAngle != -1){
            this.context.dirDegree = this.owner.lastSkillRotateAngle;
          }         
          this.isMoveTargetFlag = false;
          this.owner.CastSkill(this.context, this.inRangeSkill);
        }
      }
    }

    /**
     * 搜索范围目标
     * @returns 是否ai移动到怪物
     */
    public SearchRangeTarget(context: BattleContext, skill: Skill):boolean{
      this.isMoveTargetFlag = false;
      if(skill.Define.IsSearchRangeOutsideTarget){  //释放时搜索范围外的目标
        if (skill.Define.ChildSkillIdOnAttack && skill.AttackSkillLifeTime <= 0) {
          return false;
        }
        let castRange = skill.Define.CastRange;
        if(castRange){  //存在释放范围
          let logicCastRange = LogicRenderConvert.RenderToLogic_Value(castRange);

          if(skill.Define.ExternalRadius) {
            logicCastRange  += LogicRenderConvert.RenderToLogic_Value(skill.Define.ExternalRadius);
          }

          let creatureArr = this.GetRangeTargetList(logicCastRange);
          let creature;

          if (context.Target && context.Target.entityId !== undefined) {
              creature = creatureArr.find(element => element.entityId === context.Target.entityId);
          }

          if(creatureArr.length < 1){  //攻击范围中不存在目标，则让攻击范围加上目标增加的范围
            creatureArr = this.GetRangeTargetList(logicCastRange + LogicRenderConvert.RenderToLogic_Value(this.searchTargetAddRange));
            if(creatureArr.length > 0){  //存在目标
              this.target = creature || (creatureArr && creatureArr.length > 0 ? creatureArr[0] : null);
              this.context = context;
              context.Target = this.target;
              this.inRangeSkill = skill;
              this.maxCastRangeLogic = logicCastRange;
              this.isMoveTargetFlag = true;           
            }
          } else {
            context.Target= creature || (creatureArr && creatureArr.length > 0 ? creatureArr[0] : null);
            if(skill.Define.ExternalRadius) {
              this.target = creature || (creatureArr && creatureArr.length > 0 ? creatureArr[0] : null);
              this.context = context;
              this.inRangeSkill = skill;
              this.maxCastRangeLogic = logicCastRange;
              this.isMoveTargetFlag = true;
            }
          }
        }
      }     
      return this.isMoveTargetFlag;
    }

}
