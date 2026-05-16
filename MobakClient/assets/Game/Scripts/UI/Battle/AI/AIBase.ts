import { MathUtil } from "../../../Utils/MathUtil";
import { Creature } from "../Enities/Creature";
import { SkillResult } from "../enums/SkillResult";
import { SkillType } from "../enums/SkillType";
import { BattleContext } from "../Models/BattleContext";
import { Skill } from "../Models/Skill";
import { Spawn } from "../SpawnMon/Spawn";
import { BattleGlobal } from "../Utils/BattleGlobal";
import { DamageInfo } from "../Vo/DamageInfo";
import { Node, Vec3 } from "cc";
import { AniState } from "../enums/AniState";
import { LogicRenderConvert } from "../Utils/LogicRenderConvert";
import { TeamType2 } from "../enums/TeamType2";
import { BattleData } from "../Utils/BattleData";
import { CreatureType } from "../enums/CreatureType";
import { DataManager } from "../../../Managers/DataManager";
import { BuffType } from "../enums/BuffType";
import { ShapeType } from "../enums/ShapeType";
import { TargetType } from "../enums/TargetType";
import { CreatureManager } from "../Managers/CreatureManager";
import { IStateRollback } from "../StateRecord/IStateRollback";
import { AIBaseRecord } from "../StateRecord/AI/AIBaseRecord";
import { DeseTypeConve } from "../Utils/DeseTypeConve";
import { Constant } from "../../../../../Scripts/Utils/Constant";
/**
 * ai父类
 */
export class AIBase implements IStateRollback {

  public owner: Creature;
  public spawn: Spawn;
  public normalSkill: Skill;
  public context: BattleContext;
  public target: Creature;  //目标
  public inRangeSkill: Skill;  //使用技能
  public aiState_ = Constant.AIState.idle;  //ai状态
  public targetLogicDis: number;  //目标距离
  public attackedTarget: Creature;  //被攻击者

  public targetLogicVec3List: Array<Vec3> = [];  //目标逻辑位置集合
  public currentPathWayIndex: number = 0;  //正在寻路索引
  public pathWayTempVec3: Vec3 = new Vec3();   //寻路临时坐标

  public castRange: number = 0;  //防御塔、水晶 释放范围(半径)
  public lastLogicPosition = new Vec3(); //上次寻路逻辑位置
  public isChangeAngle: boolean = false; //是否改变角度
  public stopChangeAngleFrameId: number = -1;  //停止改变移动角度帧
  public changeAngle: number = 0;
  public lastSearchTarget: Creature;  //最后一次搜索目标
  public lastSkillRotateDegree: number = -1;  //上次技能旋转角度
  public tantrumEndFrame:number = -1;  //暴怒结束帧
  public endDirTargetFrameId:number = -1;  //结束跟踪目标帧数
  public isAttackBoss_:boolean = false;  //是否攻击boss中
  public isMoveTargetFlag:boolean = false;  //是否向目标移动标识

  constructor(owner: Creature) {
    this.owner = owner;
    this.spawn = this.owner.node.parent.getComponent(Spawn);
    // console.log('AIBase spawn=', this.spawn);
    this.normalSkill = this.owner.SkillMgr.NormalSkill;
    this.context = new BattleContext(this.normalSkill, owner);
    this.context.isPriorityHitTarget = true;  //优先伤害当前选择的目标
  }

  // [PERF Pkg-A] AI cast-probe throttle. Fight-state AIs called CastSkill
  // (-> Cast -> CanCast -> Distance3 sqrt) every single logic frame.
  // Humans can't input faster than ~5Hz, and skill cooldowns dominate the
  // actual cadence anyway, so probing every frame just to discover "still
  // on cooldown" was pure waste. We now probe every AI_TICK_INTERVAL
  // frames per AI, with a deterministic per-entity offset so all AIs
  // don't pile onto the same frame.  Stays deterministic across clients:
  // frameId is identical lockstep, entityId is assigned identically.
  private static readonly AI_TICK_INTERVAL: number = 3;

  /**
  * 逻辑更新
  */
  public LogicUpdate(frameId: number) {
    if (this.owner.battleAttribute.CanMoveCount > 0 || this.owner.battleAttribute.CanSkillCount > 0) {
      return;
    }

    if (this.aiState == Constant.AIState.fight) {  //战斗 AAAAA
      if (this.owner.IsDeath || !this.target || this.target.IsDeath || !this.inRangeSkill || !this.owner.SkillMgr.ValidateSkillActionPlayEnd()) {
        return;
      }
      // [PERF Pkg-A] Throttle gate.  Each AI fires on (frameId + entityId)
      // % AI_TICK_INTERVAL == 0, giving each AI a stable rotation of which
      // frames it owns.  Worst-case skill cast latency: (AI_TICK_INTERVAL-1)
      // frames = ~67ms at 30Hz, well below human-perceptible.
      if (((frameId + this.owner.entityId) % AIBase.AI_TICK_INTERVAL) !== 0) {
        return;
      }
      let newDegree = Math.round(MathUtil.GetAngle(this.target.logicPosition.z - this.owner.logicPosition.z, this.target.logicPosition.x - this.owner.logicPosition.x));
      newDegree = BattleGlobal.AngleRangeHandle(newDegree);
      this.context.dirDegree = newDegree;
      this.context.skill = this.inRangeSkill;
      this.context.Target = this.target;
      this.context.logicPositionX = this.target.logicPosition.x;
      this.context.logicPositionZ = this.target.logicPosition.z;
      this.owner.CastSkill(this.context, this.inRangeSkill);
    }
  }

