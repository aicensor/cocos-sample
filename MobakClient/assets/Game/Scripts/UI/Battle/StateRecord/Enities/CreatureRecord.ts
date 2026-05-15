import { Vec3, Material, Texture2D, animation, Tween, CCClass } from "cc";
import { CharacterDefine } from "../../../../Data/CharacterDefine";
import { SettlementRewardsDefine } from "../../../../Data/SettlementRewardsDefine";
import { SpawnRuleDefine } from "../../../../Data/SpawnRuleDefine";
import { AIAgent } from "../../AI/AIAgent";
import { Attributes } from "../../Attribute/Attributes";
import { BattleAttribute } from "../../Attribute/BattleAttribute";
import { EntityEffectManager } from "../../Effects/EntityEffectManager";
import { AniState } from "../../enums/AniState";
import { BattleState } from "../../enums/BattleState";
import { CreatureType } from "../../enums/CreatureType";
import { TeamType2 } from "../../enums/TeamType2";
import { AttackerManager } from "../../Managers/AttackerManager";
import { BuffManager } from "../../Managers/BuffManager";
import { EffectManager } from "../../Managers/EffectManager";
import { SkillManager } from "../../Managers/SkillManager";
import { AchievementVo } from "../../Vo/AchievementVo";
// import proto from "../../../../../Proto/proto.js";
import { IStateRecord } from "../IStateRecord";
import { Creature } from "../../Enities/Creature";
import { AIAgentRecord } from "../AI/AIAgentRecord";
import { AttackerManagerRecord } from "../Managers/AttackerManagerRecord";
import { BuffManagerRecord } from "../Managers/BuffManagerRecord";
import { EffectManagerRecord } from "../Managers/EffectManagerRecord";
import { SkillManagerRecord } from "../Managers/SkillManagerRecord";
import { CreatureManager } from "../../Managers/CreatureManager";
import { BattleContextRecord } from "../Models/BattleContextRecord";
import { DataManager } from "../../../../Managers/DataManager";
import { BattleAttributeRecord } from "../Attribute/BattleAttributeRecord";
import { Constant } from "../../../../../../Scripts/Utils/Constant";
import { AIBase } from "../../AI/AIBase";
import { AIBaseRecord } from "../AI/AIBaseRecord";
import { BattleItemManagerRecord } from "../Managers/BattleItemManagerRecord";
import { LevelManagerRecord } from "../Managers/LevelManagerRecord";

export class CreatureRecord implements IStateRecord{
  
    public entityId: number;  //实体id
    public defineId:number; //角色配置id
    public teamType2: TeamType2; //队伍类型
    public logicPosition: Vec3 = new Vec3();   //逻辑位置
    public SkillMgr: SkillManagerRecord;
    public BuffMgr: BuffManagerRecord;
    public EffectMgr: EffectManagerRecord;
    public AttackerMgr: AttackerManagerRecord;
    public ItemMgr: BattleItemManagerRecord;
    public LevelMgr: LevelManagerRecord;
    public IsDeath: boolean = false;  //是否死亡
    public deathTime:Date;  //死亡时间
    public deathFrameId: number = 0; //死亡逻辑帧数
    public birthPosition: Vec3 = new Vec3();  //出生位置
    public birthRotation: Vec3 = new Vec3();  //出生方向
    public logicRotation: Vec3 = new Vec3();   //逻辑方向
   
    public creatureType: CreatureType;   //生物类型
    public aniState:AniState;  //动画状态
    public surplusDieWaitFrame:number = 0;  //剩余死亡等待帧
    public attributes=new Attributes();


    /**角色属性 */
    public notHandleFrameCount: number = 0;  //无操作帧数

    public achievementList = new Array<AchievementVo>();  //战绩数据
    public allSportsItemList = new Array<AchievementVo>();  //所有竞技道具列表
    public useSportsItemList = new Array<AchievementVo>();  //已使用竞技道具列表
    public renTou:number = 0;  //人头
    public zhenWang:number = 0;  //阵亡
    public zhuGong:number = 0;  //助攻
    public score:number = 0;  //得分
    public isMvp:boolean =false;  //是否mvp

    
    public lianXuRenTou:number = 0;  //连续击杀人头
    public lianXuRenTouMax:number = 0;  //连续最多击杀人头数
    public lastJiShaTime:number = 0; //最后击杀时间
    public lianXuJiShaJianGe:number = 0;  //连续击杀间隔时间

    public startBirthPlaceNeedWindHpFrameId:number = -1;  //起始出生地需要回血帧
    public resuFlag:boolean = false;  //是否复活人头
    public resuFrameId:number = -1; //复活帧数
    public newExistOptFrameId:number = -1;  //最新存在操作帧

    public isAiControlFlag:boolean = false; //是否ai控制中
    public aiRoadType:number = Constant.AIRoadType.up;  //ai上下路类型
    public resuCoinCount:number = 0;  //复活币数量
    public resuCoinUseCount:number = 0;  //复活币使用数量
    public aiHeroSkillMoveTargetRecord:AIBaseRecord;  
    
