import { Vec3 } from "cc";
import { Creature } from "../../Enities/Creature";
import { SkillResult } from "../../enums/SkillResult";
import { CreatureManager } from "../../Managers/CreatureManager";
import { BattleContext } from "../../Models/BattleContext";
import { IStateRecord } from "../IStateRecord";

export class BattleContextRecord implements IStateRecord{

        public skillId:number; //技能id
        public targetId:number;  //目标根据ai自动搜索范围中的
        public logicPositionX:number;  //x位置
        public logicPositionZ:number;  //z位置

        public Result:SkillResult;
        public dirDegree:number = 0;  //方向性技能角度
        public isPlaySkillAnim:boolean = true;  //是否播放技能动画
        public isSubSkill:boolean = false; //是否为子技能
        public isImmRotate = false;  //是否立即旋转
        public isPriorityHitTarget = false; //是否优先伤害目标
        public isDisplacementStop:boolean  = false; //是否位移碰到敌人停止



    /**
     * 记录状态
     */
    record(data: BattleContext): void {
        if(data.skill){
            this.skillId = data.skill.skillId;
        }
        if(data.Target){
            this.targetId = data.Target.entityId;
        }
        this.logicPositionX = data.logicPositionX;
        this.logicPositionZ = data.logicPositionZ;
        this.Result = data.Result;
        this.dirDegree = data.dirDegree;
        this.isPlaySkillAnim = data.isPlaySkillAnim;
        this.isSubSkill = data.isSubSkill;
        this.isImmRotate = data.isImmRotate;
        this.isPriorityHitTarget = data.isPriorityHitTarget;
        this.isDisplacementStop = data.isDisplacementStop;
    }


}