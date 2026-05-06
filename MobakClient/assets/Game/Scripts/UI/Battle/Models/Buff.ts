import { Creature } from "../Enities/Creature";
import { BuffDefine } from "../../../Data/BuffDefine";
import { BattleContext } from "./BattleContext";
import { BuffEffect } from "../enums/BuffEffect";
import { BuffAction } from "../enums/BuffAction";
import { NetConfig } from "../../../Network/NetConfig";
import { DamageInfo } from "../Vo/DamageInfo";
import { User } from "../../../Models/User";
import { UIWorldElementManager } from "../UIWorldElementManager";
import { PopupType } from "../enums/PopupType";
import Decimal from "decimal.js";
import { BattleManager } from "../Managers/BattleManager";
import { AttributeType } from "../Attribute/AttributeType";
import { IStateRollback } from "../StateRecord/IStateRollback";
import { BuffRecord } from "../StateRecord/Models/BuffRecord";

export class Buff implements IStateRollback{
    public BuffID:number;
    private Owner:Creature;
    public Define:BuffDefine;
    public Context:BattleContext;
    public time:number=0;
    public hit:number= 0;;

    public Stoped:boolean=false;
    public cdTime:number = 0;
    public skillId: number = 0;

    public constructor(buffID:number, owner:Creature, define:BuffDefine, context:BattleContext)
    {
        this.BuffID = buffID;
        this.Owner = owner;
        this.Define = define;
        this.Context = context;
        if(context) {
            this.skillId = context.skill.Define.ID;    
        }
        
        this.OnAdd();
    }

    private OnAdd()
    {
        console.log('Buff:  1765528478396 OnAdd() =', this.Owner.characterDefine.Name, " userId = ", this.Owner.user?.id, "BuffID = ", this.Define.ID);
        
        if(this.Define.Effect) {
            this.Owner.EffectMgr.AddEffect(BuffEffect[this.Define.Effect], this, undefined, undefined, true);
        }
        this.AddAttr();

        if (this.Define.isShowHeroTopIcon){  //显示图标
            this.Owner.DoAddBuff(this);
        }
    }

    public OnRemove(skillID?: number)
    {
        if(this.Owner.user?.id == 1765528478396){
            console.log('Buff: 1765528478396 OnRemove() =', this.Owner.characterDefine.Name, " userId = ", this.Owner.user?.id, "BuffID = ", this.Define.ID);
        }
        this.RemoveAttr(skillID);
        this.Stoped = true;
        //console.log('bullet status - bullet is stopped');
        if (this.Define.Effect) {
            this.Owner.EffectMgr.RemoveEffect(BuffEffect[this.Define.Effect], this, true);
        }
        if (this.Define.isShowHeroTopIcon){  //显示图标
            this.Owner.DoRemoveBuff(this);
        }
    }

    private AddAttr() {
        this.ChangeAttr(1);
    }

    private RemoveAttr(skillID?:number) {
        this.ChangeAttr(-1, skillID);
    }

