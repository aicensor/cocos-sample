import { SkillDefine } from "../../../../Data/SkillDefine";
import { Creature } from "../../Enities/Creature";
import { SkillStatus } from "../../enums/SkillStatus";
import { BattleContext } from "../../Models/BattleContext";
import { Skill } from "../../Models/Skill";
import { IStateRecord } from "../IStateRecord";
import { BattleContextRecord } from "./BattleContextRecord";
import { BulletRecord } from "./BulletRecord";
import { CreatureRecord } from "../Enities/CreatureRecord";
import { Bullet } from "../../Models/Bullet";
import { CreatureManager } from "../../Managers/CreatureManager";

export class SkillRecord implements IStateRecord{

        public skillId:number;
        public Status:SkillStatus=SkillStatus.None;
        public cd:number = 0;

        public castingTime:number = 0;
        public skillTime:number = 0;
        public Hit:number = 0;
        public frameId:number;  //当前逻辑帧
        public actionTime:number = 0;  //动作时间

       public Bullets = new Array<BulletRecord>();
       public isDurationEnd:boolean = false;  //持续性技能是否执行结束
       public isBreakingHiddenNormalSkillCrit = false;  //是否破隐普攻必定暴击
       public isStopCasting:boolean = false;  //是否停止施法
       public lastSearchCreatureArr:Array<number> = null;  //技能最后搜索到目标集合
       public peopleNum:number = 0;  //伤害人数
       public Context:BattleContextRecord;


    /**
     * 记录状态
     */
    record(data: Skill): void {
        this.skillId = data.skillId;
        this.Status = data.Status;
        this.cd = data.cd;
        this.castingTime = data.castingTime;
        this.skillTime = data.skillTime;
        this.Hit = data.Hit;
        this.frameId = data.frameId;
        this.actionTime = data.actionTime;
        for(let bullet of data.Bullets){
            let bulletRecord = new BulletRecord();
            bulletRecord.record(bullet);
            this.Bullets.push(bulletRecord);
        }
        this.isDurationEnd = data.isDurationEnd;
        this.isBreakingHiddenNormalSkillCrit = data.isBreakingHiddenNormalSkillCrit;
        this.isStopCasting = data.isStopCasting;

        //技能最后搜索到目标集合
        if(data.lastSearchCreatureArr){
            this.lastSearchCreatureArr = [];
            for(let c of data.lastSearchCreatureArr){
                this.lastSearchCreatureArr.push(c.entityId);
            }
        }

        this.peopleNum = data.peopleNum;
        if(data.Context){
            this.Context = new BattleContextRecord();
            this.Context.record(data.Context);
        }
    }

}