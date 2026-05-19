import { SkinnedMeshRenderer, Vec3 } from "cc";
import proto from "../../../../Proto/proto.js";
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
import { CallMonster } from "../SpawnMon/CallMonster";
import { ShapeType } from "../enums/ShapeType";

/**
 * ai召唤怪物
 */
export class AICallMonster extends AIBase{
    public static readonly ID:string = "AICallMonster";
    private searchTargetRange:number = 11;  //寻敌目标范围
    public callMonster: CallMonster;
    
    constructor(creature:Creature){
        super(creature);
        this.callMonster = this.owner.node.parent.getComponent(CallMonster);
    }

    public LogicUpdate(frameId: number) {
        super.LogicUpdate(frameId);
        if(this.owner.IsDeath){ //死亡
          return;
        }
        if(!this.owner.SkillMgr.ValidateSkillActionPlayEnd()){ //技能动作未播完
            return;
        }
        this.SearchTarget();  //查找目标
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
        if(!this.callMonster){
            return;
        }
        let moveWayNodeArr = (this.owner.teamType2 == TeamType2.Blue ? this.callMonster.blueMoveWayNodeArr : this.callMonster.redMoveWayNodeArr);
        super.InitPathWay(moveWayNodeArr);
    }

    /**
     * 寻找目标
     */
    public SearchTarget() {
        if(this.owner.IsDeath){  //死亡
            return;
        }
        let targetTeamType2 = this.owner.teamType2 == TeamType2.Blue ? TeamType2.Red : TeamType2.Blue;  //目标队伍类型

        // [PERF Pkg-N Phase 1] Grid-backed query — same conversion as
        // AISoldier.SearchTarget. Was iterating ALL creatures every tick;
        // now only those inside searchTargetRange.
        const radius = LogicRenderConvert.RenderToLogic_Value(this.searchTargetRange);
        const enemies = CreatureManager.Instance.FindUnitsInRange(
            this.owner.logicPosition.x, this.owner.logicPosition.z, radius,
            -1, this.owner.teamType2, true,
            ShapeType.circle,
            undefined, undefined, undefined,
            true,
            undefined,
            this.target,
        );

        let minLogicDis: number;
        let targetCreature: Creature = null;
        for (let i = 0; i < enemies.length; i++) {
            const c = enemies[i];
            if (c.teamType2 == targetTeamType2) {
                targetCreature = c;
                minLogicDis = Math.floor(c.dir);
                break;
            }
        }

        let inRangeSkill: Skill = null;
        if (targetCreature && minLogicDis !== undefined) {
            inRangeSkill = this.owner.SkillMgr.isExistCastRangeInSkill(this.context, minLogicDis, targetCreature);
        }
        this.targetLogicDis = minLogicDis;
        if (targetCreature && minLogicDis !== undefined) {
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