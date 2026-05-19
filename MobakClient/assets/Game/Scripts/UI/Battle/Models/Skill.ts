import { Creature } from "../Enities/Creature";
import { SkillDefine } from "../../../Data/SkillDefine";
import { SkillStatus } from "../enums/SkillStatus";
import { BattleContext } from "./BattleContext";
import { DataManager } from "../../../Managers/DataManager";
import { Bullet } from "./Bullet";
import { SkillResult } from "../enums/SkillResult";
import { TargetType } from "../enums/TargetType";
import { TriggerType } from "../enums/TriggerType";
import { NetConfig } from "../../../Network/NetConfig";
import { ConeCollider, Node, Vec3 } from "cc";
import { DamageInfo } from "../Vo/DamageInfo";
import { RandomUtil } from "../Utils/RandomUtil";
import { CreatureManager } from "../Managers/CreatureManager";
import { CreatureType } from "../enums/CreatureType";
import { LogicRenderConvert } from "../Utils/LogicRenderConvert";
import { MathUtil } from "../../../Utils/MathUtil";
import { EffectType } from "../Effects/EffectType";
import { AniState } from "../enums/AniState";
import { BattleGlobal } from "../Utils/BattleGlobal";
import Decimal from "decimal.js";
import { ShapeType } from "../enums/ShapeType";
import { TeamType2 } from "../enums/TeamType2";
import { UIWorldElementManager } from "../UIWorldElementManager";
import { PopupType } from "../enums/PopupType";
import { BuffEffect } from "../enums/BuffEffect";
import { SkillType } from "../enums/SkillType";
import { BuffType } from "../enums/BuffType";
import { BattleManager } from "../Managers/BattleManager";
import { User } from "../../../Models/User";
import { IStateRollback } from "../StateRecord/IStateRollback";
import { SkillRecord } from "../StateRecord/Models/SkillRecord";
import { SkillTipsType } from "../enums/SkillTipsType";
import { SoundManager } from "../../../../../Scripts/Sound/SoundManager";
import { Constant } from "../../../../../Scripts/Utils/Constant";
import { DamageType } from "../enums/DamageType";
import { EventManager } from "../../Common/Event/EventManager";
import { EventType } from "../../Common/Event/EventType";
import { EffectController } from "../Effects/EffectController";
import { HashMap } from "../../../Utils/HashMap";
import { SkillStackRechargeCondition } from "../enums/SkillStackRechargeCondition";
import { DeseTypeConve } from "../Utils/DeseTypeConve";
import { LogicFrameDiagOpt } from "../Utils/LogicFrameDiagOpt";
/**
 * 技能
 */
export class Skill implements IStateRollback {
  public skillId: number;
  public Owner: Creature;
  public Define: SkillDefine;

  // public Status: SkillStatus = SkillStatus.None;
  private status : SkillStatus = SkillStatus.None;
  public set Status(skillStatus : SkillStatus) {
    // console.log('set skill status : ', SkillStatus[skillStatus], ' skillID : ', this.Define.ID);
    this.status = skillStatus;

    if (skillStatus == SkillStatus.WaitingClickAttackBtn || (skillStatus == SkillStatus.Running && this.Define.ChildSkillIdOnAttack)) {
      this.AttackSkillLifeTime = this.Define.AttackSkillLifeTime;
    }
    if (skillStatus == SkillStatus.None) {
      let a = 1;
    }
  }
  public get Status() {
    return this.status;
  }

  public ChildAttackSkillStatus: SkillStatus = undefined;

  private _cd : number = 0;
  public set cd(cd: number) {
    // if (cd > 4000) {
    //   console.log('set skill cd');
    // }
    // console.log('set skill cd : ', cd, ' skillID : ', this.Define.ID);
    this._cd = cd;
  }

  public get cd() {
    return this._cd;
  }
  // public cd: number = 0;

  public castingTime: number = 0;
  public skillTime: number = 0;
  public Hit: number = 0;
  public Context: BattleContext;
  public frameId: number;  //当前逻辑帧
  public actionTime: number = 0;  //动作时间

  public AttackSkillLifeTime: number = 0;   // iro add for cast skill on attack skill-type

  public Bullets = new Array<Bullet>();
  public isDurationEnd: boolean = false;  //持续性技能是否执行结束
  public isBreakingHiddenNormalSkillCrit = false;  //是否破隐普攻必定暴击
  public CastTargetStr: string;  //Spell‑Target String
  public effectNode: Node;  //技能特效节点
  public isStopCasting: boolean = false;  //是否停止施法
  public lastSearchCreatureArr: Array<Creature> = null;  //技能最后搜索到目标集合
  public peopleNum: number = 0;  //伤害人数
  private typeStr:string;  //类型字符串
  private Target:Creature;

  public lastHitCharacterEntityId: number = -1;   // iro add to multiple tower damage
  public continuousHitTimes : number = 0;         // iro add to multiple tower damage


  public mFirstBulletHit: boolean; // Added by kky1106
  
  public skillLv : number = 0;

  /** 
   * multipleBulletSkillHitMap, useSingleDamage
   * iro add - AAAA AAA AAA AAAA AAA AAA AA AAAA AAA AA AA AAA AAAAAAA AAA AA AA AAA AA AA.
   * 
   * A field created for a special ability that fires multiple arrows in a set direction — 
   * so that an enemy struck by several arrows takes damage equivalent to only one arrow’s attack power.
   */
  private multipleBulletSkillHitMap = new HashMap();   // key entityId, value - 1 : hit  0 : no hit
  private useSingleDamage : boolean = false;


  public stackCount : number = undefined;
  private stackRemainCd : number = 0;
  private stackExpireCd : number = 0;

  public stackAddedSkillID : number;  // AAAAAA skill1A stackA AA AA AAAAA skill objectA rechargedSkillIdA skill1 A IDA AA.
  private isMainSkill : boolean = false;

  public constructor(define: SkillDefine, owner: Creature) {
    this.skillId = define.ID;
    this.Owner = owner;
    this.Define = define;
    this.CastTargetStr = this.Define.CastTarget.toString();
    this.typeStr = this.Define.Type ? this.Define.Type.toString() : '';
    if (define.IsStackType) {
      this.stackCount = define.DefaultStackCount;
      // this.remainDuration = define.RemainDuration ? define.RemainDuration : undefined;
      // this.expireDuration = define.ExpireDuration ? define.ExpireDuration : undefined;
    }
    if (this.Define?.Type?.toString() == SkillType[SkillType.Skill1] ||
        this.Define?.Type?.toString() == SkillType[SkillType.Skill2] ||
        this.Define?.Type?.toString() == SkillType[SkillType.Skill3]||
        this.Define?.Type?.toString() == SkillType[SkillType.Skill4]) {
          this.isMainSkill = true;
      }
  }

  public get Instant(): boolean {
    if (this.Define.CastTime > 0) {
      console.log('skill error - because of skill.Define.Casttime is not 0 cancel cast skill');

      return false;   //动作前摇
    }
    if (this.Define.Bullet) return false;   //是子弹
    if (this.Define.Duration > 0) return false;  //持续时间
    if (this.Define.HitTimes != null && this.Define.HitTimes.length > 0) return false;  //击中时间（连射子弹发射延时）
    return true;
  }


  public CanCast(context: BattleContext): SkillResult {
    if (this.Owner.IsDeath) {
      return SkillResult.NotCast;
    }

    if (this.skillLv == 0 && this.isMainSkill) {
      return SkillResult.LevelZero;
    }
    if (!context.isSubSkill) {  //非子技能
      if (!this.Owner.SkillMgr.ValidateSkillActionPlayEnd() || !this.Owner.isCanSkill || this.Owner.battleAttribute.CanSkillCount > 0) {  //技能动作是否播完、不能施法
        return SkillResult.NotCast;
      }
    }

    if (this.Status != SkillStatus.None) {
        return SkillResult.Casting;
      }
    // [PERF Pkg-A] Moved the cd check up here, BEFORE the range check.
    // The trace showed CanCast being called every frame for every AI
    // skill (via AIBase.LogicUpdate -> CastSkill -> Cast -> CanCast);
    // most of those calls were for skills on cooldown.  The range check
    // below does Distance3 (sqrt) + RenderToLogic_Value, so short-circuiting
    // on cooldown saves the bulk of the work for the common case.
    if (this.cd > 0) {
      return SkillResult.CoolDown;
    }
    if (this.CastTargetStr == TargetType[TargetType.SelectedRange]) {  //选择范围
      if (this.Owner.Distance3(context.logicPositionX, context.logicPositionZ) > LogicRenderConvert.RenderToLogic_Value(this.Define.CastRange)) {
        // console.warn('超出施法范围 SelectedRange')
        return SkillResult.OutOfRange;
      }
    } else if (this.CastTargetStr == TargetType[TargetType.Des] || this.CastTargetStr == TargetType[TargetType.RangeTarget]) {  //指定目标型
      if (context.logicPositionX && context.logicPositionZ) {  //无目标，到指定位置
        let dis = this.Owner.Distance3(context.logicPositionX, context.logicPositionZ);
        let renderCastRange = LogicRenderConvert.RenderToLogic_Value(this.Define.CastRange + 0.5);
        if (dis > renderCastRange) {
          // console.warn('超出施法范围 无目标，到指定位置 dis=' + dis + '，renderCastRange=' + renderCastRange)
          return SkillResult.OutOfRange;
        }
      } else if (context.Target) {  //存在目标
        if (context.Target.IsDeath) {  //目标死亡
          return SkillResult.OutOfRange;
        }
        let targetLogicPosition = context.Target.logicPosition;
        if(this.Define.ExternalRadius) {
          if (this.Owner.Distance3(targetLogicPosition.x, targetLogicPosition.z) > LogicRenderConvert.RenderToLogic_Value(this.Define.CastRange + this.Define.ExternalRadius + context.Target.characterDefine.Radius + 0.5)) {
          // console.warn('超出施法范围 存在目标')
          return SkillResult.OutOfRange;
        }
        } else {
          if (this.Owner.Distance3(targetLogicPosition.x, targetLogicPosition.z) > LogicRenderConvert.RenderToLogic_Value(this.Define.CastRange + context.Target.characterDefine.Radius + 0.5)) {
          // console.warn('超出施法范围 存在目标')
          return SkillResult.OutOfRange;
        }
        }
      }
    }
    return SkillResult.Ok;
  }

