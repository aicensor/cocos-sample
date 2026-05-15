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
import { HashMap } from "../../../../../../Scripts/Utils/HashMap";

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

       // [DESYNC-FIX] Fields that drive DoHit / DoHitHandle branching and damage logic.
       // Without these, a skill that is mid-flight at rollback time can be replayed
       // through a different code path on the reloaded client, producing the
       // "same RNG seed, different frame, different call site" pattern seen in
       // the rngTrace dumps (DoHit vs DoHitHandle off-by-one-frame).
       public CastTargetStr:string;                                  // branch discriminator in DoHit (line 841) and DoHitHandle (line 1085)
       public useSingleDamage:boolean = false;                       // branch discriminator in DoHitHandle (line 1086)
       public multipleBulletSkillHitMap:HashMap = new HashMap();     // read in DoHitHandle (line 1087)
       public continuousHitTimes:number = 0;                         // multiple-tower-damage hit counter
       public lastHitCharacterEntityId:number = -1;                  // multiple-tower-damage target tracker
       public skillLv:number = 0;                                    // affects getValueBySkillLv damage calc
       public ChildAttackSkillStatus:SkillStatus = undefined;        // child-skill state machine
       public AttackSkillLifeTime:number = 0;                        // cast-on-attack lifecycle timer
       public stackCount:number = undefined;                         // skill stack count
       public stackRemainCd:number = 0;                              // stack remain cooldown
       public stackExpireCd:number = 0;                              // stack expire cooldown
       public stackAddedSkillID:number;                              // recharged-skill id linkage
       public isMainSkill:boolean = false;                           // main-skill flag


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
        // [DESYNC-FIX] Defensive: clear before refill. In the current
        // StateHandleManager flow each frame allocates a fresh SkillRecord
        // so this is a no-op today, but mirroring the symmetric clear in
        // Skill.rollback() guarantees we never reintroduce the
        // "bullets accumulate on every save" bug if the allocation
        // strategy ever changes (e.g., a record pool).
        this.Bullets.length = 0;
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

        // [DESYNC-FIX] Capture the fields that DoHit / DoHitHandle branch on.
        // multipleBulletSkillHitMap and useSingleDamage are private on Skill; access via bracket form.
        this.CastTargetStr = data.CastTargetStr;
        this.useSingleDamage = (data as any).useSingleDamage;
        this.multipleBulletSkillHitMap = (data as any).multipleBulletSkillHitMap;
        this.continuousHitTimes = data.continuousHitTimes;
        this.lastHitCharacterEntityId = data.lastHitCharacterEntityId;
        this.skillLv = data.skillLv;
        this.ChildAttackSkillStatus = data.ChildAttackSkillStatus;
        this.AttackSkillLifeTime = data.AttackSkillLifeTime;
        this.stackCount = data.stackCount;
        this.stackRemainCd = (data as any).stackRemainCd;
        this.stackExpireCd = (data as any).stackExpireCd;
        this.stackAddedSkillID = data.stackAddedSkillID;
        this.isMainSkill = (data as any).isMainSkill;
    }

}