    /**怪物属性 */
    public SpawnId:number;  //刷怪id
    public AI:AIAgentRecord;  //ai代理
    public dir:number=0;  //距离

   
    /**战斗属性 */
    public isCanMove:boolean = true; //是否能移动
    public isCanSkill:boolean = true; //是否能施法
    public isImmunity:boolean = false; //是否免疫(其它玩家技能可以找到，但不能造成伤害)
    public isRetreat:boolean = false; //是否隐退(其它玩家技能不能找到，不能造成伤害)
    public isShowHpNode_:boolean = true;  //是否显示血条节点
    public isUpdateRenderingPos:boolean = true; //是否更新渲染位置
    public isDisplacementing:boolean = false; //是否位移中
    public isTuiKaiing:boolean = false; //是否被推开中
    public isRepeling:boolean = false; //是否被击退中
    public isFollowingCaster:boolean = false;
    public battleAttribute:BattleAttributeRecord;  //战斗属性
    public aggro:number = 0;     //仇恨值
    public noInBattleFrame:number = 0;  //失去战斗帧

    public lastSkillRotateAngle:number = -1;  //上次技能旋转角度
    public lastLogicPosition = new Vec3();  //上次逻辑位置 
    public lastMoveAngle:number = 0;  //上次移动角度

    // added by kky1106 for ram test
    Clear () {
        this.achievementList = null;
        this.allSportsItemList = null;
        this.useSportsItemList = null;
    }
    // ---end

    

    /**
     * 记录状态
     */
    record(data: Creature): void {        
        this.entityId = data.entityId; 
        this.defineId = data.characterDefine ? data.characterDefine.ID : null; 
        this.teamType2 = data.teamType2; 
        this.logicPosition = data.logicPosition; 
        if(data.SkillMgr){
            this.SkillMgr = new SkillManagerRecord(); 
            this.SkillMgr.record(data.SkillMgr);
        }
        if(data.BuffMgr){
            this.BuffMgr = new BuffManagerRecord();
            this.BuffMgr.record(data.BuffMgr);
        }
        if(data.EffectMgr){
            this.EffectMgr = new EffectManagerRecord();
            this.EffectMgr.record(data.EffectMgr);
        }
        if(data.AttackerMgr){
            this.AttackerMgr = new AttackerManagerRecord();
            this.AttackerMgr.record(data.AttackerMgr);
        }
        if (data.ItemMgr) {
            this.ItemMgr = new BattleItemManagerRecord();
            this.ItemMgr.record(data.ItemMgr);
        }
        if (data.LevelMgr) {
            this.LevelMgr = new LevelManagerRecord();
            this.LevelMgr.record(data.LevelMgr);
        }
        this.IsDeath = data.IsDeath;
        this.deathTime = data.deathTime; 
        this.deathFrameId = data.deathFrameId; 
        this.birthPosition = data.birthPosition; 
        this.birthRotation = data.birthRotation; 
        this.logicRotation = data.logicRotation; 
        this.creatureType = data.creatureType; 
        this.aniState = data.aniState; 
        this.surplusDieWaitFrame = data.surplusDieWaitFrame; 
        this.attributes = data.attributes; 
        this.notHandleFrameCount = data.notHandleFrameCount; 
        this.achievementList = data.achievementList; 
        this.allSportsItemList = data.allSportsItemList; 
        this.useSportsItemList = data.useSportsItemList; 
        this.renTou = data.renTou; 
        this.zhenWang = data.zhenWang; 
        this.zhuGong = data.zhuGong; 
        this.score = data.score; 
        this.isMvp = data.isMvp; 
        this.lianXuRenTou = data.lianXuRenTou; 
        this.lianXuRenTouMax = data.lianXuRenTouMax; 
        this.lastJiShaTime = data.lastJiShaTime; 
        this.lianXuJiShaJianGe = data.lianXuJiShaJianGe; 
        this.startBirthPlaceNeedWindHpFrameId = data.startBirthPlaceNeedWindHpFrameId; 
        this.resuFlag = data.resuFlag; 
        this.resuFrameId = data.resuFrameId; 
        this.newExistOptFrameId = data.newExistOptFrameId; 
        this.isAiControlFlag = data.isAiControlFlag; 
        this.aiRoadType = data.aiRoadType; 
        this.resuCoinCount = data.resuCoinCount; 
        this.resuCoinUseCount = data.resuCoinUseCount; 
        this.SpawnId = data.SpawnId; 
        if(data.AI){
            this.AI = new AIAgentRecord();
            this.AI.record(data.AI);
        }

        this.dir = data.dir; 
        this.isCanMove = data.isCanMove; 
        this.isCanSkill = data.isCanSkill; 
        this.isImmunity = data.isImmunity; 
        this.isRetreat = data.isRetreat; 
        this.isShowHpNode_ = data.isShowHpNode_; 
        this.isUpdateRenderingPos = data.isUpdateRenderingPos; 
        this.isDisplacementing = data.IsDisplacementing; 
        this.isTuiKaiing = data.isTuiKaiing;
        this.isRepeling = data.isRepeling;
        this.isFollowingCaster = data.IsFollowingCaster;  // [DESYNC-FIX] was silently always false after rollback, causing position drift and RNG divergence

        this.battleAttribute = new BattleAttributeRecord();
        this.battleAttribute.record(data.battleAttribute);
        
        this.aggro = data.aggro; 
        this.noInBattleFrame = data.noInBattleFrame; 
        this.lastSkillRotateAngle = data.lastSkillRotateAngle; 
        this.lastLogicPosition = data.lastLogicPosition; 
        this.lastMoveAngle = data.lastMoveAngle; 
        if(data.aiHeroSkillMoveTarget){
            this.aiHeroSkillMoveTargetRecord = new AIBaseRecord();
            this.aiHeroSkillMoveTargetRecord.record(data.aiHeroSkillMoveTarget);
        }
        

    }

}