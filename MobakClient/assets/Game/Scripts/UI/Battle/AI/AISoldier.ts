import { SkinnedMeshRenderer, Vec3 } from "cc";
import proto from "../../../../Proto/proto.js";
import { MathUtil } from "../../../Utils/MathUtil";
import { Creature } from "../Enities/Creature";
import { AniState } from "../enums/AniState";
import { ShapeType } from "../enums/ShapeType";
import { TeamType2 } from "../enums/TeamType2";
import { CreatureManager } from "../Managers/CreatureManager";
import { Skill } from "../Models/Skill";
import { BattleGlobal } from "../Utils/BattleGlobal";
import { Constant } from "../../../../../Scripts/Utils/Constant";
import { LogicRenderConvert } from "../Utils/LogicRenderConvert";
import { AIBase } from "./AIBase";
import { AITickStripeOpt } from "../Utils/AITickStripeOpt";

/**
 * ai小兵
 */
export class AISoldier extends AIBase{
    public static readonly ID:string = "AISoldier";
    private searchTargetRange:number = 4;  //寻敌目标范围

    
    constructor(creature:Creature){
        super(creature);
    }

    public LogicUpdate(frameId: number) {
        super.LogicUpdate(frameId);
        if(this.owner.IsDeath){ //死亡
          return;
        }
        if(!this.owner.SkillMgr.ValidateSkillActionPlayEnd()){ //技能动作未播完
            return;
        }
        // [PERF Pkg-P] Stripe the heavy target search. When the package
        // is off (default) or STRIPE_COUNT == 1, this gate is a no-op
        // and SearchTarget runs every tick exactly like before. When
        // striped, the action dispatch below keeps running every tick
        // using the cached this.target / this.aiState — so movement,
        // attack execution, and animation are unaffected.
        if (AITickStripeOpt.shouldRunHeavy(this.owner.entityId, frameId)) {
            this.SearchTarget();  //查找目标
        }
        if(this.aiState == Constant.AIState.pathWay){  //寻路
          this.PathWay();  //寻路
        }else if(this.aiState == Constant.AIState.targetMove){ //向敌人移动
          super.DirTargetMove(4, 25);  //向目标移动
        }

    }

    /**
     * 切换ai方法
     */
     public AiChange(){
        super.AiChange(); 
        if(this.aiState == Constant.AIState.pathWay){  //寻路
          //初始化寻路
          this.InitPathWay();  
        }
      }
  
    /**
     * 初始化寻路
     */
    public InitPathWay(){
        if(!this.spawn){
            return;
        }
        let moveWayNodeArr = this.spawn.moveWayNodeArr;
        super.InitPathWay(moveWayNodeArr);
        super.pathWayAfter();
    }

    /**
     * 寻找目标
     */
    public SearchTarget() {
        if(this.owner.IsDeath){  //死亡
            return;
        }
        let targetTeamType2 = this.owner.teamType2 == TeamType2.Blue ? TeamType2.Red : TeamType2.Blue;
        let minLogicDis: number;
        let targetCreature: Creature = null;
        let inRangeSkill: Skill = null;

        // [PERF Pkg-N Phase 1 v2] Was: for-in over creatureMap.data
        // (determinism ban + per-AI overhead). Tried FindUnitsInRange
        // first but its per-call overhead (576-cell grid iteration +
        // sort + alloc) was net-slower than the original for 80 AIs
        // doing tiny queries each frame. Reverted to a direct
        // orderedCreatureList walk: kills the for-in determinism
        // risk, same iteration count as original (~85 creatures),
        // no per-call allocations.
        const list = CreatureManager.Instance.orderedCreatureList;
        const myX = this.owner.logicPosition.x;
        const myZ = this.owner.logicPosition.z;
        for (let i = 0; i < list.length; i++) {
            const creature = list[i];
            if (!creature.IsDeath && creature.teamType2 == targetTeamType2) {
                if (creature.battleAttribute.StealthCount > 0) continue;
                const logicDis = Math.floor(MathUtil.GetDistance(myX, myZ, creature.logicPosition.x, creature.logicPosition.z));
                if (this.target && creature.entityId == this.target.entityId) {
                    minLogicDis = logicDis;
                    targetCreature = creature;
                    break;
                } else if (minLogicDis === undefined || logicDis < minLogicDis) {
                    minLogicDis = logicDis;
                    targetCreature = creature;
                }
            }
        }
        if (targetCreature && minLogicDis !== undefined) {
            inRangeSkill = this.owner.SkillMgr.isExistCastRangeInSkill(this.context, minLogicDis, targetCreature);
        }
        this.targetLogicDis = minLogicDis;
        if (targetCreature && minLogicDis !== undefined && minLogicDis < LogicRenderConvert.RenderToLogic_Value(this.searchTargetRange)) {
            this.SetTarget(targetCreature, inRangeSkill);
            if (inRangeSkill) {
              this.aiState = Constant.AIState.fight;
            } else {
              this.aiState = Constant.AIState.targetMove;
            }
        } else {
            this.target = null;
            this.aiState = Constant.AIState.pathWay;
        }
    }
}