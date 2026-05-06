import { SkillType } from "../UI/Battle/enums/SkillType";
import { TargetType } from "../UI/Battle/enums/TargetType";
import { ShapeType } from "../UI/Battle/enums/ShapeType";
import { DetectionType } from "../UI/Battle/enums/DetectionType";
import { BuffType } from "../UI/Battle/enums/BuffType";

export class SkillDefine{
    public ID:number=null;
    public Name:string=null;
    public Description:string=null;
    public Icon:string=null;
    public Type:SkillType=null;
    public CastTarget:TargetType=null;
    public CastRange:number=null;
    public ActionTime:number;
    public CastTime:number=null;
    public BlowsNum:number;

    public CD:Array<number>=null;
    public Bullet:boolean;
    public RealDetection:boolean;
    public MultipleHit:boolean;
    public BulletWidth:number;
    public BulletHeight:number;
	public BulletSpeed:number;
	public BulletResource:string;
	public AOERange:number;
	public AOEEffect:string;
	public SkillAnim:string;
	public Duration:number;
    public Interval:number;
	public HitTimes:Array<number>;
	public HitEffect:string;
	public Buff:Array<number>;
    public ATTFator:number;

    public Sketch:string;  //简述
    public isNoTargetCast:boolean;  //possible to targeting or not 
    public isTowardTarget:boolean;  //direction while release
    public ParentSkillId:number; //所属技能id
    public SegmentsNum:number; //连招段数
    public SegmentsTime:number; //连招时间允许范围
    public DamageShapeType:ShapeType;  //判断伤害形状类型
    public TargetDetectionType:DetectionType;  //Object Detection types
    public AngleRange:number;  //角度范围
    public isCanMove:boolean;  //释放时是否可以移动
    public isDisplacement:boolean;  //isDisplacement means character is moving while skill is running
    public SubSkillIds:Array<number>;  //子技能集合(由父技能HitTimes下标1开始指定子技能的执行时机)
    public PositionOffset:number; //Displacement distance
    public BulletAngles:Array<Array<number>>; //每波子弹夹角集合
    public BulletOffsets:Array<Array<number>>; //每波子弹夹角集合
    public BulletCount:Array<number>;
    public BulletAngleDiff: number;
    public DelayTimes:Array<Array<number>>;  //Bullet delay set for each wave
    public isTuiKai:boolean; //是否推开
    public isMoveToLastHitTarget: boolean;
    public isStop:boolean; //位移碰到敌人是否停下
    public isNewSearch:boolean;   //是否重新搜索目标
    public DamageIncreasePercent:number;  //伤害递增百分比(伤害更随人数)
    public DisappearEffect:string;  //闪现消失前特效
    public AppearEffect:string;  //闪现出现特效
    public isCanRotate:boolean; //释放时是否可以旋转
    public BulletStopTime:number;  //子弹停留时间
    public BulletIsConvergeHero:boolean;   //子弹是否汇聚到英雄
    public BulletConvergeHeroSpeed:number;  //子弹汇聚到英雄速度
    public buffType:BuffType;  //buff类型
    public HitHeightScale:number;  //Hit position height ratio
    public BuffIsFirstPerson:boolean;  //Whether buff only affects the first person
    public HitNum:number;   //Number of damage instances
    public isMinimapShow:boolean;  //Whether minimap display
    public againClickIsCancelCasting:boolean;  //Whether clicking again interrupts casting
    public RunningIsCanInterrupt:boolean;   //If the projectile has not yet been spawned, it can be interrupted. Once the projectile is spawned, the effect cannot be interrupted – except for displacement‑thrust skills.
    public IsCanDodge:boolean;  //是否可以闪避掉
    public BulletPositionOffset:number; //子弹位置偏移
    public DeathIsInterrupt:boolean;   //Whether skills are interrupted upon death
    public aiAttackIsNoCast:boolean;  //ai攻击时是否不释放
    public aiEscapeIsCast:boolean;    //ai逃跑时是否释放
    public isNoUseGlobalEffect:boolean; //Do not use global hit effect
    public IsSearchRangeOutsideTarget:boolean;  //Whether targets outside the search range are released
    public HitEffectFirstPerson:boolean;    // Added by kky1106 AA AAAAAA AAA AAAA    
    public YOffset:number; // Added by kky1106 AAA AAAA
    public BaseDamage:Array<number>=null;
    public ADPlusPercent:Array<number>=null;
    public DamageType: string;
    public ChildSkillIdOnAttack: number;
    public ParentSkillIdOnAttack: number;
    public AttackSkillLifeTime:number;
    public IsUseCustomSkillTip: boolean;
     //added by vincent at 03/11/2026
    public SkillInterval:Array<number>=null; // recast time to stack skill
    public SubsequentSkillIds:Array<number>=null; // sub skill ids whiling stacking
    public IntervalMaxCD:number;// skill recast maxium time
    public VisibleTargets: Boolean;
    public InvisibleRangeBg: Boolean;
    public isPlayOneParticle: Boolean; // whether to apply one target among several targets
    public BulletIsFromSky: Boolean;
    public IsControlBullet: Boolean;
    public ExternalRadius: number;

    // iro add - params for ashe skill1   start-----
    public IsStackType : Boolean;
    public MaxStackCount : number;
    public DefaultStackCount : number;
    public StackRechargeCondition : number;
    public StackRemainDuration : number;
    public StackExpireDuration : number;
    //-------------------------------------------end


    //added by vincent at 04/02/2026  Rotate, Attack and shooting
    public RotateAttack: boolean;
}