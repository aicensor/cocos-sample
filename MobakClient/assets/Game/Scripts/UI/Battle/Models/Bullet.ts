import { Skill } from "./Skill";
import { Creature } from "../Enities/Creature";
import { NetConfig } from "../../../Network/NetConfig";
import { CreatureManager } from "../Managers/CreatureManager";
import { DataManager } from "../../../Managers/DataManager";
import { LogicRenderConvert } from "../Utils/LogicRenderConvert";
import { MathUtil } from "../../../Utils/MathUtil";
import { EffectType } from "../Effects/EffectType";
import { EffectController } from "../Effects/EffectController";
import { ShapeType } from "../enums/ShapeType";
import { TestSkillEfectsCube } from "../UI/TestSkillEfectsCube";
import { BattleGlobal } from "../Utils/BattleGlobal";
import { BuffEffect } from "../enums/BuffEffect";
import { BattleManager } from "../Managers/BattleManager";
import { IStateRollback } from "../StateRecord/IStateRollback";
import { BulletRecord } from "../StateRecord/Models/BulletRecord";
import { DeseTypeConve } from "../Utils/DeseTypeConve";
import { HashMap } from "../../../../../Scripts/Utils/HashMap";
import { Texture2D, Vec3 } from "cc";
import { CollisionCheckManager } from "../Managers/CollisionCheckManager";

export class Bullet implements IStateRollback{
       public skill:Skill;
       public duration:number = 0;  //动画时间
       public flyTime:number = 0;  //飞行时间
       public positionX:number;  //x位置
       public positionY:number;  //x位置
       public positionZ:number;  //z位置
       public startPositionX:number;  //开始x位置
       public startPositionY:number;  //开始x位置
       public startPositionZ:number;  //开始z位置
       //已经造成伤害的目标 key=>entintyId  value=>1
       public hitMap=new HashMap(); 
       public hitArr:Array<Creature> = [];

       public _stoped:boolean=false;

       public set Stoped(stoped : boolean) {
        this._stoped = stoped;
       }

       public get Stoped() {
        return this._stoped;
       }
    //    private effect:EffectController;
       public targetArr:Array<Creature>;
       public dirDegree:number = 0;  //子弹角度
       public anglesOffest:number = 0;  //子弹偏移角度
       public stopTime:number = 0;  //子弹停留时间
       public isExecuteEnd:boolean=false;  //子弹是否执行结束
       public delayTime:number = 0;  //延迟创建时间
       public isCreate:boolean = false;  //是否已创建
       public target_:Creature = null; //目标对象
       public isRealDetection:boolean = false;  //是否实时检测

       private mTotalTargetsLen: number; // Added by kky1106
       private distance:number = 0;

       private constantTargetPos = new Vec3();

       public changedAngleToSky: boolean = false;

       public isControlTypeBullet: boolean = false;
       public dirDegreeBeforeControl: number; // variable used to limit control angle change range

       public createPosOffset = new Vec3();


        public constructor(skill:Skill, targetArr:Array<Creature>, anglesOffest:number = 0, delayTime:number = 0, distance: number = 0, offSet: boolean = false, constantTargetPos : Vec3 = undefined, createPosOffset : Vec3 = undefined) {
            this.skill = skill;
            if(targetArr){
              this.mTotalTargetsLen = targetArr.length;
              this.targetArr = [];
              for(let target of targetArr){
                this.targetArr.push(target);
              }
            }
            // console.log('Bullet constructor targetArr=', targetArr)
            this.anglesOffest = anglesOffest;
            this.delayTime = delayTime;
            console.log('this.delayTime : ', this.delayTime);
            
            // console.log('Bullet：'+this.skill.Define.Name+'，CastBullet：'+this.skill.Define.BulletResource+'，Target：'+(target ? target.characterDefine.Name : '')+'，Distance：'+distance+'，Time：'+this.duration+'，RealDetection：'+this.skill.Define.RealDetection);
            if(offSet) {
              this.dirDegree = BattleGlobal.AngleRangeHandle(Math.round(anglesOffest + 180));
            } else {
            this.dirDegree = BattleGlobal.AngleRangeHandle(Math.round(this.skill.Context.dirDegree + anglesOffest));
            }
            // console.log('玩家角度='+skill.Owner.logicRotation.y+'，子弹角度='+this.dirDegree)
           this.stopTime = this.skill.Define.BulletStopTime || 0;
            // TestSkillEfectsCube.Instance.CastTestEffects(this, this.skill);
           
            //位移碰到敌人定停止
            let isDisplacement = this.skill.Define.isDisplacement;
            let isStop = this.skill.Define.isStop;  //位移碰到敌人是否停下
            if(isDisplacement && isStop){  
              let offsetArr = this.GetBulletOffset();
              this.positionX = this.skill.Owner.logicPosition.x + offsetArr[0];
              this.positionY = this.skill.Owner.logicPosition.y
              this.positionZ = this.skill.Owner.logicPosition.z + offsetArr[1];
              let creatureArr = this.FindUnitsInRange();
              if(creatureArr.length > 0){
                this.skill.Context.isDisplacementStop = true;
                //逻辑范围目标测试==============
            // BattleManager.Instance.LogicRangeTargetTestNode.active = true;
            // BattleManager.Instance.LogicRangeTargetTestNode.setWorldPosition(LogicRenderConvert.LogicToRender_Value(this.positionX), 0.1, LogicRenderConvert.LogicToRender_Value(this.positionZ))
            // BattleManager.Instance.LogicRangeTargetTestNode.setScale(this.skill.Define.BulletWidth, 1, this.skill.Define.BulletHeight);
            // BattleManager.Instance.LogicRangeTargetTestNode.setRotationFromEuler(0, this.dirDegree, 0);   
              }
            }
            // Improved distance assignment - more perfect version:
            if (typeof distance === 'number' && !isNaN(distance) && distance > 0) {
                this.distance = distance;
            } else if (distance === 0) {
                this.distance = 0; // Explicitly set to 0 if that's the intended behavior
            }
            if (constantTargetPos) {
              this.constantTargetPos = constantTargetPos;
            }

            if (this.skill.Define.IsControlBullet) {
              this.isControlTypeBullet = true;
              this.dirDegreeBeforeControl = this.dirDegree;
            }

            if (createPosOffset) {
              this.createPosOffset = createPosOffset;
            }
        }