  /**
   * 获取最新的技能定义
   * @param isLog 是否打印log（默认false）
   * @param noSegmentsIsReturnOld 未连招是否返回旧的（默认true）
   */
  public getNewDefine(isLog: boolean = false, noSegmentsIsReturnOld: boolean = true): SkillDefine {
    if (this.Define.SegmentsTime) {   //连招技能
      let rangeTime = this.Define.SegmentsTime / 2;
      // console.log('===Cast- rangeTime=' + rangeTime + " : " + this.skillId)             
      if (this.cd > -rangeTime && this.cd < rangeTime) {  //在连招时间范围内
        let skillDefine = this.Owner.SkillMgr.GetSkillBySkillIdSegmentsNum(this.skillId, this.Define.SegmentsNum + 1);
        if (!skillDefine) {
          skillDefine = this.Owner.SkillMgr.GetSkillBySkillIdSegmentsNum(this.skillId, 1);
        }
        if (isLog) {
          // console.log('连招技能 cd='+this.cd+'，rangeTime='+rangeTime+'，description=', skillDefine.Description)
        }
        return skillDefine;
      } else if (this.cd <= -rangeTime) {  //超出连招时间，默认使用一段技能
        if (isLog) {
          // console.log('连招技能 超出连招时间，默认使用一段技能')
        }
        let skillDefine = this.Owner.SkillMgr.GetSkillBySkillIdSegmentsNum(this.skillId, 1);
        return skillDefine;
      }
    }
    if (noSegmentsIsReturnOld) {
      return this.Define;
    } else {
      return null;
    }
  }

  /**
   * 技能替换
   */
  public skillReplace(skillDefine: SkillDefine) {
    this.Define = skillDefine;
  }

  getCdFromSkillLv(subsequentIndex?: number): number {
    const arr = this.Define.CD;

    // Guard against non‑array or invalid skill level.
    if (!Array.isArray(arr)) return 99999;

    // Try to fetch the value for the current level first.
    let cdVal = arr[this.skillLv - 1];
    
    // If that spot is null/undefined, fall back to index 0.
    if (cdVal == null) {
        cdVal = arr[0];
    }

    const isValidIndex = subsequentIndex !== null && 
                      subsequentIndex !== undefined && 
                      subsequentIndex >= 0 &&
                      subsequentIndex < this.Define.SkillInterval?.length;

    if (isValidIndex) {
      if(subsequentIndex !== 0) {
        cdVal = this.Define.SkillInterval[subsequentIndex];
      } else {
        cdVal = arr[this.skillLv - 1];
      }
        
    }

    // If even index 0 is null/undefined, return 0; otherwise the found value.
    return cdVal ?? 0;
  }


  /**
   * 获取真实CD
   */
  public getRealCD(_subsequentIndex?: number): number {
    // return this.Define.CD - (this.Define.CD * this.Owner.attributes.CD / 100);
    if (this.typeStr == SkillType[SkillType.Normal]) { //普攻
      // return Decimal.div(cd, this.getAttackSpeed()).toNumber();
      let attackSppedFactor = DataManager.Instance.balanceDefine.AttackSpeedFactor;
      //console.log('skill-cd attack speed : ', this.getAttackSpeed());
      return Decimal.div(attackSppedFactor, this.getAttackSpeed()).toNumber(); //iro hard coding to avoid modifing all the cd for normal attack in the skilldefine.xlsx
    } else {
      let cd;
      if (this.Define.ParentSkillIdOnAttack) {
        let attackSppedFactor = DataManager.Instance.balanceDefine.AttackSpeedFactor;
        //console.log('skill-cd attack speed : ', this.getAttackSpeed());
        return Decimal.div(attackSppedFactor, this.getAttackSpeed()).toNumber();
        // return 0;
      } else {
        cd = this.getCdFromSkillLv(_subsequentIndex);
      }
      // console.log('skill level error - cd from getRealCd function is : ', cd);
      return cd;
    }
    // return Decimal.sub(cd, Decimal.mul(cd, Decimal.add(this.Owner.attributes.CD, this.getAttackSpeed())).div(100)).toNumber();
  }

  /**
   * 获取攻击速度加成
   */
  public getAttackSpeed(): number {
    // if (this.typeStr == SkillType[SkillType.Normal]) { //普攻
      return this.Owner.attributes.AttackSpeed.toNumber();
    // }
    // return 0;
  }

  // private SaveLastCastSkillPointInfp() {

  // }

  public Cast(context: BattleContext, _subsequentIndex?: number): SkillResult {
    // [PERF Pkg-A] Cast was the #1 hot leaf in the profile (17.7% of total
    // frame time). The single biggest contributor was 2-3 unconditional
    // console.log calls at the entry that fired on EVERY invocation —
    // and AIBase.LogicUpdate calls CastSkill once per frame per AI in the
    // fight state, so this fired 80-100x/frame.  Stripped.  The username
    // == '9' debug switch and the ID == -101 dead branch were also dead
    // diagnostic chatter — removed.
    let result = this.CanCast(context);

    if (result == SkillResult.Ok) {
      // [PERF Pkg-H] Count actual casts (not CanCast polls). No-op when
      // diagnostics disabled.
      LogicFrameDiagOpt.noteSkillCast();
      if (this.stackAddedSkillID) {
        let stackAddedSkill = this.Owner.SkillMgr.GetSkillById(this.stackAddedSkillID);
        if (stackAddedSkill.skillLv != 0) {
          stackAddedSkill.addStack();
        }
      }

      if (this.Define.ChildSkillIdOnAttack) {
        if (this.Owner.user.id == User.Instance.user.id) {
            EventManager.Instance.dispatch(EventType.OnAttackSkillUpdate, true, this.Define.ChildSkillIdOnAttack, this.Define.ID, context.logicPositionX, context.logicPositionZ, context.dirDegree);
        }
      } else if (this.Define.ParentSkillIdOnAttack) {
        let parentSkill = this.Owner.SkillMgr.GetSkillById(this.Define.ParentSkillIdOnAttack);
        if (parentSkill.Define.IsStackType) {
          parentSkill.reduceStack();
          if (parentSkill.getStackCount() == 0) {
            parentSkill.resetStackCountToDefaultValue();
            parentSkill.cd = parentSkill.getRealCD();
            if (parentSkill.Status == SkillStatus.WaitingClickAttackBtn) {
              parentSkill.Status = SkillStatus.None;
            }
            if (this.Owner.user.id == User.Instance.user.id) {
              EventManager.Instance.dispatch(EventType.OnAttackSkillUpdate, false);
            }
          }
        } else {
          parentSkill.cd = parentSkill.getRealCD();
          if (parentSkill.Status == SkillStatus.WaitingClickAttackBtn) {
            parentSkill.Status = SkillStatus.None;
          }
          if (this.Owner.user.id == User.Instance.user.id) {
            EventManager.Instance.dispatch(EventType.OnAttackSkillUpdate, false);
          }
        }
      }
      

      if (this.Define.IsControlBullet) {
        if (this.Owner.user.id == User.Instance.user.id) {
          //console.log('controlskill error - skill is casted in skill.ts');
        }

      } else {
        //console.log('controlskill error - casted skill is not Control type');
      }
    // }
      // if (this.Define.Type?.toString() == SkillType[SkillType.Normal]) {

      // }
      if (this.Define.SegmentsTime) {   //连招技能                
        let skillDefine = this.getNewDefine(true, false);
        if (skillDefine) {
          this.skillReplace(skillDefine);
        }
      }
      if (this.Define.AOEEffect && this.CastTargetStr == TargetType[TargetType.RangeTarget]) {  //aoe技能并且为范围伤害技能            
        context.logicPositionX = this.Owner.logicPosition.x;
        context.logicPositionZ = this.Owner.logicPosition.z;
      }
      // [PERF Pkg-A] Stripped per-cast "Skill.Cast(): this.define =" and
      // "rotate error context.dirDegress" diagnostic chatter — both were
      // hot per-cast log calls (Define object stringification is itself
      // expensive on Cocos's reactive @property decorators).
      if (this.Define.isTowardTarget) {
        this.Owner.lastSkillCastDegree = context.dirDegree;
        this.Owner.RotateHandle(context.dirDegree, undefined, undefined, context.isImmRotate);
      }

      if (this.Define.DisappearEffect) {   //闪现消失前特效        
        this.Owner.EntityEffectMgr.PlayEffect3(this.Define.DisappearEffect);
      }

      this.isStopCasting = false;
      this.isDurationEnd = false;
      this.castingTime = 0;
      this.skillTime = 0;
      this.peopleNum = 0;
      this.cd = this.getRealCD(_subsequentIndex);
      //console.log('skill-cd skillId : ' + this.Define.ID + ' cast point cd : ', this.cd + ' _subsequentIndex : ' + _subsequentIndex);
      // console.log('spill cd : ', this.cd);

      this.Context = context;
      this.Hit = 0;
      this.Bullets = [];
      this.actionTime = this.Define.ActionTime;
      // console.log('Cast- cd='+this.cd+'，actionTime='+this.actionTime)

      // let isSkillExistStealth = this.AddBuff(TriggerType.SkillCast, this.Context.Target, BuffEffect.Stealth);  //当前技能是否存在隐身
      // this.isBreakingHiddenNormalSkillCrit = false;
      // let isStealth = this.Owner.EffectMgr.HasEffect(BuffEffect.Stealth); //隐身
      // if (!isSkillExistStealth && isStealth) {  //技能不存在隐身并且身上存在隐身效果，则破隐
      //   let effect = this.Owner.EffectMgr.queryIsBreakingHiddenNormalSkillCrit();
      //   this.isBreakingHiddenNormalSkillCrit = (effect && this.typeStr == SkillType[SkillType.Normal]);
      //   this.Owner.EffectMgr.RemoveEffect(BuffEffect.Stealth, effect ? effect.buff : undefined);   //破隐，移除效果  
      // }
      //播放动作
      if (this.Define.SkillAnim && context.isPlaySkillAnim) {
        if (this.CastTargetStr == TargetType[TargetType.Des] && !this.Define.isDisplacement) {  //指定目标型，非位移
          if (context.Target) {  //存在目标
            this.Owner.SetAnim(AniState[this.Define.SkillAnim], true); //播放动作
          }
        } else if(this.CastTargetStr == TargetType[TargetType.FriendlyHero]) {
          if (context.Target) {  //存在目标
            this.Owner.SetAnim(AniState[this.Define.SkillAnim], true); //播放动作
          }
        }else {
          if (this.Owner.user && this.Owner.user.id == User.Instance.user.id) {
            // console.log('播放动作 =' + this.Define.SkillAnim)
          }
          this.Owner.SetAnim(AniState[this.Define.SkillAnim], true); //播放动作
        }
      }

      if (this.Instant) {
        console.log('skill error DoHit function is triggered');
        this.DoHit();
        if (this.Define.ChildSkillIdOnAttack) { // if skill has childAttackSkill & has no castTime & has no duration
          this.Status = SkillStatus.WaitingClickAttackBtn;
        }
        this.addSkillBuff();
      } else {
        if (this.Define.CastTime > 0) {
        console.log('skill error - because of skill.Define.Casttime is not 0 set skill status as casting');

          this.Status = SkillStatus.Casting;
          console.log(' skill status set : casting');

        } else {
          this.StartSkill();
        }
      }
    }
    // console.log("Skill[{0}].Cast Result:[{1}] Status:{2}",this.Define.Name,result,this.Status);
    return result;
  }

