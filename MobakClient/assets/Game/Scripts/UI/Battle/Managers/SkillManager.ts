import { Creature } from "../Enities/Creature";
import { Skill } from "../Models/Skill";
import { DataManager } from "../../../Managers/DataManager";
import { SkillType } from "../enums/SkillType";
import { SkillStatus } from "../enums/SkillStatus";
import { SkillDefine } from "../../../Data/SkillDefine";
import { CreatureType } from "../enums/CreatureType";
import { BattleContext } from "../Models/BattleContext";
import { SkillResult } from "../enums/SkillResult";
import { LogicRenderConvert } from "../Utils/LogicRenderConvert";
import { AniState } from "../enums/AniState";
import { Node } from "cc";
import { IStateRollback } from "../StateRecord/IStateRollback";
import { SkillManagerRecord } from "../StateRecord/Managers/SkillManagerRecord";
import { EventManager } from "../../Common/Event/EventManager";
import { EventType } from "../../Common/Event/EventType";
import { User } from "../../../Models/User";
import { OptType } from "../enums/OptType";
import { BattleData } from "../Utils/BattleData";
import { SkillStackRechargeCondition } from "../enums/SkillStackRechargeCondition";

export class SkillManager implements IStateRollback{
    public Owner: Creature;
    public NormalSkill: Skill;

    public Skills: Array<Skill> = [];
    public HeroSkills : Array<Skill> = [];
    // public SkillLvs: Array<number> = [];

    // public Infos:Array<number> = [];

    public constructor(owner: Creature) {
        this.Owner = owner;
        this.InitSkills();
    }

    private InitSkills() {
        this.Skills = [];
        // this.SkillLvs = [0, 0, 0, 0];
        // this.Infos = [];

        //生物拥有技能
        let skillMap = DataManager.Instance.skills[this.Owner.characterDefine.ID];
        for (var skillId in skillMap) {
            let define = skillMap[skillId];
            if (define.SegmentsNum && define.SegmentsNum > 1) {
                continue;
            }
            // console.log(JSON.stringify(define))

            // this.Infos.push(define.ID);
            let skill = new Skill(define, this.Owner);
            if (define.Type && define.Type.toString() == SkillType[SkillType.Normal] && (!skill.Define.SegmentsNum || skill.Define.SegmentsNum == 1))  //普通技能、不存在段数或者段数为1
            {
                this.NormalSkill = skill;
            }
            this.AddSkill(skill);
        }

        //角色公共技能
        if (this.Owner.creatureType == CreatureType.Character) {
            //回城
            let commonSkillMap = DataManager.Instance.skills[0];
            // console.log('commonSkillMap=', commonSkillMap)
            for (var skillId in commonSkillMap) {
                let define = commonSkillMap[skillId];
                let skill = new Skill(define, this.Owner);
                this.AddSkill(skill);
            }

            //ai自动
            let aiCommonSkillMap = DataManager.Instance.skills[-1];
            for (var skillId in aiCommonSkillMap) {
                let define = aiCommonSkillMap[skillId];
                let skill = new Skill(define, this.Owner);
                this.AddSkill(skill);
            }

            // init relations between skills
            for (let i = 0; i < this.Skills.length; i++) {
                let skill = this.Skills[i];
                if (skill.Define.IsStackType) {
                    switch( skill.Define.StackRechargeCondition.toString() ) {
                        case SkillStackRechargeCondition[SkillStackRechargeCondition.Attack] :
                            let attackSkills = this.GetAttackSkills();
                            for (let j = 0; j < attackSkills.length; j++) {
                                let attackSkill = attackSkills[j] as Skill;
                                attackSkill.stackAddedSkillID = skill.Define.ID;
                                console.log('stack skill - init relations - rechargedSkillID : ', skill.Define.ID, ' casterSkillID : ', attackSkill.Define.ID);
                            }
                            break;
                        default :
                            break;
                    }
                }
                
            }

        }

    }

    private AddSkill(skill: Skill) {
        this.Skills.push(skill);
    }

    public GetSkillById(skillId: number): Skill {
        for (let i = 0; i < this.Skills.length; i++) {
            if (this.Skills[i].skillId == skillId)
                return this.Skills[i];
        }
        return null;
    }

    public GetSkillByType(skillType: String): Skill {
        for (let i = 0; i < this.Skills.length; i++) {
            if (this.Skills[i].Define?.Type?.toString() == skillType)
                return this.Skills[i];
        }
        return null;
    }

    public GetAttackSkills() {
        let attackSkills = [];
        for (let i = 0; i < this.Skills.length; i++) {
            let skill = this.Skills[i];
            if (skill.Define?.Type?.toString() == SkillType[SkillType.Normal]) {
                attackSkills.push(skill);
            }
        }
        return attackSkills;
    }

