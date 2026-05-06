import { Vec3 } from "cc";
import { AIBase } from "../../AI/AIBase";
import { Creature } from "../../Enities/Creature";
import { CreatureManager } from "../../Managers/CreatureManager";
import { IStateRecord } from "../IStateRecord";
import { BattleContextRecord } from "../Models/BattleContextRecord";
import { Constant } from "../../../../../../Scripts/Utils/Constant";

export class AIBaseRecord implements IStateRecord{

    public targetId:number;  //目标id
    public inRangeSkillId:number;  //使用技能id
    public aiState_ = Constant.AIState.idle;  //ai状态
    public targetLogicDis:number;  //目标距离
    public attackedTargetId:number;  //被攻击者id

    public targetLogicVec3List: Array<Vec3> = [];  //目标逻辑位置集合
    public currentPathWayIndex: number = 0;  //正在寻路索引
    public pathWayTempVec3: Vec3 = new Vec3();   //寻路临时坐标

    public castRange:number = 0;  //防御塔、水晶 释放范围(半径)
    public lastLogicPosition = new Vec3(); //上次寻路逻辑位置
    public isChangeAngle:boolean = false; //是否改变角度
    public stopChangeAngleFrameId:number = -1;  //停止改变移动角度帧
    public changeAngle:number = 0;
    public lastSearchTargetId:number;  //最后一次搜索目标id
    public lastSkillRotateDegree:number = -1;  //上次技能旋转角度
    public Context:BattleContextRecord;
    public tantrumEndFrame:number = -1;  //暴怒结束帧
    public endDirTargetFrameId:number = -1;  //结束跟踪目标帧数
    public isAttackBoss_:boolean = false;  //是否攻击boss中
    public isMoveTargetFlag:boolean = false;  //是否向目标移动标识

    /**
     * 记录状态
     */
    record(data: AIBase): void {
        if(data.target){
            this.targetId = data.target.entityId;
        }
        if(data.inRangeSkill){
            this.inRangeSkillId = data.inRangeSkill.skillId;
        }
        this.aiState_ = data.aiState_;
        this.targetLogicDis = data.targetLogicDis;
        if(data.attackedTarget){
            this.attackedTargetId = data.attackedTarget.entityId; 
        }
        this.targetLogicVec3List = data.targetLogicVec3List;
        this.currentPathWayIndex = data.currentPathWayIndex;
        this.pathWayTempVec3 = data.pathWayTempVec3;
        this.castRange = data.castRange;
        this.lastLogicPosition = data.lastLogicPosition;
        this.isChangeAngle = data.isChangeAngle;
        this.stopChangeAngleFrameId = data.stopChangeAngleFrameId;
        this.changeAngle = data.changeAngle;
        if(data.lastSearchTarget){
            this.lastSearchTargetId = data.lastSearchTarget.entityId;
        }
        this.lastSkillRotateDegree = data.lastSkillRotateDegree;
        if(data.context){
            this.Context = new BattleContextRecord();
            this.Context.record(data.context);
        }
        this.tantrumEndFrame = data.tantrumEndFrame;
        this.endDirTargetFrameId = data.endDirTargetFrameId;
        this.isAttackBoss_ = data.isAttackBoss_;
        this.isMoveTargetFlag = data.isMoveTargetFlag;
    }

}