        /**
         * 获取子弹偏移
         * @returns 
         */
        private GetBulletOffset():Array<number>{
          //子弹初始偏移
          let rockerSpeedVo = DataManager.Instance.rockerSpeeds[this.dirDegree];
          if (!rockerSpeedVo) {
            console.log('rockerSpeedVo不存在!' + this.dirDegree)
            return [0, 0];
          }
          let bulletPositionOffset = this.skill.Define.BulletPositionOffset;
          if(bulletPositionOffset){ //子弹位置偏移
            let offsetX = bulletPositionOffset * 10 * rockerSpeedVo.x;
            let offsetZ = bulletPositionOffset * 10 * rockerSpeedVo.y;
            return [offsetX, offsetZ];
          }
          return [0, 0];
        }

        /**
         * 延迟创建
         */
        private DelayCreate(){
          // console.log('创建子弹 isRealDetection='+this.isRealDetection)
            this.isCreate = true;
            
             if (this.skill.Define.BulletIsFromSky) {
                ////console.log('bullet error BulletIsFromSky type is delayCreated');

                let offsetArr = this.GetBulletOffset();
                this.startPositionX = this.positionX = this.skill.Owner.logicPosition.x + offsetArr[0];
                this.startPositionY = this.positionY = this.skill.Owner.logicPosition.y + 4000;
                this.startPositionZ = this.positionZ = this.skill.Owner.logicPosition.z + offsetArr[1];      
                //播放特效
                this.skill.Owner.PlayEffectBulletFromSky(EffectType.BulletFromSky, this.skill.Define.BulletResource, this);
                this.DoDamageIfHitEnemy();    //对敌人造成伤害
             } else if (!this.skill.Define.RealDetection && !this.isRealDetection) {  //非实时检测
                // let distance = this.skill.Owner.Distance(this.target);
                // this.duration = distance / this.skill.Define.BulletSpeed;
                //播放特效，子弹朝着目标飞
                // this.skill.Owner.PlayEffect(EffectType.Bullet, this.skill.Define.BulletResource, this.target, this.duration)
                // console.log('子弹朝着目标飞')
                // //渲染路程 * 10 / 速度 = 逻辑帧数   逻辑帧数 * 66 = 毫秒数 
                let sumDuration:number = 0;
                for(let target of this.targetArr){
                  let duration = this.getTargetDuration(target);
                  sumDuration += duration;
                }           
                //设置目标
                this.setTarget();

                // 播放特效，子弹朝着目标飞
                this.skill.Owner.PlayEffect(EffectType.Bullet, this.skill.Define.BulletResource, null, sumDuration, undefined, this)

                // this.startPositionX = this.positionX = this.skill.Owner.logicPosition.x;
                // this.startPositionZ = this.positionZ = this.skill.Owner.logicPosition.z;
                //  //播放特效
                //  this.skill.Owner.PlayEffectBulletRealCheck(EffectType.BulletRealCheck, this.skill.Define.BulletResource, this);
              }else {    //实时检测     
                this.setTarget();

                let offsetArr = this.GetBulletOffset();
                this.startPositionX = this.positionX = this.skill.Owner.logicPosition.x + offsetArr[0];
                this.startPositionY = this.positionY = this.skill.Owner.logicPosition.y
                this.startPositionZ = this.positionZ = this.skill.Owner.logicPosition.z + offsetArr[1];      
                //播放特效
                this.skill.Owner.PlayEffectBulletRealCheck(EffectType.BulletRealCheck, this.skill.Define.BulletResource, this);
                            
                this.DoDamageIfHitEnemy();    //对敌人造成伤害
            }
        }