  public set aiState(value: number) {
    if (value == this.aiState_) {
      return;
    }
    // console.log('AIBase set aiState value='+value+'，aiState_='+this.aiState_)
    this.aiState_ = value;
    this.AiChange();
  }

  public get aiState() {
    return this.aiState_;
  }

  /**
   * 切换ai方法
   */
  public AiChange() {

  }

  /**
   * 受到伤害
   * @param damage 
   * @param caster 
   */
  public DoDamage(damage: DamageInfo, caster: Creature) {
    if (this.owner.attributes.HP.gt(0)) {   //自己未死亡
      this.attackedTarget = caster;
    } else {
      this.attackedTarget = null;
    }    
  }

  /**
   * 死亡
   * @param caster 
   */
  public DoDeath(caster: Creature) {
    this.attackedTarget = null;
  }

  public SetTarget(target: Creature, inRangeSkill: Skill) {
    this.target = target;
    this.inRangeSkill = inRangeSkill;
  }

  /**
  * 初始化寻路
  */
  public InitPathWay(moveWayNodeArr: Array<Node>) {
    this.currentPathWayIndex = 0;
    this.targetLogicVec3List = [];
    for (let i = 0; i < moveWayNodeArr.length; i++) {
      let node = moveWayNodeArr[i];
      LogicRenderConvert.RenderToLogic_TwoVec3(this.pathWayTempVec3, node.getWorldPosition());
      this.targetLogicVec3List.push(this.pathWayTempVec3.clone());
    }

  }

  /**
   * 寻路后处理
   */
  public pathWayAfter() {
    //根据当前位置进行剔除
    let logicZ = this.owner.logicPosition.z;
    let teamType2 = this.owner.teamType2;
    //蓝队z轴寻路从大到小，红队z轴从小到大
    for (let i = 0; i < this.targetLogicVec3List.length; i++) {
      let pos = this.targetLogicVec3List[i];
      if (teamType2 == TeamType2.Blue) {
        if ((this.aiState == Constant.AIState.returningCity && logicZ > pos.z) ||
          (this.aiState == Constant.AIState.pathWay && logicZ < pos.z)) {
          this.targetLogicVec3List.splice(i, 1);
          i--;
        }
      } else {
        if ((this.aiState == Constant.AIState.returningCity && logicZ < pos.z) ||
          (this.aiState == Constant.AIState.pathWay && logicZ > pos.z)) {
          this.targetLogicVec3List.splice(i, 1);
          i--;
        }
      }
    }
  }