  private addSkillBuff() {
    let isSkillExistStealth = this.AddBuff(TriggerType.SkillCast, this.Context.Target, BuffEffect.Stealth);  //当前技能是否存在隐身
    this.isBreakingHiddenNormalSkillCrit = false;
    let isStealth = this.Owner.EffectMgr.HasEffect(BuffEffect.Stealth); //隐身
    if (!isSkillExistStealth && isStealth) {  //技能不存在隐身并且身上存在隐身效果，则破隐
      let effect = this.Owner.EffectMgr.queryIsBreakingHiddenNormalSkillCrit();
      this.isBreakingHiddenNormalSkillCrit = (effect && this.typeStr == SkillType[SkillType.Normal]);
      this.Owner.EffectMgr.RemoveEffect(BuffEffect.Stealth, effect ? effect.buff : undefined);   //破隐，移除效果  
    }
  }

  /// <summary>
  /// 技能执行开始
  /// </summary>
  private StartSkill() {
    this.Status = SkillStatus.Running;
    console.log(' skill status set : running');
    
    this.addSkillBuff();
    // let isSkillExistStealth = this.AddBuff(TriggerType.SkillCast, this.Context.Target, BuffEffect.Stealth);  //当前技能是否存在隐身
    // this.isBreakingHiddenNormalSkillCrit = false;
    // let isStealth = this.Owner.EffectMgr.HasEffect(BuffEffect.Stealth); //隐身
    // if (!isSkillExistStealth && isStealth) {  //技能不存在隐身并且身上存在隐身效果，则破隐
    //   let effect = this.Owner.EffectMgr.queryIsBreakingHiddenNormalSkillCrit();
    //   this.isBreakingHiddenNormalSkillCrit = (effect && this.typeStr == SkillType[SkillType.Normal]);
    //   this.Owner.EffectMgr.RemoveEffect(BuffEffect.Stealth, effect ? effect.buff : undefined);   //破隐，移除效果  
    // }
    
    if (this.validateIsSkillInterrupt()) {   //中断施法
      // console.log('已中断施法退出，====Status=', this.Status)
      this.SkillInterruptHandle();
      return;
    }
    if(this.Owner && this.Owner.user && this.Owner.user.nickname == "AA552787")console.log('***Skill StartSkill***' + this.Define.AOEEffect)
    if (this.Define.AOEEffect) {
      if (this.CastTargetStr == TargetType[TargetType.SelectedRange] || this.CastTargetStr == TargetType[TargetType.RangeTarget])  //选择范围
      {
        if(this.Owner && this.Owner.user && this.Owner.user.nickname == "AA00100")console.log('====AOEEffect SelectedRange RangeTarget====', this.Define.Name)
        // let renderVec3: Vec3 = new Vec3(LogicRenderConvert.LogicToRender_Value(this.Context.logicPositionX), 0, LogicRenderConvert.LogicToRender_Value(this.Context.logicPositionZ)); // Blocked by kky1106
        let renderVec3: Vec3 = new Vec3(LogicRenderConvert.LogicToRender_Value(this.Context.logicPositionX), 0+ this.Define.YOffset, LogicRenderConvert.LogicToRender_Value(this.Context.logicPositionZ)); // Added by kky1106
        this.Owner.PlayEffect2(EffectType.Position, this.Define.AOEEffect, renderVec3);
      }
      else if (this.CastTargetStr == TargetType[TargetType.Target])   //目标
      {
        this.Owner.PlayEffect(EffectType.Position, this.Define.AOEEffect, this.Context.Target);
      }
      else if (this.CastTargetStr == TargetType[TargetType.Self])  //自己
      {
        this.Owner.PlayEffect(EffectType.Position, this.Define.AOEEffect, this.Owner);
      }
    }
  }

  private AddBuff(trigger: TriggerType, target: Creature, queryBuffEffect?: BuffEffect): boolean {
    // console.log("Skill.AddBuff(): TriggerType = ", trigger, " target = ", target, "queryBuffEffect = ", queryBuffEffect);
    if (target && target.IsDeath) {  //目标已死亡
      return;
    }
    let isExistBuffEffect: boolean = false;
    if (this.Define.Buff == null || this.Define.Buff.length == 0) {
      return false;
    } else if ((!this.Define.buffType || this.Define.buffType.toString() != BuffType[BuffType.MoveTreatmentFormation]) && target && (target.isImmunity || target.isRetreat)) {
      return false;
    }
    // console.log('Define.Buff='+this.Define.Buff);
    for (var buffId of this.Define.Buff) {
      let isExist = this.AddBuff2(buffId, trigger, target, queryBuffEffect);
      if (isExist) {
        isExistBuffEffect = true;
      }
    }
    return isExistBuffEffect;
  }

  public AddBuff2(buffId: number, trigger: TriggerType, target: Creature, queryBuffEffect?: BuffEffect): boolean {
    let isExistBuffEffect: boolean = false;
    if (!buffId) {
      return;
    }
    var buffDefine = DataManager.Instance.buffs[buffId];
    if (!buffDefine) {
      return;
    }
    // console.log(buffId +'=='+ buffDefine);
    if (queryBuffEffect && buffDefine.Effect && buffDefine.Effect == BuffEffect[queryBuffEffect]) {  //查找指定的buff效果
      isExistBuffEffect = true;
    }
    // console.log('AddBuff2 ===',buffDefine.Trigger.toString() ,TriggerType[trigger])
    if (buffDefine.Trigger.toString() != TriggerType[trigger]) return; //触发类型不一致
    // console.log('buffDefine.Target='+buffDefine.Target.toString());

    //buff概率触发
    if (buffDefine.TriggerProbability) {
      let isBuffTrigger = this.IsBuffTrigger(buffDefine.TriggerProbability || 100);
      if (!isBuffTrigger) {   //未触发，执行否则执行buff
        if (buffDefine.OtherwiseBuff && buffDefine.OtherwiseBuff.length > 0) {
          for (var buffId of buffDefine.OtherwiseBuff) {
            let isExist = this.AddBuff2(buffId, trigger, target, queryBuffEffect);
            if (isExist) {
              isExistBuffEffect = true;
            }
          }
        }
        return;
      }
    }
    if (buffDefine.Target.toString() == TargetType[TargetType.Self]) {  //自己
      if(this.Owner?.user?.id == 1765528478396) {
        console.log("(TargetType == self)", TargetType[TargetType.Self], "BuffDefine===", buffDefine, "this.context = ", this.Context, "this.Owner = ", this.Owner);
      }
      
      this.Owner.AddBuf(this.Context, buffDefine);
    } else if (buffDefine.Target.toString() == TargetType[TargetType.Target]) {  //目标
      if (!target) {
        return;
      }
      console.log(" t = ", this.Context, " buffDefine = ", buffDefine);
      target.AddBuf(this.Context, buffDefine);
    } else if (buffDefine.Target.toString() == TargetType[TargetType.FriendlyHero]) {  //友方英雄
      if (target) {
        target.AddBuf(this.Context, buffDefine);
      }
    }
    return isExistBuffEffect;
  }

  /**
   * buff是否触发
   * @param probability  触发概率
   */
  private IsBuffTrigger(probability: number): boolean {
    return RandomUtil.limitIntegerBattle(0, 100) < probability;
  }

  public LogicUpdate(frameId: number) {
    // [PERF Pkg-M] Wrap entire Skill.LogicUpdate to find which specific
    // skill cost 67 ms in one tick at f3391 (the residual heavy in the
    // strict-threshold run). The section data + the heavy-skill console
    // log together pinpoint the skillId + status branch.
    const _tSLU = LogicFrameDiagOpt.beginSection();
    this.actionTime -= NetConfig.frameTime;
    this.frameId = frameId;

    this.UpdateCD();

    if (this.Status == SkillStatus.Casting)     //前摇状态
    {
      // [PERF Pkg-M] Time each dispatch branch separately so we can see
      // whether the 67 ms outlier is in casting, running, or stack work.
      const _tC = LogicFrameDiagOpt.beginSection();
      this.UpdateCasting();
      LogicFrameDiagOpt.endSection('Skill.UpdateCasting', _tC);
    }
    else if (this.Status == SkillStatus.Running)  //执行中
    {
      const _tR = LogicFrameDiagOpt.beginSection();
      this.UpdateSkill();
      if (this.Define.Bullet && this.Define.ChildSkillIdOnAttack) { // if skill is BulletType, skillStatus can not be set to WaitingClickAttackBtn as skillStatus is running while bullet is flying
        this.UpdateAttackSkillLifeTime();
      }
      LogicFrameDiagOpt.endSection('Skill.UpdateSkill', _tR);
    }
    else if (this.Status == SkillStatus.WaitingClickAttackBtn)   // state while lightningEffectNode in Normal attackBtn is active
    {
      this.UpdateAttackSkillLifeTime();
    }
    else
    {
      // this.UpdateCD();
      if (this.stackCount) {
        const _tS = LogicFrameDiagOpt.beginSection();
        this.UpdateStack();
        LogicFrameDiagOpt.endSection('Skill.UpdateStack', _tS);
      }
    }
    LogicFrameDiagOpt.endSection('Skill.LogicUpdate', _tSLU);

    // [PERF Pkg-M] Heavy-skill identification log. The section-timing
    // pipeline above tells us "Skill.LogicUpdate max was 67 ms at frame N",
    // but not WHICH skill it was. Log the specific skillId + status when
    // a single tick exceeds 30 ms — well above the steady-state ~0.06 ms
    // so this fires only for outliers. Bounded by LogicFrameDiagOpt
    // master flag so it's a no-op when diagnostics disabled.
    //
    // Reading the output: `[Pkg-M] heavy skill: id=42 status=Running f=3391 ms=67.4`
    // tells us skill 42's UpdateSkill branch cost 67.4 ms at frame 3391.
    if (LogicFrameDiagOpt.ENABLED && _tSLU > 0) {
      const ms = (typeof performance !== "undefined" && performance.now ? performance.now() : Date.now()) - _tSLU;
      if (ms > 30) {
        console.warn(
          "[Pkg-M] heavy skill: id=" + this.skillId +
          " status=" + SkillStatus[this.Status] +
          " f=" + frameId +
          " ms=" + ms.toFixed(1)
        );
      }
    }
  }

  /**
   * 更新前摇时间
   */
  private UpdateCasting() {
    if (this.castingTime < this.Define.CastTime) {
      this.castingTime += NetConfig.frameTime; //Time.deltaTime;
    }
    else {
      console.log('skill error - skill is casted after UpdateCasting function');
      this.castingTime = 0;
      this.StartSkill();
      // console.log("Skill[{0}].UpdateCasting Finish", this.Define.Name);
    }
  }

  /**
   * 更新cd时间
   */
  private UpdateCD() {
    this.cd -= NetConfig.frameTime;
  }

