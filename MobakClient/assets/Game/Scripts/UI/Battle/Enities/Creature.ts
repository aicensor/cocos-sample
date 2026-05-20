import { TeamType2 } from "../enums/TeamType2";
import { Node, Vec3, lerp, AnimationComponent, animation, director, Material, SkinnedMeshRenderer, Quat, tween, Tween, Canvas, Color, Texture2D, Vec2, instantiate, SkeletalAnimation, UIOpacity, SkeletalAnimationState, CapsuleCharacterController } from "cc";
import { LogicRenderConvert } from "../Utils/LogicRenderConvert";
import { setWorldPositionIfChanged, setWorldPositionVec3IfChanged } from "../Utils/TransformOpt";
import { DesyncDetector } from "../Utils/DesyncDetector";
import { LogicFrameDiagOpt } from "../Utils/LogicFrameDiagOpt";
import { MathUtil } from "../../../Utils/MathUtil";
import { NetConfig } from "../../../Network/NetConfig";
import { UIHpBar } from "../UIHpBar";
import { SkillManager } from "../Managers/SkillManager";
import { BattleContext } from "../Models/BattleContext";
import { BuffDefine } from "../../../Data/BuffDefine";
import { BuffManager } from "../Managers/BuffManager";
import { CharacterDefine } from "../../../Data/CharacterDefine";
import { DataManager } from "../../../Managers/DataManager";
import { DamageInfo } from "../Vo/DamageInfo";
import { SkillResult } from "../enums/SkillResult";
import { BattleState } from "../enums/BattleState";
import { EffectManager } from "../Managers/EffectManager";
import proto from "../../../../Proto/proto.js";
import { CreatureType } from "../enums/CreatureType";
import { BattleManager } from "../Managers/BattleManager";
import { SpawnRuleDefine } from "../../../Data/SpawnRuleDefine";
import { UIWorldElementManager } from "../UIWorldElementManager";
import { CollisionCheckManager } from "../Managers/CollisionCheckManager";
import { Skill } from "../Models/Skill";
import { Attributes } from "../Attribute/Attributes";
import { EffectType } from "../Effects/EffectType";
import { FXManager } from "../Effects/FXManager";
import { EntityEffectManager } from "../Effects/EntityEffectManager";
import { AnimationEventController } from "../Effects/AnimationEventController";
import { AniState } from "../enums/AniState";
import { Bullet } from "../Models/Bullet";
import { PopupType } from "../enums/PopupType";
import { User } from "../../../Models/User";
import { BattleGlobal } from "../Utils/BattleGlobal";
import { AchievementVo } from "../Vo/AchievementVo";
import { NetClientBattle } from "../../../Network/Battle/NetClientBattle";
import { BattleService } from "../../../Services/BattleService";
import { RoomService } from "../../../Services/RoomService";
import { LocalStorageUtil } from "../../../Utils/LocalStorageUtil";
import { EventManager } from "../../Common/Event/EventManager";
import { EventType } from "../../Common/Event/EventType";
import { SettlementRewardsDefine } from "../../../Data/SettlementRewardsDefine";
import { DataUtil } from "../../../Utils/DataUtil";
import { Buff } from "../Models/Buff";
import { Util } from "../../../Utils/Util";
import { RandomUtil } from "../Utils/RandomUtil";
import { TipsManager } from "../../TipsManager";
import { BattleData } from "../Utils/BattleData";
import { AttackerManager } from "../Managers/AttackerManager";
import { CharacterManager } from "../Managers/CharacterManager";
import { CreatureManager } from "../Managers/CreatureManager";
import Decimal from "decimal.js";
import { BuffEffect } from "../enums/BuffEffect";
import { GhostManager } from "../Effects/GhostManager";
import { BattleAttribute } from "../Attribute/BattleAttribute";
import { TweenPosition } from "../Utils/Tween/TweenPosition";
import { AIAgent } from "../AI/AIAgent";
import { PoolManager } from "../../../Managers/PoolManager";
import { GameStaticBatch } from "../../BatchRendering/GameStaticBatch";
import { UIMinimapManager } from "../Minimap/UIMinimapManager";
import { ShapeType } from "../enums/ShapeType";
import { BattleSoundTipsManager } from "../Managers/BattleSoundTipsManager";
import { IStateRecord } from "../StateRecord/IStateRecord";
import { CreatureRecord } from "../StateRecord/Enities/CreatureRecord";
import { IStateRollback } from "../StateRecord/IStateRollback";
import { DeseTypeConve } from "../Utils/DeseTypeConve";
import { OptType } from "../enums/OptType";
import { SoundDefine } from "../../../../../Scripts/Sound/SoundDefine";
import { Constant } from "../../../../../Scripts/Utils/Constant";
import { AIHeroSkillMoveTarget } from "../AI/AIHeroSkillMoveTarget";
import { LevelManager } from "../Managers/LevelManager";
import { BattleItemManager } from "../Managers/BattleItemManager";
import { CoinManager } from "../Managers/CoinManager";
import { UITestHero } from "../UI/UITestHero";
import { Collider } from "./Collider";

export class Creature implements IStateRollback {

  /**
   * [PERF Pkg-L] Off-screen animation freeze.
   *
   * Cocos Creator's render pipeline auto-frustum-culls off-screen
   * meshes (no GPU draw cost), but Cocos's `AnimationController` still
   * runs its per-frame state-machine evaluation, curve sampling, slerp,
   * matrix compose, and `setRTS` -> `invalidateChildren` cascade on
   * every creature regardless of camera visibility. In the profile
   * that chain (sampleInput + evaluate + slerp + fromSRT + multiply +
   * transformMat4) was ~3% of total CPU steadily, plus a per-frame
   * contribution to the high-creature-count heavy frames we're now
   * chasing (f3217 @ 85 creatures = 93 ms, ~43 ms of which is
   * un-instrumented per-creature work).
   *
   * When this flag is true, Creature.update() reads the visibility
   * flag already computed by UIWorldElement for the creature's HP bar
   * (same viewport-cull check Pkg-B/C established) and toggles
   * animationController.enabled accordingly. Skinned-mesh bone
   * evaluation halts for off-screen creatures; on-screen pan-back
   * resumes from the paused pose.
   *
   * Determinism: animationController.enabled is purely render-side --
   * lockstep game state (creature.attributes, RNG, frame counter) is
   * not touched. Two clients pointing different cameras at the same
   * scene see the same game state but render different subsets.
   *
   * Visual side-effect: if a creature dies while off-screen and the
   * player pans back, the death animation may snap rather than play
   * smoothly from frame 0. Acceptable trade-off; refine if reported.
   */
  // Runtime-mutable (was `readonly`). Flipped by PerfFlagsPanel.
  public static FREEZE_OFFSCREEN_ANIM: boolean = false;

  /**
   * [PERF Pkg-L] Cached last-toggle state for the freeze logic.
   * Avoids redundant `animationController.enabled = ...` writes when
   * visibility hasn't changed. Reduces per-frame overhead to just
   * the read + compare.
   */
  private _lastAnimEnabled: boolean = true;