        /**
         * 获取角色到目标的动画时间
         * @param target 
         * @returns 
         */
        private getTargetDuration(target:Creature):number{
          let logicDistance;
          if (this.createPosOffset) {
            let bulletLogicXOffset = LogicRenderConvert.RenderToLogic_Value(this.createPosOffset.x);
            let bulletLogicZOffset = LogicRenderConvert.RenderToLogic_Value(this.createPosOffset.z);
            let tarPosWithBulletOffset = new Vec3(target.logicPosition.x - bulletLogicXOffset, 0, target.logicPosition.z - bulletLogicZOffset);
            logicDistance = this.skill.Owner.Distance2(tarPosWithBulletOffset);
          } else {
            logicDistance = this.skill.Owner.Distance(target);
          }
          let duration = LogicRenderConvert.LogicToRender_Value(logicDistance) * 10 / this.skill.Define.BulletSpeed * NetConfig.frameTime / NetConfig.speedFactor / 1.5;
          return duration;
        }

        // private getTargetDurationWithBulletOffset(target:Creature, bulletPosOffset : Vec3):number{
        //   let tarPosWithBulletOffset = new Vec3(target.logicPosition.x - bulletPosOffset.x, 0, target.logicPosition.z - bulletPosOffset.z);
        //   let logicDistance = this.skill.Owner.Distance2(tarPosWithBulletOffset);
        //   let duration = LogicRenderConvert.LogicToRender_Value(logicDistance) * 10 / this.skill.Define.BulletSpeed * NetConfig.frameTime / NetConfig.speedFactor / 1.5;
        //   return duration;
        // }

        /**
         * 设置目标
         */
        private setTarget(){
          if(this.targetArr && this.targetArr.length > 0){
            let target = this.targetArr[0];  //第一个元素做为目标
            this.target_ = target;
            this.flyTime = 0;
            this.duration = this.getTargetDuration(target);  
          }else{
            this.target_ = null;
          }
        }

        public LogicUpdate() {
            if (this.Stoped) {
                return;
            }
            if(!this.isCreate){  //未创建
              if(this.skill.validateIsSkillInterrupt()){   //中断施法
                console.error('Create the bullet—exit if the spell has been interrupted.============================')
                this.Stoped = true;
                //console.log('bullet status - bullet is stopped');
                return;
              }
              if(this.delayTime <= 0){ 
                this.DelayCreate();  
              }else{
                this.delayTime -= NetConfig.frameTime;
              }
              return;
            }
            
            if(this.isExecuteEnd){ //子弹执行结束
              this.stopTime -= NetConfig.frameTime;
              // console.log('子弹执行结束='+this.stopTime)
              if(this.stopTime <= 0){  //停留结束
                if(this.skill.Define.BulletIsConvergeHero){  //子弹是否汇聚到英雄
                  this.BulletConvergeHero();
                }else{
                  // console.log('子弹执行结束====')
                  this.Stoped = true;
                  //console.log('bullet status - bullet is stopped');

                }
              }
            }else{
              if (this.skill.Define.BulletIsFromSky) {
                this.UpdatePos();
              } else {
                if (!this.skill.Define.RealDetection && !this.isRealDetection) {  //非真实检测
                  this.UpdateTime();
                } else {
                  this.UpdatePos();
                }  
              }
            }
        }

        /**
         * 子弹汇聚到英雄
         */
        private BulletConvergeHero(){
            let newDegree = Math.round(MathUtil.GetAngle(this.skill.Owner.logicPosition.z - this.positionZ, this.skill.Owner.logicPosition.x - this.positionX));
            newDegree = BattleGlobal.AngleRangeHandle(newDegree);
            
            this.Move(newDegree);  //移动子弹          

            let dis = this.skill.Owner.Distance3(this.positionX, this.positionZ);  
            if (dis <= LogicRenderConvert.RenderToLogic_Value(this.skill.Owner.characterDefine.Radius * 2)) {  //子弹距离英雄过近
                // console.log('子弹汇聚到英雄，子弹距离英雄过近回收==============')
                this.Stoped = true;
                //console.log('bullet status - bullet is stopped');

                return;
            }
            this.DoDamageIfHitEnemy();  //对敌人造成伤害
        }