  /**
  * 寻路 AAAAA
  */
  public PathWay(pathWayEndState = Constant.AIState.idle, isChangeAni = true) {
    if (this.owner.IsDeath) {  //死亡
      this.PathWayEnd(pathWayEndState, isChangeAni);
      return;
    }
    if (this.targetLogicVec3List.length < 1) {
      this.PathWayEnd(pathWayEndState, isChangeAni);
      return;
    }

    //判断距离目的地过近
    let endLogicVec3 = this.targetLogicVec3List[this.currentPathWayIndex];
    let dis = Math.floor(MathUtil.GetDistance(this.owner.logicPosition.x, this.owner.logicPosition.z, endLogicVec3.x, endLogicVec3.z));
    // console.log('dis='+dis)
    if (dis < LogicRenderConvert.RenderToLogic_Value(this.owner.characterDefine.Radius)) {
      // console.log('距离目的地过近');
      this.PathWayEnd(pathWayEndState, isChangeAni);
      return;
    }
    if (this.currentPathWayIndex < this.targetLogicVec3List.length) {
      let targetLogicVec3 = this.targetLogicVec3List[this.currentPathWayIndex];

      //计算夹角
      let newDegree = Math.round(MathUtil.GetAngle(targetLogicVec3.z - this.owner.logicPosition.z, targetLogicVec3.x - this.owner.logicPosition.x));
      newDegree = this.obstacleHandle(newDegree);  //碰到障碍物处理           
      newDegree = BattleGlobal.AngleRangeHandle(newDegree);
      // console.log('degree='+degree+'，newDegree='+newDegree)
      this.owner.RotateHandle(newDegree);
      if (this.aiState == Constant.AIState.returningCity && BattleData.executeFrameId % 8 == 0) {  //回城
        //释放逃跑时可释放的技能
        let skill = this.owner.SkillMgr.queryAiEscapeCastSkill();
        if (skill) {
          //不存在位置，则求释放范围圆上点位置          
            let rockerSpeedVo = DataManager.Instance.rockerSpeeds[Math.round(newDegree)];
            if (!rockerSpeedVo) {
                console.log('UISkillSlot OnTouchStart not rockerSpeedVo! dirDegree=' + newDegree)
                return;
            }

            let castRange = skill.Define.CastRange;
            let logicPositionX = this.owner.logicPosition.x + (castRange * 10 * rockerSpeedVo.x);
            let logicPositionZ = this.owner.logicPosition.z + (castRange * 10 * rockerSpeedVo.y);
          // this.context.isPlaySkillAnim = true;
          this.context.Target = null;
          this.context.dirDegree = newDegree;
          this.context.skill = skill;
          this.context.logicPositionX = logicPositionX;
          this.context.logicPositionZ = logicPositionZ;
          this.owner.CastSkill(this.context, skill);
        }
      }
      if(this.owner.SkillMgr.ValidateSkillActionPlayEnd()){ //技能动作播完
        //向目的地移动
        let isMoveFlag = this.owner.Move(newDegree, this.owner.attributes.Speed.toNumber(), undefined, undefined, true);
        if (isMoveFlag) {
          if (isChangeAni) {
            //播放移动动画
            if(this.owner.mSkeletonAnimation){
              if(this.owner.mSkeletonAnimation.getState("Move") && !this.owner.mSkeletonAnimation.getState("Move").isPlaying){
                this.owner.SetAnim(AniState.Move, true);
              }
            }else{
              this.owner.SetAnim(AniState.Move, true);
            }
            
          }
        }
      }
    } else {  //寻路结束
      this.PathWayEnd(pathWayEndState, isChangeAni);
    }
  }

  /**
   * 碰到障碍物处理
   * @param newDegree 
   */
  private obstacleHandle(newDegree: number): number {
    //记录下移动位置，判断是否被障碍物挡住，如果挡住则，改变角度
    if (this.owner.creatureType == CreatureType.Character) {
      if (!this.isChangeAngle && BattleData.executeFrameId % 5 == 0 &&
        this.lastLogicPosition.equals(this.owner.logicPosition, LogicRenderConvert.RenderToLogic_Value(0.1))
        && this.owner.battleAttribute.DeceCount < 1) {  //说明没移动
        this.isChangeAngle = true;
        // newDegree = this.updateMoveAngle(newDegree);

        this.changeAngle = newDegree;
        this.stopChangeAngleFrameId = BattleData.executeFrameId + 20;
      } else {
        if (this.stopChangeAngleFrameId <= BattleData.executeFrameId) {
          this.isChangeAngle = false;
        }
      }
      this.lastLogicPosition.set(this.owner.logicPosition);
      if (this.isChangeAngle) {
        newDegree = this.changeAngle;
      }
    }
    return newDegree;
  }

  /**
   * 改变移动角度
   * @param degree 角度
   */
  private updateMoveAngle(degree: number): number {
    console.log('===AAAAAA========')
    degree = BattleGlobal.AngleRangeHandle(degree);
    //上-90度，下+90度，左右方向需要反方向
    if (this.owner.teamType2 == TeamType2.Blue) {  //蓝队
      if (degree > 100 && degree < 260) {
        degree -= 100;
      } else if (degree > 280 || degree < 80) {
        degree += 100;
      } else {
        degree += 180;
      }
    } else {  //红队
      if (degree > 100 && degree < 260) {
        degree -= 100;
      } else if (degree > 280 || degree < 80) {
        degree += 100;
      } else {
        degree += 180;
      }
    }
    return degree;
  }

  /**
   * 结束寻路 
   */
  private PathWayEnd(pathWayEndState: number, isChangeAni = true) {
    if (this.currentPathWayIndex >= this.targetLogicVec3List.length - 1) {  //寻路结束
      this.isChangeAngle = false;
      this.aiState = pathWayEndState;  //寻路结束状态
      this.currentPathWayIndex = 0;
      if (isChangeAni) {
        //播放空闲动画
        this.owner.SetAnim(AniState.Idle, true);
      }
    } else {
      this.currentPathWayIndex++;
    }
  }

