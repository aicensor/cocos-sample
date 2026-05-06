import { TargetType } from "../UI/Battle/enums/TargetType";
import { BuffEffect } from "../UI/Battle/enums/BuffEffect";
import { TriggerType } from "../UI/Battle/enums/TriggerType";

export class BuffDefine{
    public ID:number=null;
    public Name:string=null;
    public Description:string=null;
    public Icon:string=null;
    public Target:TargetType=null;
    public Effect:string=null;
    public Trigger:TriggerType=null;
    public CD:number=null;
    public Duration:number=null;
    public Interval:number=null;

    public ATTRatio:number=null;
    public DEFRatio:Array<number>;
    public DEFConstantValue:Array<number>;
    public MRRatio:Array<number>;
    public MRConstantValue: Array<number>;
    public ATTFator:number;
    public SPEEDRatio:number;
    public CDRatio:number;
    public HPRatio:number;  //当前血量加成
    public MaxHPRatio:number;  //总血量加成
    public isShowHeroTopIcon:boolean;  //英雄头顶是否显示图标
    public MoveDis:number;  //移动距离
    public isShowGhost:boolean = false; //是否显示残影
    public DodgeRatio:number; //闪避概率加成
    public isBreakingHiddenNormalSkillCrit:boolean;  //是否破隐普攻必定暴击
    public TriggerProbability:number;    //触发概率百分比(不填默认100%) 
    public AttackSpeedRatio: Array<number>; //攻击速度加成百分比
    public VampirismRatio:number; //吸血加成百分比
    public OtherwiseBuff:Array<number>;  //否则执行buff
    public ReduceTreatmentRatio:number;  //降低治疗效果百分比
    public isStackingAllowed:boolean;  //是否允许叠加
    public ReduceInjuryPercent:number;  //减伤百分比
    public HPIntervalRatio:number;  //血量间隔伤害
    public isNoShowParticle:boolean;  //不显示粒子效果
    public PositionOffset:number;  //位置偏移距离
    public isCanImmunized:boolean;  //是否能被免疫
    public heroDeathIsReserve:boolean;  //英雄死亡后是否保留
    public RechargeSkill: Array<number>;
    public Color: string;
    public AnimationClipName: string;
    public DelayTime: number;
    public CustomDuration: Array<number>;
    public ConstantHpRatio: Array<number>;
    public SpeedRatioPerAp: Array<number>;
}