    /**
     * 改变buff属性
     * @param ratio 1加  -1减
     */
    private ChangeAttr(ratio:number, skillID?: number){
        if (this.Define.DEFRatio) {
            let defRatio = this.getValueBySkillLv(this.Define.DEFRatio);   
            this.Owner.attributes.Buff.DEF = this.Owner.attributes.Buff.DEF.add(Decimal.mul(this.Owner.attributes.Basic.DEF, defRatio).mul(ratio));
            this.Owner.attributes.InitFinalAttributes2(AttributeType.DEF);
        }

        if (this.Define.DEFConstantValue) {
            let val = this.getValueBySkillLv(this.Define.DEFConstantValue);
            //console.log('buffeffect error - getDEFConstantValueBySkillLv : ', val);
            this.Owner.attributes.Buff.DEF = this.Owner.attributes.Buff.DEF.add(val).mul(ratio);
            this.Owner.attributes.InitFinalAttributes2(AttributeType.DEF);
        }

        if (this.Define.MRRatio) {
            let val = this.getValueBySkillLv(this.Define.MRRatio);
            //console.log('buffeffect error - defRatio : ', val);
            this.Owner.attributes.Buff.MagicResistent = this.Owner.attributes.Buff.MagicResistent.add(Decimal.mul(this.Owner.attributes.Basic.MagicResistent, val).mul(ratio));
            this.Owner.attributes.InitFinalAttributes2(AttributeType.MR);
        }

        if (this.Define.MRConstantValue) {
            let val = this.getValueBySkillLv(this.Define.MRConstantValue);
            //console.log('buffeffect error - defRatio : ', val);
            this.Owner.attributes.Buff.MagicResistent = this.Owner.attributes.Buff.MagicResistent.add(val).mul(ratio);
            this.Owner.attributes.InitFinalAttributes2(AttributeType.MR);
        }

        if (this.Define.ATTRatio) {
            this.Owner.attributes.Buff.ATT = this.Owner.attributes.Buff.ATT.add(Decimal.mul(this.Owner.attributes.Basic.ATT, this.Define.ATTRatio).mul(ratio));
            this.Owner.attributes.InitFinalAttributes2(AttributeType.ATT);
        }

        if (this.Define.SPEEDRatio) {
            let speedRatio = this.getValueBySkillLv(this.Define.SPEEDRatio, skillID);
            this.Owner.attributes.Buff.Speed = this.Owner.attributes.Buff.Speed.add(Decimal.mul(this.Owner.attributes.Basic.Speed, speedRatio).mul(ratio));
            this.Owner.attributes.InitFinalAttributes2(AttributeType.Speed);
        }
        if(this.Define.SpeedRatioPerAp) {
            let speedRatio = this.getValueBySkillLv(this.Define.SpeedRatioPerAp);
            this.Owner.attributes.Buff.Speed = this.Owner.attributes.Buff.Speed.add(Decimal.mul(this.Owner.attributes.Basic.Speed, Decimal.mul(Decimal.sub(this.Owner.attributes.Basic.ATT, 100), speedRatio)).mul(ratio));
            this.Owner.attributes.InitFinalAttributes2(AttributeType.Speed);
        }

        if (this.Define.CDRatio) {
            this.Owner.attributes.Buff.CD = this.Owner.attributes.Buff.CD.add(Decimal.mul(this.Owner.attributes.Basic.CD, this.Define.CDRatio).mul(ratio));
            this.Owner.attributes.InitFinalAttributes2(AttributeType.CD);
        }
        if (this.Define.MaxHPRatio) {
            
            this.Owner.attributes.Buff.MaxHP = this.Owner.attributes.Buff.MaxHP.add(Decimal.mul(this.Owner.attributes.Basic.MaxHP, this.Define.MaxHPRatio).mul(ratio));
            this.Owner.attributes.InitFinalAttributes2(AttributeType.MaxHP);
        }
        if (this.Define.HPRatio && ratio == 1) {
            let  restoreHp = Decimal.mul(this.Owner.attributes.Basic.MaxHP, this.Define.HPRatio).mul(Decimal.sub(100, this.Owner.attributes.ReduceTreatment).div(100)).mul(ratio);

            this.Owner.attributes.HP = this.Owner.attributes.HP.add(restoreHp);
            let isExistTreatment =  this.Owner.EffectMgr.HasEffect(BuffEffect.Treatment); //治疗效果

            if(((!isExistTreatment && this.Owner.user && this.Owner.user.id == User.Instance.user.id) || 
                (isExistTreatment && this.Owner.attributes.HP.lt(this.Owner.attributes.MaxHP) && 
                 this.Owner.teamType2 == BattleManager.Instance.currentCharacter.teamType2)) && restoreHp.gt(0)){
                UIWorldElementManager.Instance.ShowPopupText(PopupType.Heal, this.Owner, '+' + restoreHp.toFixed(0));                
            }
        }

        if(this.Define.ConstantHpRatio) {
            console.log("Buff.ChangeAttr(): this.Define.ConstantHpRatio = ", this.Define.ConstantHpRatio, "this.Define = ", this.Define);
            let constantRatio = this.getValueBySkillLv(this.Define.ConstantHpRatio);
            // let restoreHp = Decimal.add(this.Owner.attributes.HP, constantRatio);
            this.Owner.attributes.HP = this.Owner.attributes.HP.add(constantRatio);
            let isExistTreatment =  this.Owner.EffectMgr.HasEffect(BuffEffect.Treatment); //治疗效果
            if(((!isExistTreatment && this.Owner.user && this.Owner.user.id == User.Instance.user.id) || 
                (isExistTreatment && this.Owner.attributes.HP.lt(this.Owner.attributes.MaxHP) && 
                 this.Owner.teamType2 == BattleManager.Instance.currentCharacter.teamType2))){
                UIWorldElementManager.Instance.ShowPopupText(PopupType.Heal, this.Owner, '+' + constantRatio.toFixed(0));                
            }
        }

        //闪避
        if (this.Define.DodgeRatio) {
            this.Owner.attributes.Buff.Dodge = this.Owner.attributes.Buff.Dodge.add(this.Define.DodgeRatio * ratio);
            this.Owner.attributes.InitFinalAttributes2(AttributeType.Dodge);
        }
        //攻击速度加成
        if (this.Define.AttackSpeedRatio) {
            let attackSpeedRatio = this.getValueBySkillLv(this.Define.AttackSpeedRatio);
            console.log('attack speed by skillLv in buff : ', attackSpeedRatio);
            this.Owner.attributes.Buff.AttackSpeed = this.Owner.attributes.Buff.AttackSpeed.add(Decimal.mul(this.Owner.attributes.Basic.AttackSpeed, attackSpeedRatio / 100).mul(ratio));
            this.Owner.attributes.InitFinalAttributes2(AttributeType.AttackSpeed);
        }

        //吸血加成
        if (this.Define.VampirismRatio) {
            this.Owner.attributes.Buff.Vampirism = this.Owner.attributes.Buff.Vampirism.add(this.Define.VampirismRatio * ratio);
            this.Owner.attributes.InitFinalAttributes2(AttributeType.Vampirism);
        }
        //降低治疗效果百分比
        if (this.Define.ReduceTreatmentRatio) {
            this.Owner.attributes.Buff.ReduceTreatment = this.Owner.attributes.Buff.ReduceTreatment.add(this.Define.ReduceTreatmentRatio * ratio);
            this.Owner.attributes.InitFinalAttributes2(AttributeType.ReduceTreatment);
        }
        //减伤百分比
        if (this.Define.ReduceInjuryPercent) {
            this.Owner.attributes.Buff.ReduceInjury = this.Owner.attributes.Buff.ReduceInjury.add(this.Define.ReduceInjuryPercent * ratio);
            this.Owner.attributes.InitFinalAttributes2(AttributeType.ReduceInjury);
        }
    }

