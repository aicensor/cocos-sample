import { _decorator, instantiate, Node, Component, Vec3, AnimationComponent, Prefab, UITransform, Vec2, isValid, NodePool, CCFloat, CCInteger } from 'cc';
import { EffectType } from './EffectType';
import { Bullet } from '../Models/Bullet';
import { MathUtil } from '../../../Utils/MathUtil';
import { NetConfig } from '../../../Network/NetConfig';
import { LogicRenderConvert } from "../Utils/LogicRenderConvert";
import { BattleGlobal } from '../Utils/BattleGlobal';
import { PoolManager } from '../../../Managers/PoolManager';
import { RandomUtil } from '../Utils/RandomUtil';
import { Creature } from '../Enities/Creature';
import { BattleManager } from '../Managers/BattleManager';
import { User } from '../../../Models/User';
import { EventManager } from '../../Common/Event/EventManager';
import { EventType } from '../../Common/Event/EventType';
const { ccclass, property } = _decorator;

@ccclass('EffectController')
export class EffectController extends Component{

    @property(CCFloat)
    public lifeTime:number = 1;
    @property(CCInteger)
    public preloadCount:number = 1;  //预加载数量
   
    
    private time:number = 0;

    private type:EffectType=EffectType.None;
    private target:Node;

    private targetPos:Vec3=new Vec3();
    private startPos:Vec3;
    private offset:Vec3;
    public bullet:Bullet;

    onEnable() {
        if(this.type != EffectType.Bullet && this.type != EffectType.BulletRealCheck) {
            let this_ = this;
            setTimeout(function(){
                // console.log('setTimeout 回收')
              this_.recoveryThisNode();  
            },BattleGlobal.isNormalPlay ? this.lifeTime * 1000 : this.lifeTime * 1000 / BattleGlobal.framePlaySpeed / 1.5) 
        }
    }

    public Init(type:EffectType, source:Node, target:Node, offset:Vec3, duration:number=0, bullet?:Bullet) {
        console.log("===EffectController Init===" + type + " : " + target?.worldPosition + " : " + offset);
        this.type = type;
        this.target = target;
        if(duration > 0){
            this.lifeTime = duration;
        }
        this.time = 0;
        if (type == EffectType.Bullet) {
            this.bullet = bullet;
            this.startPos = this.node.worldPosition;
            //设置旋转角度
           this.node.worldRotation.getEulerAngles(this.worldRotation_);
           this.node.setWorldRotationFromEuler(this.worldRotation_.x, this.bullet.dirDegree, this.worldRotation_.z);
            // this.offset = offset;
            // this.targetPos.set(target.worldPosition.x + offset.x, target.worldPosition.y + offset.y, target.worldPosition.z + offset.z);
            // console.log('EffectController Init targetPos='+this.targetPos)
        } else if(type==EffectType.Hit) {
            this.offset = offset;
            console.log("===EffectController Hit Init=== x : ", offset.x, ' y : ', offset.y, ' z : ', offset.z);
            this.targetPos.set(target.worldPosition.x + offset.x, target.worldPosition.y + offset.y, target.worldPosition.z + offset.z);
            this.node.worldPosition = this.targetPos;
        } else if(type==EffectType.Position) {
            // this.targetPos.set(offset.x, offset.y, offset.z);
            this.node.worldPosition = offset;
        }
    }

    private worldRotation_ = new Vec3();
    public InitBulletRealCheck(type:EffectType, bullet:Bullet){
        // console.log("InitBulletRealCheck")
        this.type = type;
        this.bullet = bullet;
        //设置旋转角度
        this.node.worldRotation.getEulerAngles(this.worldRotation_);
        // this.worldRotation_.y = this.bullet.skill.Owner.logicRotation.y;  //y轴设为角色逻辑y轴位置，避免角色缓动转向，导致子弹位置有偏差
        // let y = BattleGlobal.AngleRangeHandle(this.worldRotation_.y + this.bullet.anglesOffest);
        this.node.setWorldRotationFromEuler(this.worldRotation_.x, this.bullet.dirDegree, this.worldRotation_.z);
        if (bullet.isControlTypeBullet) {
            bullet.skill.Owner.SetControlBullet(this.node);
            //console.log('controlskill error - bullet is control type');
            if (bullet.skill.Owner.user.id == User.Instance.user.id) {
                // BattleManager.Instance.SetControlBullet(this.node);
                BattleManager.Instance.CameraStartLookingAtBullet();
                // BattleManager.Instance.currentCharacter.controlBullet = this.node;
                // BattleManager.Instance.isLookAtBulletFlag = true;
                // BattleManager.Instance.isLookAtCharacterFlag = false;
            }
        } else {
            //console.log('controlskill error - bullet is not control type');
        }
    }