    public GetMainSkills() {
        let skills = [];
        for (let i = 0; i < this.Skills.length; i++) {
            let skill = this.Skills[i];
            if (skill.Define?.Type?.toString() == SkillType[SkillType.Skill1] ||
                skill.Define?.Type?.toString() == SkillType[SkillType.Skill2] ||
                skill.Define?.Type?.toString() == SkillType[SkillType.Skill3] ||
                skill.Define?.Type?.toString() == SkillType[SkillType.Skill4]) {
                skills.push(skill);
            }
        }
        return skills;
    }

    /**
     * 效验技能动作是否播完
     */
    public ValidateSkillActionPlayEnd(isValidateMove: boolean = false): boolean {
        for (let i = 0; i < this.Skills.length; i++) {
            let skill = this.Skills[i];
            if ((!isValidateMove && skill.actionTime > 0) || (isValidateMove && skill.actionTime > 0 && !skill.Define.isCanMove && !skill.Define.isCanRotate)) {  //未播完，不能移动
                return false;
            }
        }
        return true;
    }


    /**
     * 获取释放中只能旋转的技能
     */
    public GetSkillCastIsOnlyRotate(): Skill {
        for (let i = 0; i < this.Skills.length; i++) {
            let skill = this.Skills[i];
            if (skill.actionTime > 0 && !skill.Define.isCanMove && skill.Define.isCanRotate) {  //技能释放中不能移动只能旋转
                return skill;
            }
        }
        return null;
    }

    /**
     * 获取释放中能移动的技能
     */
    public GetSkillPlayingCanMoveNoChangeAni(): Skill {
        for (let i = 0; i < this.Skills.length; i++) {
            let skill = this.Skills[i];
            if (skill.actionTime > 0 && skill.Define.isCanMove) {  //未播完，能移动
                return skill;
            }
        }
        return null;
    }

    public LogicUpdate(frameId: number) {
        for (let i = 0; i < this.Skills.length; i++) {
            this.Skills[i].LogicUpdate(frameId);
        }
    }

    public update() {
        for (let i = 0; i < this.Skills.length; i++) {
            this.Skills[i].update();
        }
    }

    /**
     * 获取技能根据技能id、段数
     * @param skillId 技能id
     * @param SegmentsNum 段数
     */
    public GetSkillBySkillIdSegmentsNum(skillId: number, SegmentsNum: number): SkillDefine {
        let skillMap = DataManager.Instance.skills[this.Owner.characterDefine.ID];
        for (let key in skillMap) {
            let skillDefine = skillMap[key];
            if (skillDefine.ParentSkillId == skillId && skillDefine.SegmentsNum == SegmentsNum) {
                return skillDefine;
            }
        }
        return null;
    }

    /**
     * 效验是否存在显示残影技能
     */
    public IsExistShowGhostSkill(): boolean {
        for (let i = 0; i < this.Skills.length; i++) {
            let skill = this.Skills[i];
            let buffArr = skill.Define.Buff;
            if (buffArr && buffArr.length > 0) {
                for (let j = 0; j < buffArr.length; j++) {
                    let buffId = buffArr[j];
                    let buffDefine = DataManager.Instance.buffs[buffId];
                    if ( buffDefine && buffDefine.isShowGhost) { //存在显示残影
                        return true;
                    }
                }
            }
        }
        return false;
    }

    /**
     * ai查询施法距离存在技能范围中
     * @param logicDis 
     */
     public isExistCastRangeInSkill(context: BattleContext, logicDis:number, targetCreature: Creature):Skill{
        let skillResult:Skill = null;
        for (var skill of this.Skills) {
            if(logicDis <= LogicRenderConvert.RenderToLogic_Value(skill.Define.CastRange + targetCreature.characterDefine.Radius)){  //在释放范围中
                skillResult = skill;
                var result = skill.CanCast(context);
                if (result == SkillResult.Ok){  //优先返回可释放技能
                    return skill;
                }
            }
        }
        return skillResult;
    }

