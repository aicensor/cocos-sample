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
        let minLogicDis: number;  //最小距离
        let targetCreature: Creature = null;   //目标生物
        let inRangeSkill:Skill = null;  //在技能释放范围中
        //遍历所有生物
        let creatureMap = CreatureManager.Instance.creatureMap;
        let creatureData = creatureMap.data;
        for (let entityId in creatureData) {
            let creature = creatureMap.get(entityId) as Creature;
            if (!creature.IsDeath && creature.teamType2 == targetTeamType2) {  //未死亡是目标队伍类型
                if(creature.battleAttribute.StealthCount > 0){  //查找目标，已经隐身
                    continue;
                }
                let logicDis = Math.floor(MathUtil.GetDistance(this.owner.logicPosition.x, this.owner.logicPosition.z, creature.logicPosition.x, creature.logicPosition.z));
                if(this.target && creature.entityId == this.target.entityId){  //已存在目标
                    minLogicDis = logicDis;
                    targetCreature = creature;
                    break;
                }else if (!minLogicDis || logicDis < minLogicDis) {
                    minLogicDis = logicDis;
                    targetCreature = creature;
                }
            }
        }
        if(targetCreature && minLogicDis){  //根据最近目标的距离，查找技能
            inRangeSkill = this.owner.SkillMgr.isExistCastRangeInSkill(this.context, minLogicDis, targetCreature);  
        }
        this.targetLogicDis = minLogicDis;
        if(targetCreature && minLogicDis && minLogicDis < LogicRenderConvert.RenderToLogic_Value(this.searchTargetRange)){  //在寻敌范围中
            this.SetTarget(targetCreature, inRangeSkill);
            if(inRangeSkill){  //存在可用技能
              //设置为战斗状态
              this.aiState = Constant.AIState.fight;  
            }else{
              //设置为向目标敌人移动状态
              this.aiState = Constant.AIState.targetMove;  
            }
        }else{
            //设置为寻路状态
            this.target = null;
            this.aiState = Constant.AIState.pathWay;
        }
    }
}