        private UpdateTime() {
            if(!this.targetArr || this.targetArr.length < 1){  //没有目标
              this.Stoped = true;
              //console.log('bullet status - bullet is stopped');

              return;
            }            
            ////console.log('bullet error - updateTime function is triggered');
            this.flyTime += NetConfig.frameTime;
            if(this.flyTime > this.duration) {
              this.skill.mFirstBulletHit = this.targetArr.length == this.mTotalTargetsLen;
              if(this.skill.Owner.user?.nickname == "AA00100")console.log("===DoHitHandle 1===" + this.skill.mFirstBulletHit);
              this.targetArr.shift();    //移除第一个元素     
              this.skill.Context.Target = this.target_; //设置目标             
              this.skill.DoHitHandle(true);
              //设置目标
              this.setTarget();
            }
            
            // if(!this.targetArr || this.targetArr.length < 1){  //没有目标
            //   this.Stoped = true;
            //   return;
            // }
            // let target = this.targetArr[0];  //第一个元素做为目标
            // this.target_ = target;
            // let newDegree = Math.round(MathUtil.GetAngle(target.logicPosition.z - this.positionZ, target.logicPosition.x - this.positionX));
            // newDegree = BattleGlobal.AngleRangeHandle(newDegree);
            
            // this.Move(newDegree);  //移动子弹
            
            // let dis = target.Distance3(this.positionX, this.positionZ);  
            // if(target.IsDeath){  //目标死亡
            //   this.targetArr.shift();    //移除第一个元素     
            // }else if (dis <= LogicRenderConvert.RenderToLogic_Value(target.characterDefine.Radius)) {  //子弹距离英雄过近
            //   this.targetArr.shift();    //移除第一个元素     
            //   this.skill.Context.Target = target; //设置目标
            //   this.skill.DoHitHandle(true);
            // } 
        }

        private lastDis:number = 0;
        private UpdatePos() {
          if (this.skill.Define.BulletIsFromSky) {
            ////console.log('bullet error DoDamageIfHitEnemy function triggered');

            this.DoDamageIfHitEnemy();
            this.MoveToTargetFromSky();
            return;
          }
          let isDisplacement = this.skill.Define.isDisplacement;
          let isTuiKai = this.skill.Define.isTuiKai;
          ////console.log('bullet error displacement skill is on UpdatePos');
          // isDisplacement means character is moving while skill is running
          if (isDisplacement){  //Displacement thrust skill, bullet follows player, player's actual movement distance as damage range, preventing wall-piercing hits
            let owner = this.skill.Owner;
            if(this.skill.validateIsSkillInterrupt()){  //效验技能是否中断
              // console.log('子弹中断22--------')
              this.Stoped = true;
              //console.log('bullet status - bullet is stopped');

              this.skill.SkillInterruptHandle(); //技能中断
              return;
            }
            let offsetArr = this.GetBulletOffset();

            this.positionX = owner.logicPosition.x + offsetArr[0]; 
            this.positionZ = owner.logicPosition.z + offsetArr[1];
            if(!owner.IsDisplacementing && !owner.IsFollowingCaster){  //位移结束
              this.Stoped = true;
              //console.log('bullet status - bullet is stopped');

              if(isTuiKai){  //位移推开
                this.RemoveTuiKaiEffect();  
              }
              return;
            }
            // console.log('位移突刺技能：positionX='+this.positionX+'，positionZ='+this.positionZ+'，IsDisplacementing='+owner.IsDisplacementing)
          } else {  // Only bullet is moving while skill
            let rockerSpeedVo = this.Move(this.dirDegree);  //移动子弹
            let offsetArr = this.GetBulletOffset();
            let dis = Math.floor(MathUtil.GetDistance(this.startPositionX, this.startPositionZ, this.positionX, this.positionZ));
            let ownerDis = Math.floor(MathUtil.GetDistance(this.positionX, this.positionZ, this.skill.Owner.logicPosition.x + offsetArr[0], this.skill.Owner.logicPosition.z + offsetArr[1]));
            //实际释放范围 = 释放范围 - 子弹长
            let logicCastRange = LogicRenderConvert.RenderToLogic_Value(this.skill.Define.CastRange) - LogicRenderConvert.RenderToLogic_Value(this.skill.Define.BulletHeight / 2);
            if( this.distance != 0 && dis >= this.distance) {
                this.DoDamageIfHitEnemy();  //对敌人造成伤害
                // this.Stoped = true;
                // let newDis = Math.floor(MathUtil.GetDistance(this.startPositionX, this.startPositionZ, this.positionX, this.positionZ));
                // console.log('子弹超出范围停止：lastDis='+this.lastDis+'，dis='+dis+'，CastRange='+logicCastRange)
                ////console.log('bullet error - this.distance != 0 && dis >= this.distance')
                this.isExecuteEnd = true;

                this.hitMap.clear();  //清空伤害列表
                return;
            } else {
              if(dis >= logicCastRange){  //超出范围则停止
                //纠正到圆上进行检测
                /*let d = dis - logicCastRange;  //超出的距离
                let xScale = 0;  //x方向比值
                let yScale = 0;  //y方向比值
                let xRatio = rockerSpeedVo.x < 0 ? -1 : 1;
                let yRatio = rockerSpeedVo.y < 0 ? -1 : 1;
                let rockerSpeedVoX = Math.abs(rockerSpeedVo.x);
                let rockerSpeedVoY = Math.abs(rockerSpeedVo.y);

                if(rockerSpeedVoX < rockerSpeedVoY){
                  xScale = rockerSpeedVoX / rockerSpeedVoY;
                  yScale = 1 - xScale;
                }else{
                  yScale = rockerSpeedVoY / rockerSpeedVoX;
                  xScale = 1 - yScale;
                }
                let xLen = Math.ceil(d * xScale * xRatio);  //x超出距离
                let yLen = Math.ceil(d * yScale * yRatio);  //y超出距离
                this.positionX -= xLen;
                this.positionZ -= yLen; */
                this.DoDamageIfHitEnemy();  //对敌人造成伤害

                // let newDis = Math.floor(MathUtil.GetDistance(this.startPositionX, this.startPositionZ, this.positionX, this.positionZ));
                // console.log('子弹超出范围停止：lastDis='+this.lastDis+'，dis='+dis+'，CastRange='+logicCastRange)
                ////console.log('bullet error - dis >= logicCastRange')

                if (this.skill.Define.isMoveToLastHitTarget) {
                  if (this.hitArr.length > 0) {
                    // let entityId = keys[keys.length - 1];
                    let creature = this.hitArr[this.hitArr.length - 1];
                    if (creature) {
                      this.AddMoveToLastHitTargetEffect(creature); // last hit target
                    }
                  }
                  this.hitArr = [];

                  // for(let entityId of keys){
                  //   let creature = CreatureManager.Instance.GetCreature(Number(entityId));
                  //   if(creature && creature.EffectMgr){
                  //     creature.EffectMgr.RemoveEffect(BuffEffect.TuiKai);
                  //   }
                  // }
                  // let [lastTarId, lastTarget] = this.getLastEntry(this.hitMap);
                  // this.AddMoveToLastHitTargetEffect(this.hitMap.values[this.hitMap.values.length - 1]); // last hit target
                }
                this.isExecuteEnd = true;
                this.hitMap.clear();  //清空伤害列表
                return;
              } else{
                  this.lastDis = dis;
              }
            }
          }
          this.DoDamageIfHitEnemy();    //对敌人造成伤害
          ////console.log('bullet error DoDamageIfHitEnemy function triggered displacement');

        }