  private UpdateAttackSkillLifeTime() {
    this.AttackSkillLifeTime -= NetConfig.frameTime;
    if (this.AttackSkillLifeTime < 0) {
      this.Status = SkillStatus.None;
      EventManager.Instance.dispatch(EventType.OnAttackSkillUpdate, false);
    }
  }

  // iro add - codes for stack skill  start-----------------------------
  private UpdateStack() {
    if (this.skillLv == 0) return;

    // update stack relate cds
    this.stackRemainCd -= NetConfig.frameTime;
    if (this.stackRemainCd < 0) {
      this.stackExpireCd -= NetConfig.frameTime;
      if (this.stackExpireCd < 0) {
        this.reduceStack(this.Define.DefaultStackCount);
      }
    }
  }

  private getStackCount() {
    return this.stackCount;
  }

  private addStack(){
    if (this.skillLv == 0) return;
    if (this.stackCount + 1 <= this.Define.MaxStackCount) {
      this.stackCount++
      this.resetStackRemainCd();
    }
  }

  private reduceStack(minStackCount: number = 0){
    if (this.skillLv == 0) return;
    if (this.stackCount - 1 >= minStackCount) {
      this.stackCount--;
      this.resetStackExpireCd();
    }
  }

  private resetStackCountToDefaultValue() {
    this.stackCount = this.Define.DefaultStackCount;
  }

  private resetStackRemainCd() {
    if (this.skillLv == 0) return;
    this.stackRemainCd = this.Define.StackRemainDuration;
  }

  private resetStackExpireCd() {
    if (this.skillLv == 0) return;
    this.stackExpireCd = this.Define.StackExpireDuration;
  }

  //------------------------------------------------------------------end

  /**
   * 更新技能
   */
  private UpdateSkill() {
    this.skillTime += NetConfig.frameTime;
    if (!this.isDurationEnd && this.Define.Duration > 0) {  //持续技能，间隔时间造成伤害
      // console.log('===UpdateSkill skillTime：'+this.skillTime+'=='+(this.Define.Interval * (this.Hit + 1))+'=='+ this.Define.Interval)
      if (this.skillTime > this.Define.Interval * (this.Hit + 1)) {
        console.log('skill error DoHit function is triggered');

        this.DoHit();
      }

      if (this.skillTime >= this.Define.Duration) {
        if (this.Define.HitTimes && this.Define.HitTimes.length > 0) {  //存在子技能，则执行子技能
          this.Hit = 1;
          this.isDurationEnd = true;
        } else {
          if (this.Define.ChildSkillIdOnAttack) {
            this.Status = SkillStatus.WaitingClickAttackBtn;
          } else {
            this.Owner.SetBooleanValue(AniState.ChangeState, false);
            this.Status = SkillStatus.None;
          }
          console.log(' skill status set : none');

          // console.log("Skill[{0}].UpdateSkill Finish", this.Define.Name);
        }
      } 
    } else if (this.Define.HitTimes && this.Define.HitTimes.length > 0) { //指定时间造成伤害型技能
      if (this.Hit < this.Define.HitTimes.length) {
        if (this.skillTime > this.Define.HitTimes[this.Hit]) {
          console.log('skill error DoHit function is triggered');

          this.DoHit(true);
        }
      } else {
        if (!this.Define.Bullet) {
          if (this.Define.ChildSkillIdOnAttack) {
            this.Status = SkillStatus.WaitingClickAttackBtn;
          } else {
            this.Status = SkillStatus.None;
            this.Owner.SetBooleanValue(AniState.ChangeState, false);
          }
          console.log(' skill status set : none');
        }
      }
    }
    this.UpdateBullet();  //更新子弹
  }

  /**
   * 更新子弹
   */
  private UpdateBullet() {
    // added by vincent at 03/09/2026
    /**
     * Whether to add or remove of inventory to the hero according to the bullet event
     * Right now this is only for Ahri first skill that rebounds back to the hero after hits the enemy
     */
    let inventory = this.Owner.node.getChildByName("Inventory")?this.Owner.node.getChildByName("Inventory"): null;
    if (this.Define.Bullet) {  //更新子弹
      let finish: boolean = true;
      for (let bullet of this.Bullets) {
        bullet.LogicUpdate();
        if (!bullet.Stoped) finish = false;
        // added by vincent at 03/09/2026
        if(inventory) inventory.active = false;
      }

      //console.log('bullet status - is finished : ', finish, ' this.Hit >= this.Define.HitTimes.lenght : ', this.Hit >= this.Define.HitTimes.length);
      if (finish && this.Hit >= this.Define.HitTimes.length) {
        this.Owner.SetBooleanValue(AniState.ChangeState, false);
        this.Status = SkillStatus.None;
        console.log(' skill status set : none');

        // added by vincent at 03/09/2026
        if(inventory) inventory.active = true;
        // console.log("Skill[{0}].UpdateSkill Finish", this.Define.Name);
      }
    }
  }

  /**
   * 伤害判定
   */
  private DoHit(isExecuteHitTimes: boolean = false) {
    console.log('skill error DoHit function is triggered in Skill.ts  isExecuteHitTimes : ', isExecuteHitTimes);

    // if(this.Owner.user?.nickname == "AA00100")console.log("===Skill[{0}].DoHit:[{1}]", this.Define.Name, this.Hit, isExecuteHitTimes);
    let isSkillInterrupt = this.validateIsSkillInterrupt();  //是否中断施法
    //存在子技能，则执行子技能伤害判定
    let existSubSkill: boolean = false;
    if (isExecuteHitTimes && this.Hit > 0 && this.Define.SubSkillIds && this.Define.SubSkillIds.length >= this.Hit) {
      if (!isSkillInterrupt) {  //未中断施法
        // if(this.Owner.user?.nickname == "AA00100")console.log("===SubSkill Cast===", this.Define.Name, this.Hit);
        let subSkill = this.Owner.SkillMgr.GetSkillById(this.Define.SubSkillIds[this.Hit - 1]);
        this.Context.isSubSkill = true;
        subSkill.Cast(this.Context);
        existSubSkill = true;
      }
    }
    this.Hit++;
    if (isSkillInterrupt) {   //中断施法
      // console.error('已中断施法退出，执行中===Status=', this.Status)
      this.SkillInterruptHandle();
      return;
    }

    if (existSubSkill) {
      return;
    }
    console.log("Skill: Hittarget(): this.Context = ", this.Context, "target = ", this.Context.Target, "this.CastTargetStr = ", this.CastTargetStr);
    if (this.CastTargetStr == TargetType[TargetType.Des] && !this.Define.DamageShapeType && !this.Define.isDisplacement) {  //Targeted type, non-shape detection, non-movement
      if (this.Context.Target) {  //存在目标
        // if(this.Owner.user?.nickname == "AA00100")console.log("===HitTarget 1===");
        this.HitTarget(this.Context.Target);
      }
      return;
    }
    if (this.Define.isDisplacement) {  //位移
      if (this.Define.Bullet) { //是子弹
        this.CastBullet();
      }
      this.AddBuff(TriggerType.SkillCastSwayAfter, null);
      return;
    }
    // Added by kky1106
    // if (this.Define.isAside){
    //   this.AddBuff(TriggerType.SkillHit, null);
    // }
    else if (this.Define.DamageShapeType) {  //形状碰撞检测
      let creatureArr = this.GetRangeTargetList(undefined, this.Define.Bullet ? 1 : 2);
      let disAngleArr = this.GetTargetDisList(undefined, this.Define.Bullet ? 1 : 2);
      creatureArr = creatureArr.sort(MathUtil.sortBy('dir', true));   //按距离升序
      if (this.Define.Bullet && !this.Define.BulletIsFromSky) {  
        if(this.Define.VisibleTargets) {
          this.CastBullet(creatureArr, false, disAngleArr); 
        } else {
          let hitNum = this.Define.HitNum || -1;
          if (hitNum > 0) {  //伤害数量
            for (let i = 0; i < creatureArr.length; i++) {
              if (i >= hitNum) {
                creatureArr.splice(i, 1);
                i--;
              }
            }
          }
          this.CastBullet(creatureArr); 
        }       //是子弹，说明是范围内的目标，弹跳球
         //创建子弹
      } else {
        // if(this.Owner.user?.nickname == "AA00100")console.log("===HitTarget 2===" + creatureArr.length);
        for (var target of creatureArr) {
          this.HitTarget(target, creatureArr.length);
        }
      }
      return;
    } else if (this.Define.Bullet) { //是子弹
      if (this.CastTargetStr == TargetType[TargetType.RangeTarget] && !this.Define.RealDetection) { //范围目标并且非实时检测               
        // console.log('DoHit 范围目标并且是子弹')
        let creatureArr = this.GetRangeTargetList(this.Context.isPriorityHitTarget, 1);
        if (this.Define.isNoTargetCast && creatureArr.length < 1) {  //无目标可以释放并且不存在目标
          this.CastBullet(undefined, true);
        } else {
          if (creatureArr.length < 1) {  //无目标不可以释放并且不存在目标，中断施法
            this.SkillInterruptHandle();
            return;
          }
          let targetArr: Array<Creature> = [];
          let index = 0;
          for (var target of creatureArr) {
            if (this.Define.isTowardTarget && index == 0) {  //转向
              this.Target = target;
              let newDegree = Math.round(MathUtil.GetAngle(target.logicPosition.z - this.Owner.logicPosition.z, target.logicPosition.x - this.Owner.logicPosition.x));
              newDegree = BattleGlobal.AngleRangeHandle(newDegree);
              this.Owner.RotateHandle(newDegree, undefined, undefined, this.Context.isImmRotate);
            }
            targetArr = [];
            targetArr.push(target);
            this.CastBullet(targetArr);
            index++;
          }
        }
        return;
      } else {
        this.CastBullet(this.Context.Target ? [this.Context.Target] : undefined);
        return;
      }
    }
    this.DoHitHandle();
  }