    public LogicUpdate() {
        this.cdTime += NetConfig.frameTime;
        if (this.Stoped) { 
            return;
        }
        if(this.Define.Duration == -1) {
            return;
        }
        this.time += NetConfig.frameTime;   //Time.deltaTime;
        if(this.Define.Interval)  //带有间隔时间
        {
            if(this.time > this.Define.Interval * (this.hit + 1))
            {
                this.DoBufDamage();
            }
        }
        console.log("Buff: LogicUpdate(): this.Define.Id = ", this.Define.ID, "this.skillId", this.skillId);
        if(this.time > this.Define.Duration)
            {
                this.OnRemove(this.skillId);
            }

        // if(this.Define.CustomDuration && Array.isArray(this.Define.CustomDuration)) {
        //     let skill = this.Context.skill;
        //     if (skill) {
        //         let cusDuration = this.Define.CustomDuration[skill.skillLv];
        //         if (cusDuration) {
        //             this.OnRemove();
        //         }
        //     } else {
        //         console.error('buffEffect error - can not get ')
        //     }
        //     // if(this.time > this.Define.CustomDuration[Math.floor(this.Owner.LevelMgr.get()/5)]) {
        //     //     this.OnRemove();
        //     // }
        // } else {
        //     if(this.time > this.Define.Duration)
        //     {
        //         this.OnRemove();
        //     }
        // }
        
    }