        getLastEntry(map: any) {
          let lastKey: string | undefined;
          let lastIndex = -1;
          
          // Iterate through all entries to find the last one
          for (const [key, value] of map.entries()) {
              // This approach works in modern JavaScript environments
              lastKey = key;
          }
          
          return lastKey !== undefined ? [lastKey, map.get(lastKey)] : undefined;
      }

        /**
         * 查找子弹范围内敌人
         * @returns c
         */
        private FindUnitsInRange():Array<Creature> {
          let creatureArr = CreatureManager.Instance.FindUnitsInRange(this.positionX, this.positionZ, 0, -1, this.skill.Owner.teamType2, true, ShapeType.rect,
            LogicRenderConvert.RenderToLogic_Value(this.skill.Define.BulletWidth), LogicRenderConvert.RenderToLogic_Value(this.skill.Define.BulletHeight), this.dirDegree);
            return creatureArr;
        }

        /**
         * 对敌人造成伤害
         */
        private DoDamageIfHitEnemy(){
            let isDisplacement = this.skill.Define.isDisplacement;
            let isTuiKai = this.skill.Define.isTuiKai;
            let isStop = this.skill.Define.isStop;  //位移碰到敌人是否停下
            //逻辑范围目标测试==============
            // BattleManager.Instance.LogicRangeTargetTestNode.active = true;
            // BattleManager.Instance.LogicRangeTargetTestNode.setWorldPosition(LogicRenderConvert.LogicToRender_Value(this.positionX), 0.1, LogicRenderConvert.LogicToRender_Value(this.positionZ))
            // BattleManager.Instance.LogicRangeTargetTestNode.setScale(this.skill.Define.BulletWidth, 1, this.skill.Define.BulletHeight);
            // BattleManager.Instance.LogicRangeTargetTestNode.setRotationFromEuler(0, this.dirDegree, 0);   

            let creatureArr = this.FindUnitsInRange();
            if(creatureArr.length > 0){ //碰到敌人
               ////console.log('bullet error displacement skill hit enemy size : '+creatureArr.length);
              for(let i=0; i < creatureArr.length; i++){
                  let creature = creatureArr[i];
                  if(isDisplacement && (isStop || isTuiKai)){  
                    if(isStop){ //停止
                      this.Stoped = true;
                      //console.log('bullet status - bullet is stopped');

                      this.skill.Owner.EffectMgr.RemoveEffect(BuffEffect.Disp);
                      return;
                    }else if(isTuiKai){  //位移推开
                      this.AddTuiKaiEffect(creature);
                    }
                    continue;
                  }
                  if(this.hitMap.get(creature.entityId)){  //已经造成伤害的进入下一次循环
                    continue;
                  }
                  this.hitMap.put(creature.entityId, 1);
                  if (this.skill.Define.isMoveToLastHitTarget) {
                    this.hitArr.push(creature);
                  }

                  this.skill.Context.Target = creature; //设置目标
                  // if(this.skill.Owner.user?.nickname == "AA00100")console.log("===DoHitHandle 2===");
                  this.skill.DoHitHandle(true);
                  ////console.log('bullet error HitDamageEnemy function triggered - skill.DoHitHanle function is triggered');

                  if(!this.skill.Define.MultipleHit){  //非多次伤害停止
                      this.Stoped = true;
                      //console.log('bullet status - bullet is stopped');

                      break;
                  }
              }  
           }
        }