  public GetTargetDisList(isPriorityHitTarget = false, useTo: number = 1): Array<Array<Number>> {
    let logicPositionX: number;
    let logicPositionZ: number;
    let logicRadius: number;  //半径
    let blowsNum: number = this.Define.BlowsNum || -1;;   //个数
    let width: number;  //宽
    let height: number;  //长            
    let shapeType = ShapeType.circle;  //形状
    let rectAngle: number;  //矩形角度
    if (this.CastTargetStr == TargetType[TargetType.RangeTarget] ||
      this.CastTargetStr == TargetType[TargetType.Sector] ||
      (this.Define.DamageShapeType && (this.Define.DamageShapeType.toString() == ShapeType[ShapeType.circle]
        || this.Define.DamageShapeType.toString() == ShapeType[ShapeType.sector]))) {   //角色范围中、扇形、圆形、扇形
      logicPositionX = this.Owner.logicPosition.x;
      logicPositionZ = this.Owner.logicPosition.z;
      
      logicRadius = LogicRenderConvert.RenderToLogic_Value(this.Define.AOERange || this.Define.CastRange);  //AOERange存在则说明是伤害角色范围中的AOE区域
    } else if (this.CastTargetStr == TargetType[TargetType.SelectedRange]) { //选择的范围中
      logicPositionX = this.Context.logicPositionX;
      logicPositionZ = this.Context.logicPositionZ;
      logicRadius = LogicRenderConvert.RenderToLogic_Value(this.Define.AOERange);
    } else if (this.Define.DamageShapeType) {
      if (this.Define.DamageShapeType.toString() == ShapeType[ShapeType.rect]) {   //矩形
        //矩形默认以角色为中心，通过AngleRange可控制矩形偏移角度，PositionOffset可以控制偏移距离
        logicPositionX = this.Owner.logicPosition.x;
        logicPositionZ = this.Owner.logicPosition.z;
        width = LogicRenderConvert.RenderToLogic_Value(this.Define.BulletWidth);
        height = LogicRenderConvert.RenderToLogic_Value(this.Define.BulletHeight);
        shapeType = ShapeType.rect;
        rectAngle = this.Owner.logicRotation.y + (this.Define.AngleRange || 0);
      }
    }

    //方向距离逻辑偏移处理
    let positionOffset = this.Define.PositionOffset;  //方向距离偏移
    if (positionOffset) {
      // console.log('方向距离逻辑偏移处理 positionOffset='+positionOffset)
      let rockerSpeedVo = DataManager.Instance.rockerSpeeds[this.Context.dirDegree];
      if (!rockerSpeedVo) {
        // console.log('rockerSpeedVo不存在!' + this.Context.dirDegree)
        return;
      }
      let offsetX = positionOffset * 10 * rockerSpeedVo.x;
      let offsetZ = positionOffset * 10 * rockerSpeedVo.y;
      logicPositionX += offsetX;
      logicPositionZ += offsetZ;
    }
    let Class = this.Owner.characterDefine.Class;
    let isAggroOrder = (Class == Constant.CharacterClass.Fyt || Class == Constant.CharacterClass.ShuiJin);  //防御塔、水晶根据仇恨排序
    let creatureArr = CreatureManager.Instance.FindUnitsInRange(logicPositionX, logicPositionZ, logicRadius, blowsNum, this.Owner.teamType2, true
      , shapeType, width, height, rectAngle, undefined, (this.Define.buffType ? BuffType[this.Define.buffType.toString()] : undefined), (isPriorityHitTarget ? this.Context.Target : undefined),
      isAggroOrder, useTo, this.Owner.characterDefine.IsAttackStealth);  //不存在buff类型，则查所有
    let creatureArr_ = [];
    if(creatureArr.length >= 3) {
      const firstThree = creatureArr.slice(0, 3).filter(item => item !== undefined && item !== null);
      for (let index = 0; index < firstThree.length; index++) {
          const element = creatureArr[index];
          if (element !== undefined && element !== null) {
              creatureArr_.push(element);
          }
      }
    } else if(creatureArr.length  < 3 && creatureArr.length !== 0){
      for (let index = 0; index < 3; index++) {
        const element = creatureArr[index];
        if( element == undefined) {
          creatureArr_.push(creatureArr[creatureArr.length - 1]);
        } else {
          creatureArr_.push(element);
        }
      }
    }
    let disArr = CreatureManager.Instance.FindUnitDistances(logicPositionX, logicPositionZ, logicRadius, blowsNum, this.Owner.teamType2
      , shapeType,rectAngle, (this.Define.buffType ? BuffType[this.Define.buffType.toString()] : undefined), creatureArr_);
    let angles = CreatureManager.Instance.FindUnitAngles(logicPositionX, logicPositionZ, logicRadius, blowsNum, this.Owner.teamType2
      , shapeType,rectAngle, (this.Define.buffType ? BuffType[this.Define.buffType.toString()] : undefined), creatureArr_);
    let disArr_ = [];
    let angles_ = [];
    let delayTimes_ = [];
    if(disArr.length >= 3 && disArr.length !== 0) {
      // Take only the first 3 elements, ensuring we don't exceed array bounds
      const firstThree = disArr.slice(0, 3).filter(item => item !== undefined && item !== null);
      for (let index = 0; index < firstThree.length; index++) {
          const element = disArr[index];
          if (element !== undefined && element !== null) {
              disArr_.push(element);
              angles_.push(angles[index]);
              delayTimes_.push(0);
          }
      }
    } else if( disArr.length < 3 && disArr.length !== 0) {
      for (let index = 0; index < 3; index++) {
        const element = disArr[index];
        if( element == undefined) {
          disArr_.push(disArr[disArr.length - 1]);
          angles_.push(angles[disArr.length - 1]);
          delayTimes_.push(200 * index);
        } else {
          disArr_.push(element);
          angles_.push(angles[index]);
          delayTimes_.push(0);
        }
      }
    }
    //逻辑范围目标测试==============
    // if(this.Owner.user && this.Owner.user.id == User.Instance.user.id){
    //   BattleManager.Instance.LogicRangeTargetTestNode.active = true;
    //   BattleManager.Instance.LogicRangeTargetTestNode.setWorldPosition(LogicRenderConvert.LogicToRender_Value(logicPositionX), 0.1, LogicRenderConvert.LogicToRender_Value(logicPositionZ))
    //   if(shapeType == ShapeType.rect){
    //     BattleManager.Instance.LogicRangeTargetTestNode.setScale(LogicRenderConvert.LogicToRender_Value(width), 1, LogicRenderConvert.LogicToRender_Value(height));
    //     BattleManager.Instance.LogicRangeTargetTestNode.setRotationFromEuler(0, rectAngle, 0);
    //   }else if(shapeType == ShapeType.circle){
    //     BattleManager.Instance.LogicRangeTargetTestNode.setScale(LogicRenderConvert.LogicToRender_Value(logicRadius*2), 1, LogicRenderConvert.LogicToRender_Value(logicRadius*2));
    //   }
    // }
    this.ShapeDetectionEliminate(creatureArr);  //形状检测剔除
    if(creatureArr.length > 0){  //存在目标
      this.Target = creatureArr[0];
    }
    this.lastSearchCreatureArr = creatureArr;
    return [disArr_, angles_, delayTimes_];
  }


  /**
   * 形状检测剔除
   * @param creatureArr 
   */
  private ShapeDetectionEliminate(creatureArr: Array<Creature>) {
    if (this.Define.DamageShapeType) {  //形状碰撞检测
      let damageShapeTypeStr = this.Define.DamageShapeType.toString();
      if (damageShapeTypeStr == ShapeType[ShapeType.sector]) {  //扇形
        for (let i = 0; i < creatureArr.length; i++) {
          let target = creatureArr[i];
          //敌人在我的角度
          let enemyAngle = Math.round(MathUtil.GetAngle(target.logicPosition.z - this.Owner.logicPosition.z, target.logicPosition.x - this.Owner.logicPosition.x));
          enemyAngle = BattleGlobal.AngleRangeHandle(enemyAngle);
          //我的角度
          let myAngle = this.Owner.logicRotation.y;
          //敌人在我攻击的角度中
          let angleRange = this.Define.AngleRange / 2;
          let maxAngle = BattleGlobal.AngleRangeHandle(Math.round(myAngle + angleRange));
          let minAngle = BattleGlobal.AngleRangeHandle(Math.round(myAngle - angleRange));
          //角度范围 0 - 360                 
          //最大 > 最小  (<最大 && >最小)
          //最大 < 最小  (<最大 || >最小)                   
          if ((maxAngle > minAngle && (enemyAngle <= maxAngle && enemyAngle >= minAngle)) ||
            (maxAngle < minAngle && (enemyAngle <= maxAngle || enemyAngle >= minAngle))) { //在范围中
            //  console.log('形状碰撞检测 扇形 在范围中 我的角度='+myAngle+'，敌人在我的角度='+enemyAngle+'，最大角度='+maxAngle+'，最小角度='+minAngle)                        
          } else {  //不在范围中
            creatureArr.splice(i, 1);
            i--;
          }
        }
      }
    }
  }

  public DoHitHandle(isUpdatePeopleNum: boolean = false) {
    // console.log("Skill[{0}].DoHitHandle[{1}] IsBullet:{2}",this.Define.Name,this.Hit,this.Define.Bullet);
    if (isUpdatePeopleNum) {
      this.peopleNum++;
    }
    //指向型，指定目标范围
    if (this.CastTargetStr == TargetType[TargetType.Target] || this.CastTargetStr == TargetType[TargetType.StraightLine] || this.Define.Bullet) {
      if (this.useSingleDamage) {
        if (this.multipleBulletSkillHitMap.get(this.Context.Target.entityId)) {
          this.HitTarget(this.Context.Target, this.peopleNum, undefined, true);
        } else {
          this.multipleBulletSkillHitMap.put(this.Context.Target.entityId, 1);
          this.HitTarget(this.Context.Target, this.peopleNum);
        }
      } else {
        this.HitTarget(this.Context.Target, this.peopleNum);
      }
    } else if ((this.CastTargetStr == TargetType[TargetType.RangeTarget] && !this.Define.Bullet) ||
      this.CastTargetStr == TargetType[TargetType.SelectedRange]) {  //非指向型，范围目标a
      this.HitRange();
    }
    // if(isUpdatePeopleNum){
    //   this.Hit++;
    // }       
  }

  getValueBySkillLv(arr : any): number {
    // buff from skill
    let skillLv = this.skillLv;
    if (!Array.isArray(arr) || skillLv <= 0) return 0;
    let val = arr[skillLv - 1];
    if (val == null) {
        val = arr[0];
    }
    // If even index 0 is null/undefined, return 0; otherwise the found value.
    return val ?? 0;
  }