     /**
     * Calculates the damage dealt by this buff.
     * modified by musa 
     * @param caster The creature that originally cast the skill triggering the buff.
     * @returns A {@link DamageInfo} object containing the target entityId and the computed damage,
     *          or `null` when neither an attack factor nor a HP‑interval ratio is defined.
     */
    private CalcBuffDamage(caster:Creature):DamageInfo | null 
    {
        let attFator = this.Define.ATTFator; //技能攻击系数
        let hpIntervalRatio = this.Define.HPIntervalRatio;  //血量间隔伤害
        let final: Decimal | null = null;
        //计算伤害

        if(attFator){
          // let final = caster.attributes.ATT*attFator*(1-this.Owner.attributes.DEF/(602+this.Owner.attributes.DEF));
          final = Decimal.mul(caster.attributes.ATT, attFator*3).mul(Decimal.sub(1 , Decimal.div(this.Owner.attributes.DEF ,Decimal.add(60, this.Owner.attributes.DEF))));
        }else if(hpIntervalRatio){
          final = Decimal.mul(this.Owner.attributes.Basic.MaxHP, hpIntervalRatio);
        }
         // If no damage could be calculated, return null
        if(final == null){
            return null;
        }

        let damage = new DamageInfo();
        damage.entityId = this.Owner.entityId;
        damage.Damage = Decimal.max(1, final.toFixed(1));
        return damage;
    }
    
    private DoBufDamage()
    {
        this.hit++;
        if(this.Owner.characterDefine.IsImmuneNegativeEffect){//免疫负面效果
          return;
        }

        if(this.Owner.isImmunity || this.Owner.isRetreat){
          return;
        }

        if(!this.Context){
            console.error('回滚状态不存在Context BuffID='+this.BuffID+'，Owner.entityId='+this.Owner.entityId+'，Owner buff数据=', this.Owner.BuffMgr.Buffs)
            return;
        }

        let damage = this.CalcBuffDamage(this.Context.Caster);
        console.log("Buff: Context.Caster: ", this.Context.Caster, "damage", damage);
        if(!damage){
            return;
        }
        damage.isBuff = true;
        // console.log("Skill[{0}].DoBufDamage[{1}] Damage:{2}", this.Define.Name, this.Owner.characterDefine.Name, damage.Damage);
      
        this.Owner.DoDamage(damage, this.Context.Caster);
    }

   getValueBySkillLv(arr: any, skillID?: number): number {
        // Input validation
        if (!Array.isArray(arr) || arr.length === 0) {
            return 0;
        }

        let skillLv = this.getSkillLevel(skillID);
        
        // If we can't get a valid skill level, fall back to item buff
        if (skillLv <= 0) {
            console.log('buff from sport item - value : ', arr[0] ?? 0);
            return arr[0] ?? 0;
        }

        // Get value based on skill level
        let val = arr[skillLv - 1];
        
        // Fallback to first element if index is out of bounds or null/undefined
        if (val == null) {
            val = arr[0];
        }
        
        var result = val ?? 0;
        return result;
    }

    private getSkillLevel(skillID?: number): number {
        // Handle direct skill level from parameter
        if (skillID !== undefined) {
            var skill = this.Owner.SkillMgr.GetSkillById(skillID);
            if (skill && skill.skillLv > 0) {
                return skill.skillLv;
            }
        }
        
        // Handle context-based skill level
        if (this.Context?.skill) {
            const skill = this.Context.skill;
            if (skill.skillLv > 0) {
                return skill.skillLv;
            }
        }
        
        return 0;
    }

   /**
    * 回滚状态
    */
    rollback(data:BuffRecord):void{
        this.BuffID = data.BuffID;
        this.time = data.time;
        this.hit = data.hit;
        this.Stoped = data.Stoped;
    }
 
}