        /**
         * 移动子弹
         * @param dirDegree 角度
         */
        private Move(dirDegree:number){
          let rockerSpeedVo = DataManager.Instance.rockerSpeeds[dirDegree];
          if(!rockerSpeedVo){
              // console.log('Bullet UpdatePos not rockerSpeedVo! dirDegree='+dirDegree+'，skillId='+this.skill.Define.ID)
              return;
          }                
          let speed = this.skill.Define.BulletIsConvergeHero ? this.skill.Define.BulletConvergeHeroSpeed : this.skill.Define.BulletSpeed;
          speed *= NetConfig.speedFactor * 1.5;
          this.positionX += (rockerSpeedVo.x * speed);
          this.positionZ += (rockerSpeedVo.y * speed);
          this.dirDegree = dirDegree;
          
            //逻辑范围目标测试==============
          //  let logicRangeTargetTestNode = BattleManager.Instance.LogicRangeTargetTestNode;
          //  if(!logicRangeTargetTestNode.active){
          //    logicRangeTargetTestNode.active = true;
          //    logicRangeTargetTestNode.setWorldPosition(LogicRenderConvert.LogicToRender_Value(this.positionX), 0.1, LogicRenderConvert.LogicToRender_Value(this.positionZ))
          //    logicRangeTargetTestNode.setScale(this.skill.Define.BulletWidth, 1, this.skill.Define.BulletHeight);
          //    logicRangeTargetTestNode.setRotationFromEuler(0, dirDegree, 0);   
          //  }
            return rockerSpeedVo;
        }

        /**
         * 添加推开效果
         * @param creature 
         */
        private AddTuiKaiEffect(creature:Creature){
          ////console.log('bullet error - tuikai effect added');
          if(this.hitMap.get(creature.entityId)){  //已经添加
            return;
          }  
          
          this.hitMap.put(creature.entityId, 1);
          this.hitArr.push(creature);
          let ownerEffectMgr = this.skill.Owner.EffectMgr;
          console.log('AddTuiKaiEffect name='+creature.characterDefine.Name+'，speed='+(ownerEffectMgr.dispSpeed )+'，dirDegree='+ownerEffectMgr.dirDegree)
          ownerEffectMgr.hitArr = this.hitArr;  //给推开的人设置伤害列表
          creature.EffectMgr.AddEffect(BuffEffect.TuiKai, null, ownerEffectMgr.dispSpeed, ownerEffectMgr.dirDegree);
          if(creature.AI.ai){  //给被推开人设置伤害者
            creature.AI.ai.attackedTarget = this.skill.Owner;
          }
        }