  /**
   * 释放子弹
   */
  private CastBullet(targetArr?: Array<Creature>, isRealDetection: boolean = false, disAngleArr?: Array<Array<Number>>) {
    // console.error('CastBullet====='+isRealDetection, targetArr)
    if (this.Define.DelayTimes && this.Define.DelayTimes.length > 0) { //每波子弹会有多个子弹组成  
      if (this.Define.BulletAngles) {
        for (let i = 0; i < this.Define.DelayTimes.length; i++) {
          let times = this.Define.DelayTimes[i];
          for (let j = 0; j < times.length; j++) {
            let delay = times[j];  //延时
            let anglesOffest = this.Define.BulletAngles[i][j];  //角度偏移                
            let bullet = new Bullet(this, targetArr, anglesOffest, delay);
            bullet.isRealDetection = isRealDetection;
            this.Bullets.push(bullet);
          }
        }
      }

      if (this.Define.BulletOffsets) {
        for (let k = 0; k < this.Define.DelayTimes.length; k++) {
          let times = this.Define.DelayTimes[k];

          let delay = times[0];  //延时

          // let delay = times[0];
          let xOffset = this.Define.BulletOffsets[k][0];
          let yOffset = this.Define.BulletOffsets[k][1];
          let zOffset = -this.Define.BulletOffsets[k][2];
          let rotation = this.Owner.RenderRotation.y + 180;
          let radian = Math.PI * rotation / 180.0;
          let X = xOffset * Math.cos(radian) + zOffset * Math.sin(radian);
      
          let Z = -xOffset * Math.sin(radian) + zOffset * Math.cos(radian);
          console.log('BulletOffsets X : ', X, ' Z : ', Z);
          let createPosOffset = new Vec3(X, yOffset, Z);
          // let createPosOffset = new Vec3(xOffset, yOffset, zOffset);

          // for (let j = 0; j < times.length; j++) {
          //   let delay = times[j];  //延时
            // let anglesOffest = this.Define.BulletOffsets[i][j];  //角度偏移                
          let bullet = new Bullet(this, targetArr, undefined, delay, undefined, undefined, undefined, createPosOffset);
          bullet.isRealDetection = isRealDetection;
          this.Bullets.push(bullet);
        }
      }

    } else if (this.Define.BulletCount && this.Define.BulletAngleDiff) {
      this.multipleBulletSkillHitMap.clear();
      this.useSingleDamage = true;
      let bulletCountBySkillLv = this.getValueBySkillLv(this.Define.BulletCount);
      let bulletAngleDiff = this.Define.BulletAngleDiff;

      if (bulletCountBySkillLv != 0) {  // only if it valid number
        let bulletCountPerEachSide = Math.floor(bulletCountBySkillLv / 2);  // Math.floor for if count number is even number

        // add middle bullet first
        let midBullet = new Bullet(this, targetArr, 0, 0, 0);
        midBullet.isRealDetection = isRealDetection;
        this.Bullets.push(midBullet);

        // add side bullets
        for (let i = 0; i < bulletCountPerEachSide; i++) {
          let angleDiff = bulletAngleDiff * ( i + 1 );
          let leftSideBullet = new Bullet(this, targetArr, angleDiff, 0, 0);
          leftSideBullet.isRealDetection = isRealDetection;
          this.Bullets.push(leftSideBullet);

          let rightSideBullet = new Bullet(this, targetArr, -angleDiff, 0, 0);
          rightSideBullet.isRealDetection = isRealDetection;
          this.Bullets.push(rightSideBullet);
        }
      }

    } else {
      if(disAngleArr) {
        for (let index = 0; index < disAngleArr[0].length; index++) {
          const dis = disAngleArr[0][index];
          const angle = disAngleArr[1][index];
          const delayTime = disAngleArr[2][index];
          console.log("UpdateBullet.dis", dis);
          console.log("UpdateBullet.angle", angle);
          console.log("UpdateBullet.delayTime", delayTime);
          let bullet = new Bullet(this, targetArr, angle as number, delayTime as number, dis as number, true);
          bullet.isRealDetection = isRealDetection;
          this.Bullets.push(bullet);
        }
      } else {
        if (this.Define.BulletIsFromSky) {
          let constantTargetPos = new Vec3(this.Context.logicPositionX, this.Context.logicPositionX, this.Context.logicPositionZ);
          let bullet = new Bullet(this, targetArr, undefined, undefined, undefined, undefined, constantTargetPos);
          bullet.isRealDetection = isRealDetection;
          this.Bullets.push(bullet)
        } else {
          let bullet = new Bullet(this, targetArr);
          bullet.isRealDetection = isRealDetection;
          
          this.Bullets.push(bullet)
        }
      };
    }

  }


  /**
   * 获取范围目标集合
   * @param isPriorityHitTarget 是否优先查找目标
   * @param useTo 用途 1、查找目标 2、伤害
   */
  public GetRangeTargetList(isPriorityHitTarget = false, useTo: number = 1): Array<Creature> {
    let logicPositionX: number;
    let logicPositionZ: number;
    let logicRadius: number;  //半径
    let blowsNum: number = this.Define.BlowsNum || -1;;   //个数
    let width: number;  //宽
    let height: number;  //长            
    let shapeType = ShapeType.circle;  //形状
    let rectAngle: number;  //矩形角度

    if (this.CastTargetStr == TargetType[TargetType.RangeTarget] ||
      this.CastTargetStr == TargetType[TargetType.Sector] ||
      (this.Define.DamageShapeType && (this.Define.DamageShapeType.toString() == ShapeType[ShapeType.circle]
        || this.Define.DamageShapeType.toString() == ShapeType[ShapeType.sector]))) {   //角色范围中、扇形、圆形、扇形
      logicPositionX = this.Owner.logicPosition.x;
      logicPositionZ = this.Owner.logicPosition.z;
      
      logicRadius = LogicRenderConvert.RenderToLogic_Value(this.Define.AOERange || this.Define.CastRange);  //AOERange存在则说明是伤害角色范围中的AOE区域
    } else if (this.CastTargetStr == TargetType[TargetType.SelectedRange]) { //选择的范围中
      logicPositionX = this.Context.logicPositionX;
      logicPositionZ = this.Context.logicPositionZ;
      logicRadius = LogicRenderConvert.RenderToLogic_Value(this.Define.AOERange);
    } else if (this.Define.DamageShapeType) {
      if (this.Define.DamageShapeType.toString() == ShapeType[ShapeType.rect]) {   //矩形
        //矩形默认以角色为中心，通过AngleRange可控制矩形偏移角度，PositionOffset可以控制偏移距离
        logicPositionX = this.Owner.logicPosition.x;
        logicPositionZ = this.Owner.logicPosition.z;
        width = LogicRenderConvert.RenderToLogic_Value(this.Define.BulletWidth);
        height = LogicRenderConvert.RenderToLogic_Value(this.Define.BulletHeight);
        shapeType = ShapeType.rect;
        rectAngle = this.Owner.logicRotation.y + (this.Define.AngleRange || 0);
      }
    }

    if(this.CastTargetStr == TargetType[TargetType.FriendlyHero] && this.Context.Target) {
      logicPositionX = this.Context.Target.logicPosition.x;
      logicPositionZ = this.Context.Target.logicPosition.z;
    }
 
    //方向距离逻辑偏移处理
    let positionOffset = this.Define.PositionOffset;  //方向距离偏移
    if (positionOffset) {
      // console.log('方向距离逻辑偏移处理 positionOffset='+positionOffset)
      let rockerSpeedVo = DataManager.Instance.rockerSpeeds[this.Context.dirDegree];
      if (!rockerSpeedVo) {
        // console.log('rockerSpeedVo不存在!' + this.Context.dirDegree)
        return;
      }
      let offsetX = positionOffset * 10 * rockerSpeedVo.x;
      let offsetZ = positionOffset * 10 * rockerSpeedVo.y;
      logicPositionX += offsetX;
      logicPositionZ += offsetZ;
    }
    let Class = this.Owner.characterDefine.Class;
    let isAggroOrder = (Class == Constant.CharacterClass.Fyt || Class == Constant.CharacterClass.ShuiJin);  //防御塔、水晶根据仇恨排序
    let creatureArr = CreatureManager.Instance.FindUnitsInRange(logicPositionX, logicPositionZ, logicRadius, blowsNum, this.Owner.teamType2, true
      , shapeType, width, height, rectAngle, undefined, (this.Define.buffType ? BuffType[this.Define.buffType.toString()] : undefined), (isPriorityHitTarget ? this.Context.Target : undefined),
      isAggroOrder, useTo, this.Owner.characterDefine.IsAttackStealth, this.CastTargetStr == TargetType[TargetType.FriendlyHero]? true: false);  //不存在buff类型，则查所有
    if(this.CastTargetStr == TargetType[TargetType.FriendlyHero]) {
      creatureArr = CreatureManager.Instance.FindUnitsInRange(logicPositionX, logicPositionZ, logicRadius, blowsNum, this.Context.Target.teamType2, true
      , shapeType, width, height, rectAngle, undefined, (this.Define.buffType ? BuffType[this.Define.buffType.toString()] : undefined), (isPriorityHitTarget ? this.Context.Target : undefined),
      isAggroOrder, useTo, this.Owner.characterDefine.IsAttackStealth, this.CastTargetStr == TargetType[TargetType.FriendlyHero]? true: false);  //不存在buff类型，则查所有
    }
    if(this.Owner.user?.nickname == "AA00100")console.log('===GetRangeTargetList creatureArr：'+creatureArr.length)


    

    //逻辑范围目标测试==============
    // if(this.Owner.user && this.Owner.user.id == User.Instance.user.id){
    //   BattleManager.Instance.LogicRangeTargetTestNode.active = true;
    //   BattleManager.Instance.LogicRangeTargetTestNode.setWorldPosition(LogicRenderConvert.LogicToRender_Value(logicPositionX), 0.1, LogicRenderConvert.LogicToRender_Value(logicPositionZ))
    //   if(shapeType == ShapeType.rect){
    //     BattleManager.Instance.LogicRangeTargetTestNode.setScale(LogicRenderConvert.LogicToRender_Value(width), 1, LogicRenderConvert.LogicToRender_Value(height));
    //     BattleManager.Instance.LogicRangeTargetTestNode.setRotationFromEuler(0, rectAngle, 0);
    //   }else if(shapeType == ShapeType.circle){
    //     BattleManager.Instance.LogicRangeTargetTestNode.setScale(LogicRenderConvert.LogicToRender_Value(logicRadius*2), 1, LogicRenderConvert.LogicToRender_Value(logicRadius*2));
    //   }
    // }
    this.ShapeDetectionEliminate(creatureArr);  //形状检测剔除
    if(creatureArr.length > 0){  //存在目标
      this.Target = creatureArr[0];
    }
    this.lastSearchCreatureArr = creatureArr;
    return creatureArr;
  }

  /**
   * 朝向目标第一个目标
   * @param creatureArr 
   */
  private TowardTarget(creatureArr: Array<Creature>, isNewSearch = false) {
    if (creatureArr.length > 0 && isNewSearch) { //重新搜索
      let target = creatureArr[0];
      let newDegree = Math.round(MathUtil.GetAngle(target.logicPosition.z - this.Owner.logicPosition.z, target.logicPosition.x - this.Owner.logicPosition.x));
      newDegree = BattleGlobal.AngleRangeHandle(newDegree);
      //角色旋转
      this.Owner.RotateHandle(newDegree, undefined, undefined, isNewSearch);
      if (isNewSearch) {
        // console.log('???GetRangeTargetList RotateHandle newDegree='+newDegree+',target entityId='+target.entityId)
        this.Context.dirDegree = newDegree;
      }
    }
  }