  /**
   * 向目标移动
   * @return 是否结束
   */
  public DirTargetMove(disOffset?: number, angleOffset?: number, maxDisLogic?:number): boolean {
    if(!this.target){
      return true;
    }
    let dis = Math.floor(MathUtil.GetDistance(this.owner.logicPosition.x, this.owner.logicPosition.z, this.target.logicPosition.x, this.target.logicPosition.z));
    if ((maxDisLogic && dis < maxDisLogic) || (!maxDisLogic && dis < LogicRenderConvert.RenderToLogic_Value(this.owner.characterDefine.Radius + this.target.characterDefine.Radius))) { //到达目的地          
      return true;
    }
    let newDegree = Math.round(MathUtil.GetAngle(this.target.logicPosition.z - this.owner.logicPosition.z, this.target.logicPosition.x - this.owner.logicPosition.x));
    //到达多少距离后角度开始偏移
    if (disOffset && angleOffset && this.targetLogicDis && this.targetLogicDis < LogicRenderConvert.RenderToLogic_Value(disOffset)) {
      newDegree += angleOffset;
    }
    newDegree = this.obstacleHandle(newDegree);  //碰到障碍物处理
    newDegree = BattleGlobal.AngleRangeHandle(newDegree);
    // console.log('degree='+degree+'，newDegree='+newDegree)
    this.owner.RotateHandle(newDegree);
    let isMoveFlag = this.owner.Move(newDegree, this.owner.attributes.Speed.toNumber(), undefined, undefined, true);
    if (isMoveFlag) {
      //播放移动动画       

      // Added by kky1106
      let isMove = (this.owner.mSkeletonAnimation && this.owner.mSkeletonAnimation.getState("Move") && this.owner.mSkeletonAnimation.getState("Move").isPlaying);
      if(this.owner.user && this.owner.user.nickname == "AA00100")console.log("===DirTargetMove===" + isMove);
      if(isMove)return;
      // ---end

      this.owner.SetAnim(AniState.Move, true);
    }
    return false;
  }

  /**
   * 获取范围目标集合
   * @param logicRadius 逻辑半径
   * @param useTo 用途 1、查找目标 2、伤害
   */
  public GetRangeTargetList(logicRadius: number, useTo: number = 1): Array<Creature> {
    let logicPositionX = this.owner.logicPosition.x;
    let logicPositionZ = this.owner.logicPosition.z;
    let blowsNum: number = -1;;   //个数
    let shapeType = ShapeType.circle;  //形状

    let Class = this.owner.characterDefine.Class;
    let isAggroOrder = (Class == Constant.CharacterClass.Fyt || Class == Constant.CharacterClass.ShuiJin);  //防御塔、水晶根据仇恨排序
    let creatureArr = CreatureManager.Instance.FindUnitsInRange(logicPositionX, logicPositionZ, logicRadius, blowsNum, this.owner.teamType2, true
      , shapeType, undefined, undefined, undefined, undefined, undefined, undefined,
      isAggroOrder, useTo);  //不存在buff类型，则查所有


    return creatureArr;
  }

  /**
   * 回滚状态
   */
  rollback(data: AIBaseRecord): void {
    if (data.targetId) {
      this.target = CreatureManager.Instance.GetCreature(data.targetId);
    }
    if (data.inRangeSkillId) {
      this.inRangeSkill = this.owner.SkillMgr.GetSkillById(data.inRangeSkillId);
    }

    if (data.Context) {
      if (!this.context) {
        this.context = new BattleContext(this.inRangeSkill, this.owner);
      }
      this.context.skill = this.inRangeSkill;
      this.context.Caster = this.owner;
      this.context.rollback(data.Context);
    }


    this.aiState_ = data.aiState_;
    this.targetLogicDis = data.targetLogicDis;
    if (data.attackedTargetId) {
      this.attackedTarget = CreatureManager.Instance.GetCreature(data.attackedTargetId);
    }
    this.targetLogicVec3List = DeseTypeConve.conveVec3List(this.targetLogicVec3List, data.targetLogicVec3List);
    this.currentPathWayIndex = data.currentPathWayIndex;
    this.pathWayTempVec3 = DeseTypeConve.conveVec3(this.pathWayTempVec3, data.pathWayTempVec3);
    this.castRange = data.castRange;

    this.lastLogicPosition = DeseTypeConve.conveVec3(this.lastLogicPosition, data.lastLogicPosition);
    this.isChangeAngle = data.isChangeAngle;
    this.stopChangeAngleFrameId = data.stopChangeAngleFrameId;
    this.changeAngle = data.changeAngle;
    if (data.lastSearchTargetId) {
      this.lastSearchTarget = CreatureManager.Instance.GetCreature(data.lastSearchTargetId);
    }
    this.lastSkillRotateDegree = data.lastSkillRotateDegree;
    this.tantrumEndFrame = data.tantrumEndFrame;
    this.endDirTargetFrameId = data.endDirTargetFrameId;
    this.isAttackBoss_ = data.isAttackBoss_;
    this.isMoveTargetFlag = data.isMoveTargetFlag;
  }
}