    public InitBulletFromSky(type:EffectType, bullet:Bullet){
        // console.log("InitBulletRealCheck")
        this.type = type;
        this.bullet = bullet;
        //设置旋转角度
        this.node.worldRotation.getEulerAngles(this.worldRotation_);
        // this.worldRotation_.y = this.bullet.skill.Owner.logicRotation.y;  //y轴设为角色逻辑y轴位置，避免角色缓动转向，导致子弹位置有偏差
        // let y = BattleGlobal.AngleRangeHandle(this.worldRotation_.y + this.bullet.anglesOffest);
        this.node.setWorldRotationFromEuler(this.worldRotation_.x, this.bullet.dirDegree, this.worldRotation_.z);
    }

    private tempVec3 = new Vec3();
    private dir = Vec3.UP;  //方向
    private targetCreature:Creature;
    private posTemp:Vec3 = new Vec3();

    update(dt:number) {
        if (this.type == EffectType.Bullet) {
            ////console.log('bullet error dt : ', dt);
            let dtms = dt * 1000;
            // let dtms = dt;  // iro modify
            this.time += dtms;
            let targetCreature = this.bullet.target_;
            if(!targetCreature){
                this.recoveryThisNode();
                ////console.log('bullet error - target creature is null return update');

                return;
            }
            if(!this.targetCreature || this.targetCreature.entityId != targetCreature.entityId){
                this.targetCreature = targetCreature;
                this.time = 0;
            }
            this.target = targetCreature.node.parent;
            this.offset = targetCreature.GetHitOffset(0.5);
            console.log('target.worldposition.y : ', this.target.worldPosition.y);
            this.targetPos.set(this.target.worldPosition.x + this.offset.x, this.target.worldPosition.y + this.offset.y, this.target.worldPosition.z + this.offset.z);                 
            this.node.lookAt(this.targetPos, this.dir);
            this.node.setScale(this.node.scale.x, this.node.scale.y, -1);
            // if(MathUtil.GetDistance(this.targetPos.x, this.targetPos.z, this.node.worldPosition.x, this.node.worldPosition.z) < targetCreature.characterDefine.Radius) {
            //     this.recoveryThisNode();
            //     return;
            // }
            if(this.lifeTime > 0 && this.time >= this.lifeTime) {
                // if(this.bullet.skill.Owner.characterDefine.ID == 8){  //火之娜娜
                //     console.log('Bullet stop lifeTime='+this.lifeTime+'，time='+this.time+'，duration='+this.bullet.duration)
                // }
                this.recoveryThisNode();
                ////console.log('bullet error - this.lifeTime > 0 && this.time >= this.lifeTime is true return update');
                ////console.log('bullet error - this.lifeTime : ', this.lifeTime, ' this.time : ', this.time);

                return;
            }
            Vec3.lerp(this.posTemp, this.node.worldPosition, this.targetPos, dtms / (this.bullet.duration - this.time));
            this.node.setWorldPosition(this.posTemp);
            ////console.log('bullet error - posTemp.x : ', this.posTemp.x, ' y : ', this.posTemp.y, ' z : ', this.posTemp.z);
            ////console.log('bullet error - this.bullet.duration :  ', this.bullet.duration, ' this.time : ', this.time, ' dtms : ', dtms,  ' dtms / (this.bullet.duration - this.time) : ', dtms / (this.bullet.duration - this.time));
            // this.node.setWorldPosition(this.node.worldPosition.lerp(this.targetPos, 0.1));

        } else if (this.type == EffectType.BulletRealCheck) {  //子弹实时检测
            // this.tempVec3.set(LogicRenderConvert.LogicToRender_Value(this.bullet.positionX), this.node.worldPosition.y, LogicRenderConvert.LogicToRender_Value(this.bullet.positionZ));
            this.tempVec3.set(LogicRenderConvert.LogicToRender_Value(this.bullet.positionX), LogicRenderConvert.LogicToRender_Value(this.bullet.positionY), LogicRenderConvert.LogicToRender_Value(this.bullet.positionZ));
            Vec3.lerp(this.posTemp, this.node.worldPosition, this.tempVec3, 0.25)
            this.node.setWorldPosition(this.posTemp);
            // this.node.setWorldPosition(this.tempVec3.lerp(this.node.worldPosition, BattleGlobal.bulletChaZhi));
            this.node.setWorldRotationFromEuler(this.worldRotation_.x, this.bullet.dirDegree, this.worldRotation_.z);
            
            if(this.bullet.Stoped){
                if (this.bullet.isControlTypeBullet) {
                    this.bullet.skill.Owner.RemoveControlBullet();
                    //console.log('controlskill error - bullet is control type');
                    if (this.bullet.skill.Owner.user.id == User.Instance.user.id) {

                        // BattleManager.Instance.RemoveControlBullet();
                        // BattleManager.Instance.isLookAtBulletFlag = false;
                        // BattleManager.Instance.isLookAtCharacterFlag = true;
                        // if (BattleManager.Instance.isLookAtBulletFlag) {
                        //     setTimeout(() => {
                            BattleManager.Instance.CameraStopLookingAtBullet();
                                // BattleManager.Instance.isLookAtBulletFlag = false;
                                // BattleManager.Instance.isLookAtCharacterFlag = true;
                            // }, 2000);
                        // }
                        //console.log('controlskill error - dispatch stop msg on effectController');
                    }
                } else {
                    //console.log('controlskill error - bullet is not control type');
                }
                this.recoveryThisNode();  
                //console.log('EffectController BulletRealCheck Stoped destroy')
                return;
            }
        } else if (this.type==EffectType.Hit) {
            // console.log("===EffectController Hit Init===" + target.worldPosition + " : " + offset);
            let target = this.target;
            let offset = this.offset;
            this.targetPos.set(target.worldPosition.x + offset.x, target.worldPosition.y + offset.y, target.worldPosition.z + offset.z);
            this.node.worldPosition = this.targetPos;
        }else if (this.type==EffectType.BulletFromSky) {
            // this.tempVec3.set(LogicRenderConvert.LogicToRender_Value(this.bullet.positionX), this.node.worldPosition.y, LogicRenderConvert.LogicToRender_Value(this.bullet.positionZ));
            this.tempVec3.set(LogicRenderConvert.LogicToRender_Value(this.bullet.positionX), LogicRenderConvert.LogicToRender_Value(this.bullet.positionY), LogicRenderConvert.LogicToRender_Value(this.bullet.positionZ));

            // this.node.setWorldPosition(this.tempVec3.lerp(this.node.worldPosition, BattleGlobal.bulletChaZhi));
            ////console.log('bullet error this.posTemp : ', this.tempVec3.x, this.tempVec3.z);
            // if (!this.bullet.hasStartedDescent) {
            // ////console.log('bullet error hasStartedDescent : ', true);

            // if (this.bullet.hasStartedDescent && !this.bullet.changedAngleToSky) {
            if (!this.bullet.hasStartedDescent) {
                Vec3.lerp(this.posTemp, this.node.worldPosition, this.tempVec3, 0.25)
                this.node.setWorldPosition(this.posTemp);
                this.bullet.changedAngleToSky = true;
                this.node.setWorldRotationFromEuler(0, this.bullet.dirDegree, this.worldRotation_.z);
            } else {
                Vec3.lerp(this.posTemp, this.node.worldPosition, this.tempVec3, 0.5)
                this.node.setWorldPosition(this.posTemp);
                ////console.log('bullet error hasStartedDescent : ', false);

                this.node.setWorldRotationFromEuler(180, this.bullet.dirDegree, this.worldRotation_.z);
            }
            if(this.bullet.Stoped){
              this.recoveryThisNode();  
              //console.log('EffectController BulletRealCheck Stoped destroy')
              return;
            }
        }
    }

    /**
     * 回收当前节点
     */
    private recoveryThisNode(){
        // console.log('EffectController recoveryThisNode 回收')
        if(!this.node){
            return;
        }
        this.node.active = false;
        this.node.removeFromParent();  // 将节点从父亲节点移除
        PoolManager.instance.putNode(this.node);
    } 

    onDestroy(){
        // console.log('EffectController onDestroy')
    }


}