    /**
     * ai查询施法距离存在技能范围中
     * @param logicDis 
     */
    public heroUseIsExistCastRangeInSkill(context: BattleContext, logicDis:number, targetCreature: Creature, isNormalFlag:boolean = false):Skill{
        let skillResult:Skill = null;

        for (var skill of this.Skills) {
            if(!skill.Define.Type || skill.Define.Type.toString() == SkillType[SkillType.HuiCheng]
              || skill.Define.Type.toString() == SkillType[SkillType.ZiDong]
              || skill.Define.aiAttackIsNoCast){  //子技能或回城技能或攻击时不释放
              continue;
            }
            if(isNormalFlag && skill.skillId != this.NormalSkill.skillId){  // AAAAAA AAAA.
                continue;
            }
            if(!skill.Define.CastRange || logicDis <= LogicRenderConvert.RenderToLogic_Value(skill.Define.CastRange + targetCreature.characterDefine.Radius)){  //在释放范围中
                // skillResult = skill;
                context.skill = skill;
                context.Target = targetCreature;
                context.logicPositionX = targetCreature.logicPosition.x;
                context.logicPositionZ = targetCreature.logicPosition.z;
                var result = skill.CanCast(context);
                if (result == SkillResult.Ok){  //优先返回可释放技能
                    // iro : origin code A logicA AAAA AA AAA.
                    // if(!isNormalFlag && skill.Define.Type.toString() == SkillType[SkillType.Normal]){
                    //     skillResult = skill;
                    //     continue;
                    // }
                    return skill;
                }
            }
            if (skill.Status == SkillStatus.WaitingClickAttackBtn
                || (skill.Status == SkillStatus.Running && skill.Define.ChildSkillIdOnAttack) ) {
                let childSkill = this.GetSkillById(skill.Define.ChildSkillIdOnAttack);
                var result = childSkill.CanCast(context);
                if (result == SkillResult.Ok){  //优先返回可释放技能
                    // iro : origin code A logicA AAAA AA AAA.
                    // if(!isNormalFlag && skill.Define.Type.toString() == SkillType[SkillType.Normal]){
                    //     skillResult = skill;
                    //     continue;
                    // }
                    return childSkill;
                }
            }
        }
        return skillResult;
    }

    /**
     * ai查询最大施法范围
     */
    public queryMaxCastRange():number{
      let maxCastRange: number;  //最大施法距离
      for (var skill of this.Skills) {
        if(!skill.Define.Type || skill.Define.Type.toString() == SkillType[SkillType.HuiCheng]
          || skill.Define.Type.toString() == SkillType[SkillType.ZiDong]
          || skill.Define.aiAttackIsNoCast){  //子技能或回城技能或攻击时不释放
            continue;
        }
        let castRange = skill.Define.CastRange;
        if (castRange > 10) continue;   // don't query global range skill like ashe skill4(AAA)
        if (!maxCastRange || (castRange && castRange > maxCastRange)) {
            maxCastRange = castRange;
        }
      }
      return maxCastRange;  
    }

    /**
     * 查询逃跑时可释放技能
     */
     public queryAiEscapeCastSkill():Skill{
        for (var skill of this.Skills) {
          if(skill.Define.aiEscapeIsCast){  //ai逃跑时释放
            return skill;
          }
        }
        return null;
    }

    /**
     * 获取第一个技能
     * @returns 
     */
    public getOneSkill():Skill{
        if(this.Skills.length > 0) {
            return this.Skills[0];
        }
        return null;
    }


    /**
     * 根据动画名称查下技能
     * @param aniState 
     * @returns 
     */
    public getSkillByAniState(aniState:AniState):Skill{
        let skillResult:Skill = null;
        for (let skill of this.Skills) {
            if(skill.Define.SkillAnim && aniState && skill.Define.SkillAnim == AniState[aniState]){
                skillResult = skill;
                break;
            }
        }
        return skillResult;
    }

    /**
     * 设置技能特效节点
     * @param aniState 
     * @param effectNode 
     */
    public setSkillEffectNode(aniState:AniState, effectNode:Node){
        let skill = this.getSkillByAniState(aniState);
        if(skill){
            skill.effectNode = effectNode;
        }
    }

    /**
     * 死亡技能中断
     */
    public deathSkillInterrupt(){
        for (let skill of this.Skills) {
            if(skill.Define.DeathIsInterrupt){  
                skill.SkillInterruptHandle();
            }
        }
    }

    public RefreshUI() {
        if (this.Owner.user.id == User.Instance.user.id) {
            let upgradeableSkillIds = this.getUpgradeableSkillIds();
            EventManager.Instance.dispatch(EventType.OnLvUpRefreshUI, upgradeableSkillIds);
        }
    }