  /**
   * [PERF Pkg-L] Reset every live creature's animation-controller to
   * the un-frozen state. Used when FREEZE_OFFSCREEN_ANIM is toggled
   * OFF at runtime (via PerfFlagsPanel) — otherwise creatures the cull
   * had paused will stay paused forever, because the per-frame block
   * in update() is gated by FREEZE_OFFSCREEN_ANIM and won't run.
   *
   * Resets BOTH the controller.enabled flag AND the per-instance
   * _lastAnimEnabled cache: if we left the cache at `false` while the
   * actual controller is now `true`, a subsequent FREEZE-on tick would
   * see `wantEnabled === _lastAnimEnabled` (both false for off-screen
   * units) and short-circuit, leaving the controller stuck enabled.
   */
  public static UnfreezeAll(): void {
    const list = CreatureManager.Instance && CreatureManager.Instance.orderedCreatureList;
    if (!list) return;
    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      if (!c) continue;
      if (c.animationController) c.animationController.enabled = true;
      c._lastAnimEnabled = true;
    }
  }

  public entityId: number;  //实体id
  public characterDefine: CharacterDefine;  //角色配置
  // [PERF] Cached logic-unit geometry. Populated once in the constructor
  // after characterDefine is assigned. Reading these saves a
  // `LogicRenderConvert.RenderToLogic_Value(...)` call (multiply +
  // Math.floor) per access — and these defines are read many times per
  // frame from collision / AoE / hit-detection paths. _isShapeCircle /
  // _isShapeRect cache the result of the existing
  // `Shape.toString() == ShapeType[Shape.circle|rect]` comparison so hot
  // loops don't keep doing the enum reverse-lookup string compare.
  public _radiusLogic: number = 0;
  public _widthLogic: number = 0;
  public _lengthLogic: number = 0;
  public _maxExtentLogic: number = 0;     // = _radiusLogic for circles, max(width,length) for rects — broadphase pad
  public _isShapeCircle: boolean = false;
  public _isShapeRect: boolean = false;
  public teamType2: TeamType2; //队伍类型
  public node: Node;  //节点对象
  public logicPosition: Vec3 = new Vec3();   //逻辑位置
  public renderPosition: Vec3 = new Vec3();   //渲染位置
  public SkillMgr: SkillManager;
  public BuffMgr: BuffManager;
  // public Collider : Collider;
  public BattleState: BattleState = BattleState.Idle;
  public EffectMgr: EffectManager;
  public AttackerMgr: AttackerManager;
  public LevelMgr : LevelManager;
  public ItemMgr : BattleItemManager;
  public CoinMgr : CoinManager;
  public IsDeath: boolean = false;  //是否死亡
  public deathTime: Date;  //死亡时间
  public deathFrameId: number = -1; //死亡逻辑帧数
  public birthPosition: Vec3 = new Vec3();  //出生位置
  public birthRotation: Vec3 = new Vec3();  //出生方向
  public logicRotation: Vec3 = new Vec3();   //逻辑方向
  
  public creatureType: CreatureType;   //生物类型
  public hpBarNode: Node;  //血条节点
  public _amend: Vec3 = new Vec3();  //修正值 
  private collisionTempVec3: Vec3 = new Vec3();  //碰撞临时坐标
  public aniState: AniState;  //动画状态
  public surplusDieWaitFrame: number = 0;  //剩余死亡等待帧
  public attributes = new Attributes();
  public materialArr: Array<Material> = null;   //共享材质列表
  public materialMainTextureArr: Array<Texture2D> = null;  //材质贴图

  public settlementRewardsDefine: SettlementRewardsDefine;   //结算奖励配置

  public deathReplaceNode: Node; //死亡后替换节点
  public effectParentNode: Node;  //特效父节点
  /** 组件 */
  // public animationComponent: AnimationComponent; //动画组件
  public EntityEffectMgr: EntityEffectManager;  // 特效管理器组件
  public animationController: animation.AnimationController;  //动画控制器

  /**角色属性 */
  public user: proto.Message.NUser = null;
  public notHandleFrameCount: number = 0;  //无操作帧数

  public achievementList = new Array<AchievementVo>();  //战绩数据
  public allSportsItemList = new Array<AchievementVo>();  //所有竞技道具列表
  public useSportsItemList = new Array<AchievementVo>();  //已使用竞技道具列表
  public renTou: number = 0;  //人头
  public zhenWang: number = 0;  //阵亡
  public zhuGong: number = 0;  //助攻
  public score: number = 0;  //得分
  public isMvp: boolean = false;  //是否mvp

  public lianXuRenTou: number = 0;  //连续击杀人头
  public lianXuRenTouMax: number = 0;  //连续最多击杀人头数
  public lastJiShaTime: number = 0; //最后击杀时间
  public lianXuJiShaJianGe: number = 0;  //连续击杀间隔时间

  public startBirthPlaceNeedWindHpFrameId: number = -1;  //起始出生地需要回血帧
  public resuFlag: boolean = false;  //是否复活人头
  public resuFrameId: number = -1; //复活帧数
  public newExistOptFrameId: number = -1;  //最新存在操作帧

  public minimapCharacterNode: Node;  //小地图角色节点
  public isAiControlFlag: boolean = false; //是否ai控制中
  public aiRoadType: number = Constant.AIRoadType.up;  //ai上下路类型
  public resuCoinCount: number = 0;  //复活币数量
  public resuCoinUseCount: number = 0;  //复活币使用数量
  public aiHeroSkillMoveTarget:AIHeroSkillMoveTarget;  //ai英雄技能向目标移动
  public reqToOutRoom: boolean = false;

  /**怪物属性 */
  public SpawnId: number;  //刷怪id
  public AI: AIAgent;  //ai代理
  public dir: number = 0;  //距离


  /**战斗属性 */
  public isCanMove: boolean = true; //是否能移动
  public isCanSkill: boolean = true; //是否能施法
  public isImmunity: boolean = false; //是否免疫(其它玩家技能可以找到，但不能造成伤害)
  public isRetreat: boolean = false; //是否隐退(其它玩家技能不能找到，不能造成伤害)
  public isShowHpNode_: boolean = true;  //是否显示血条节点
  public isUpdateRenderingPos: boolean = true; //是否更新渲染位置
  private isDisplacementing: boolean = false; //是否位移中
  public isTuiKaiing: boolean = false; //是否被推开中
  public isRepeling: boolean = false; //是否被击退中
  public IsFollowingCaster: boolean = false;
  public battleAttribute = new BattleAttribute(this);  //战斗属性
  public aggro: number = 0;     //仇恨值
  public dropsAngle: number = 0;  //掉落角度
  public noInBattleFrame: number = 0;  //失去战斗帧
  private corpseSinkTimer: any;
  private corpseSinkTween: Tween<Node>;

  public lastSkillRotateAngle: number = -1;  //上次技能旋转角度
  public lastLogicPosition = new Vec3();  //上次逻辑位置 
  public lastMoveAngle: number = 0;  //上次移动角度
  public yPosOffSet: number = 0;  // iro add - param for BuffEffect.Fly type

  public controlBullet: Node;

  public moveVec = new Vec3(0, 0, 0);
  public isMove : boolean = false;
  public lastSkillCastDegree: number = -1;

  // // Added by kky1106
  // public mSkeletonAnimation: SkeletalAnimation; 
  // private AniArr = ["Move", "Attack", "Attack2", "Attack3", "SkillA", "SkillB", "SkillC", "Death"];
  // // ---end
  constructor(teamType2: TeamType2, node: Node, define: CharacterDefine, user: proto.Message.NUser, creatureType: CreatureType, birthPosition: Vec3 = null, birthRotation: Vec3 = null) {
    //初始化基础属性
    this.attributes.InitBasicAttributes(define, user, creatureType);

    this.user = user;
    this.creatureType = creatureType;
    this.teamType2 = teamType2;
    this.node = node;
    this.characterDefine = define;
    // [PERF] Populate cached logic-unit geometry. characterDefine fields
    // don't change after assignment, so this runs exactly once. Same
    // RenderToLogic_Value calls the original hot paths used, so values
    // are bit-identical (Math.floor(value * 1000)).
    this._radiusLogic = LogicRenderConvert.RenderToLogic_Value(define.Radius);
    this._widthLogic = LogicRenderConvert.RenderToLogic_Value(define.Width);
    this._lengthLogic = LogicRenderConvert.RenderToLogic_Value(define.Long_);
    this._isShapeCircle = define.Shape.toString() == ShapeType[ShapeType.circle];
    this._isShapeRect = define.Shape.toString() == ShapeType[ShapeType.rect];
    this._maxExtentLogic = this._isShapeCircle
        ? this._radiusLogic
        : Math.max(this._widthLogic, this._lengthLogic);
    // this.animationComponent = node.getComponent(AnimationComponent);
    this.EntityEffectMgr = node.getComponent(EntityEffectManager);
    this.animationController = node.getComponent(animation.AnimationController);
    // this.mSkeletonAnimation = this.node.children[0].getComponent(SkeletalAnimation); // Added by kky1106
    // if(this.mSkeletonAnimation)this.mSkeletonAnimation.on('finished', this.onAnimationFinished, this);

    if (this.node.parent.active) {
      //播放空闲动画
      this.SetAnim(AniState.Idle, true);
    }
    //结算奖励配置
    this.settlementRewardsDefine = DataManager.Instance.settlementRewardss[define.RewardId];
    //获取所有材质
    this.getAllMaterials();

    this.node.active = true;

    //出生位置
    if (birthPosition) {
      this.birthPosition = birthPosition;
      this.node.parent.setWorldPosition(birthPosition.x, birthPosition.y, birthPosition.z);
    } else {
      this.node.parent.getWorldPosition(this.birthPosition);
    }
    //初始化逻辑位置、方向
    node.parent.getWorldPosition(this.renderPosition);
    LogicRenderConvert.RenderToLogic_TwoVec3(this.logicPosition, this.renderPosition);
    this.lastLogicPosition.set(this.logicPosition.x, this.logicPosition.y, this.logicPosition.z);  //最后移动的逻辑位置
    node.parent.rotation.getEulerAngles(this.logicRotation);

    //出生方向
    if (birthRotation) {
      this.birthRotation = birthRotation;
      node.parent.setRotationFromEuler(birthRotation.x, birthRotation.y, birthRotation.z);
    } else {
      this.birthRotation.set(this.logicRotation.x, this.logicRotation.y, this.logicRotation.z);
    }

    this.SkillMgr = new SkillManager(this);
    this.BuffMgr = new BuffManager(this);
    this.EffectMgr = new EffectManager(this);
    this.AttackerMgr = new AttackerManager(this);
    this.LevelMgr = new LevelManager(this);
    this.ItemMgr = new BattleItemManager(this);
    // let colliderNode = this.node.getComponent(Collider);
    // if (colliderNode) {
    //   colliderNode.setOwner(this);
    // }
    if (this.creatureType == CreatureType.Character) {
      this.CoinMgr = new CoinManager(this);
    }


    this.AI = new AIAgent(this);
    if(this.creatureType == CreatureType.Character){
      this.aiHeroSkillMoveTarget = new AIHeroSkillMoveTarget(this);
    }
    
    this.IsDeath = false;
    this.node.active = true;
    //创建残影
    if (this.SkillMgr.IsExistShowGhostSkill()) {  //存在显示残影技能
      GhostManager.Instance.CreateGhost(this);
    }
    this.AnimEnableOrStop(true);  //启用动画组件
    this.CreateEffectParentNode(); //创建特效存放的父节点
    this.effectParentNode.removeAllChildren();
    this.BattleState = BattleState.Idle;
    //以下是测试生物范围大小代码=================================
    // let testPrefab =  BattleManager.Instance.LogicRangeTargetTestNode;
    // let testNode = instantiate(testPrefab);
    // testNode.active = true;
    // this.node.parent.addChild(testNode);
    // if(this.characterDefine.Shape.toString() == ShapeType[ShapeType.rect]){
    //   testNode.setScale(this.characterDefine.Width, 1, this.characterDefine.Height);
    //   testNode.setRotationFromEuler(0, this.logicRotation.y, 0);
    // }else if(this.characterDefine.Shape.toString() == ShapeType[ShapeType.circle]){
    //   testNode.setScale(this.characterDefine.Radius*2, 1, this.characterDefine.Radius*2);
    // }  

    if (Constant.IsUsePhysicsMove) {
      this.node.parent.addComponent(CapsuleCharacterController);
      let capsuleCharacterController = this.node.parent.getComponent(CapsuleCharacterController);
      capsuleCharacterController.skinWidth = 0.1;
      capsuleCharacterController.radius = 0.25;
      capsuleCharacterController.stepOffset = 0.2;
      capsuleCharacterController.enabled = true;
  }
  }

  /**
   * 获取所有的材质
   */
  public getAllMaterials() {
    let skinnedMeshRendererArr = this.node.getComponentsInChildren(SkinnedMeshRenderer);
    if (skinnedMeshRendererArr) {
      if (!this.materialArr) {
        this.materialArr = [];
        this.materialMainTextureArr = [];
        for (let i = 0; i < skinnedMeshRendererArr.length; i++) {
          let meshRenderer = skinnedMeshRendererArr[i];
          for (let j = 0; j < meshRenderer.materials.length; j++) {
            let mat = meshRenderer.materials[j];  //材质                
            let mainTexture = mat.getProperty('mainTexture') as Texture2D;
            this.materialMainTextureArr.push(mainTexture);
            // if(this.user && this.user.nickname == "AA00100")console.log('===getAllMaterials mainTexture =', mainTexture)
            this.materialArr.push(mat);
          }
        }
      }
    }
  }

  /**
   * 设置位移状态
   */
  public set IsDisplacementing(value: boolean) {
    this.isDisplacementing = value;
    this.animationController.setValue(AniState[AniState.IsDisplacementing], value);  //设置位移状态
  }
  public get IsDisplacementing() {
    return this.isDisplacementing;
  }

  public get IsShowHpNode() {
    return this.isShowHpNode_;
  }
  public set IsShowHpNode(value: boolean) {
    this.isShowHpNode_ = value;
    if (!value) { //隐藏
      //把血条位置设置远一些避免显示的时候插值过来
      let pos = this.hpBarNode.position;
      this.hpBarNode.setPosition(pos.x + 1500, pos.y, pos.z);
    }
  }

  /**
   * 添加道具
   * @param itemId 道具id
   * @param count 数量
   * @param Array 集合
   */
  private AddItems(itemId: number, count: number, arr: Array<AchievementVo>) {
    if (!itemId || !count || !arr) {
      return;
    }
    let achievementVo: AchievementVo = null;
    for (let i = 0; i < arr.length; i++) {
      let av = arr[i];
      if (av.itemId == itemId) {
        achievementVo = av;
        break;
      }
    }

    if (achievementVo) {  //存在
      achievementVo.count += count;
    } else {
      achievementVo = new AchievementVo(itemId, count);
      arr.push(achievementVo);
    }
  }

  /**
   * 添加竞技道具
   * @param sportsItems 竞技道具列表
   */
  public AddSportsItems(sportsItems: Array<proto.Message.INItem>) {
    if (sportsItems) {
      for (let i = 0; i < sportsItems.length; i++) {
        let item = sportsItems[i];
        this.AddItems(item.itemId, item.count, this.allSportsItemList);
      }

      this.RefreshSportsItemsUI();
    }
  }

  /**
   * 添加战斗收益
   * @param itemId 道具id
   * @param count 数量
   */
  public AddAchievement(itemId: number, count: number, achievementStrArr: Array<string>, deathCreature?: Creature, isZhugongFlag: boolean = false): string {
    if (!itemId || !count) {
      return;
    }
    this.AddItems(itemId, count, this.achievementList);

    let itemDefine = DataManager.Instance.items[itemId];
    if (itemDefine.Type == Constant.ItemType.SPORTS) {  //竞技道具
      this.AddItems(itemId, count, this.allSportsItemList); //添加到竞技道具
      // console.log('竞技道具刷新='+JSON.stringify(this.allSportsItemList))
      this.RefreshSportsItemsUI();
    }
    let str = itemDefine.Name + '+' + count;
    if (achievementStrArr) {
      achievementStrArr.push(str);
    }



    //显示掉落
    // if (BattleGlobal.isStandaloneFlag) {
      if (deathCreature && this.creatureType == CreatureType.Character) {
        if (this.user && this.user.id == User.Instance.user.id && itemDefine.Type == Constant.ItemType.COIN) {
          let uiDrops = UIWorldElementManager.Instance.ShowDrops(deathCreature, itemId, count, this, isZhugongFlag);
        }
        if (itemDefine.Type == Constant.ItemType.EXPE) {
          this.LevelMgr.addExp(count);
        } else if (itemDefine.Type == Constant.ItemType.COIN){
          this.CoinMgr.addCoin(count);
        }
      }
    // } else if (deathCreature && this.creatureType == CreatureType.Character && this.user && this.user.id == User.Instance.user.id) {
    //   if (itemDefine.Type == Constant.ItemType.EXPE) {
    //     this.LevelMgr.addExp(count);
    //   } else if (itemDefine.Type == Constant.ItemType.COIN){
    //     let uiDrops = UIWorldElementManager.Instance.ShowDrops(deathCreature, itemId, count, this, isZhugongFlag);
    //     this.CoinMgr.addCoin(count);
    //   }
    // }

    return str;
  }

  /**
   * 使用竞技道具
   * @param itemId 道具id
   */
  public UseSportsItem(itemId: number) {
    for (let i = 0; i < this.allSportsItemList.length; i++) {
      let sportsItem = this.allSportsItemList[i];
      if (sportsItem.itemId == itemId) {
        //添加buff
        let isUseSuccess = Util.UseItemGetBuff(itemId, this, false);
        if (!isUseSuccess) {  //未使用成功
          if (this.user && this.user.id == User.Instance.user.id && !BattleManager.Instance.uiBattle.isOpenUIEnterGameLoad()) {
            TipsManager.Instance.showTips('AAA AA AAAAAA.');
          }
          continue;
        }
        //添加使用道具
        if (sportsItem.count > 1) {
          sportsItem.count--;
        } else {
          this.allSportsItemList.splice(i, 1);
        }
        this.AddItems(itemId, 1, this.useSportsItemList);
        this.RefreshSportsItemsUI();
        break;
      }
    }

  }

  /**
   * 刷新竞技道具ui
   */
  public RefreshSportsItemsUI() {
    if (this.user && this.user.id == User.Instance.user.id) {
      EventManager.Instance.dispatch(EventType.OnSportsItemsChange, this.allSportsItemList);
    }
  }

  /**
   * 获取碰撞临时坐标，避免值改变影响原坐标
   */
  public get CollisionTempVec3(): Vec3 {
    this.collisionTempVec3.set(this.logicPosition.x, this.logicPosition.y, this.logicPosition.z);
    return this.collisionTempVec3;
  }

   /**
   * 获取碰撞临时坐标，避免值改变影响原坐标
   */
   public get CollisionTempVec3_2(): Vec3 {
    LogicRenderConvert.RenderToLogic_TwoVec3(this.collisionTempVec3, this.renderPosition);
    return this.collisionTempVec3;
  }

  private renderRotation_: Vec3 = new Vec3();   //渲染方向
  public get RenderRotation(): Vec3{
    this.node.parent.rotation.getEulerAngles(this.renderRotation_);
    return this.renderRotation_;
  }

  /**
   * 逻辑转渲染位置
   * @param isPrediction 是否预测
   * @param isUpdateRendering 是否更新渲染
   * @param isFlash 是否闪现
   * @param isAiMove 是否ai导致的移动(默认false)
   */
  public LogicToRenderPosition(logicX: number, logicY: number, logicZ: number, isPrediction = false, isUpdateRendering = true, isFlash = false, isAiMove = false): boolean {
    if (this.battleAttribute.CanMoveCount > 0 && (isAiMove || (!this.IsDisplacementing && !this.isTuiKaiing && !this.isRepeling && !this.IsFollowingCaster))) {  //不能移动并且非位移中
      return false;
    }
    // [PERF Pkg-B drive-by] Desync-investigation diagnostic. Originally fired
    // for every currentCharacter position write that moved > 5 logic units —
    // typical character motion is ~10-50 lu/frame so it ran every frame and
    // allocated `new Error().stack` + a split + slice + join per call. Now
    // gated behind the same DesyncDetector.enabled master switch the rngTrace
    // capture uses; silenced in production, available with one DevTools call:
    //     DesyncDetector.setEnabled(true)
    if (DesyncDetector.enabled && !isPrediction && this === BattleManager.Instance.currentCharacter) {
      let oldX = this.logicPosition.x | 0;
      let oldZ = this.logicPosition.z | 0;
      let dx = (logicX | 0) - oldX;
      let dz = (logicZ | 0) - oldZ;
      if (Math.abs(dx) > 5 || Math.abs(dz) > 5) {
        console.log(`[L>R] writer dx=${dx} dz=${dz} old=(${oldX},${oldZ}) new=(${logicX|0},${logicZ|0}) ai=${isAiMove?1:0} flash=${isFlash?1:0} stack=`, new Error().stack?.split('\n').slice(2,6).join(' | '));
      }
    }
    if (!isPrediction) {  //非预测
      this.logicPosition.set(logicX, logicY, logicZ);
    }
    if (isUpdateRendering) {
      if (isPrediction) {  //预测、更新渲染
        LogicRenderConvert.LogicToRender_TwoVec3_3f(this.renderPosition, logicX, logicY, logicZ);
        // console.log('预测、更新渲染=', this.renderPosition)
      } else { //非预测、更新渲染
        LogicRenderConvert.LogicToRender_TwoVec3(this.logicPosition, this.renderPosition)
      }

      if (isFlash) {  //闪现
        if (Constant.IsUsePhysicsMove) {
          // this.node.parent.setWorldPosition(this.renderPosition.x, this.renderPosition.y, this.renderPosition.z);
          // this.node.parent.getComponent(CapsuleCharacterController).move(new Vec3(
          //   this.node.parent.worldPosition.x - this.renderPosition.x,
          //   this.node.parent.worldPosition.y - this.renderPosition.y,
          //   this.node.parent.worldPosition.z - this.renderPosition.z
          // ));
        } else {
        // [PERF Pkg-B] Cheap memoize insurance. Flash teleports so this
        // path usually does write — the eps check is ~3 float compares.
        setWorldPositionIfChanged(this.node.parent, this.renderPosition.x, this.renderPosition.y, this.renderPosition.z);
      }
    }
    }
    // console.log('logicPosition='+this.logicPosition+'，renderPosition='+this.renderPosition)
    return true;
  }

  private updateIndex:number = 0;
  private posTemp:Vec3 = new Vec3();
  public update() {
    
    let nodeParent = this.node.parent;
    if (nodeParent && this.isUpdateRenderingPos) {
      if (Constant.IsUsePhysicsMove) {
        if (this.isMove) {
          nodeParent.getComponent(CapsuleCharacterController).move(this.moveVec);
        }
        // if (!nodeParent.getComponent(CapsuleCharacterController).isGrounded) {
        //   nodeParent.getComponent(CapsuleCharacterController).move(new Vec3(0, -0.1, 0));

        // }
      } else {
      let isLerp:boolean = true; //是否插值
      if(this.updateIndex % 5 == 0){  //每12毫秒效验
        let currentPos = nodeParent.worldPosition;
        let dis = MathUtil.GetDistance(currentPos.x, currentPos.z, this.renderPosition.x, this.renderPosition.z);
        if(dis > 10){
          isLerp = false;
        }

        // console.log("===update character===");

      }
      if(isLerp){  //插值位置
        Vec3.lerp(this.posTemp, nodeParent.worldPosition, this.renderPosition, (this.isDisplacementing || this.isTuiKaiing || this.isRepeling || this.IsFollowingCaster) ? 0.3 :
        ((!BattleGlobal.isStandaloneFlag && (!this.user || this.user.id != User.Instance.user.id)) ? BattleGlobal.creatureChaZhi2 : BattleGlobal.creatureChaZhi));
        // [PERF Pkg-B] When a standing creature reaches its target, posTemp
        // converges on nodeParent.worldPosition — every subsequent frame
        // we'd setWorldPosition(samePos) and pay an invalidateChildren
        // walk for nothing. Skip when within ~1 logic unit.
        setWorldPositionVec3IfChanged(nodeParent, this.posTemp);
      }else{
        setWorldPositionIfChanged(nodeParent, this.renderPosition.x, this.renderPosition.y, this.renderPosition.z);
      }
    }
    }
    this.SkillMgr.update();
    this.updateIndex++;
    if(this.updateIndex > 1000)this.updateIndex = 0;

    // [PERF Pkg-L] Off-screen animation freeze. Toggle
    // animationController.enabled based on the visibility flag
    // computed by UIWorldElement for this creature's HP bar in the
    // previous render frame's lateUpdate. One-frame staleness is
    // harmless for freeze decisions (an extra frame of animation
    // isn't visible). Guarded:
    //   - flag-gated for easy A/B rollback,
    //   - skip if components aren't yet wired (early frames after spawn),
    //   - cache last value to avoid writing the same enabled state.
    if (Creature.FREEZE_OFFSCREEN_ANIM && this.animationController && this.hpBarNode) {
      const wantEnabled = this.hpBarNode.active;
      if (this._lastAnimEnabled !== wantEnabled) {
        this.animationController.enabled = wantEnabled;
        this._lastAnimEnabled = wantEnabled;
      }
    }
  }

  public CastSkill(context: BattleContext, skill: Skill, _subsequentIndex?: number) {
    // console.log("creature.CastSkill.subsequentIndex", subsequentIndex);
    context.Result = skill.Cast(context, _subsequentIndex);
    if (context.Result == SkillResult.Ok) {
      this.BattleState = BattleState.InBattle;
      this.noInBattleFrame = BattleData.executeFrameId + BattleGlobal.noInBattleFrameCount;
    }
  }

  /**
   * 是否复活
   * @param resu 复活率
   */
  private IsResu(resu: Decimal): boolean {
    return RandomUtil.limitIntegerBattle(0, 100) < resu.toNumber();
  }

  /**
   * 受到伤害
   * @param damage 
   * @param caster 
   */
  public DoDamage(damage: DamageInfo, caster: Creature) {
    if (this.IsDeath) {  //已经死亡
      return;
    }
    // [PERF Pkg-J] Wrap whole DoDamage so the f390 sub-cost can be split
    // between the damage-arithmetic path and the popup-text path.
    const _tDD = LogicFrameDiagOpt.beginSection();

    this.BattleState = BattleState.InBattle;
    this.noInBattleFrame = BattleData.executeFrameId + BattleGlobal.noInBattleFrameCount;

    let isShowDamageText:boolean = true;  //是否显示伤害弹字
    this.attributes.HP = this.attributes.HP.sub(damage.Damage);
    if (this.attributes.HP.lte(0)) {
      let isResu = this.IsResu(this.attributes.RESU);
      if (isResu || caster.resuFlag) {  //复活
        console.log('你复活啦！')
        caster.resuFlag = false;
        this.SetAnim(AniState.Death, true);
        this.resuFrameId = BattleData.executeFrameId + BattleGlobal.resuWaitFrameCount;
        this.IsShowHpNode = false;
        this.SetBattleState(false, false, false, true);
      } else { //死亡
        //怪物最后击杀人头判给最后一个击杀的英雄
        if (this.creatureType == CreatureType.Character && caster.creatureType == CreatureType.Monster) {
          if (this.AttackerMgr.lastAttackHero) {
            caster = this.AttackerMgr.lastAttackHero;
            isShowDamageText = false;
          }
        }
        this.deathTime = new Date();
        damage.WillDead = true;
      }
    }
    this.AI.DoDamage(damage, caster);
    //添加到攻击者管理器
    this.AttackerMgr.AddAttacker(caster, damage.Damage, damage.WillDead);

    if (damage.WillDead) {   //当前角色死亡
      // [PERF Pkg-J] First death of the match typically loads the death
      // animation + drops + the death-replace prefab — strong candidate
      // for a one-shot warmup spike.
      const _tDeath = LogicFrameDiagOpt.beginSection();
      this.DoDeath(caster);
      LogicFrameDiagOpt.endSection('DoDamage.DoDeath', _tDeath);
    }

    if (caster.creatureType == CreatureType.Character) {  //攻击者是英雄
      if (this.creatureType == CreatureType.Character) {  //说明攻击的是英雄
        caster.aggro++;
      }
      if (caster.user && caster.user.id == User.Instance.user.id && !damage.isStealth && isShowDamageText) { //攻击者是当前用户并且目标没隐身则进行伤害飘字
        // [PERF Pkg-J] Damage-number popup. First spawn warms the popup
        // node pool + font texture; later spawns reuse from pool.
        const _tPop = LogicFrameDiagOpt.beginSection();
        UIWorldElementManager.Instance.ShowPopupText(PopupType.Damage, this, Math.floor(-damage.Damage) + '', damage.Crit, undefined, undefined, damage.damageType);
        LogicFrameDiagOpt.endSection('DoDamage.ShowPopupText.Damage', _tPop);
      }
    }
    if (this.creatureType == CreatureType.Character) {
      //取消回城buff
      if (this.EffectMgr.HasEffect(BuffEffect.HuiCheng)) {   //存在回城buff
        this.EffectMgr.RemoveEffect(BuffEffect.HuiCheng);
      }
      if (this.user && this.user.id == User.Instance.user.id) {  //自己受到伤害飘字
        const _tPop = LogicFrameDiagOpt.beginSection();
        UIWorldElementManager.Instance.ShowPopupText(PopupType.Hit, this, Math.floor(-damage.Damage) + '', damage.Crit, undefined, caster);
        LogicFrameDiagOpt.endSection('DoDamage.ShowPopupText.Hit', _tPop);
      }
    }

    //我方水晶正在被攻击
    if (this.characterDefine.Class == Constant.CharacterClass.ShuiJin &&
      this.teamType2 == BattleManager.Instance.currentCharacter.teamType2) { //水晶
      if (BattleData.executeFrameId > BattleGlobal.myShuiJinSoundFrame) {
        BattleSoundTipsManager.Instance.PlaySound(SoundDefine.Our_crystal_is_under_attack);
        BattleGlobal.myShuiJinSoundFrame = BattleData.executeFrameId + BattleGlobal.myShuiJinSoundTipsJgFrame;
      }
    }
    LogicFrameDiagOpt.endSection('DoDamage', _tDD);
  }

  /**
   * 逻辑更新 AAAAA AAA AAAAA AA
   */
  public LogicUpdate(frameId: number) {
    // [PERF Pkg-L] Wrap whole Creature.LogicUpdate to confirm how much
    // of the residual high-creature-count heavy frames lives in
    // per-creature work vs other OnHandlerFrame body.
    const _tCLU = LogicFrameDiagOpt.beginSection();

    if(frameId == BattleGlobal.start_game_character_addAi_frame && this.creatureType == CreatureType.Character && BattleGlobal.playingMethod == Constant.PlayingMethod.ThreeVsThree){  //开局角色加自动ai
      if(frameId - this.newExistOptFrameId > BattleGlobal.start_game_character_addAi_frame){
        this.EffectMgr.AddEffect(BuffEffect.ZiDong);
      }
    }
    // [PERF Pkg-L] Time each of the four per-creature sub-managers so
    // we can see which one drives the ~30-40 ms of unaccounted-for work
    // on high-creature-count frames (f3217 etc).
    const _tEM = LogicFrameDiagOpt.beginSection();
    this.EffectMgr.LogicUpdate(frameId); //AA
    LogicFrameDiagOpt.endSection('Creature.LogicUpdate.EffectMgr', _tEM);

    const _tSM = LogicFrameDiagOpt.beginSection();
    this.SkillMgr.LogicUpdate(frameId);  //AA
    LogicFrameDiagOpt.endSection('Creature.LogicUpdate.SkillMgr', _tSM);

    const _tBM = LogicFrameDiagOpt.beginSection();
    this.BuffMgr.LogicUpdate();          //AAAA
    LogicFrameDiagOpt.endSection('Creature.LogicUpdate.BuffMgr', _tBM);

    // this.AiMgr.LogicUpdate();
    const _tAI = LogicFrameDiagOpt.beginSection();
    if (!Constant.IsTestHeroMode) {
      this.AI.LogicUpdate(frameId);
    } else {
      if (UITestHero.Instance.isAiLogicUpdateOn) {
        this.AI.LogicUpdate(frameId);
      }
    }
    LogicFrameDiagOpt.endSection('Creature.LogicUpdate.AI', _tAI);

    if(this.aiHeroSkillMoveTarget){
      // console.log("===aiHeroSkillMoveTarget===" + frameId); //AAA AAA
      this.aiHeroSkillMoveTarget.LogicUpdate(frameId);
    }
    this.AttackerMgr.LogicUpdate(frameId);
    if (this.creatureType == CreatureType.Character) {
      this.CoinMgr.LogicUpdate(frameId);
    }

    this.attributes.LogicUpdate(frameId);
    this.ResuCharacter();
    this.noDeathResu(frameId);

    if (frameId == this.noInBattleFrame) {  //失去战斗状态
      this.BattleState = BattleState.Idle;
    }
    LogicFrameDiagOpt.endSection('Creature.LogicUpdate', _tCLU);
  }

  /**
   * 未死亡复活
   * @param frameId 
   */
  public noDeathResu(frameId: number) {
    if (this.resuFrameId == frameId) {
      console.log('未死亡复活========================')
      this.attributes.SetHp(new Decimal(50));  //恢复50%生命          
      this.IsShowHpNode = true;
      this.SetBattleState(true, true, false, false);
      //播放复活特效
      this.PlayEffect2(EffectType.Normal, BattleGlobal.resuPlaceEffectsName, this.renderPosition, 2);
      UIWorldElementManager.Instance.ShowPopupText(PopupType.EffectTips, this, 'AA');
      this.SetAnim(AniState.Idle, true);
    }
  }



  /**
   * 复活角色
   */
  private ResuCharacter() {
    if (this.IsDeath && this.creatureType == CreatureType.Character) {  //已死亡，并且是角色
      this.surplusDieWaitFrame--;
      if (this.surplusDieWaitFrame < 1) {  //复活
        this.ResuCharacterHandle();
      }
    }
  }

  /**
   * 复活角色处理
   */
  public ResuCharacterHandle() {
    //播放空闲动画
    this.SetAnim(AniState.Idle, true);
    //关闭死亡弹窗
    if (this.user && this.user.id == User.Instance.user.id) {  //死亡是自己
      BattleManager.Instance.uiDieInBattle.hide();
      BattleManager.Instance.uiBattle.isEndFlag = true;
      UIMinimapManager.Instance.hideKuang();  //隐藏框
      BattleManager.Instance.MyBattleItemNode.removeAllChildren();
    }
    //复活
    this.resu();
  }

  /**
   * 获取剩余死亡等待时间
   */
  public getSurplusDieWaitTime() {
    return MathUtil.frameToSecond(this.surplusDieWaitFrame);
  }

  public Distance(target: Creature): number {
    let dis = Math.floor(MathUtil.GetDistance(this.logicPosition.x, this.logicPosition.z, target.logicPosition.x, target.logicPosition.z));
    return dis;
  }

  public Distance2(position: Vec3): number {
    let dis = Math.floor(MathUtil.GetDistance(this.logicPosition.x, this.logicPosition.z, position.x, position.z));
    return dis;
  }

  public Distance3(positionX: number, positionZ: number): number {
    let dis = Math.floor(MathUtil.GetDistance(this.logicPosition.x, this.logicPosition.z, positionX, positionZ));
    return dis;
  }

  public AddBuf(context: BattleContext, buffDefine: BuffDefine) {
    this.BuffMgr.AddBuf(context, buffDefine);
  }

  /**
   * 复活
   */
  private resu() {
    this.IsDeath = false;
    //停止尸体动画
    clearTimeout(this.corpseSinkTimer);
    if (this.corpseSinkTween) {
      this.corpseSinkTween.stop();
    }

    //清空攻击者管理器
    this.AttackerMgr.Clear();

    //初始化基础属性
    this.attributes.HP=this.attributes.Basic.MaxHP;
    // this.attributes.InitBasicAttributes(this.characterDefine, this.user, this.creatureType);
    //初始化位置、方向
    this.initBirthPosRot();
    //添加血条
    this.IsShowHpNode = true;

    this.node.active = true;
    //显示阴影
    this.ShadowControl(true);

    //自己复活
    if (this.user && this.user.id == User.Instance.user.id) {
      BattleGlobal.isMyDeath = false;
    }
    //敌队全死亡
    BattleGlobal.isEnemyTemyAllDeath = CharacterManager.Instance.validateTemyAllDeath(BattleManager.Instance.currentCharacter.teamType2 == TeamType2.Blue ? TeamType2.Red : TeamType2.Blue);

  }

  /**
   * 初始化到出生位置、方向
   */
  public initBirthPosRot() {
    this.node.parent.setWorldPosition(this.birthPosition.x, this.birthPosition.y, this.birthPosition.z);
    this.renderPosition.set(this.birthPosition.x, this.birthPosition.y, this.birthPosition.z);
    LogicRenderConvert.RenderToLogic_TwoVec3(this.logicPosition, this.renderPosition);

    this.node.parent.setRotationFromEuler(this.birthRotation);
    this.logicRotation.set(this.birthRotation.x, this.birthRotation.y, this.birthRotation.z);
  }

  /**
   * 阴影控制
   */
  private ShadowControl(isShow: boolean) {
    if (this.characterDefine.ShadowName) {
      let childrenList = this.node.parent.children;
      for (let n of childrenList) {
        if (n.name == this.characterDefine.ShadowName) {
          n.active = isShow;
          break;
        }
      }
    }
  }


  /**
   * 死亡
   */
  public DoDeath(caster: Creature) {
    // console.log('DoDeath')
    this.dropsAngle = BattleGlobal.dropsInitAngle;
    this.IsDeath = true;
    this.AI.DoDeath(caster);
    this.AnimEnableOrStop(true);  //启用动画组件
    //存在死亡后替换节点
    if (this.deathReplaceNode) {
      this.node.parent.addChild(this.deathReplaceNode);
      this.node.removeFromParent();
      this.deathReplaceNode['entityId'] = this.node['entityId'];
      this.node = this.deathReplaceNode;
      this.animationController = this.node.getComponent(animation.AnimationController);
    }

    //死亡技能中断
    this.SkillMgr.deathSkillInterrupt();
    // this.BuffMgr.deathSkillIterrup();
    // console.log("DoDeath: caster:", caster, "DoDeath: EntityEffectMgr:", caster.EntityEffectMgr, "DoDeath.this.EntityEffectMgr", this.EntityEffectMgr);

    
    this.deathFrameId = BattleData.executeFrameId;


    let gameSecond = Math.ceil(BattleData.executeFrameId / (1000 / NetConfig.frameTime)); //游戏进程时间
    let dieDelayedSecond = gameSecond / 60 + this.zhenWang * 5;//死1次加多5秒 死亡延迟秒 游戏进程1分钟 = 1秒死亡延迟
    this.surplusDieWaitFrame = MathUtil.secondToFrame(DataManager.Instance.gameConfig.dieWaitTime + dieDelayedSecond);  //剩余死亡等待帧

    if (caster) {
      // let achievementStrArr:Array<string> = [];  //击杀者收益集合
      //添加战斗收益----------------
      //添加道具
      if (this.settlementRewardsDefine.Items) {
        let ProbabilityGetItem = this.settlementRewardsDefine.ProbabilityGetItem;
        let RandomGetItemCount = this.settlementRewardsDefine.RandomGetItemCount;
        if (RandomGetItemCount) { //存在随机获取道具数量
          for (let i = 0; i < RandomGetItemCount; i++) {
            let itemId = RandomUtil.randomArraySeed(this.settlementRewardsDefine.Items);
            if (ProbabilityGetItem) {  //概率获取
              let isGet = RandomUtil.limitIntegerBattle(0, 100) < ProbabilityGetItem;
              if (!isGet || gameSecond > BattleGlobal.limitDropTime) { //未获取
                continue;
              }
            }
            caster.AddAchievement(itemId, 1, undefined, this);
          }
        } else {
          for (let i = 0; i < this.settlementRewardsDefine.Items.length; i++) {
            let itemId = this.settlementRewardsDefine.Items[i];
            if (ProbabilityGetItem) {  //概率获取
              let isGet = RandomUtil.limitIntegerBattle(0, 100) < ProbabilityGetItem;
              if (!isGet || gameSecond > BattleGlobal.limitDropTime) { //未获取
                continue;
              }
            }
            caster.AddAchievement(itemId, 1, undefined, this);
          }
        }
      }



      // if (gameSecond > BattleGlobal.limitDropTime) {
      //   coin = 1;
      //   exp = 1;
      // }


      let creatureMap = CreatureManager.Instance.creatureMap;
      let creatureData = creatureMap.data;
      let inRangeEnemyCount = 0;
      let inRangeEnemyIds = [];
      for (let entityId in creatureData) {
          let creature = creatureMap.get(entityId) as Creature;
          if (creature.creatureType != CreatureType.Character || creature.teamType2 == this.teamType2 || creature.IsDeath) {
            continue;
          }
          // if(creature.battleAttribute.StealthCount > 0){  //查找目标，已经隐身
          //     continue;
          // }
          // let logicDis = Math.floor(MathUtil.GetDistance(creature.node.getWorldPosition().x, creature.node.getWorldPosition().z, this.camera.worldPosition.x, this.camera.worldPosition.z));
          let dis = Vec3.distance(creature.node.worldPosition, this.node.worldPosition);

          if (dis < BattleGlobal.gainCoinExpRange) {
            inRangeEnemyCount++;
            inRangeEnemyIds.push(entityId);
          }
      }

      let coinId = DataUtil.queryItemByType(Constant.ItemType.COIN)?.ID;
      let coin = RandomUtil.limitIntegerBattle(this.settlementRewardsDefine.Coin, this.settlementRewardsDefine.Coin + 5);

      console.log('creature is dead, coin : ', coin);
      let expId = DataUtil.queryItemByType(Constant.ItemType.EXPE)?.ID;
      let exp = this.settlementRewardsDefine.Exp;

      if (this.creatureType == CreatureType.Character) {
        exp += this.LevelMgr.level * 30;
        coin += this.lianXuRenTou * 50;

        let devidedExp = exp / inRangeEnemyCount;
        let devidedCoin = 150 / inRangeEnemyCount;
        console.log('devidedCoin : ', devidedCoin);

  
        for (let idx = 0; idx < inRangeEnemyIds.length; idx++) {
          let creature = creatureMap.get(inRangeEnemyIds[idx]) as Creature;
          if (caster.entityId == creature.entityId) {
            creature.AddAchievement(coinId, Math.floor(coin), undefined, this, false);
          } else {
            creature.AddAchievement(coinId, Math.floor(devidedCoin), undefined, this, true);
          }
          creature.AddAchievement(expId, Math.floor(devidedExp), undefined, this, true);
        }
      } else if (this.creatureType == CreatureType.Monster) {
        let devidedExp = exp / inRangeEnemyCount;
        let devidedCoin = coin / inRangeEnemyCount / 2;

        for (let idx = 0; idx < inRangeEnemyIds.length; idx++) {
          let creature = creatureMap.get(inRangeEnemyIds[idx]) as Creature;
          if (caster.entityId == creature.entityId) {
            creature.AddAchievement(coinId, Math.floor(coin), undefined, this, false);
          } else {
            creature.AddAchievement(coinId, Math.floor(devidedCoin), undefined, this, true);
          }
          creature.AddAchievement(expId, Math.floor(devidedExp), undefined, this, true);
        }
      }



      // //添加击杀者金币、经验收益
      // // caster.AddAchievement(coinId, Math.floor(coin + (coin * BattleGlobal.killExtraGetScale)), undefined, this);
      // caster.AddAchievement(expId, Math.floor(exp + (exp * BattleGlobal.killExtraGetScale)), undefined, this)
      // // caster.AddAchievement(coinId, Math.floor(coin), undefined, this);
      // // caster.AddAchievement(expeId, Math.floor(exp), undefined, this)

      // //添加助攻者金币、经验收益
      // let attackerVoList = this.AttackerMgr.attackerVoList;
      // exp = exp / attackerVoList.length;
      // for (let j = 0; j < attackerVoList.length; j++) {
      //   let attackerVo = attackerVoList[j];
      //   let zhuGongCreature = attackerVo.zhuGongCreature;
      //   if (zhuGongCreature.entityId != caster.entityId) {  //非击杀者
      //     zhuGongCreature.AddAchievement(expId, Math.floor(exp + (exp * BattleGlobal.killExtraGetScale)), undefined, this)
      //   }
      //   // if (zhuGongCreature.entityId != caster.entityId) {  //非击杀者
      //   //   let zb = attackerVo.zhanBi / 100;
      //   //   let c = Math.floor(coin * zb);
      //   //   zhuGongCreature.AddAchievement(coinId, c < 1 ? 1 : c, undefined, this, true);
      //   //   let e = Math.floor(exp * zb);
      //   //   zhuGongCreature.AddAchievement(expeId, e < 1 ? 1 : e, undefined, this, true)
      //   // }
      // }



      //更新页面收益
      // if(caster.user && caster.user.id == User.Instance.user.id){
      //     if(achievementStrArr.length > 0){
      //         let achievementStr = '获得：' + achievementStrArr.join(',');
      //         // console.log('achievementStr='+achievementStr)
      //         // EventManager.Instance.dispatch(EventType.OnAchievementStrChange, achievementStr);
      //     }
      // }

      //死亡是防御塔、龙，攻击方全队攻击提高10%
      if (this.characterDefine.Class == Constant.CharacterClass.Fyt || this.characterDefine.Class == Constant.CharacterClass.Boss) {
        let creatureList = CreatureManager.Instance.GetCreatureByTeamType2(caster.teamType2);
        for (let creature of creatureList) {
          if (creature.IsDeath ||
            creature.characterDefine.Class == Constant.CharacterClass.Fyt ||
            creature.characterDefine.Class == Constant.CharacterClass.ShuiJin) {    //死亡、防御塔、水晶不加buff
            continue;
          }
          creature.BuffMgr.AddBuf(undefined, DataManager.Instance.buffs[BattleGlobal.addAttBuffDefineId])
        }

        //死亡是boss大龙，队伍召唤大龙
        if(this.characterDefine.Class == Constant.CharacterClass.Boss){
          // let tips:string = (caster.teamType2 == TeamType2.Blue ? 'AAA AAA' : 'AAA AAA');
          // BattleManager.Instance.uiBattle.ShowKillBossTips(tips);
          // BattleManager.Instance.callMonster.create(caster.teamType2);
        }
      }
    }
    //移除死亡者身上增加攻击buff
    this.BuffMgr.RemoveBuff(BattleGlobal.addAttBuffDefineId, true);

    //更新比分
    if (this.creatureType == CreatureType.Character) {
      this.BuffMgr.RemoveBuff(-1, true, true);
      caster.renTou++;
      this.zhenWang++;
      if (this.teamType2 == TeamType2.Blue) {
        BattleGlobal.UpdateRedScore();
      } else if (this.teamType2 == TeamType2.Red) {
        BattleGlobal.UpdateBlueScore();
      }
      //死亡者
      this.lianXuRenTou = 0;
      this.lastJiShaTime = 0;
      this.lianXuJiShaJianGe = 0;
      //攻击者
      if (caster.lianXuRenTou > 0) {  //击杀间隔
        caster.lianXuJiShaJianGe = new Date().getTime() - caster.lastJiShaTime;
      }
      caster.lianXuRenTou++;  //连续击杀人头
      if(caster.lianXuRenTou > caster.lianXuRenTouMax){
        caster.lianXuRenTouMax = caster.lianXuRenTou;
      }
      caster.lastJiShaTime = new Date().getTime();  //最后击杀时间        

      //显示击杀提示
      BattleManager.Instance.uiBattle.ShowKillTips(caster, this);

      //自己死亡
      if (this.user && this.user.id == User.Instance.user.id) {
        BattleGlobal.isMyDeath = true;
        EventManager.Instance.dispatch(EventType.OnMyDeathUI);
      }
      //敌队全死亡
      BattleGlobal.isEnemyTemyAllDeath = CharacterManager.Instance.validateTemyAllDeath(BattleManager.Instance.currentCharacter.teamType2 == TeamType2.Blue ? TeamType2.Red : TeamType2.Blue);

    } else if (this.creatureType == CreatureType.Monster) {  //怪物
      if (this.characterDefine.Class == Constant.CharacterClass.Fyt ||
        this.characterDefine.Class == Constant.CharacterClass.ShuiJin) {  //防御塔、水晶
        //防御塔显示击杀提示
        if (this.characterDefine.Class == Constant.CharacterClass.Fyt) {
          BattleManager.Instance.uiBattle.ShowKillTips(caster, this);
        }
        // this.RemoveCreature();  
      }
      //存在攻击者并且水晶被毁灭
      if (caster && this.characterDefine.Class == Constant.CharacterClass.ShuiJin) {
        if (BattleGlobal.isStandaloneFlag) {  //单机
          BattleGlobal.GameOver(this.teamType2 == TeamType2.Red, this);
        } else { //联机
          BattleGlobal.GameOver(this.teamType2 == TeamType2.Red, this);
          BattleData.frameHandle.opt = OptType.handGameOver;
          BattleData.frameHandle.optValue1 = User.Instance.user.id as number;
          BattleData.frameHandle.optValue2 = (this.teamType2 == TeamType2.Red ? TeamType2.Blue : TeamType2.Red);
        }
      }
    }

    this.deathRenderingHandle();  //死亡表现处理
    if (this.characterDefine.IsPool) {  //对象池管理
      this.RemoveCreature();
    }

  }

  /**
   * 死亡表现处理
   */
  private deathRenderingHandle() {
    console.log('death rendering handle');
    this.SetAnim(AniState.Death, true);
    console.log("deathRenderingHandle", this);
    if (this.creatureType == CreatureType.Character && this.user && this.user.id == User.Instance.user.id
      && !BattleManager.Instance.uiGameLoadIn.isShow()) {
      // console.log('DoDeath 显示死亡信息');
      BattleManager.Instance.uiDieInBattle.show(this);
      if (!BattleManager.Instance.uiBattle.uiBattleShop.isShow()) {
        BattleManager.Instance.uiDieInBattle.addTouchEvent();
      }
    }
    //隐藏血条
    this.IsShowHpNode = false;
    //隐藏阴影
    this.ShadowControl(false);
    if (this.characterDefine.Class != Constant.CharacterClass.Fyt && this.characterDefine.Class != Constant.CharacterClass.ShuiJin) {  //非水晶和防御塔
      let this_ = this;
      let corpseSinkTime = (this.creatureType == CreatureType.Character ? BattleGlobal.characterCorpseSinkTime * 1000 : BattleGlobal.monsterCorpseSinkTime * 1000);
      let tweenTime = 3;  //动画时间
      //尸体下沉
      if (BattleGlobal.isNormalPlay) {  //正常播
        this.corpseSinkTimer = setTimeout(function () {
          if (!this_.IsDeath) {  //非死亡
            return;
          }
          if (BattleGlobal.isNormalPlay) {  //正常播
            this_.corpseSinkTween = tween(this_.node.parent).by(tweenTime, { worldPosition: BattleGlobal.corpseSinkVec3 }, { easing: "smooth" }).call(function () {
              this_.CorpseSinkCompleteHandel();
            }).start();
          } else {  //快播
            this_.CorpseSinkCompleteHandel();
          }
        }, corpseSinkTime)
      } else {
        this_.CorpseSinkCompleteHandel();
      }
    }
  }

  /**
   * 尸体下沉完成处理
   * @returns 
   */
  private CorpseSinkCompleteHandel() {
    try {
      if (!this.IsDeath) {  //非死亡
        return;
      }

      this.node.active = false;
      if (this.characterDefine.IsPool) { //回收到对象池
        PoolManager.instance.putNode(this.node.parent);
      }
    } catch (e) {
      console.log(e)
    }
  }

  /**
   * 移除生物
   */
  private RemoveCreature() {
    this.BuffMgr.RemoveBuff(-1, true); //移除所有buff
    this.EffectMgr.RemoveAllEffect();  //移除所有效果
    CreatureManager.Instance.RemoveCreature(this.entityId);
  }

  /**
   * 移动处理
   */
  public MoveHandle(isPrediction = false, isUpdateRendering = true, isReadRenderValue = false) {
    if (BattleGlobal.colliderIsOn) {
      // [PERF DIAG] Minion-collision opt-out. When BattleGlobal
      // .colliderIsOnForMinions is false, minions skip both the
      // creature-vs-creature collision pass AND the terrain Y-diff
      // adjustment. The terrain skip is fine in practice because
      // minions follow flat lane waypoints — no stepped terrain.
      // See BattleGlobal.colliderIsOnForMinions for the desync caveat.
      if (!BattleGlobal.colliderIsOnForMinions
          && this.characterDefine.Class == Constant.CharacterClass.Soldier) {
        return;
      }
      CollisionCheckManager.Instance.CollisionCheck(this, isPrediction, isUpdateRendering, isReadRenderValue);
      CollisionCheckManager.Instance.TerrainYDiffCollisionCheck(this, isPrediction, isUpdateRendering, isReadRenderValue);
    }
  }

  private forwardTween: any = null;
  private newPos: Vec3 = new Vec3();
  private tagertPos: Vec3 = new Vec3();
  /**
   * 旋转处理
   * @param angle 角度
   * @param isPrediction 是否预表现
   * @param isUpdateRendering 是否更新渲染
   * @param isImmRotate  是否立即旋转
   */
  public RotateHandle(angle: number, isPrediction = false, isUpdateRendering = true, isImmRotate = false) {
    // if(!this.node.parent){
    //    console.log('RotateHandle: character id='+this.characterDefine.ID+'，node id='+this.node.uuid+'，teamType2='+this.teamType2)
    // }
    this.lastSkillRotateAngle = angle;
    if (!isPrediction) {
      //更新逻辑方向
      this.logicRotation.y = angle;
    }
    //更新渲染方向
    if (isUpdateRendering) {
      let rockerSpeedVo = DataManager.Instance.rockerSpeeds[angle];
      if (!rockerSpeedVo) {
        console.log('RotateHandle rockerSpeedVo不存在! ID=' + this.characterDefine.ID + '，angle=' + angle)
        this.node.parent.setRotationFromEuler(0, angle, 0);
        return;
      }

      if (this.forwardTween) {
        this.forwardTween.stop()
      }
      let parentNode = this.node.parent;
      if (!parentNode) {
        return;
      }
      if (isImmRotate || BattleGlobal.isChasingFrameFlag) {  //立即旋转
        parentNode.setRotationFromEuler(0, angle, 0);
        return;
      }

      // Quat.lerp(parentNode.rotation,)
      // 插值朝向
      this.newPos.set(-rockerSpeedVo.x / 100, 0, -rockerSpeedVo.y / 100);
      let this_ = this;
      this.forwardTween = tween({ forward: parentNode.forward }).to(BattleGlobal.rotateChaZhi, { forward: this.newPos }, {
        onUpdate: (v: any) => {
          try {
            if (v.forward) {
              this_.tagertPos.set(v.forward);
              parentNode.forward = this_.tagertPos;
            }
          } catch (e) {
            console.error(e)
            // parentNode.forward =  newPos;
            parentNode.setRotationFromEuler(0, angle, 0);
            if (this_.forwardTween) {
              this_.forwardTween.stop()
            }
          }
        }
      }).start()
    }
  }


  public XYRotateHandle(xAngle : number, yAngle : number) {
    let parentNode = this.node.parent;
    parentNode.setRotationFromEuler(xAngle, yAngle, 0);
  }

  public ResetXRotation() {
    let parentNode = this.node.parent;
    let rotateVec = new Vec3();
    parentNode.getRotation().getEulerAngles(rotateVec);
    parentNode.setRotationFromEuler(0, rotateVec.y, 0);
  }

  private popupOffset: Vec3 = new Vec3();
  public GetPopupOffset(): Vec3 {
    this.popupOffset.set(0, this.characterDefine.Height * 0.7, 0);
    return this.popupOffset;
  }

  private popup2Offset: Vec3 = new Vec3();
  public GetPopup2Offset(): Vec3 {
    this.popup2Offset.set(0, this.characterDefine.Height * 0.1, 0);
    return this.popup2Offset;
  }

  private hitOffset: Vec3 = new Vec3();
  public GetHitOffset(HitHeightScale: number = 0.8): Vec3 {
    // [PERF Pkg-E] Stripped per-call "hitheightscale" console.log — this
    // function was 0.63% of total CPU in the profile and most of that
    // was the log; the actual body sets one Vec3 and returns it.
    // (HitHeightScale parameter is unused — commented out below — but
    // keeping the signature so callers don't have to change.)
    // this.hitOffset.set(0, this.characterDefine.Height * HitHeightScale, 0);
    this.hitOffset.set(0, this.characterDefine.Height * 0.5, 0);
    return this.hitOffset;
  }

  public PlayEffect(type: EffectType, name: string, target: Creature, duration: number = 0, HitHeightScale?: number, bullet?: Bullet, isUseGlobalEffect?: boolean) {
    // console.log('EntityEffectMgr='+this.EntityEffectMgr+'，type='+type+'，name='+name+
    // '，duration='+duration)
    // if(this.user && this.user.nickname == "sphinx")console.log('***PlayEffect***' + type + " : " + name)
    
    if (type == EffectType.Normal) {
      FXManager.Instance.PlayEffect(type, name, target.node, target.GetHitOffset(HitHeightScale || 0), duration);
    }
    else {
        let node = this.EntityEffectMgr.PlayEffect2(type, name, target ? target.node : null,
        target ? target.GetHitOffset(HitHeightScale || 0) : null, duration, bullet,
        isUseGlobalEffect, target ? target.characterDefine.HitEffectScale : undefined);

      // if(this.user && this.user.id == User.Instance.user.id){  //自己
      //   if(node){
      //     console.log('PlayEffect node=', node.worldPosition, node.active, node.parent)
      //   }
      // }
    }
  }

  public PlayEffect2(type: EffectType, name: string, position: Vec3, duration: number = 0) {
    if (type == EffectType.Normal)
      FXManager.Instance.PlayEffect(type, name, null, position, duration);
    else
      this.EntityEffectMgr.PlayEffect2(type, name, null, position, duration);
  }

  public PlayEffectBulletRealCheck(type: EffectType, name: string, bullet: Bullet) {
    if (!name) {
      return;
    }
    this.EntityEffectMgr.PlayEffectBulletRealCheck(type, name, bullet);
  }

  public PlayEffectBulletFromSky(type: EffectType, name: string, bullet: Bullet) {
    if (!name) {
      return;
    }
    this.EntityEffectMgr.PlayEffectBulletFromSky(type, name, bullet);
  }

  /**
   * 设置动画状态
   * @param entityState  动画状态 
   * @param value  值
   */
   public SetAnim(aniState: AniState, value: any) {
    if (this?.user?.username == '9' && aniState == AniState.Idle) {
      console.log('username 9 : ');
    }
    if (!aniState) {
      return;
    }

    if (value) {
      this.aniState = aniState;
    }
    
    // BattleGlobal.SetAnim(aniState, value, this.animationController); // Blocked by kky1106 origin code

    // // Added by kky1106
    // if(this.mSkeletonAnimation != null){          
    //   let ani = this.getString(aniState);
    //   this.playSkelAni(ani);                
    // }
    // console.log("===setAnim===" + AniState[aniState] + " : " + aniState);
    BattleGlobal.SetAnim(aniState, value, this.animationController);
    // ---end  
  }

  public GetAnim(aniState: AniState) {
    return this.animationController.getValue(AniState[aniState]);
  }

  // [PERF Pkg-E] Per-creature cache of the most recent value written
  // for each AniState key.  Skipping no-op writes saves both the
  // BattleGlobal.SetAnimBooleanValue call and (more importantly) the
  // downstream animationController.setValue, which re-evaluates the
  // animation state machine on every set even when the value is
  // unchanged. Profile data put SetBooleanValue + SetAnimBooleanValue
  // together at ~1% of total CPU; most of those writes were redundant.
  private _lastAniValues: { [key: number]: any } = {};

  public SetBooleanValue(aniState: AniState, value: any) {
    if (!aniState) {
      return;
    }
    // [PERF Pkg-E] Memoize — skip when last-written value already matches.
    if (this._lastAniValues[aniState] === value) {
      return;
    }
    this._lastAniValues[aniState] = value;

    // [PERF Pkg-E] Stripped per-call "===SetBooleanValue===" diagnostic
    // (string concat + IPC if devtools attached).
    BattleGlobal.SetAnimBooleanValue(aniState, value, this.animationController);
  }

  /**
   * @author vincent
   * @created_at 04/02/2026
   * @param aniState 
   * @returns bool whether running or not
   */
  public GetBooleanValue(aniState: AniState) {
    if(!aniState) {
      return;
    } else {
      return this.animationController.getValue(AniState[aniState]);
    }
    
  }

  public DoAddBuff(buff: Buff) {
    EventManager.Instance.dispatchObj(EventType.DoAddBuff, this, buff);
  }

  public DoRemoveBuff(buff: Buff) {
    EventManager.Instance.dispatchObj(EventType.DoRemoveBuff, this, buff);
  }


  /**
   * 设置战斗状态
   * @param isCanMove 是否能移动
   * @param isCanSkill 是否能施法
   * @param isImmunity 是否免疫(其它玩家技能可以找到，但不能造成伤害)
   * @param isRetreat 是否隐退(其它玩家技能不能找到，不能造成伤害)
   */
  public SetBattleState(isCanMove: boolean, isCanSkill: boolean, isImmunity: boolean, isRetreat: boolean) {
    this.isCanMove = isCanMove;
    this.isCanSkill = isCanSkill;
    this.isImmunity = isImmunity;
    this.isRetreat = isRetreat;
  }

  /**
   * 移动
   * @param angle 角度
   * @param speed 速度
   * @param isPrediction 是否预表现 (默认false)
   * @param isUpdateRendering 是否更新渲染 (默认true)
   * @param isAiMove 是否ai导致的移动(默认false)
   */
  public Move(angle: number, speed: number, isPrediction = false, isUpdateRendering = true, isAiMove = false,
     logicX?: number, logicY?: number, logicZ?: number, isReadStateValueFlag?:boolean, isCalculationPredictionStateFlag?:boolean): boolean {
    this.lastMoveAngle = angle;
    let rockerSpeedVo = DataManager.Instance.rockerSpeeds[angle];
    if (!rockerSpeedVo) {
      console.log('rockerSpeedVo不存在!' + angle + '==' + (angle))
      return false;
    } else if (speed <= 0) {
      // return false;
      // modified by vincent at 03/09/2026
      /**
       * this applies on hero to repel more closely
       */
      speed -= 0.2;
    }

    if (Constant.IsUsePhysicsMove) {
      this.isMove = true;
      this.moveVec.set((rockerSpeedVo.x * speed * NetConfig.speedFactor) / 3000, 0, (rockerSpeedVo.y * speed * NetConfig.speedFactor) / 3000);
        console.log('is on ground : ', this.node.parent.getComponent(CapsuleCharacterController).isGrounded);

      logicX = LogicRenderConvert.RenderToLogic_Value(this.renderPosition.x) + (rockerSpeedVo.x * speed * NetConfig.speedFactor);
      logicY = this.logicPosition.y + this.yPosOffSet;
      logicZ = LogicRenderConvert.RenderToLogic_Value(this.renderPosition.z) + (rockerSpeedVo.y * speed * NetConfig.speedFactor);
      let flag = this.LogicToRenderPosition(logicX || 0, logicY || 0, logicZ || 0, isPrediction, isUpdateRendering, undefined, isAiMove);
      this.lastLogicPosition.set(this.logicPosition.x, this.logicPosition.y, this.logicPosition.z);
    } else {
    // let bs: number = 1; //倍数
    // if (isPrediction) { //预表现，设置放慢倍速
    //   bs = Math.floor(NetConfig.frameTime / BattleGlobal.fastestWaitTime);
    // }
    if(isCalculationPredictionStateFlag){  //计算预测状态      
      logicX = LogicRenderConvert.RenderToLogic_Value(this.renderPosition.x) + (rockerSpeedVo.x * speed * NetConfig.speedFactor);
      logicY = this.logicPosition.y + this.yPosOffSet;
      logicZ = LogicRenderConvert.RenderToLogic_Value(this.renderPosition.z) + (rockerSpeedVo.y * speed * NetConfig.speedFactor);
    }else if(!isReadStateValueFlag){  //非读取状态值
      logicX = this.logicPosition.x + (rockerSpeedVo.x * speed * NetConfig.speedFactor);
      logicY = this.logicPosition.y + this.yPosOffSet;
      //console.log('buffeffect error - yPosDiff in move function', this.yPosOffSet);
      logicZ = this.logicPosition.z + (rockerSpeedVo.y * speed * NetConfig.speedFactor);
    }

    let flag = this.LogicToRenderPosition(logicX || 0, logicY || 0, logicZ || 0, isPrediction, isUpdateRendering, undefined, isAiMove);
    if (!flag) {
      return false;
    }

    // if(isAiMove){
    //     this.lastLogicPosition.set(this.logicPosition.x, this.logicPosition.y, this.logicPosition.z);
    // }
    //预表现移动处理，怕穿墙，还是加上
    // if(!isAiMove){  //非ai移动
    this.MoveHandle(isPrediction, isUpdateRendering, isCalculationPredictionStateFlag);  //移动处理
    // }
    this.lastLogicPosition.set(this.logicPosition.x, this.logicPosition.y, this.logicPosition.z);
    // console.log('render position y : ', this.renderPosition.y);
    }
    return true;
  }


  private mainColor = new Color(255, 255, 255, 255);
  /**
   * 设置透明度
   * @param a 透明度
   */
  public SetTransparency(a: number) {
    if (!this.materialArr || this.materialArr.length < 1) {
      return;
    }
    //   console.log('SetTransparency a='+a)
    this.mainColor.a = a;

    for (let mat of this.materialArr) {
      mat.setProperty('mainColor', this.mainColor); //修改材质透明度
    }
  }

  /**
   * 设置贴图
   */
  public SetMainTexture(texture?: Texture2D) {
    // console.log('SetMainTexture=====')
    this.mainColor.a = 255;
    let matIndex = 0;
    for (let mat of this.materialArr) {
      if (!texture) {
        texture = this.materialMainTextureArr.length > matIndex ? this.materialMainTextureArr[matIndex] : this.materialMainTextureArr[this.materialMainTextureArr.length - 1];
      }
      mat.setProperty('mainTexture', texture); //修改材质贴图
      mat.setProperty('mainColor', this.mainColor); //修改材质透明度
      matIndex++;
    }
  }


  /**
   * 动画启用或停止
   * @param isEnable 是否启用
   */
  public AnimEnableOrStop(isEnable: boolean) {
    let animationController = this.animationController;
    if (animationController) {
      animationController.enabled = isEnable;
    }
  }

  /**
   * 创建特效存放的父节点
   */
  private CreateEffectParentNode() {
    let parentNode = this.node.parent;
    //获取父节点下的特效节点
    let effectNode = parentNode.getChildByName('Effect');
    if (!effectNode) {
      effectNode = new Node('Effect');
      parentNode.addChild(effectNode);
    }
    this.effectParentNode = effectNode;
  }

  public SetControlBullet(bulletNode : Node) {
    this.controlBullet = bulletNode;
  }

  public RemoveControlBullet() {
    this.controlBullet = null;
  }

  /**
     * 回滚状态
     */
  rollback(data: CreatureRecord): void {
    this.entityId = data.entityId;
    this.teamType2 = data.teamType2;

    this.logicPosition = DeseTypeConve.conveVec3(this.logicPosition, data.logicPosition);
    LogicRenderConvert.LogicToRender_TwoVec3(this.logicPosition, this.renderPosition);
    this.node.parent.setWorldPosition(this.renderPosition.x, this.renderPosition.y, this.renderPosition.z);

    if (data.SkillMgr && this.SkillMgr) {
      this.SkillMgr.rollback(data.SkillMgr);
    }
    if (data.BuffMgr && this.BuffMgr) {
      this.BuffMgr.rollback(data.BuffMgr);
    }
    if (data.EffectMgr && this.EffectMgr) {
      this.EffectMgr.rollback(data.EffectMgr);
    }
    //musa modified for correct attacker calculation
    if(this.AttackerMgr){
      if(data.AttackerMgr){
        this.AttackerMgr.rollback(data.AttackerMgr);
      }else{
        this.AttackerMgr.Attackers.length = 0;
      }
    }
    if (data.ItemMgr) {
      this.ItemMgr.rollback(data.ItemMgr);
    }
    if (data.LevelMgr) {
      this.LevelMgr.rollback(data.LevelMgr);
    }
    this.IsDeath = data.IsDeath;
    this.deathTime = DeseTypeConve.conveDate(data.deathTime);
    this.deathFrameId = data.deathFrameId;
    this.birthPosition = DeseTypeConve.conveVec3(this.birthPosition, data.birthPosition);
    this.birthRotation = DeseTypeConve.conveVec3(this.birthRotation, data.birthRotation);
    this.logicRotation = DeseTypeConve.conveVec3(this.logicRotation, data.logicRotation);
    this.creatureType = data.creatureType;
    this.aniState = data.aniState;


    if (this.characterDefine.Class == Constant.CharacterClass.Fyt) {  //防御塔
      console.log('防御塔===', this.IsDeath, this.aniState)
    }

    if (this.IsDeath) {
      this.deathRenderingHandle();  //死亡表现处理
    } else {
      this.SetAnim(this.aniState, true);
    }

    this.surplusDieWaitFrame = data.surplusDieWaitFrame;

    this.attributes.rollback(data.attributes);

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
    if (data.AI && this.AI) {
      this.AI.rollback(data.AI);
    }

    this.dir = data.dir;
    this.isCanMove = data.isCanMove;
    this.isCanSkill = data.isCanSkill;
    this.isImmunity = data.isImmunity;
    this.isRetreat = data.isRetreat;
    this.isShowHpNode_ = data.isShowHpNode_;
    this.isUpdateRenderingPos = data.isUpdateRenderingPos;
    this.IsDisplacementing = data.isDisplacementing;
    this.isTuiKaiing = data.isTuiKaiing;
    this.isRepeling = data.isRepeling;
    this.IsFollowingCaster = data.isFollowingCaster;

    this.battleAttribute.rollback(data.battleAttribute);

    this.aggro = data.aggro;
    this.noInBattleFrame = data.noInBattleFrame;
    this.lastSkillRotateAngle = data.lastSkillRotateAngle;
    this.lastLogicPosition = DeseTypeConve.conveVec3(this.lastLogicPosition, data.lastLogicPosition);
    this.lastMoveAngle = data.lastMoveAngle;
    
    if (data.aiHeroSkillMoveTargetRecord && this.aiHeroSkillMoveTarget) {
      this.aiHeroSkillMoveTarget.rollback(data.aiHeroSkillMoveTargetRecord);
    }

  }

  // added by kky1106 for ram test
  clear () {
    this.materialArr = null;
    this.materialMainTextureArr = null;
    this.achievementList = null;
    this.allSportsItemList = null;
    this.useSportsItemList = null;
    this.useSportsItemList = null;
    this.node.destroy();
  }
  // ---end

  // // Added by kky1106
  // private getString(state:AniState) {
  //   switch(state){
  //       case AniState.None:
  //           return "None";
  //       case AniState.Attack:
  //           return "Attack";
  //       case AniState.Attack2:
  //       case AniState.Attack3:
  //       case AniState.Attack4:
  //           return "Attack2";
  //       case AniState.SkillA:
  //           return "SkillA";
  //       case AniState.SkillB:
  //           return "SkillB";
  //       case AniState.SkillB_Sub:
  //           return "SkillB_Sub";
  //       case AniState.SkillC:
  //           return "SkillC";
  //       case AniState.Idle:
  //           return "Idle";
  //       case AniState.Move:
  //           return "Move";
  //       case AniState.Hurt:
  //           return "Hurt";
  //       case AniState.Death:
  //           return "Death";
  //       case AniState.DisplacementAfter:
  //           return "DisplacementAfter";
  //       case AniState.IsGhost:
  //           return "IsGhost";
  //       case AniState.IsDisplacementing:
  //           return "IsDisplacementing";
  //   }
  // }

  // public playSkelAni(ani?: string){
  //   if(ani == "Move" && this.mIdleTimer){
  //     clearTimeout(this.mIdleTimer);
  //     this.mIdleTimer = null;
  //   }
    
  //   this.mRepeat = 0;
  //   this.mCurRepeat = 0;
  //   let _this = this;
  //   switch(ani){ 
  //     case "SkillA":{
  //       if(this.user.character?.cid == 5){ //AAA
  //         this.mRepeat = 9;
  //       }else if(this.user.character?.cid == 1 || this.user.character?.cid == 11){ //AAAA
  //         this.mRepeat = 4;
  //       }else if(this.user.character?.cid == 3){ //AAA
  //         this.mRepeat = 6;
  //       }else if(this.user.character?.cid == 8){ //AAAA
  //         this.mRepeat = 5;
  //       }
  //     }
  //     break;
  //     case "SkillB": {
  //       if(this.user.character?.cid >= 8){ //AAAA
  //         this.EntityEffectMgr.PlayEffect3("skill2", false, undefined)
  //       }        
  //     }
  //     break;
  //     case "SkillC": {
  //       if(this.user.character?.cid == 1 || this.user.character?.cid == 11){ //AAAA
  //         this.mRepeat = 1;
          
  //         setTimeout(() => {
  //           _this.node.children[0].setRotationFromEuler(0, 0, -85);
  //           _this.node.children[0].setPosition(0, 0.8, 0);  
  //           _this.mSkeletonAnimation.play("SkillA");
  //         }, 300);
          
  //         return;           
  //       }else if(this.user.character?.cid == 6){ //AA
  //         this.mRepeat = 5;
  //       }
  //     }
  //     break;        
  //   } 
  //   this.mSkeletonAnimation.play(ani);
  // }

  // private mIdleTimer: any;
  // private mRepeat = 0;
  // private mCurRepeat = 0;
  // onAnimationFinished(type: any, state:SkeletalAnimationState){
    
  //   if(this.user?.nickname == "AA00100")console.log("===Skel Ani finish===" + state.name);

  //   if(state.name == "Death")return;

  //   if(state.name == 'Move'){
  //     if(this.node.children[0].position.y == 0.8){
  //       this.node.children[0].setPosition(0, 0, 0);
  //       this.node.children[0].setRotationFromEuler(0, 0, 0);
  //     }
  //     let _this = this;
  //     this.mIdleTimer = setTimeout(function(){
  //       _this.mSkeletonAnimation?.play("Idle"); 
  //     }, 1500);      
  //   }else{
  //     if(this.mIdleTimer){
  //       console.log("this.mIdleTimer", this.mIdleTimer);
  //       clearTimeout(this.mIdleTimer);
  //       this.mIdleTimer = null;
  //     }

  //     if(this.mCurRepeat < this.mRepeat){
  //       if(state.name == "SkillA" && this.user?.character?.cid == 1 && this.mCurRepeat == 0 && this.node.children[0].position.y == 0.8){
  //         this.node.children[0].setPosition(0, 0, 0);
  //         this.node.children[0].setRotationFromEuler(0, 0, 0);
  //         this.mSkeletonAnimation.play('SkillC'); 
  //       }else{
  //         this.mSkeletonAnimation.play(state.name);           
  //       }
  //       this.mCurRepeat++;
  //     }else{
  //       this.mSkeletonAnimation.play("Idle"); 
  //     }
      
  //   }
    
  // }
  // ---end


}