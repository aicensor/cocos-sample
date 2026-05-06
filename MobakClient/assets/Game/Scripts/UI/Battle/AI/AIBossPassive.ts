import { Vec3 } from "cc";
import { MathUtil } from "../../../Utils/MathUtil";
import { Creature } from "../Enities/Creature";
import { AniState } from "../enums/AniState";
import { TeamType2 } from "../enums/TeamType2";
import { CreatureManager } from "../Managers/CreatureManager";
import { Skill } from "../Models/Skill";
import { BattleGlobal } from "../Utils/BattleGlobal";
import { Constant } from "../../../../../Scripts/Utils/Constant";
import { LogicRenderConvert } from "../Utils/LogicRenderConvert";
import { AIBase } from "./AIBase";
import { DamageInfo } from "../Vo/DamageInfo";
import { BattleData } from "../Utils/BattleData";
import { CharacterManager } from "../Managers/CharacterManager";

/**
 * ai Boss被动怪
 */
export class AIBossPassive extends AIBase{
    public static readonly ID:string = "AIBossPassive";
    private huiLv:number = 30;   //空闲恢复生命率
    private tantrumTime:number = 4;  //暴怒时间(秒)

    
    constructor(creature:Creature){
        super(creature);
    }

    public LogicUpdate(frameId: number) {
        if(this.owner.IsDeath || this.owner.isTuiKaiing || this.owner.isRepeling){  //死亡或被推开或被击退
            return;
        }

        if(frameId <= this.tantrumEndFrame){  //在暴怒时间范围中
          if(frameId % 5 == 0){
            this.SearchTarget();  //查找目标
          }
        }else{
            this.attackedTarget = null;
            this.target = null;
            //设置为空闲状态
            this.aiState = Constant.AIState.idle;
        }

        if(!this.owner.SkillMgr.ValidateSkillActionPlayEnd()){ //技能动作未播完
            return;
        }
        super.LogicUpdate(frameId);
        
        if(this.aiState == Constant.AIState.idle){ //空闲
          this.IdleHandle(frameId);   //空闲处理
        }

    }

    /**
   * 受到伤害
   * @param damage 
   * @param caster 
   */
  public DoDamage(damage: DamageInfo, caster: Creature) {
    super.DoDamage(damage, caster);
    this.tantrumEndFrame = BattleData.executeFrameId + MathUtil.secondToFrame(this.tantrumTime);
  }

    /**
     * 空闲处理
     */
    private IdleHandle(frameId: number){
        //回到出生地
        let birthLogicZ = LogicRenderConvert.RenderToLogic_Value(this.owner.birthPosition.z);
        let birthLogicX = LogicRenderConvert.RenderToLogic_Value(this.owner.birthPosition.x);
        let logicDis = Math.floor(this.owner.Distance3(birthLogicX, birthLogicZ));
        if (logicDis < LogicRenderConvert.RenderToLogic_Value(0.1)) {  //到达出生地
          //旋转出生位置
          let newDegree = Math.round(this.owner.birthRotation.y);
          newDegree = BattleGlobal.AngleRangeHandle(newDegree);
          this.owner.RotateHandle(newDegree);
          //播放空闲动画
          this.owner.SetAnim(AniState.Idle, true);  
        }else{ //移动到出生地
            let newDegree = Math.round(MathUtil.GetAngle(birthLogicZ - this.owner.logicPosition.z, birthLogicX - this.owner.logicPosition.x));
            newDegree = BattleGlobal.AngleRangeHandle(newDegree);
            // console.log('degree='+degree+'，newDegree='+newDegree)
            this.owner.RotateHandle(newDegree);
            this.owner.Move(newDegree, this.owner.attributes.Speed.toNumber(), undefined, undefined, true);
            //播放移动动画
            this.owner.SetAnim(AniState.Move, true);
        }
        //恢复玩家血量
        if(frameId % BattleGlobal.huiHpFrameNum == 0){
          //开始回血
          this.owner.attributes.RestoreHp(this.huiLv);
        }
    }

    /**
     * 寻找目标
     */
    public SearchTarget() {
        if(this.owner.IsDeath){  //死亡
            return;
        }
        let logicDis: number;  //距离
        let targetCreature: Creature = null;   //目标生物
        let inRangeSkill:Skill = null;  //在技能释放范围中        
        if(this.attackedTarget && !this.attackedTarget.IsDeath && 
           this.attackedTarget.battleAttribute.StealthCount < 1){  //攻击目标，存在判断是否在技能攻击范围中
            targetCreature = this.attackedTarget;
            logicDis = Math.floor(MathUtil.GetDistance(this.owner.logicPosition.x, this.owner.logicPosition.z, targetCreature.logicPosition.x, targetCreature.logicPosition.z));
            inRangeSkill = this.owner.SkillMgr.isExistCastRangeInSkill(this.context, logicDis, targetCreature);  
        }
        if(!inRangeSkill){  //攻击目标不在节能攻击范围中，查找最近的目标
            logicDis = -1;
            targetCreature = null;
          //遍历所有英雄
          let characterList = CharacterManager.Instance.characterList;
          for (let creature of characterList) {
            if (creature.IsDeath) {  //死亡
                continue;
            }
            if(creature.battleAttribute.StealthCount > 0){  //查找目标，已经隐身
                continue;
            }
            if(this.attackedTarget && creature.entityId == this.attackedTarget.entityId){  //目标是攻击目标
                continue;
            }
            let minLogicDis = Math.floor(MathUtil.GetDistance(this.owner.logicPosition.x, this.owner.logicPosition.z, creature.logicPosition.x, creature.logicPosition.z));
            if(logicDis == -1 || minLogicDis < logicDis){
                logicDis = minLogicDis;
                targetCreature = creature;
            }                        
          } 
          if(targetCreature){
            inRangeSkill = this.owner.SkillMgr.isExistCastRangeInSkill(this.context, logicDis, targetCreature);  
          }
        //   console.log('AIBossPassive 查找最近的目标='+(targetCreature ? targetCreature.characterDefine.Name : ''))
        }else{
        //   console.log('AIBossPassive 被攻击目标存在='+this.attackedTarget.characterDefine.Name)
        }

        this.targetLogicDis = logicDis;
        if(targetCreature && inRangeSkill){  //在寻敌范围中，存在可用技能
            this.SetTarget(targetCreature, inRangeSkill);
            //设置为战斗状态
            this.aiState = Constant.AIState.fight;  
        }else{            
            this.attackedTarget = null;
            this.target = null;
            //设置为空闲状态
            this.aiState = Constant.AIState.idle;
        }
    }

}