  private HitRange() {
    let creatureArr = this.GetRangeTargetList(undefined, 2);
    console.log("Skill.HitRange(): creatureArr = ", creatureArr);
    for (let index = 0; index < creatureArr.length; index++) {
      const element = creatureArr[index];
      if(this.Define.isPlayOneParticle) {
        if(index == 0) {
          this.HitTarget(element, creatureArr.length, true);
        } else {
          this.HitTarget(element, creatureArr.length, false);
        }
      } else {
        this.HitTarget(element, creatureArr.length);
      }
      
      
    }
    // for (var target of creatureArr) {      
    //   this.HitTarget(target, creatureArr.length);
    // }
  }

  /**
   * 
   * @param target 
   * @param peopleNum 
   * @param isPlayOneParticle 
   * 
   * iro add - isOnlyParticleNoDamage - AAAA AAA AAA AAAA AAA AAA AA AAAA AAA AA AA AAA AAAAAAA AAA AA AA AAA AA AA.
   * AA trueAAA AA AA hitEffectAA AAAA AAA AA AAA.
   * @param onlyEffectNoDamage 
   * @returns 
   */

  private HitTarget(target: Creature, peopleNum: number = 1, isPlayOneParticle?: any, onlyEffectNoDamage : boolean = false) {
    // [PERF Pkg-H] Count individual damage/hit applications. No-op when
    // diagnostics disabled.
    LogicFrameDiagOpt.noteDamageEvent();
    // [PERF Pkg-J] Wrap the whole function so we can compare the total
    // self-time against the sub-section totals (any gap is the
    // un-instrumented small lines: console.log, immunity checks, etc.).
    const _tAll = LogicFrameDiagOpt.beginSection();
    console.log("Skill.HitTarget(): target = ", target, "perpleNum = ", peopleNum);
    if (!target) {
      LogicFrameDiagOpt.endSection('HitTarget', _tAll);
      return;
    }
    let isPlayHitEffect:boolean = !target.IsDeath;

    if (this.Define.ATTFator) {   //存在攻击系数
      if (this.CastTargetStr == TargetType[TargetType.Self] && (target != this.Context.Caster)) {
        LogicFrameDiagOpt.endSection('HitTarget', _tAll);
        return;
      } else if (target == this.Context.Caster) {
        LogicFrameDiagOpt.endSection('HitTarget', _tAll);
        return;
      } else if (target.isImmunity || target.isRetreat || target.EffectMgr.HasEffect(BuffEffect.Invincible)) {
        LogicFrameDiagOpt.endSection('HitTarget', _tAll);
        return;
      }

      if (this.Define.IsCanDodge) {  //当前技能可以闪避掉
        let isDodge = this.IsDodge(target.attributes.Dodge);
        if (isDodge) {  //闪避
          // console.log('闪避===========')
          UIWorldElementManager.Instance.ShowPopupText(PopupType.EffectTips, target, 'AA', undefined, 0.5);
          LogicFrameDiagOpt.endSection('HitTarget', _tAll);
          return;
        }
      }

      if (!onlyEffectNoDamage) {
        // [PERF Pkg-J] Separate Decimal-heavy damage calc from the
        // damage-application chain — they likely warm up at different
        // times (Decimal class init vs UI/HP-bar/popup pool init).
        const _tCalc = LogicFrameDiagOpt.beginSection();
        let damage = this.CalcSkillDamage(this.Context.Caster, target, peopleNum);
        LogicFrameDiagOpt.endSection('HitTarget.CalcSkillDamage', _tCalc);

        const _tDmg = LogicFrameDiagOpt.beginSection();
        target.DoDamage(damage, this.Context.Caster);
        LogicFrameDiagOpt.endSection('HitTarget.DoDamage', _tDmg);
      }
    }
    if (!this.Define.BuffIsFirstPerson || (this.Define.BuffIsFirstPerson && this.Hit == 1)) {
      // [PERF Pkg-J] First buff application of the match likely warms
      // the EffectManager / BuffManager systems.
      const _tBuff = LogicFrameDiagOpt.beginSection();
      this.AddBuff(TriggerType.SkillHit, target);
      LogicFrameDiagOpt.endSection('HitTarget.AddBuff', _tBuff);
    }

    //播放受击特效
    let hitEffect = this.Define.HitEffect;
     console.log("Skill.PlayEffect.Effectype: ", EffectType.Hit, "===hiteffect===", hitEffect, "===target===", target, "this.Define.HitEffectFistPerson = ", this.Define.HitEffectFirstPerson, "this.mFirstBulletHit = ", this.mFirstBulletHit);
     if(isPlayOneParticle) {
      // [PERF Pkg-J] First VFX spawn of the match likely loads a prefab
      // + compiles shaders + warms a particle pool. Strong candidate
      // for the f390 one-shot cost.
      const _tFx = LogicFrameDiagOpt.beginSection();
      this.Owner.PlayEffect(EffectType.Hit, hitEffect, target, undefined, this.Define.HitHeightScale, undefined, !this.Define.isNoUseGlobalEffect);
      LogicFrameDiagOpt.endSection('HitTarget.PlayEffect', _tFx);
     } else if (isPlayOneParticle == undefined) {
      if (hitEffect && this.Owner.user && this.Owner.user.id == User.Instance.user.id && isPlayHitEffect && (!this.Define.HitEffectFirstPerson || this.mFirstBulletHit)) { // Added by kky1106
        const _tFx = LogicFrameDiagOpt.beginSection();
        this.Owner.PlayEffect(EffectType.Hit, hitEffect, target, undefined, this.Define.HitHeightScale, undefined, !this.Define.isNoUseGlobalEffect);
        LogicFrameDiagOpt.endSection('HitTarget.PlayEffect', _tFx);
      } else if( isPlayOneParticle == false) {
        LogicFrameDiagOpt.endSection('HitTarget', _tAll);
        return;
      }
     }

    LogicFrameDiagOpt.endSection('HitTarget', _tAll);
  }


  getBaseDamage(): number {
    const arr = this.Define.BaseDamage;

    // Guard against non‑array or invalid skill level.
    if (!Array.isArray(arr) || this.skillLv <= 0) return 0;
    // Try to fetch the value for the current level first.
    let damageVal = arr[this.skillLv - 1];

    // If that spot is null/undefined, fall back to index 0.
    if (damageVal == null) {
        damageVal = arr[0];
    }

    // If even index 0 is null/undefined, return 0; otherwise the found value.
    return damageVal ?? 0;
  }
  
  getADPlusPercent(): number {
    const arr = this.Define.ADPlusPercent;

    // Guard against non‑array or invalid skill level.
    if (!Array.isArray(arr) || this.skillLv <= 0) return 0;

    // Try to fetch the value for the current level first.
    let percentValue = arr[this.skillLv - 1];

    // If that spot is null/undefined, fall back to index 0.
    if (percentValue == null) {
        percentValue = arr[0];
    }

    // If even index 0 is null/undefined, return 0; otherwise the found value.
    return percentValue ?? 0;
  }
  /*
   * 战斗计算
   */
  private CalcSkillDamage(caster: Creature, target: Creature, peopleNum: number = 1): DamageInfo {
    let attFator = this.Define.ATTFator; //技能攻击系数
    // let BaseDamage = this.Define.BaseDamage[this.skillLv - 1] == undefined ? 0 : this.Define.BaseDamage[this.skillLv - 1];
    let BaseDamage = this.getBaseDamage();
    let ADPlucPercent = this.getADPlusPercent();
    let damageIncreasePercent = this.Define.DamageIncreasePercent ? this.Define.DamageIncreasePercent * peopleNum : 0;  //伤害递增百分比(伤害跟随人数)
    //计算伤害
    // let final = caster.attributes.ATT*attFator*(1 - target.attributes.DEF / (602 + target.attributes.DEF));
    // let final = Decimal.add(Decimal.mul(caster.attributes.ATT, attFator*3), BaseDamage).mul(Decimal.sub(1, Decimal.div(target.attributes.DEF, Decimal.add(60, target.attributes.DEF))));
    let final = new Decimal(0);
    let isCrit = false;
    if (this.Define.DamageType == DamageType[DamageType.Physical]) {
      // final = Decimal.add(Decimal.mul(caster.attributes.ATT, attFator + 1), BaseDamage).sub(target.attributes.DEF);
      if (this.Define?.Type?.toString() == SkillType[SkillType.Normal]) {
        // Final Damage = Raw Damage × (100 / (100 + Armor))
        // - Your AD: 200
        // - Enemy Armor: 100
        // - Damage Dealt: 200 × (100/200) = 200 × 0.5 = **100 damage**


        // **With Armor Penetration:**
        // - Enemy Armor: 100
        // - Your Armor Penetration: 30%
        // - Effective Armor: 100 × 0.7 = 70
        // - Damage: 200 × (100/170) = 200 × 0.588 = **117.6 damage**

        final = new Decimal(caster.attributes.ATT);
        final = Decimal.mul(final, 100).div(Decimal.add(100, target.attributes.DEF));
        final = final.add(final.mul(damageIncreasePercent).div(100));  //伤害 = 伤害 + 伤害 * 伤害递增系数百分比 / 100
        final = final.sub(final.mul(target.attributes.ReduceInjury).div(100));  //伤害 = 伤害 - 伤害 * 减伤百分比 / 100
        // console.log('skill-lv skill final damage is : ', final);
        isCrit = this.IsCrit(caster.attributes.CRI) || this.isBreakingHiddenNormalSkillCrit;
        if (isCrit) {  //概率暴击或破隐普攻必定暴击
          final = final.mul(1.5);  //暴击伤害1.5倍
        }
      } else {
        let totalADPercent = 1 + ADPlucPercent / 100;
        final = Decimal.add(Decimal.mul(caster.attributes.ATT, totalADPercent), BaseDamage);

        final = Decimal.mul(final, 100).div(Decimal.add(100, target.attributes.DEF));
        final = final.add(final.mul(damageIncreasePercent).div(100));  //伤害 = 伤害 + 伤害 * 伤害递增系数百分比 / 100
        final = final.sub(final.mul(target.attributes.ReduceInjury).div(100));  //伤害 = 伤害 - 伤害 * 减伤百分比 / 100
      }

    } else if (this.Define.DamageType == DamageType[DamageType.Magic]) {
      // #### Magic Damage

      // **Formula:**
      // ```
      // Final Damage = (Base + AP Scaling) × (100 / (100 + Magic Resist))
      // ```
      
      // **Example:**
      // - Ability: 300 base + 60% AP
      // - Your AP: 400
      // - Total: 300 + 240 = 540 magic damage
      // - Enemy MR: 80
      // - Final: 540 × (100/180) = **300 damage**
      let totalADPercent = 1 + ADPlucPercent / 100;
      final = Decimal.add(Decimal.mul(caster.attributes.ATT, totalADPercent), BaseDamage);

      final = Decimal.mul(final, 100).div(Decimal.add(100, target.attributes.MR));  // AP scaling isn't implemented yet
    } else if (this.Define.DamageType == DamageType[DamageType.Pure]) {
      // #### True Damage

      // **Formula:**
      // ```
      // Final Damage = Base Damage (no reduction)
      // ```

      final = new Decimal(BaseDamage);
    }

    let damage = new DamageInfo();
    damage.entityId = target.entityId;
    damage.Damage = Decimal.max(1, final.toFixed(1));
    damage.Crit = isCrit;
    damage.isStealth = target.EffectMgr.HasEffect(BuffEffect.Stealth)
    damage.damageType = this.Define.DamageType;

    if (this.Owner.characterDefine.Class == Constant.CharacterClass.Fyt) {
      if (target.creatureType == CreatureType.Character && this.lastHitCharacterEntityId == target.entityId) {
        // damage.Damage = Decimal.max(1, final.toFixed(1)).mul(Math.pow(2, this.continuousHitTimes));
        this.continuousHitTimes++;
        let plusMul = 1 + Math.pow(2, this.continuousHitTimes - 2) * 0.4;
        damage.Damage = Decimal.max(1, final.toFixed(1)).mul(plusMul);
        console.log('plusMul : ' + plusMul);
      } else {
        this.lastHitCharacterEntityId = target.entityId;
        this.continuousHitTimes = 1;
      }
    }

    //吸血
    let vampirism = this.Owner.attributes.Vampirism;
    // console.log("formula vampirism : ", vampirism);
    if (vampirism.gt(0)) {  //吸血概率大于0
      let vampirismValue = Math.max(1, Math.floor(Decimal.mul(final, vampirism).div(100).toNumber()));
      if (vampirismValue > 0) {
        this.Owner.attributes.RestoreHpValue(vampirismValue);
        if (caster.user && caster.user.id == User.Instance.user.id) {  //施法者是当前用户
          UIWorldElementManager.Instance.ShowPopupText(PopupType.Heal, caster, '+' + vampirismValue);
          // console.log("formula vampirism : ", vampirismValue);

        }
      }
    }
    return damage;
  }

