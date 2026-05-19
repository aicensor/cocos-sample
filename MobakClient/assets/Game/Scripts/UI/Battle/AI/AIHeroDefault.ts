import { SkinnedMeshRenderer, Vec2, Vec3, Node } from "cc";
import { MathUtil } from "../../../Utils/MathUtil";
import { Creature } from "../Enities/Creature";
import { AniState } from "../enums/AniState";
import { TeamType2 } from "../enums/TeamType2";
import { CreatureManager } from "../Managers/CreatureManager";
import { Skill } from "../Models/Skill";
import { BattleGlobal } from "../Utils/BattleGlobal";
import { Constant } from "../../../../../Scripts/Utils/Constant";
import { LogicRenderConvert } from "../Utils/LogicRenderConvert";
import { AIBase } from "./AIBase";
import { BattleManager } from "../Managers/BattleManager";
import { RandomUtil } from "../Utils/RandomUtil";
import { CreatureType } from "../enums/CreatureType";
import { Decimal } from "decimal.js";
import { BuffEffect } from "../enums/BuffEffect";
import { DamageInfo } from "../Vo/DamageInfo";
import { NetConfig } from "../../../Network/NetConfig";
import { TargetType } from "../enums/TargetType";
import { CharacterManager } from "../Managers/CharacterManager";
import { BattleData } from "../Utils/BattleData";
import { HeroPathWayNode } from "../Enities/HeroPathWayNode";
import { findOptimalPath, isSegCrossCollider, isSegCrossRect } from "../Utils/FindAIOptimalPathUtil";
import { User } from "../../../Models/User";

