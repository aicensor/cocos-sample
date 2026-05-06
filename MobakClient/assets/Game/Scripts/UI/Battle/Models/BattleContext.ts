// import { Battle } from "./Battle";
import { Creature } from "../Enities/Creature";
import { Vec3 } from "cc";
import { SkillResult } from "../enums/SkillResult";
import { CreatureManager } from "../Managers/CreatureManager";
import { Skill } from "./Skill";
import { IStateRollback } from "../StateRecord/IStateRollback";
import { BattleContextRecord } from "../StateRecord/Models/BattleContextRecord";

export class BattleContext implements IStateRollback{
        public skill:Skill;
        public Caster:Creature;

        public Target:Creature; //目标根据ai自动搜索范围中的
        public logicPositionX:number;  //x位置
        public logicPositionZ:number;  //z位置

        public Result:SkillResult;
        public dirDegree:number = 0;  //方向性技能角度
        public isPlaySkillAnim:boolean = true;  //是否播放技能动画
        public isSubSkill:boolean = false; //是否为子技能
        public isImmRotate = false;  //是否立即旋转
        public isPriorityHitTarget = false; //是否优先伤害目标
        public isDisplacementStop:boolean  = false; //是否位移碰到敌人停止


       constructor(skill:Skill, Caster:Creature){
           this.skill = skill;
           this.Caster = Caster;
       }

    /**
     * 回滚状态
     */
     rollback(data: BattleContextRecord): void {
        if(data.targetId){
            let targetCreature = CreatureManager.Instance.GetCreature(data.targetId);
            this.Target = targetCreature;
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