  /**
   * 是否暴击
   * @param crit 
   */
  private IsCrit(crit: Decimal): boolean {
    return RandomUtil.limitIntegerBattle(0, 100) < crit.toNumber();
  }
  /**
   * 是否闪避
   * @param dodge 
   */
  private IsDodge(dodge: Decimal): boolean {
    return RandomUtil.limitIntegerBattle(0, 100) < dodge.toNumber();
  }


  /**
   * 子技能重新搜索目标
   */
  public SubSkillNewSearch() {
    //console.log('buffeffect error - Effect.ts OnRemove function - SubSkillNewSearch function is triggered')

    if (this.Hit > 0 && this.Define.SubSkillIds && this.Define.SubSkillIds.length >= this.Hit) {
      let subSkill = this.Owner.SkillMgr.GetSkillById(this.Define.SubSkillIds[this.Hit - 1]);
      if (!subSkill.Define.isNewSearch) {
        return;
      }
      subSkill.Context = this.Context;
      // let creatureArr = subSkill.GetRangeTargetList();
      // subSkill.TowardTarget(creatureArr, true);  //朝向目标
      // subSkill.Context.isPlaySkillAnim = creatureArr.length > 0;  //无人则不播放动画
      subSkill.Context.isPlaySkillAnim = true;
    }
  }

  /**
   * 是否可中断技能施法
   * @returns 
   */
  public isCancelCasting() {
    if (this.Define.againClickIsCancelCasting && this.actionTime > 0) {  //技能中断点击
      return true;
    }
    return false;
  }

  /**
   * 取消释放技能
   */
  public CancelCastSkill() {
    // console.log('CancelCastSkill =============')
    if (this.isCancelCasting()) {  //技能中断点击
      this.isStopCasting = true;
      if (!this.IsCanInterrupt()) {  //不可中断
        return;
      }
      this.SkillInterruptHandle();
    }
  }

  /**
   * 是否可中断
   */
  private IsCanInterrupt(): boolean {
    if (!this.Define.RunningIsCanInterrupt && this.Status == SkillStatus.Running) { //执行中，技能不可中断
      return false;
    }
    return true;
  }

  /**
   * 效验技能是否已中断
   */
  public validateIsSkillInterrupt(): boolean {
    if (this.isStopCasting || this.Owner.battleAttribute.CanInterruptSkillCount > 0) {   //中断施法
      return this.IsCanInterrupt();
    }
    return false;
  }

  /**
   * 技能中断处理
   */
  public SkillInterruptHandle() {
    // console.log('技能中断处理==========')
    this.isStopCasting = true;
    if (!this.Define.Bullet) {  //非子弹
      this.Status = SkillStatus.None;
      console.log(' skill status set : none');
    }

    if (this.Define.IsControlBullet && this.Owner.controlBullet) {
      this.Owner.controlBullet.getComponent(EffectController).bullet.Stoped = true;
    }
    if (!this.Owner.IsDeath) {
      this.Owner.SetAnim(AniState.Idle, true);
    }
    this.actionTime = 0;
    console.log("this.effectNode", this.effectNode)
    if (this.effectNode) {
      this.effectNode.removeFromParent();
    }
    if (this.Owner.entityId == BattleManager.Instance.currentCharacter.entityId) {
      // console.error('停止播放音效')
      // SoundManager.Instance.StopSound(true);  //停止播放音效
    }
  }

  private targetSelectedNode:Node;  //目标选中圆圈
  private lastTargetEntityId:number;  //上次选择目标id

  /**
   * 目标选中更新
   */
  private TargetSelectedUpdate(){
    let target = this.Target;
    if(!target || this.typeStr != SkillType[SkillType.Normal] || !this.Owner || !this.Owner.user || 
      this.Owner.user.id != User.Instance.user.id){ 
      if(this.targetSelectedNode){
        this.targetSelectedNode.removeFromParent();
        this.targetSelectedNode = null;
      }
      return; 
    }
    
    if(target && !target.IsDeath && !this.Owner.IsDeath){  //存在目标,未死亡
      if(!this.targetSelectedNode){
        this.targetSelectedNode = BattleGlobal.skillTipsMap.get(SkillTipsType[SkillTipsType.TargetSelected]) as Node;
      }
      if(!this.lastTargetEntityId || this.lastTargetEntityId != target.entityId){
        this.targetSelectedNode.parent = target.node.parent;
        this.lastTargetEntityId = target.entityId;
      }
   
      let logicDis = this.Owner.Distance(target);
      if(logicDis > LogicRenderConvert.RenderToLogic_Value(BattleGlobal.showSelectedQuanTargetRange)){  //失去目标，在范围外
        this.Target = null;
      }
    }else{ //不存在目标
      if(this.targetSelectedNode){
        this.targetSelectedNode.removeFromParent();
        this.targetSelectedNode = null;
      }
    }
  }

  update(){
    this.TargetSelectedUpdate();
  }

  public RefreshCD() {
    this.cd = 0;
    this.AttackSkillLifeTime = 0;
  }
  public ReduceCoolDown(reducedTime : number) {
    this.cd -= reducedTime;
  }

  /**
   * 回滚状态
   */
  rollback(data: SkillRecord): void {
    if (data.Context) {
      let skill: Skill = null;
      if (data.Context.skillId) {
        skill = this.Owner.SkillMgr.GetSkillById(data.Context.skillId);
      }
      if (!this.Context) {
        this.Context = new BattleContext(skill, this.Owner);
      }
      this.Context.skill = skill;
      this.Context.Caster = this.Owner;
      this.Context.rollback(data.Context);
    } else {
      // [DESYNC-FIX] No Context in the record => no Context after rollback.
      // Without this, a skill that finished/cancelled its cast between
      // record and rollback would keep a stale Context (with old Caster /
      // Target) attached, and any code branching on `this.Context != null`
      // would diverge from the recorded state.
      this.Context = null;
    }
    this.skillId = data.skillId;
    this.Status = data.Status;
    this.cd = data.cd;
    this.castingTime = data.castingTime;
    this.skillTime = data.skillTime;
    if(this.Owner && this.Owner.user?.nickname == "AA00100")console.log("===Hit Time Set 2===" + data.Hit);
    this.Hit = data.Hit;
    this.frameId = data.frameId;
    this.actionTime = data.actionTime;

    let skill = this.Owner.SkillMgr.GetSkillById(data.skillId);
    // [DESYNC-FIX] Clear existing live bullets before restoring from the record.
    // The previous code pushed restored bullets onto the existing array, leaving
    // stale live bullets in place and duplicating the active set.
    this.Bullets.length = 0;
    for (let bulletRecord of data.Bullets) {
      let bullet = new Bullet(skill, undefined, bulletRecord.anglesOffest, bulletRecord.delayTime);
      bullet.rollback(bulletRecord);
      this.Bullets.push(bullet);
    }

    this.isDurationEnd = data.isDurationEnd;
    this.isBreakingHiddenNormalSkillCrit = data.isBreakingHiddenNormalSkillCrit;
    this.isStopCasting = data.isStopCasting;

    //技能最后搜索到目标集合
    if (data.lastSearchCreatureArr) {
      this.lastSearchCreatureArr = [];
      for (let entityId of data.lastSearchCreatureArr) {
        let targetCreature = CreatureManager.Instance.GetCreature(entityId);
        if (targetCreature) {
          this.lastSearchCreatureArr.push(targetCreature);
        }
      }
    } else {
      // [DESYNC-FIX] No targets in record => no targets after rollback.
      // Without this, a skill that searched-and-lost its targets between
      // record and rollback would keep phantom Creature refs in
      // lastSearchCreatureArr; some skill scripts read this array to
      // decide whom to hit next, which is enough to fire an extra
      // RandomUtil.limitBattle() call on the reloaded client.
      this.lastSearchCreatureArr = null;
    }

    this.peopleNum = data.peopleNum;

    // [DESYNC-FIX] Restore the fields that DoHit / DoHitHandle branch on.
    // If these drift, a mid-flight skill replays through a different code path
    // (the DoHit vs DoHitHandle off-by-one-frame divergence in rngTrace).
    this.CastTargetStr = data.CastTargetStr;
    (this as any).useSingleDamage = data.useSingleDamage;
    (this as any).multipleBulletSkillHitMap = DeseTypeConve.conveHashMap(data.multipleBulletSkillHitMap);
    this.continuousHitTimes = data.continuousHitTimes;
    this.lastHitCharacterEntityId = data.lastHitCharacterEntityId;
    this.skillLv = data.skillLv;
    this.ChildAttackSkillStatus = data.ChildAttackSkillStatus;
    this.AttackSkillLifeTime = data.AttackSkillLifeTime;
    this.stackCount = data.stackCount;
    (this as any).stackRemainCd = data.stackRemainCd;
    (this as any).stackExpireCd = data.stackExpireCd;
    this.stackAddedSkillID = data.stackAddedSkillID;
    (this as any).isMainSkill = data.isMainSkill;
  }

}