    public SendSkillLvUpRequset(id : number) {
        let success = false;
        let skillType = 'Skill' + id;
        let skill = this.GetSkillByType(skillType);

        if (skill) {
            if (id == 4) {  // if it is ultimate skill
                if (skill.skillLv >= 3) {
                    // console.log('skill-lv upgrade skill failed, max level reached, skill id : ', id, ' current lv : ', this.Skills[id].skillLv);
                } else {
                    // this.Skills[id].skillLv++;
                    success = true;
                    // console.log('skill-lv upgrade ', id, 'th skill success, current lv : ', this.Skills[id].skillLv);
                }
            } else {
                if (skill.skillLv >= 4) {
                    // console.log('skill-lv upgrade skill failed, max level reached, skill id : ', id, ' current lv : ', this.Skills[id].skillLv);
                } else {
                    success = true;
                    // this.Skills[id].skillLv++;
                    // console.log('skill-lv upgrade ', id, 'th skill success, current lv : ', this.Skills[id].skillLv);
                }
            }
        }
        
        if (success) {
            // this.lvUpHandle();  // for 2 lv up in once
            console.log('skill level error - send skill level up is : ', skillType);

            BattleData.frameHandle.opt = OptType.SkillLvUp;
            BattleData.frameHandle.optValue1 = id;
        } else {

        }
    }


    public SkillLvUp(id : number) {
        if (!this.isCanUpgradeSkill(id)) {
            console.error('skill lv up error - username : ', this.Owner.user.username, ' heroname : ', this.Owner.characterDefine.Name, ' can not upgrade skill, skillId : ', id);
        }
        let skillType = 'Skill' + id;

        let skill = this.GetSkillByType(skillType);
        console.log('skill level error - upgraded skill is : ', skillType, 'skillId : ', skill.Define.ID);

        if (skill) {
            skill.skillLv += 1;
            if (skill.Define.SubSkillIds) {
                let subSkillIds = skill.Define.SubSkillIds;
                for (let i = 0; i < subSkillIds.length; i++) {
                    const skillID = subSkillIds[i];
                    let subSkill = this.GetSkillById(skillID);
                    if (subSkill) {
                        subSkill.skillLv += 1;
                    } else {
                        console.log('skill level error - critical error subSkill from parent skill is null, parent skill ID : ', skill.Define.ID, ' subskill ID : ', skillID);
                    }
                }
            }

            if (skill.Define.ChildSkillIdOnAttack) {
                this.GetSkillById(skill.Define.ChildSkillIdOnAttack).skillLv++;
            }

        } else {
            console.log('skill level error - no skill type in SkillMgr : ', skillType);

        }

        // let skill = this.Skills.filter(skill => {
        //     return skill.Define?.Type?.toString() == skillType;
        // });
        // // this.Skills[skill[0].Define.ID].skillLv++;
        // skill[0].skillLv++;
        // this.Skills.forEach(skill => {
        //     skill.skillLv += 3;
        // });
        // console.log('skill-lv username : ', this.Owner.user.nickname, ' current lvs : [', this.Skills[1].skillLv, ',', this.Skills[2].skillLv, ',', this.Skills[3].skillLv, ',', this.Skills[4].skillLv, ']');

        this.RefreshUI();

    }

    public isCanUpgradeSkill(id : number = undefined) {
        let upgradeCount = 0;
        let lv = this.Owner.LevelMgr.level;
        for(let i = 1; i < 5; i++) {
            let skillType = 'Skill' + i;
            let skill = this.GetSkillByType(skillType);
            upgradeCount += skill.skillLv;
        }
        // console.log('skill-lv upgrade count : ', upgradeCount);
        // console.log('skill-lv character lv : ', this.Owner.user.character.level);
        if (upgradeCount < lv) {
        } else {
            return false;
        }

        if (!id) {
            return true;
        }
        let skillType = 'Skill' + id;
        let skill = this.GetSkillByType(skillType);

        if (id < 4) {
            if (skill.skillLv < (lv /  3) && skill.skillLv < 4) {
                return true;
            }
        } else {
            if (skill.skillLv <= (lv / 5 - 1) && skill.skillLv < 3) {
                return true;
            }
        }
    }


    public getUpgradeableSkillIds() {
        let lv = this.Owner.LevelMgr.level;
        if (this.isCanUpgradeSkill() ) {
            let upgradeableSkillIds = [];
            for(let i = 1; i < 4; i++) {
                let skillType = 'Skill' + i;
                let skill = this.GetSkillByType(skillType);
                if (skill.skillLv < (lv /  3) && skill.skillLv < 4) {
                    upgradeableSkillIds.push(i);
                } else {
    
                }
            }
            let skill = this.GetSkillByType('Skill4');
            if (skill.skillLv <= (lv / 5 - 1) && skill.skillLv < 3) {
                upgradeableSkillIds.push(4);
            }
            // console.log('skill-lv upgradeable skillIds : ', upgradeableSkillIds);
            return upgradeableSkillIds;
        } else {
            return [];
        }
    }


   /**
    * 回滚状态
    */
    rollback(data:SkillManagerRecord):void{
       for(let skillRecord of data.Skills){
         let skill = this.GetSkillById(skillRecord.skillId);
         if(skill){
            skill.rollback(skillRecord);
         }
       }
    }
 
}