        /**
         * 移除推开效果
         */
        private RemoveTuiKaiEffect(){
          // console.log('RemoveTuiKaiEffect')
          let keys =  this.hitMap.keys();
          for(let entityId of keys){
            let creature = CreatureManager.Instance.GetCreature(Number(entityId));
            if(creature && creature.EffectMgr){
              creature.EffectMgr.RemoveEffect(BuffEffect.TuiKai);
            }
          }
          this.hitMap.clear();
        }

        
        private AddMoveToLastHitTargetEffect(Target:Creature){
          // // ////console.log('bullet error - tuikai effect added');
          // // if(this.hitMap.get(targetCreature.entityId)){  //已经添加
          // //   return;
          // // }  
          
          // // this.hitMap.put(targetCreature.entityId, 1);
          // // this.hitArr.push(targetCreature);
          // let ownerEffectMgr = this.skill.Owner.EffectMgr;
          // // console.log('AddTuiKaiEffect name='+targetCreature.characterDefine.Name+'，speed='+(ownerEffectMgr.dispSpeed )+'，dirDegree='+ownerEffectMgr.dirDegree)
          // // ownerEffectMgr.hitArr = this.hitArr;  //给推开的人设置伤害列表
          // ownerEffectMgr.AddEffect(BuffEffect.Flash, null, ownerEffectMgr.dispSpeed, ownerEffectMgr.dirDegree);
          // if(targetCreature.AI.ai){  //给被推开人设置伤害者
          //   targetCreature.AI.ai.attackedTarget = this.skill.Owner;
          // }
          // let context = this.buff.Context;
          let skill = this.skill
          if(Target){  //存在目标，闪现到目标前
            //闪现反方向偏移距离 自身的半径+目标的半径
            let offsetLen = (this.skill.Owner.characterDefine.Radius + Target.characterDefine.Radius) * 13;
            let rockerSpeedVo = DataManager.Instance.rockerSpeeds[Math.round(this.skill.Context.dirDegree)];
            if(!rockerSpeedVo){
              console.log('AddMoveToLastHitTargetEffect this.skill.Context.dirDegree null ! ' + this.skill.Context.dirDegree)
              return;
            }        
            let vx = Target.logicPosition.x + (rockerSpeedVo.x*offsetLen);
            let vz = Target.logicPosition.z + (rockerSpeedVo.y*offsetLen);       
            // if (this.skill.Define.DisappearEffect) {   //闪现消失前特效        
              this.skill.Owner.EntityEffectMgr.PlayEffect3('skill_Disappear');
            // }     
            this.skill.Owner.LogicToRenderPosition(vx, this.skill.Owner.logicPosition.y, vz, undefined, undefined, true);
            this.skill.Owner.RotateHandle(this.skill.Context.dirDegree + 180);
          }else{  //不存在目标，闪现到指定位置 
            //   //不存在位置，则求释放范围圆上点位置
            // if(!context.logicPositionX || !context.logicPositionZ){
            //   let rockerSpeedVo = DataManager.Instance.rockerSpeeds[Math.round(context.dirDegree)];
            //   if (!rockerSpeedVo) {
            //       console.log('UISkillSlot OnTouchStart not rockerSpeedVo! dirDegree=' + context.dirDegree)
            //       return;
            //   }

            //   let castRange = context.skill.Define.CastRange;
            //   context.logicPositionX = this.skill.Owner.logicPosition.x + (castRange * 10 * rockerSpeedVo.x);
            //   context.logicPositionZ = this.skill.Owner.logicPosition.z + (castRange * 10 * rockerSpeedVo.y);
            // }

            // if(context.logicPositionX && context.logicPositionZ){
            //   let isCollision = CollisionCheckManager.Instance.FlashCollisionCheckRectObstacles(this.skill.Owner, Math.round(context.dirDegree), skill.Define.CastRange);
            //   console.log("不存在目标，闪现到指定位置 碰撞="+isCollision)
            //   if(!isCollision){ //未碰撞
            //     this.skill.Owner.LogicToRenderPosition(context.logicPositionX, this.skill.Owner.logicPosition.y, context.logicPositionZ, undefined, undefined, true);
            //   }
            // }
          }
          if(skill.Define.AppearEffect){   //闪现出现特效
            this.skill.Owner.EntityEffectMgr.PlayEffect3(skill.Define.AppearEffect);   
          }
          this.skill.Owner.MoveHandle();   //闪现后的碰撞修正
        }
      /**
       * 子弹从天空落下并击中目标的新移动方式
       */

      public hasStartedDescent: boolean = false;
      private isMatchTargetXZPos = false;
      private isPendingStateInSky = false;

      private bulletFromSkyDisappearTimer;
      private MoveToTargetFromSky() {
        ////console.log('bullet error from sky type - positionY : ', this.positionX, ' ', this.positionY, ' ' , this.positionZ);

        // 如果还没有开始下降，先向上移动到最高点
        if (!this.isExecuteEnd && !this.hasStartedDescent) {
            const maxAltitude = 10000; // 最大高度 (可根据需要调整)
            this.positionY += 3500; // 向上移动速度
            
            // 当达到最大高度或距离目标足够远时开始下降
            if (this.positionY >= maxAltitude) {
                this.hasStartedDescent = true;
            }
        } else if (this.hasStartedDescent && !this.isExecuteEnd) {
            // 开始向下移动到目标位置
            // const targetX = this.target_.logicPosition.x;
            // const targetZ = this.target_.logicPosition.z;
            
            // // 计算目标方向向量
            // const dx = targetX - this.positionX;
            // const dz = targetZ - this.positionZ;
            if (!this.isMatchTargetXZPos) {
              if (!this.isPendingStateInSky) {
                ////console.log('bullet error from sky type - set pending state true');

                this.isPendingStateInSky = true;

                setTimeout(() => {
                  ////console.log('bullet error from sky type - isMatchTargetXZPos true');
                  this.positionX = this.constantTargetPos.x;
                  this.positionZ = this.constantTargetPos.z;
                  this.isMatchTargetXZPos = true;
                }, 500);
              }
              return;
            } else {
              this.positionY = this.startPositionY - 2450;

              // this.isExecuteEnd = true;
              if (!this.bulletFromSkyDisappearTimer) {
                ////console.log('bullet error set bullet from sky disappear timer');
                this.bulletFromSkyDisappearTimer = setTimeout(() => {
                  this.Stoped = true;
              }, 7000)
              }
            }


            // if (this.positionY > this.startPositionY) {
            //   ////console.log('bullet error bullet from sky  y pos diff : ', this.positionY - this.startPositionY);

            //   this.positionY -= 3500;
            // } else {
            //   this.positionY = this.startPositionY - 2600;

            //   // this.isExecuteEnd = true;
            //   if (!this.bulletFromSkyDisappearTimer) {
            //     ////console.log('bullet error set bullet from sky disappear timer');
            //     this.bulletFromSkyDisappearTimer = setTimeout(() => {
            //       this.Stoped = true;
            //     }, 7000)
            //   }
            // }


            
            // 向下移动到目标上方
            // if (Math.abs(dx) > 0.1 || Math.abs(dz) > 0.1) {
            //     // 使用更小的速度进行精确瞄准
            //     const speed = 50 * NetConfig.speedFactor * 1.5; 
            //     this.positionX += dx * speed / Math.sqrt(dx*dx + dz*dz);
            //     this.positionZ += dz * speed / Math.sqrt(dx*dx + dz*dz);
            // }
            
            // // 当接近目标时开始处理伤害
            // const distanceToTarget = Math.sqrt(dx*dx + dz*dz);
            // if (distanceToTarget < 100) { 
            //     this.isExecuteEnd = true;
            // }
        }
      }