/**
 * ai英雄默认
 * 1、10秒无操作自动切ai 
 * 2、当范围中存在敌方英雄，优先使用技能攻击敌方英雄，当技能放完并且血量低于30%时自动逃跑回城补血，否则用普攻攻击小兵
 * 3、在我方防御塔外面往前走指定距离守护，有人则攻击，无人则发呆，等待人过来。
 */
 export class AIHeroDefault extends AIBase{
    public static readonly ID:string = "AIHeroDefault";
    
    private skillMaxCastRangeLogic:number = 0;  //技能最大释放范围逻辑值
    private normalMaxCastRangeLogic:number = 0;  //普攻最大释放范围逻辑值
    private searchTargetRange:number = 4;  //寻敌目标范围
    private minHpParent:number = 25;  //20; //最小回城血量百分比
    private pathWayHpParent:number = 95;  //寻路血量百分比
    private enemyHeroDisMyStopCastSkillLogic:number = LogicRenderConvert.RenderToLogic_Value(20);  //敌方英雄距离我多远停止释放技能逻辑值
    private skillPlayingCanMoveSearchTargetRange:number = 8;  //技能释放中可移动寻敌目标范围
    // private enemyBuildCreature:Creature;  //敌方水晶或防御塔    
    private dirTargetTime:number = 2; //跟踪目标时间(秒)

    constructor(creature:Creature){
        super(creature);
        let skillMaxCastRange = this.owner.SkillMgr.queryMaxCastRange();  //技能最大释放范围
        let normalMaxCastRange = this.normalSkill.Define.CastRange;  //普攻最大释放范围
        this.skillMaxCastRangeLogic = skillMaxCastRange ? LogicRenderConvert.RenderToLogic_Value(skillMaxCastRange) : 0;
        this.normalMaxCastRangeLogic = normalMaxCastRange ? LogicRenderConvert.RenderToLogic_Value(normalMaxCastRange) : 0;

    }
    
    public LogicUpdate(frameId: number) {
        if(this.owner.battleAttribute.CanMoveCount > 0 || this.owner.battleAttribute.CanSkillCount > 0){ // AA AAAAA AA AAA AAA AAA
          // console.log('AIHeroDefault Name='+this.owner.characterDefine.Name+'，aiState='+this.aiState)
            return;
        }

        if(this.owner.IsDeath){ //死亡, AAAA
          this.aiState = Constant.AIState.idle;
          this.isAttackBoss = false;
          return;
        }

        if (this.owner.isAiControlFlag) {
          if (this.owner.user.username == '9') {
            console.log('username 9 : ');
          }
          if (BattleGlobal.isStandaloneFlag) {
              let upgradeableSkillIds = this.owner.SkillMgr.getUpgradeableSkillIds();
              if (upgradeableSkillIds.length > 0) {
                console.log('send skill level up request, owner hero name : ', this.owner.characterDefine.Name);
                this.owner.SkillMgr.SkillLvUp(upgradeableSkillIds[0]);
              }
          } else {
            if (this.owner.user.id == User.Instance.user.id) {
              let upgradeableSkillIds = this.owner.SkillMgr.getUpgradeableSkillIds();
              if (upgradeableSkillIds.length > 0) {
                console.log('send skill level up request, owner hero name : ', this.owner.characterDefine.Name);
                this.owner.SkillMgr.SendSkillLvUpRequset(upgradeableSkillIds[0]);
              }
            }
          }
        }



        if(BattleGlobal.bossCreature && BattleGlobal.bossCreature.IsDeath){  //boss死亡, BossAA AAAA          
          this.isAttackBoss = false;        
        }

        if(!this.owner.isAiControlFlag && BattleGlobal.playingMethod == Constant.PlayingMethod.ThreeVsThree){   //非ai自动并且3v3
          if(frameId - this.owner.newExistOptFrameId > MathUtil.secondToFrame(BattleGlobal.noOperateSeconds)){
            this.owner.EffectMgr.AddEffect(BuffEffect.ZiDong);
          }
          return;
        }

        if(!this.owner.SkillMgr.ValidateSkillActionPlayEnd()){ //技能动作未播完，技能释放中
          this.skillFollowingTarget(frameId);  
          return;
        }

        let currentHpParent = Decimal.div(this.owner.attributes.HP, this.owner.attributes.MaxHP).mul(100);
        if(currentHpParent.lt(this.minHpParent)){    //当前生命低于最小回城血量百分比
          this.aiState = Constant.AIState.returningCity;
        }

        if(this.inRangeSkill && this.target && this.aiState != Constant.AIState.returningCity){ //动作播完
          //跟踪目标
          if(this.inRangeSkill.CastTargetStr == TargetType[TargetType.Buff] || this.inRangeSkill.Define.BulletIsConvergeHero) {  //buff技能或子弹汇聚到英雄技能
            let isEnd = super.DirTargetMove();  //向目标移动
            if(this.endDirTargetFrameId != -1 && frameId > this.endDirTargetFrameId){
              isEnd = true;
            }
            if(isEnd){ //已结束
              this.endDirTargetFrameId = -1;
              this.lastSearchTarget = this.target;
            }else{
              // if(!this.lastSearchTarget || this.lastSearchTarget.entityId != this.target.entityId){
                if(this.endDirTargetFrameId == -1){
                  this.endDirTargetFrameId = frameId + MathUtil.secondToFrame(this.dirTargetTime);
                }
                return;
              // }
            }
          }
        }
        
        super.LogicUpdate(frameId); 
        if(this.aiState == Constant.AIState.idle || this.aiState == Constant.AIState.enrichTheBlood){ //空闲、补血中
          if(currentHpParent.gt(this.pathWayHpParent)){ //到达寻路血量
              this.aiState = Constant.AIState.pathWay;
          }
          return;
        }else if(this.aiState == Constant.AIState.returningCity){  //回城            
          this.PathWay(Constant.AIState.enrichTheBlood);  
          return;
        }else if(this.aiState == Constant.AIState.pathWay){  //寻路
          this.PathWay(); 
        }else if(this.aiState == Constant.AIState.targetMove){ //向目标移动
          super.DirTargetMove(undefined, undefined, this.normalMaxCastRangeLogic);  
        }
       this.SearchTarget();  //查找目标
                  
    }

    /**
     * 技能跟踪目标
     */
    private skillFollowingTarget(frameId: number){
      //技能释放中不能移动只能旋转
      let skill = this.owner.SkillMgr.GetSkillCastIsOnlyRotate();
      if(skill){  
        let count:number = 0;
          if(skill.lastSearchCreatureArr && skill.lastSearchCreatureArr.length > 0){
            for(let target of skill.lastSearchCreatureArr){
              if(target.IsDeath){
                continue;
              }
              count++;
            }
          }
          if(count < 1){  //有效数量小于1，重新搜索目标
            if(frameId % Math.floor(500 / NetConfig.frameTime) == 0){ //每500毫秒查一次
              skill.lastSearchCreatureArr = this.GetRangeTargetList(LogicRenderConvert.RenderToLogic_Value(skill.Define.CastRange), 1);
              this.lastSkillRotateDegree = -1;
            }
            //存在目标则朝向目标释放
            if(skill.lastSearchCreatureArr && skill.lastSearchCreatureArr.length > 0){
              let targetRes:Creature = null;
              for(let target of skill.lastSearchCreatureArr){
                if(target.IsDeath){
                  continue;
                }
                if(!targetRes || target.creatureType == CreatureType.Character){
                  targetRes = target;
                  if(target.creatureType == CreatureType.Character){  //英雄优先
                    break;
                  }
                }
              }
              if(targetRes){
                let logicDis = this.owner.Distance(targetRes);
                if(logicDis <= LogicRenderConvert.RenderToLogic_Value(skill.Define.CastRange)){  //在施法范围中
                  //计算夹角
                  let newDegree = Math.round(MathUtil.GetAngle(targetRes.logicPosition.z - this.owner.logicPosition.z, targetRes.logicPosition.x - this.owner.logicPosition.x));
                  // newDegree = this.owner.teamType2 == TeamType2.Blue ? -newDegree : newDegree;
                  newDegree = BattleGlobal.AngleRangeHandle(newDegree);
                  this.lastSkillRotateDegree = newDegree;
                  this.target = targetRes;
                  // this.owner.RotateHandle(newDegree);  //旋转朝向目标
                }
              }
            }
          }else{  
            if(this.lastSkillRotateDegree != -1 && this.owner.lastSkillRotateAngle != -1 &&
              this.lastSkillRotateDegree != this.owner.lastSkillRotateAngle){  //上次有操作，则能每帧旋转控制最大移动角度中
              let angle = this.lastSkillRotateDegree;
              //旋转技能方向粘帧
                let cha  = 0;  
                if(angle > this.owner.lastSkillRotateAngle){
                  cha = angle - this.owner.lastSkillRotateAngle;
                  if(cha > BattleGlobal.rotateFrameMoveMaxAngle){
                    if(cha > 180){
                      angle = this.owner.lastSkillRotateAngle - BattleGlobal.rotateFrameMoveMaxAngle;
                    }else{
                      angle = this.owner.lastSkillRotateAngle + BattleGlobal.rotateFrameMoveMaxAngle;
                    }
                  }
                }else{
                  cha = this.owner.lastSkillRotateAngle - angle;
                  if(cha > BattleGlobal.rotateFrameMoveMaxAngle){
                    if(cha > 180){
                      angle = this.owner.lastSkillRotateAngle + BattleGlobal.rotateFrameMoveMaxAngle;
                    }else{
                      angle = this.owner.lastSkillRotateAngle - BattleGlobal.rotateFrameMoveMaxAngle;
                    }
                  }
                }
              angle = BattleGlobal.AngleRangeHandle(Math.round(angle));
              this.owner.RotateHandle(angle);  //旋转朝向目标
            }
          }
      }

      //技能释放中可以移动
      let skill2 = this.owner.SkillMgr.GetSkillPlayingCanMoveNoChangeAni();
      if(skill2){
        //血量过低回城
        let currentHpParent = Decimal.div(this.owner.attributes.HP, this.owner.attributes.MaxHP).mul(100);
        if(currentHpParent.lt(this.minHpParent)){    //当前生命低于最小回城血量百分比
          this.aiState = Constant.AIState.returningCity;
          this.PathWay(Constant.AIState.enrichTheBlood, false);  //寻路
          return;
        }

        if(frameId % Math.floor(500 / NetConfig.frameTime) == 0){ //每500毫秒查一次
          skill2.lastSearchCreatureArr = this.GetRangeTargetList(LogicRenderConvert.RenderToLogic_Value(this.skillPlayingCanMoveSearchTargetRange), 1);
        }
        if(skill2.lastSearchCreatureArr && skill2.lastSearchCreatureArr.length > 0){
          let targetRes:Creature = null;
              for(let target of skill2.lastSearchCreatureArr){
                if(target.IsDeath){
                  continue;
                }
                if(!targetRes || target.creatureType == CreatureType.Character){
                  targetRes = target;
                  if(target.creatureType == CreatureType.Character){  //英雄优先
                    break;
                  }
                }
              }
          if(targetRes){
            let logicDis = this.owner.Distance(targetRes);
            if(logicDis <= LogicRenderConvert.RenderToLogic_Value(this.owner.characterDefine.Radius)){  //距离过近
              return;
            }
            //计算夹角
            let newDegree = Math.round(MathUtil.GetAngle(targetRes.logicPosition.z - this.owner.logicPosition.z, targetRes.logicPosition.x - this.owner.logicPosition.x));
            newDegree = BattleGlobal.AngleRangeHandle(newDegree);
            this.target = targetRes;
            this.owner.RotateHandle(newDegree);  //旋转朝向目标
            //向目标移动
            this.owner.Move(newDegree, this.owner.attributes.Speed.toNumber(), undefined, undefined, true);
          }    
        }
      }
    }

    /**
     * 切换ai方法
     */
    public AiChange(){
      super.AiChange(); 
      if(this.aiState == Constant.AIState.pathWay || this.aiState == Constant.AIState.returningCity){  //寻路、回城
        //初始化寻路
        this.InitPathWay();  
      }else if(this.aiState == Constant.AIState.targetMove){ //向目标移动
        this.isChangeAngle = false;
      }
      //测试一下为精灵利莎测试代码
    //   if(this.owner.characterDefine.ID == 9){
    //     console.log('AiChange ID = 9，aiState = '+this.aiState+'，target=',this.target)
    //   }
    }

    /**
     * 初始化寻路
     */
     public InitPathWay(){
      //  let moveWayNodeArr = null;
      //  if(this.owner.teamType2 == TeamType2.Blue){
      //    if(this.owner.aiRoadType == Constant.AIRoadType.up){  //上路
      //      moveWayNodeArr = BattleManager.Instance.BlueHeroMoveWayNodeArrUp;
      //    }else{
      //      moveWayNodeArr = BattleManager.Instance.BlueHeroMoveWayNodeArr;
      //    }
      //  }else{
      //   if(this.owner.aiRoadType == Constant.AIRoadType.up){  //上路
      //     moveWayNodeArr = BattleManager.Instance.RedHeroMoveWayNodeArrUp;
      //   }else{
      //     moveWayNodeArr = BattleManager.Instance.RedHeroMoveWayNodeArr;
      //   }
      //  }
      //  this.owner.node.getParent().getComponent(HeroPathWayNode).wayNodesArr;
        
      if (this.owner.user.username == '1005') {
        console.log('init path way');
      }
      super.InitPathWay(this.owner.node.getParent().getComponent(HeroPathWayNode).wayNodesArr);

      if(this.aiState == Constant.AIState.returningCity){   //回城
        let lastLogicVec3 = this.targetLogicVec3List.pop();
        let birthPositionLogicX = LogicRenderConvert.RenderToLogic_Value(this.owner.birthPosition.x);
        let birthPositionLogicY = LogicRenderConvert.RenderToLogic_Value(this.owner.birthPosition.y);
        let birthPositionLogicZ = LogicRenderConvert.RenderToLogic_Value(this.owner.birthPosition.z);
        lastLogicVec3.set(birthPositionLogicX, birthPositionLogicY, birthPositionLogicZ);
        this.targetLogicVec3List.reverse();
        this.targetLogicVec3List.push(lastLogicVec3);
        
      }else if(this.aiState == Constant.AIState.pathWay){   //寻路        
          let enemyBuildCreature = this.queryMaxFarFytShuiJin();         
          if(enemyBuildCreature){
            let lastLogicVec3 = this.targetLogicVec3List[this.targetLogicVec3List.length - 1];
            let radio = this.owner.teamType2 == TeamType2.Blue ? -1 : 1;
            lastLogicVec3.z = enemyBuildCreature.logicPosition.z + (LogicRenderConvert.RenderToLogic_Value((enemyBuildCreature.AI?.ai.castRange || 0) + 2) * radio);

            // console.log('AIHeroDefault Name='+this.owner.characterDefine.Name+'，z='+lastLogicVec3.z);
          }          
      }
      // let targetLogicVec3FrontStr = JSON.stringify(this.targetLogicVec3List);


      super.pathWayAfter();

      if (this.targetLogicVec3List.length > 0) {
        let curPos = new Vec3();
        this.owner.node.getParent().getWorldPosition(curPos);
        LogicRenderConvert.RenderToLogic_Vec3(curPos);
        let curPosVec2 = new Vec2(curPos.x, curPos.z);
        let nextLogicDesPoint = new Vec2(this.targetLogicVec3List[0].x, this.targetLogicVec3List[0].z);

        if (isSegCrossCollider(curPosVec2, nextLogicDesPoint) ) {
          if (this.owner.user.username == '1005') {
            console.log('character is in jungle, change path');
          }
          this.ChangePath();
        }
      } else {
        console.log('no way');
      }


      // if(this.aiState == Constant.AIState.pathWay && this.isAttackBoss){   //寻路，攻击boss
      //   let lastLogicVec3 = this.targetLogicVec3List[this.targetLogicVec3List.length - 1];
      //   lastLogicVec3.x = BattleGlobal.bossCreature.logicPosition.x;
      //   lastLogicVec3.z = BattleGlobal.bossCreature.logicPosition.z;
      // }

      // if(this.owner.entityId == BattleManager.Instance.currentCharacter.entityId){
      //   console.log('AIHeroDefault InitPathWay current Z='+this.owner.logicPosition.z+'，寻路处理前='+targetLogicVec3FrontStr+'，寻路集合='+JSON.stringify(this.targetLogicVec3List))
      // }
    }
    /**
     * character is in jungle or somewhere so that don't use default lane path, use optimized path base on character lane type
     * @param startPosVec2 logic position
     */
    public ChangePath() {
        let allPathNodes = BattleManager.Instance.PathwayNodes;

        let pathIds = [];
        let startPos = this.owner.node.getParent().worldPosition;
        let endPos = this.owner.node.getParent().getComponent(HeroPathWayNode).defaultPosNode[0].worldPosition;
        pathIds = findOptimalPath(startPos, endPos);
        if (pathIds.length != 0) {
            let aiHeroScript =this.owner.AI.ai as AIHeroDefault;
            let pathNodes = [];
            pathIds.forEach(id => {
                if (id == -1) { // last destination, it is not path way node
                    let desNode = new Node();
                    desNode.setWorldPosition(endPos);
                    pathNodes.push(desNode);
                } else {
                    let pathNodeName = 'Trigger-' + id.toString().padStart(3, "0");   // 1 -> 001, 21 -> 021, 105 -> 105
                    pathNodes.push(allPathNodes.getChildByName(pathNodeName));
                }
            });
            aiHeroScript.InitOptimalPath(pathNodes);

        } else {
            // TipsManager.Instance.showTips('AAA AAAA.');
        }
    }
    
    public InitOptimalPath(pathNodes: any){
       super.InitPathWay(pathNodes);

      //  if(this.aiState == Constant.AIState.returningCity){   //回城
      //    let lastLogicVec3 = this.targetLogicVec3List.pop();
      //    let birthPositionLogicX = LogicRenderConvert.RenderToLogic_Value(this.owner.birthPosition.x);
      //    let birthPositionLogicY = LogicRenderConvert.RenderToLogic_Value(this.owner.birthPosition.y);
      //    let birthPositionLogicZ = LogicRenderConvert.RenderToLogic_Value(this.owner.birthPosition.z);
      //    lastLogicVec3.set(birthPositionLogicX, birthPositionLogicY, birthPositionLogicZ);
      //    this.targetLogicVec3List.reverse();
      //    this.targetLogicVec3List.push(lastLogicVec3);
        
      //  }else if(this.aiState == Constant.AIState.pathWay){   //寻路        
      //     //  let enemyBuildCreature = this.queryMaxFarFytShuiJin();         
      //     //  if(enemyBuildCreature){
      //     //    let lastLogicVec3 = this.targetLogicVec3List[this.targetLogicVec3List.length - 1];
      //     //    let radio = this.owner.teamType2 == TeamType2.Blue ? -1 : 1;
      //     //    lastLogicVec3.z = enemyBuildCreature.logicPosition.z + (LogicRenderConvert.RenderToLogic_Value((enemyBuildCreature.AI?.ai.castRange || 0) + 2) * radio);
 
      //     //    // console.log('AIHeroDefault Name='+this.owner.characterDefine.Name+'，z='+lastLogicVec3.z);
      //     //  }          
      //  }
      //  // let targetLogicVec3FrontStr = JSON.stringify(this.targetLogicVec3List);

      // //  super.pathWayAfter();

      //  if(this.aiState == Constant.AIState.pathWay && this.isAttackBoss){   //寻路，攻击boss
      //    let lastLogicVec3 = this.targetLogicVec3List[this.targetLogicVec3List.length - 1];
      //    lastLogicVec3.x = BattleGlobal.bossCreature.logicPosition.x;
      //    lastLogicVec3.z = BattleGlobal.bossCreature.logicPosition.z;
      //  }

       // if(this.owner.entityId == BattleManager.Instance.currentCharacter.entityId){
       //   console.log('AIHeroDefault InitPathWay current Z='+this.owner.logicPosition.z+'，寻路处理前='+targetLogicVec3FrontStr+'，寻路集合='+JSON.stringify(this.targetLogicVec3List))
       // }
   }

    /** 
     * 寻找目标
     */
    public SearchTarget() {
        if(this.owner.IsDeath){  //死亡
            return;
        }
        let targetTeamType2 = this.owner.teamType2 == TeamType2.Blue ? TeamType2.Red : TeamType2.Blue;  //目标队伍类型
        // if(this.isAttackBoss){
        //   targetTeamType2 = TeamType2.Neutral;
        // }else{
        //   if(BattleGlobal.bossCreature && !BattleGlobal.bossCreature.IsDeath){
        //    if(BattleData.executeFrameId % 5 == 0){        
        //      //敌队全灭攻击boss
        //      let isEnemyTemyAllDeath = CharacterManager.Instance.validateTemyAllDeath(this.owner.teamType2 == TeamType2.Blue ? TeamType2.Red : TeamType2.Blue);
        //      if(isEnemyTemyAllDeath){
        //        targetTeamType2 = TeamType2.Neutral;
        //        this.isAttackBoss = true;
        //      }
        //    }
        //   }
        // }

        let minLogicDis: number;  //最小距离
        let targetCreature: Creature = null;   //目标生物
        let inRangeSkill:Skill = null;  //在技能释放范围中
        let isExistEnemyHero:boolean = false;  //是否存在敌方英雄

        // [PERF Pkg-N Phase 1] Walk orderedCreatureList instead of
        // for-in over creatureMap.data. Kills the determinism risk
        // (CLAUDE.md ban on for-in for non-array objects). Doesn't
        // use FindUnitsInRange grid here because the prioritization
        // logic below is complex (hero-vs-creep priority,
        // skill-vs-normal range thresholds) and easier to verify
        // bit-for-bit equivalent with a straight list walk.
        // Pkg-N Phase 2 may revisit with grid + post-filter for
        // performance, but 1-6 heroes makes the per-call cost less
        // critical than minion/tower counts.
        const list = CreatureManager.Instance.orderedCreatureList;
        for (let li = 0; li < list.length; li++) {
            const creature = list[li];
            if(creature.IsDeath || creature.battleAttribute.StealthCount > 0){  //查找目标，已经死亡或隐身
              continue;
            }

            if (creature.teamType2 == targetTeamType2) {  //未死亡是目标队伍类型
              let logicDis = Math.floor(MathUtil.GetDistance(this.owner.logicPosition.x, this.owner.logicPosition.z, creature.logicPosition.x, creature.logicPosition.z));

              let creatureRadiusLogic = LogicRenderConvert.RenderToLogic_Value(creature.characterDefine.Radius);
              if(creature.creatureType == CreatureType.Character ||
                (creature.characterDefine.Class == Constant.CharacterClass.Fyt
                  || creature.characterDefine.Class == Constant.CharacterClass.ShuiJin
                  || creature.characterDefine.Class == Constant.CharacterClass.CallMonster)) {
                  if((logicDis < this.skillMaxCastRangeLogic + creatureRadiusLogic || logicDis < this.normalMaxCastRangeLogic + creatureRadiusLogic) && (!minLogicDis || logicDis < minLogicDis)){  //存在敌方英雄，在施法范围中
                    isExistEnemyHero = true;
                    minLogicDis = logicDis;
                    targetCreature = creature;
                  }
              }else{
                  if (!isExistEnemyHero && (logicDis < this.skillMaxCastRangeLogic + creatureRadiusLogic || logicDis < this.normalMaxCastRangeLogic + creatureRadiusLogic) && (!minLogicDis || logicDis < minLogicDis)) {  //不存在敌方英雄，怪物在施法范围中
                      minLogicDis = logicDis;
                      targetCreature = creature;
                  }
              }
            }
        }

        this.targetLogicDis = minLogicDis;
        let creatureRadiusLogic:number = 0;
        // if(targetCreature){
        //   creatureRadiusLogic = LogicRenderConvert.RenderToLogic_Value(targetCreature.characterDefine.Radius);
        // }

        if(targetCreature && minLogicDis){  //根据最近目标的距离，查找技能
          let isNormalFlag:boolean = false;  //是否使用普攻
          if(isExistEnemyHero  && minLogicDis > this.skillMaxCastRangeLogic + creatureRadiusLogic
            && minLogicDis < this.enemyHeroDisMyStopCastSkillLogic){     //存在敌方英雄并且在停止释放技能范围中
            isNormalFlag = true;
          }
          inRangeSkill = this.owner.SkillMgr.heroUseIsExistCastRangeInSkill(this.context, minLogicDis, targetCreature, isNormalFlag);  
        }
        
        if(targetCreature && minLogicDis && ((isExistEnemyHero && minLogicDis < this.skillMaxCastRangeLogic + creatureRadiusLogic) ||
           (!isExistEnemyHero && minLogicDis < this.normalMaxCastRangeLogic + creatureRadiusLogic))){  //在攻击范围中 
            this.SetTarget(targetCreature, inRangeSkill);
            if(inRangeSkill){  //存在可用技能
              //设置为战斗状态
              if (this.owner?.user?.username == '9') {
                console.log('username 9 : ');
              }
              this.aiState = Constant.AIState.fight;  
            }else{
              //设置为向目标敌人移动状态
              this.aiState = Constant.AIState.targetMove;  
            }
        }else{
          if(targetCreature && minLogicDis && minLogicDis < LogicRenderConvert.RenderToLogic_Value(this.searchTargetRange)){
            this.SetTarget(targetCreature, inRangeSkill);
             //设置为向目标敌人移动状态
             this.aiState = Constant.AIState.targetMove;  
          }else{
            //设置为寻路状态
            this.target = null;
            this.aiState = Constant.AIState.pathWay;
          }
        }
    }

    /**
     * 查询敌方距离出生地最远的防御塔或水晶
     */
    public queryMaxFarFytShuiJin():Creature{
        let newLogicZ:number;
        let myBuildCreature:Creature;
        // [PERF Pkg-N Phase 1] Walk orderedCreatureList — same determinism
        // fix as the SearchTarget above. This query has no spatial radius
        // (sorts by Z), so the grid doesn't help; just kill the for-in
        // determinism violation.
        const list = CreatureManager.Instance.orderedCreatureList;
        for (let li = 0; li < list.length; li++) {
             const creature = list[li];
             if(creature.IsDeath || creature.teamType2 == this.owner.teamType2){  //已死亡、我方队伍
               continue;
             }
             let Class = creature.characterDefine.Class;
             //防御塔或水晶
             if(Class == Constant.CharacterClass.Fyt || Class == Constant.CharacterClass.ShuiJin){
                //蓝队z轴寻路从大到小，红队z轴从小到大
                let logicZ = creature.logicPosition.z;
                if(this.owner.teamType2 == TeamType2.Blue){
                  if(!newLogicZ || logicZ < newLogicZ){
                    newLogicZ = logicZ;
                    myBuildCreature = creature;
                  }
                }else{
                  if(!newLogicZ || logicZ > newLogicZ){
                    newLogicZ = logicZ;
                    myBuildCreature = creature;
                  }
                }
             }
        }
        return myBuildCreature;
    }

     /**
     * 受到伤害
     * @param damage 
     * @param caster 
     */
      public DoDamage(damage: DamageInfo, caster: Creature) {
        let Class = caster.characterDefine.Class;
        //攻击者是防御塔或水晶
        if(Class == Constant.CharacterClass.Fyt || Class == Constant.CharacterClass.ShuiJin){
          //设置为寻路状态
          
          // this.aiState = Constant.AIState.returningCity;
          let currentHpParent = Decimal.div(this.owner.attributes.HP, this.owner.attributes.MaxHP).mul(100);
          if(currentHpParent.lt(this.minHpParent)){    //当前生命低于最小回城血量百分比
            this.target = null;
            this.aiState = Constant.AIState.returningCity;
          }
        }else if (caster.creatureType == CreatureType.Character){ //受到玩家攻击，停止攻击boss
          this.isAttackBoss = false;
        }
      }

      private set isAttackBoss(value:boolean){
        if(this.isAttackBoss_ == value){
          return;
        }
        this.isAttackBoss_ = value;
        if(value){  //敌队团灭攻击boss
          console.log('敌队团灭攻击boss=========')
          this.target = BattleGlobal.bossCreature;
          this.aiState = Constant.AIState.pathWay;
          this.AiChange();
        }else{  //停止攻击boss
          console.log('停止攻击boss=========')
          this.aiState = Constant.AIState.pathWay;
          this.AiChange();      
          this.target = null;
        }
      }

      private get isAttackBoss():boolean{
        return this.isAttackBoss_; 
      }
 }