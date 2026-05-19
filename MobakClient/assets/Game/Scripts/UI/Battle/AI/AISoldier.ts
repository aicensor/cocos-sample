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
        let targetTeamType2 = this.owner.teamType2 == TeamType2.Blue ? TeamType2.Red : TeamType2.Blue;  //目标队伍类型

        // [PERF Pkg-N Phase 1] Was: `for (entityId in creatureMap.data)` —
        // iterates ALL creatures, every minion, every logic frame. With
        // ~60 minions × ~85 creatures = ~5100 iterations/frame just for
        // soldier target picking. CLAUDE.md also bans for-in on
        // non-array objects for determinism.
        //
        // Now: spatial grid-backed query. Only checks creatures whose
        // grid cells overlap the searchTargetRange circle. Same
        // semantics — death/team/stealth filters preserved, existing
        // target still "sticky" via priorityHitTarget — but with
        // sub-millisecond cost per call instead of ~1 ms.
        const radius = LogicRenderConvert.RenderToLogic_Value(this.searchTargetRange);
        const enemies = CreatureManager.Instance.FindUnitsInRange(
            this.owner.logicPosition.x, this.owner.logicPosition.z, radius,
            -1,                              // unlimited count
            this.owner.teamType2,             // FindUnitsInRange returns NON-my-team
            true,                             // isDirOrder = distance-sorted
            ShapeType.circle,
            undefined, undefined, undefined,  // width/height/angle (rect query only)
            true,                             // isHeroFirst
            undefined,                        // buffType
            this.target,                      // priorityHitTarget — keeps target sticky
        );

        let minLogicDis: number;
        let targetCreature: Creature = null;
        // Filter to OPPOSITE team only (FindUnitsInRange would also return
        // Neutral team creatures; AISoldier should not target jungle).
        for (let i = 0; i < enemies.length; i++) {
            const c = enemies[i];
            if (c.teamType2 == targetTeamType2) {
                targetCreature = c;
                minLogicDis = Math.floor(c.dir);   // c.dir set by FindUnitsInRange
                break;
            }
        }

        let inRangeSkill: Skill = null;
        if (targetCreature && minLogicDis !== undefined) {
            inRangeSkill = this.owner.SkillMgr.isExistCastRangeInSkill(this.context, minLogicDis, targetCreature);
        }
        this.targetLogicDis = minLogicDis;
        if (targetCreature && minLogicDis !== undefined) {
            // Already pre-filtered by searchTargetRange via grid query.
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