   /**
    * 回滚状态
    */
    rollback(data:BulletRecord):void{
        this.duration = data.duration;
        this.flyTime = data.flyTime;
        this.positionX = data.positionX;
        this.positionY = data.positionY;
        this.positionZ = data.positionZ;
        this.startPositionX = data.startPositionX;
        this.startPositionY = data.startPositionY;
        this.startPositionZ = data.startPositionZ;
        this.hitMap = DeseTypeConve.conveHashMap(data.hitMap);
        if(data.hitCreatureIdArr){
            this.hitArr = [];
            for(let entityId of data.hitCreatureIdArr){
                let targetCreature = CreatureManager.Instance.GetCreature(entityId);
                if(targetCreature){
                    this.hitArr.push(targetCreature);
                }
            }
        } else {
            // [DESYNC-FIX] No hits in record => no hits after rollback.
            // Without this, a bullet that had not yet hit anything when
            // recorded would retain its accumulated post-record hits, and
            // DoHitHandle's `hitMap.has(target.entityId)` guard would skip
            // damage the recorded path expected to deal — exactly the
            // DoHit-vs-DoHitHandle off-by-one frame seen in rngTrace.
            this.hitArr = null;
        }
        this.Stoped = data.Stoped;
        if(data.targetIdArr){
            this.targetArr = [];
            for(let entityId of data.targetIdArr){
                let targetCreature = CreatureManager.Instance.GetCreature(entityId);
                if(targetCreature){
                    this.targetArr.push(targetCreature);
                }
            }
        } else {
            // [DESYNC-FIX] No recorded targets => clear the live target
            // list so a rolled-back bullet doesn't re-acquire phantom
            // targets the recorded bullet had already lost.
            this.targetArr = null;
        }
        this.dirDegree = data.dirDegree;
        this.anglesOffest = data.anglesOffest;
        this.stopTime = data.stopTime;
        this.isExecuteEnd = data.isExecuteEnd;
        this.delayTime = data.delayTime;
        this.isCreate = data.isCreate;
        if(data.targetId_){
            let targetCreature = CreatureManager.Instance.GetCreature(data.targetId_);
            this.target_ = targetCreature;
        } else {
            // [DESYNC-FIX] Null in record => null after rollback. A stale
            // this.target_ was driving sky-bullet descent toward an old
            // target and re-triggering DoHitHandle one frame late on the
            // reloaded client.
            this.target_ = null;
        }
        this.isRealDetection = data.isRealDetection;

        // [DESYNC-FIX] Restore flight-phase / geometry state. Without these,
        // a mid-arc bullet replays its launch phase on the reloaded client
        // and arrives one frame late, causing the DoHit-vs-DoHitHandle
        // call-site divergence visible in rngTrace.
        (this as any).mTotalTargetsLen = data.mTotalTargetsLen;
        (this as any).distance = data.distance;
        (this as any).lastDis = data.lastDis;
        if(data.constantTargetPos){
            (this as any).constantTargetPos = DeseTypeConve.conveVec3((this as any).constantTargetPos, data.constantTargetPos);
        }
        if(data.createPosOffset){
            this.createPosOffset = DeseTypeConve.conveVec3(this.createPosOffset, data.createPosOffset);
        }
        this.dirDegreeBeforeControl = data.dirDegreeBeforeControl;
        this.changedAngleToSky = data.changedAngleToSky;
        this.isControlTypeBullet = data.isControlTypeBullet;
        this.hasStartedDescent = data.hasStartedDescent;
        (this as any).isMatchTargetXZPos = data.isMatchTargetXZPos;
        (this as any).isPendingStateInSky = data.isPendingStateInSky;
    }
 
}