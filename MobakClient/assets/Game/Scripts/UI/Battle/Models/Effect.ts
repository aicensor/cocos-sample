import { Buff } from "./Buff";
import { BattleGlobal } from "../Utils/BattleGlobal";
import { BuffEffect } from "../enums/BuffEffect";
import { Creature } from "../Enities/Creature";
import { tween, Vec3, Node, SkinnedMeshRenderer, Color, TERRAIN_HEIGHT_BASE, debug, CapsuleCharacterController } from "cc";
import { UIWorldElementManager } from "../UIWorldElementManager";
import { MathUtil } from "../../../Utils/MathUtil";
import { GhostManager } from "../Effects/GhostManager";
import { DataManager } from "../../../Managers/DataManager";
import { CollisionCheckManager } from "../Managers/CollisionCheckManager";
import { LogicRenderConvert } from "../Utils/LogicRenderConvert";
import { FXManager } from "../Effects/FXManager";
import { PopupType } from "../enums/PopupType";
import { BattleManager } from "../Managers/BattleManager";
import { User } from "../../../Models/User";
import { EventManager } from "../../Common/Event/EventManager";
import { EventType } from "../../Common/Event/EventType";
import { IStateRollback } from "../StateRecord/IStateRollback";
import { EffectRecord } from "../StateRecord/Models/EffectRecord";
import { Constant } from "../../../../../Scripts/Utils/Constant";
import { CreatureType } from "../enums/CreatureType";
import { CharacterDefine } from "../../../Data/CharacterDefine";
import { AniState } from "../enums/AniState";
import { AIHeroDefault } from "../AI/AIHeroDefault";
import { TargetType } from "../enums/TargetType";
import { NetClient } from "../../../Network/NetClient";
import { NetConfig } from "../../../Network/NetConfig";
import { UIBattle } from "../UIBattle";

/**
 * 效果
 */
export class Effect implements IStateRollback{

    private Owner:Creature;
    public buff:Buff;
    public buffEffect:BuffEffect;
    private shanBiEffectNode:Node;  //闪避特效节点
    private jiasuEffectNode:Node;   //加速特效节点
    private cureEffectNode:Node;   //治疗特效节点
    private yunEffectNode:Node;   //眩晕特效节点
    private frozenEffectNode:Node;  //冰冻特效节点
    private huichengEffectNode:Node;  //回城特效节点
    private runSmokeEffectNode:Node;  //移动特效节点
    private huoEffectNode:Node;  //燃烧特效节点
    private jiansuEffectNode:Node;   //减速特效节点
    private slienceEffectNode:Node;   //
    private invincibilityNode:Node;   //

    private currentWorldPosition = new Vec3();
    private worldPositionTemp = new Vec3();
    private tween:any = null;


    public constructor(owner:Creature, buff:Buff, buffEffect:BuffEffect, num:number, isBuffTrigger = false, isOnAdd = true) {
        this.Owner = owner;
        this.buff = buff;
        this.buffEffect = buffEffect;
        if(isOnAdd){
          this.OnAdd(num, isBuffTrigger);
        }
    }

    /**
     * 添加效果
     * @param this.buffEffect 
     * @param buff 
     */
    private OnAdd(num:number, isBuffTrigger = false) {
        if(this.Owner.user?.nickname == "AA00100")console.log("===OnAdd===", this.Owner.characterDefine.Name, num, this.buffEffect);
        //添加效果
        if(this.buffEffect == BuffEffect.Fly){ //击飞          
          if (this.buff.Define.Target.toString() == TargetType[TargetType.Self]) {
            this.Owner.logicPosition.y += LogicRenderConvert.RenderToLogic_Value(this.buff.Define.MoveDis);
            this.Owner.Move(0, 0.001);
          } else {
            this.Owner.battleAttribute.CanMoveCount++;  //更新移动计数
            this.Owner.battleAttribute.CanSkillCount++;  //更新施法计数
            this.Owner.battleAttribute.CanDisableSkillCount++;  //更新禁用施法计数
            this.Owner.battleAttribute.CanInterruptSkillCount++;  //更新打断施法计数
  
            this.Owner.isUpdateRenderingPos = false; //停止更新渲染位置
            this.Owner.AnimEnableOrStop(false);  //暂停动画 
            
            let upDuration = this.buff.Define.Duration / 1000 ;  //弹起动画时间
            let waitDuration = this.buff.Define.Duration / 1000 ;  //空中等待动画时间
            let downDuration = this.buff.Define.Duration / 1000 ;  //掉落动画时间
  
            let moveDis = this.buff.Define.MoveDis;  //移动距离
  
            let parentNode = this.Owner.node.parent;
            parentNode.getWorldPosition(this.currentWorldPosition);
            this.worldPositionTemp.set(this.currentWorldPosition.x, this.currentWorldPosition.y + moveDis,this.currentWorldPosition.z);
  
            if(this.tween){
              this.tween.stop()
            }
            // console.log('击飞动画开始 Name='+this.Owner.characterDefine.Name)       
            this.tween = tween(parentNode)
                   .to(upDuration, {worldPosition: this.worldPositionTemp}, { easing: "elasticInOut" })
                   .delay(waitDuration)
                   .to(downDuration, {worldPosition: this.currentWorldPosition}, { easing: 'elasticOut' })
                   .call(() => {
                    //  console.log('击飞动画完成')
                  }).start();
            UIWorldElementManager.Instance.ShowPopupText(PopupType.EffectTips, this.Owner, 'AA', undefined, 1);
          }
        }else if(this.buffEffect == BuffEffect.Repel){ //击退
          console.log('repel effect add');
          
          this.Owner.isRepeling = true;
          this.Owner.battleAttribute.CanMoveCount++;  //更新移动计数
          this.Owner.battleAttribute.CanSkillCount++;  //更新施法计数
          this.Owner.battleAttribute.CanDisableSkillCount++;  //更新禁用施法计数
          this.Owner.EffectMgr.dispSpeed = Math.round(this.buff.Define.MoveDis * 10 / MathUtil.millisecondToFrame(this.buff.Define.Duration));  //每帧位移速度
          console.log('repel speed : ', this.Owner.EffectMgr.dispSpeed);
          if( this.buff.Context) this.Owner.EffectMgr.dirDegree = Math.round(this.buff.Context.dirDegree);
          

        }else if(this.buffEffect == BuffEffect.FollowCaster){ //击退
          if (this.buff.Define.Target.toString() == TargetType[TargetType.Self]) {
            this.Owner.IsFollowingCaster = true;
            this.Owner.battleAttribute.CanMoveCount++;  //更新移动计数
            this.Owner.battleAttribute.CanSkillCount++;  //更新施法计数
          } else {
            this.Owner.IsFollowingCaster = true;
            this.Owner.battleAttribute.CanMoveCount++;  //更新移动计数
            this.Owner.battleAttribute.CanSkillCount++;  //更新施法计数
            this.Owner.battleAttribute.CanDisableSkillCount++;  //更新禁用施法计数
            this.Owner.EffectMgr.dispSpeed = Math.round(this.buff.Define.MoveDis * 10 / MathUtil.millisecondToFrame(this.buff.Define.Duration));  //每帧位移速度
            console.log('repel follow caster dispspeed : ', this.Owner.EffectMgr.dispSpeed);
  
            if( this.buff.Context) this.Owner.EffectMgr.dirDegree = Math.round(this.buff.Context.dirDegree);
            this.Owner.SetAnim(AniState.Move, true);
          }

        }else if(this.buffEffect == BuffEffect.RechargeSkill){ //击退
          console.log('RechargeSkill effect add');
        }else if(this.buffEffect == BuffEffect.LiftCamera){ //击退
          // BattleGlobal.cameraYDiff = this.buff.Define.MoveDis;
          console.log('RechargeSkill effect added');
        }else if(this.buffEffect == BuffEffect.ChangeMoveAni){ //击退
          // this.Owner.animationController.
          // BattleGlobal.cameraYDiff = this.buff.Define.MoveDis;
          this.Owner.SetBooleanValue(AniState.IsChangeMoveAni, true);
          console.log('move ani set true');
        }else if(this.buffEffect == BuffEffect.ReduceSkillCoolDown){ //击退
          //console.log('buffeffect error ReduceCoolDown effect added');
          for (let i = 0; i < this.buff.Define.RechargeSkill.length; i++) {
            const skillId = this.buff.Define.RechargeSkill[i];
            let skillType = 'Skill' + skillId;
            let skill = this.Owner.SkillMgr.GetSkillByType(skillType);
            if (skill) {
              skill.ReduceCoolDown(this.buff.Define.Interval);
            }
          }
          // BattleGlobal.cameraYDiff = this.buff.Define.MoveDis;
          // this.buff.Context.Caster.SkillMgr.
        }else if(this.buffEffect == BuffEffect.Disp){ //位移
          //console.log('buffeffect error - Disp effect added')

          let context = this.buff.Context;
          if(context?.isDisplacementStop){ //位移停止
            return;
          }
          this.Owner.IsDisplacementing = true;
          this.Owner.battleAttribute.CanMoveCount++;  //更新移动计数
          this.Owner.battleAttribute.CanSkillCount++;  //更新施法计数

          if(context.Target){  //存在目标，位移到目标前
            //console.log('buffeffect error - Effect.ts OnAdd function - disp effect -  context.Target : true')
             //位移反方向偏移距离 自身的半径+目标的半径或配置的位移距离二选一
             let positionOffset = this.buff.Define.PositionOffset;
             let offsetLen = 0;
             if(positionOffset){
               offsetLen = positionOffset * 10;
             }else{
               offsetLen = (this.Owner.characterDefine.Radius + context.Target.characterDefine.Radius) * 10;
             }
             let rockerSpeedVo = DataManager.Instance.rockerSpeeds[Math.round(context.dirDegree)];
             if(!rockerSpeedVo){
               console.log('===rockerSpeedVo不存在!'+context.dirDegree)
               return;
             } 
            // console.log('===AAAAA==='+ context.Target.logicPosition.x + " : " + context.Target.logicPosition.z)       
            let vx = context.Target.logicPosition.x + (-rockerSpeedVo.x*offsetLen);
            let vz = context.Target.logicPosition.z + (-rockerSpeedVo.y*offsetLen);       
            // console.log('===AAAAA==='+ vx + " : " + vz)
            let renderDis = LogicRenderConvert.LogicToRender_Value(this.Owner.Distance3(vx, vz));
            this.Owner.EffectMgr.dispSpeed = Math.round(renderDis * 10 / MathUtil.millisecondToFrame(this.buff.Define.Duration));  //每帧位移速度
          }else if(context.logicPositionX && context.logicPositionZ){
            //console.log('buffeffect error - Effect.ts OnAdd function - disp effect -  context.Target : false, context.logicPositionX && context.logicPositionZ is true')

            let renderDis = LogicRenderConvert.LogicToRender_Value(this.Owner.Distance3(context.logicPositionX, context.logicPositionZ));
            this.Owner.EffectMgr.dispSpeed = Math.round(renderDis * 10 / MathUtil.millisecondToFrame(this.buff.Define.Duration));  //每帧位移速度
          }else{
            //console.log('buffeffect error - Effect.ts OnAdd function - disp effect -  context.Target : false, context.logicPositionX && context.logicPositionZ is false')

            this.Owner.EffectMgr.dispSpeed = Math.round(this.buff.Define.MoveDis * 10 / MathUtil.millisecondToFrame(this.buff.Define.Duration));  //每帧位移速度
          }
          this.Owner.EffectMgr.dirDegree = Math.round(context.dirDegree);
          //  console.error((this.Owner.user ? this.Owner.user.id : '')+'，位移中 OnAdd ，速度 = ' + this.Owner.EffectMgr.dispSpeed+
          //  '，num='+num+'，isBuffTrigger='+isBuffTrigger+'，Effects2=', this.Owner.EffectMgr.Effects2)

           if(this.buff.Define.isShowGhost){
            //  let msSpeed = this.buff.Define.MoveDis  / this.buff.Define.Duration;   //残影每毫秒移动速度
             let context = this.buff.Context;
             GhostManager.Instance.ShowGhost(this.Owner, context.skill.Define.SkillAnim); //显示残影
           }
           if(!this.buff.Define.isNoShowParticle){
            //console.log('buffeffect error - Effect.ts OnAdd function - disp effect - !this.buff.Define.isNoShowParticle is true')

             this.runSmokeEffectNode = FXManager.Instance.PlayEffect3(BattleGlobal.runSmokeName, this.Owner.effectParentNode);
           }
        }else if(this.buffEffect == BuffEffect.Dodge){ //闪避
         this.shanBiEffectNode = FXManager.Instance.PlayEffect3(BattleGlobal.shanbiName, this.Owner.effectParentNode);

        }else if(this.buffEffect == BuffEffect.Flash){ //闪现
          let context = this.buff.Context;
          let skill = context.skill;
          if(context.Target){  //存在目标，闪现到目标前
            //闪现反方向偏移距离 自身的半径+目标的半径
            let offsetLen = (this.Owner.characterDefine.Radius + context.Target.characterDefine.Radius) * 10;
            let rockerSpeedVo = DataManager.Instance.rockerSpeeds[Math.round(context.dirDegree)];
            if(!rockerSpeedVo){
              console.log('rockerSpeedVo不存在!'+context.dirDegree)
              return;
            }        
            let vx = context.Target.logicPosition.x + (-rockerSpeedVo.x*offsetLen);
            let vz = context.Target.logicPosition.z + (-rockerSpeedVo.y*offsetLen);            
            this.Owner.LogicToRenderPosition(vx, this.Owner.logicPosition.y, vz, undefined, undefined, true);
          }else{  //不存在目标，闪现到指定位置 
             //不存在位置，则求释放范围圆上点位置

            if (Constant.IsUsePhysicsMove) {
              let rockerSpeedVo = DataManager.Instance.rockerSpeeds[Math.round(context.dirDegree)];
              if (!rockerSpeedVo) {
                  console.log('UISkillSlot OnTouchStart not rockerSpeedVo! dirDegree=' + context.dirDegree)
                  return;
              }

              let castRange = context.skill.Define.CastRange;
              // context.logicPositionX = this.Owner.logicPosition.x + (castRange * 10 * rockerSpeedVo.x);
              // context.logicPositionZ = this.Owner.logicPosition.z + (castRange * 10 * rockerSpeedVo.y);

              this.Owner.node.parent.getComponent(CapsuleCharacterController).move(new Vec3(
              (castRange * 10 * rockerSpeedVo.x) / 1000,
              0,
              (castRange * 10 * rockerSpeedVo.y) / 1000
              ));
            } else {
            
              if(!context.logicPositionX || !context.logicPositionZ){
                let rockerSpeedVo = DataManager.Instance.rockerSpeeds[Math.round(context.dirDegree)];
                if (!rockerSpeedVo) {
                    console.log('UISkillSlot OnTouchStart not rockerSpeedVo! dirDegree=' + context.dirDegree)
                    return;
                }
  
                let castRange = context.skill.Define.CastRange;
                context.logicPositionX = this.Owner.logicPosition.x + (castRange * 10 * rockerSpeedVo.x);
                context.logicPositionZ = this.Owner.logicPosition.z + (castRange * 10 * rockerSpeedVo.y);
              }
  
              if(context.logicPositionX && context.logicPositionZ){
                let isCollision = CollisionCheckManager.Instance.FlashCollisionCheckRectObstacles(this.Owner, Math.round(context.dirDegree), skill.Define.CastRange);
                console.log("不存在目标，闪现到指定位置 碰撞="+isCollision)
                if(!isCollision){ //未碰撞
                  this.Owner.LogicToRenderPosition(context.logicPositionX, this.Owner.logicPosition.y, context.logicPositionZ, undefined, undefined, true);
                }
              }
            }
          }
          if(skill.Define.AppearEffect){   //闪现出现特效
            this.Owner.EntityEffectMgr.PlayEffect3(skill.Define.AppearEffect);   
          }
          this.Owner.MoveHandle();   //闪现后的碰撞修正
        }else if(this.buffEffect == BuffEffect.Stun){ //眩晕
          this.Owner.battleAttribute.CanMoveCount++;  //更新移动计数
          this.Owner.battleAttribute.CanSkillCount++;  //更新施法计数
          this.Owner.battleAttribute.CanDisableSkillCount++;  //更新禁用施法计数
          this.Owner.battleAttribute.CanInterruptSkillCount++;  //更新打断施法计数
          // UIWorldElementManager.Instance.ShowPopupText(PopupType.EffectTips, this.Owner, 'AA', undefined, 1);
          
          this.yunEffectNode = FXManager.Instance.PlayEffect3(BattleGlobal.yunName, this.Owner.effectParentNode);
          if(this.yunEffectNode) {
            this.yunEffectNode.setWorldPosition(this.yunEffectNode.worldPosition.x, this.Owner.characterDefine.Height, this.yunEffectNode.worldPosition.z)
          }

          this.Owner.isUpdateRenderingPos = false; //Stop updating render position
          // Stop the hero's animation while hero is attacked. modified by vincent at 01/07/2026
          this.Owner.AnimEnableOrStop(false);  //pause animation 
          // this.Owner.SetAnim(AniState.Hurt, true);

          // ===End
        }else if(this.buffEffect == BuffEffect.TuiKai){ //push away          
          this.Owner.isTuiKaiing = true;
          this.Owner.battleAttribute.CanMoveCount++;  //更新移动计数
          this.Owner.battleAttribute.CanSkillCount++;  //更新施法计数
          this.Owner.battleAttribute.CanDisableSkillCount++;  //更新禁用施法计数
          // this.Owner.XRotateHandle(-30);
        }else if(this.buffEffect == BuffEffect.AddSpeed){ //加速    
            this.jiasuEffectNode = FXManager.Instance.PlayEffect3(BattleGlobal.jiasuName, this.Owner.effectParentNode);
        }else if(this.buffEffect == BuffEffect.ShowSpecialEffect){ //加速    
          BattleManager.Instance.uiBattle.showSpecialEffect(this.buff.Define.Color, this.buff.Define.AnimationClipName);
        }else if(this.buffEffect == BuffEffect.Stealth){ //隐身
          this.Owner.battleAttribute.StealthCount++;  //更新隐身计数
          let currentCharacter = BattleManager.Instance.currentCharacter;
          if(this.Owner.teamType2 == currentCharacter.teamType2){   //自己或队友          
            this.Owner.SetTransparency(50);
          }else{
            this.Owner.IsShowHpNode = false;
            this.Owner.node.parent.active = false;
          }
        }else if(this.buffEffect == BuffEffect.Petrified){ //石化          
          this.Owner.battleAttribute.CanMoveCount++;  //更新移动计数
          this.Owner.battleAttribute.CanSkillCount++;  //更新施法计数
          this.Owner.battleAttribute.CanDisableSkillCount++;  //更新禁用施法计数
          this.Owner.battleAttribute.CanInterruptSkillCount++;  //更新打断施法计数
          this.Owner.AnimEnableOrStop(false);  //暂停动画 

          this.Owner.SetMainTexture(BattleManager.Instance.shihuaTexture2D);
          //获取所有的材质
          // let skinnedMeshRendererArr = this.Owner.node.getComponentsInChildren(SkinnedMeshRenderer);
          // if (skinnedMeshRendererArr) {
          //   for (let k = 0; k < skinnedMeshRendererArr.length; k++) {
          //     let meshRenderer = skinnedMeshRendererArr[k];
          //     for (let j = 0; j < meshRenderer.materials.length; j++) {
          //       //替换材质
          //       let shihuaMat = BattleGlobal.effectMaterialsMap.get(BattleGlobal.shihuaName);
          //       meshRenderer.setMaterial(shihuaMat, j);
          //     }
          //   }
          // }
        }else if(this.buffEffect == BuffEffect.Treatment){ //治疗
          if(!this.cureEffectNode){
            this.cureEffectNode = FXManager.Instance.PlayEffect3(BattleGlobal.cureName, this.Owner.effectParentNode);
          }else{
            this.cureEffectNode.active = true;
          }
        }else if(this.buffEffect == BuffEffect.Frost){ //冰冻
          this.Owner.battleAttribute.CanMoveCount++;  //更新移动计数
          this.Owner.battleAttribute.CanSkillCount++;  //更新施法计数
          this.Owner.battleAttribute.CanDisableSkillCount++;  //更新禁用施法计数
          this.Owner.battleAttribute.CanInterruptSkillCount++;  //更新打断施法计数
          this.Owner.AnimEnableOrStop(false);  //暂停动画 
          this.frozenEffectNode = FXManager.Instance.PlayEffect3(BattleGlobal.frozenName, this.Owner.effectParentNode);
          let diameter = this.Owner.characterDefine.Radius * 2 * 14;  //直径
          let height = this.Owner.characterDefine.Height * 3;  //高
          this.frozenEffectNode.setScale(diameter, diameter, height);
        }else if(this.buffEffect == BuffEffect.HuiCheng){ //Go back to town
          this.huichengEffectNode = FXManager.Instance.PlayEffect3(BattleGlobal.huichengName, this.Owner.effectParentNode);
          if(this.Owner.user && this.Owner.user.id == User.Instance.user.id){
            BattleManager.Instance.uiBattle.uiReturnCity.show(this.buff);
          }
        }else if(this.buffEffect == BuffEffect.ZiDong){ //ai自动
          console.log('ZiDong add================')
          this.Owner.isAiControlFlag = true;
          if(this.Owner.AI.ai){  //设为寻路状态
            this.Owner.AI.ai.aiState = Constant.AIState.pathWay;
            let aiScripte = this.Owner.AI.ai as AIHeroDefault;
            aiScripte.InitPathWay();
          }
          if(this.Owner.user && this.Owner.user.id == User.Instance.user.id) {
            EventManager.Instance.dispatch(EventType.OnAiZiDong, 'add');
          }
        }else if(this.buffEffect == BuffEffect.Burning){ //burning
          this.huoEffectNode = FXManager.Instance.PlayEffect3(BattleGlobal.huoName, this.Owner.effectParentNode);
          console.log('OnAdd 燃烧 huoEffectNode=', this.huoEffectNode)
        }else if(this.buffEffect == BuffEffect.Dece){ //Slow down    
          this.Owner.battleAttribute.DeceCount++;
          this.jiansuEffectNode = FXManager.Instance.PlayEffect3(BattleGlobal.jiansuName, this.Owner.effectParentNode);
        }else if(this.buffEffect == BuffEffect.Silence) {
          this.Owner.battleAttribute.CanInterruptSkillCount++;
          this.Owner.battleAttribute.CanDisableSkillCount++;
          this.slienceEffectNode = FXManager.Instance.PlayEffect3(BattleGlobal.silence, this.Owner.effectParentNode);
        }else if(this.buffEffect == BuffEffect.Invincible) {
          this.invincibilityNode = FXManager.Instance.PlayEffect3(BattleGlobal.invincible, this.Owner.effectParentNode);
        }
    }

    /**
     * 移除效果
     * @param buffEffect 
     */
    public OnRemove(buffEffect:BuffEffect, num:number, isBuffTrigger = false) {
        // console.log("OnRemove", this.Owner.characterDefine.Name, num);
        //叠加数量为0，移除Buff
        if(num == 0 && this.buff){
          // console.log('移除Buff num ='+num)
          this.Owner.BuffMgr.RemoveBuff(this.buff.Define.ID);
        }

        if(this.buffEffect == BuffEffect.Fly){ //击飞结束
          if (this.buff.Define.Target.toString() == TargetType[TargetType.Self]) {
            // this.Owner.yPosOffSet = 0;
            this.Owner.logicPosition.y = this.Owner.birthPosition.y;
            this.Owner.Move(0, 0.001);
          } else {
            this.Owner.battleAttribute.CanMoveCount--;  //更新移动计数
            this.Owner.battleAttribute.CanSkillCount--;  //更新施法计数
            this.Owner.battleAttribute.CanDisableSkillCount--;  //更新禁用施法计数
            this.Owner.battleAttribute.CanInterruptSkillCount--;  //更新打断施法计数
            this.Owner.isUpdateRenderingPos = true; //更新渲染位置
            this.Owner.AnimEnableOrStop(true);  //启用动画 
          }
        }else if(this.buffEffect == BuffEffect.Repel){ //击退结束
          console.log('repel effect remove');

          this.Owner.isRepeling = false;
          this.Owner.battleAttribute.CanMoveCount--;  //更新移动计数
          this.Owner.battleAttribute.CanSkillCount--;  //更新施法计数
          this.Owner.battleAttribute.CanDisableSkillCount--;  //更新禁用施法计数

        }else if(this.buffEffect == BuffEffect.FollowCaster){ //击退结束
          if (this.buff.Define.Target.toString() == TargetType[TargetType.Self]) {
            this.Owner.IsFollowingCaster = false;
            this.Owner.battleAttribute.CanMoveCount--;  //更新移动计数
            this.Owner.battleAttribute.CanSkillCount--;  //更新施法计数
          } else {
            this.Owner.IsFollowingCaster = false;
            this.Owner.battleAttribute.CanMoveCount--;  //更新移动计数
            this.Owner.battleAttribute.CanSkillCount--;  //更新施法计数
            this.Owner.battleAttribute.CanDisableSkillCount--;  //更新禁用施法计数
            this.Owner.SetAnim(AniState.Idle, true);
          }
        }else if(this.buffEffect == BuffEffect.RechargeSkill){ //击退
          console.log('RechargeSkill effect removed');
        } else if (this.buffEffect == BuffEffect.ChangeMoveAni) {
          this.Owner.SetBooleanValue(AniState.IsChangeMoveAni, false);
          console.log('move ani set false');

        } else if (this.buffEffect == BuffEffect.LiftCamera) {
          BattleGlobal.cameraYDiff = 0;
        } else if(this.buffEffect == BuffEffect.Disp){ //位移结束
          let context = this.buff.Context;
          if(context && context.isDisplacementStop){ //位移停止
            //console.log('buffeffect error - Effect.ts OnRemove function - context && context.isDisplacementStop is true')

            return;
          }
          this.Owner.IsDisplacementing = false;
          this.Owner.battleAttribute.CanMoveCount--;  //更新移动计数
          this.Owner.battleAttribute.CanSkillCount--;  //更新施法计数

          if(this.buff.Define.isShowGhost){
            GhostManager.Instance.HideGhost(this.Owner); //隐藏残影
          }
          // this.Owner.MoveHandle();   //位移后的碰撞修正，避免重叠在其它带碰撞检测生物上
          context.skill.SubSkillNewSearch();

          if(!this.buff.Define.isNoShowParticle){
            //console.log('buffeffect error - Effect.ts OnRemove function - !this.buff.Define.isNoShowParticle is true')

            FXManager.Instance.recoveryNode(this.runSmokeEffectNode);
          }

        }else if(this.buffEffect == BuffEffect.Dodge){ //闪避结束
          FXManager.Instance.recoveryNode(this.shanBiEffectNode);
        }else if(this.buffEffect == BuffEffect.Stun){ //眩晕结束
          this.Owner.battleAttribute.CanMoveCount--;  //更新移动计数
          this.Owner.battleAttribute.CanSkillCount--;  //更新施法计数
          this.Owner.battleAttribute.CanDisableSkillCount--;  //更新禁用施法计数          
          this.Owner.battleAttribute.CanInterruptSkillCount--;  //更新打断施法计数
            FXManager.Instance.recoveryNode(this.yunEffectNode);
          

          this.Owner.isUpdateRenderingPos = true; //更新渲染位置
          this.Owner.AnimEnableOrStop(true);  //启用动画 
          
        }else if(this.buffEffect == BuffEffect.TuiKai){ //推开结束
          this.Owner.isTuiKaiing = false;
          this.Owner.battleAttribute.CanMoveCount--;  //更新移动计数
          this.Owner.battleAttribute.CanSkillCount--;  //更新施法计数
          this.Owner.battleAttribute.CanDisableSkillCount--;  //更新禁用施法计数
          this.Owner.ResetXRotation();

        }else if(this.buffEffect == BuffEffect.ShowSpecialEffect){ //加速    
          BattleManager.Instance.uiBattle.hideSpecialEffect();
        }else if(this.buffEffect == BuffEffect.AddSpeed){ //加速结束
          FXManager.Instance.recoveryNode(this.jiasuEffectNode);
        }else if(this.buffEffect == BuffEffect.Stealth){ //隐身结束
          this.Owner.battleAttribute.StealthCount--;  //更新隐身计数
          this.Owner.SetTransparency(255);
          if(!this.Owner.IsDeath){  //未死亡显示血条
            this.Owner.IsShowHpNode = true;
          }
          this.Owner.node.parent.active = true;         
        }else if(this.buffEffect == BuffEffect.Petrified){ //石化结束
          this.Owner.battleAttribute.CanMoveCount--;  //更新移动计数
          this.Owner.battleAttribute.CanSkillCount--;  //更新施法计数
          this.Owner.battleAttribute.CanDisableSkillCount--;  //更新禁用施法计数
          this.Owner.battleAttribute.CanInterruptSkillCount--;  //更新打断施法计数
          this.Owner.AnimEnableOrStop(true);  //启用动画 

          this.Owner.SetMainTexture();
          //获取所有的材质
          // let skinnedMeshRendererArr = this.Owner.node.getComponentsInChildren(SkinnedMeshRenderer);
          // if (skinnedMeshRendererArr) {
          //   let matIndex = 0;
          //   for (let k = 0; k < skinnedMeshRendererArr.length; k++) {
          //     let meshRenderer = skinnedMeshRendererArr[k];
          //     for (let j = 0; j < meshRenderer.materials.length; j++) {
          //       //替换材质
          //       let instanceMaterialArr = this.Owner.instanceMaterialArr;
          //       if(instanceMaterialArr && instanceMaterialArr.length > 0){
          //         let mat = instanceMaterialArr.length > matIndex ? instanceMaterialArr[matIndex] : instanceMaterialArr[instanceMaterialArr.length - 1];
          //         meshRenderer.setMaterial(mat, j);
          //       }
          //       matIndex++;
          //     }
          //   }
          // }
        }else if(this.buffEffect == BuffEffect.Treatment){ //治疗结束
          if(this.cureEffectNode){
            this.cureEffectNode.active = false;
          }
        }else if(this.buffEffect == BuffEffect.Frost){ //冰冻结束
          this.Owner.battleAttribute.CanMoveCount--;  //更新移动计数
          this.Owner.battleAttribute.CanSkillCount--;  //更新施法计数
          this.Owner.battleAttribute.CanDisableSkillCount--;  //更新禁用施法计数
          this.Owner.battleAttribute.CanInterruptSkillCount--;  //更新打断施法计数
          this.Owner.AnimEnableOrStop(true);  //启用动画 
          FXManager.Instance.recoveryNode(this.frozenEffectNode);
        }else if(this.buffEffect == BuffEffect.HuiCheng){ //回城结束
          FXManager.Instance.recoveryNode(this.huichengEffectNode);
          if(this.Owner.user && this.Owner.user.id == User.Instance.user.id){
            BattleManager.Instance.uiBattle.uiReturnCity.hide();
          }
          if(isBuffTrigger){  //buff触发结束，回到出生地
            this.Owner.initBirthPosRot();
          }
        }else if(this.buffEffect == BuffEffect.ZiDong){ //ai自动结束
          // console.log('ZiDong remove================')
          this.Owner.isAiControlFlag = false;
          if(this.Owner.user && this.Owner.user.id == User.Instance.user.id) {
            EventManager.Instance.dispatch(EventType.OnAiZiDong, 'remove');
          }
        }else if(this.buffEffect == BuffEffect.Burning){ //燃烧
          // FXManager.Instance.recoveryNode(this.huoEffectNode);
        }else if(this.buffEffect == BuffEffect.Dece){ //减速    
          this.Owner.battleAttribute.DeceCount--;
          FXManager.Instance.recoveryNode(this.jiansuEffectNode);
        }else if(this.buffEffect == BuffEffect.Silence){ //减速 
          this.Owner.battleAttribute.CanSkillCount--;   
          this.Owner.battleAttribute.CanDisableSkillCount--;   
          this.Owner.battleAttribute.CanInterruptSkillCount--;
          FXManager.Instance.recoveryNode(this.slienceEffectNode);
        }
        
    }

     /**
     * 逻辑更新
     */
    public LogicUpdate(frameId: number) {
        if(this.buffEffect == BuffEffect.Disp && this.Owner.IsDisplacementing){  //位移中
          let effectMgr = this.Owner.EffectMgr;
          this.Owner.Move(effectMgr.dirDegree, effectMgr.dispSpeed);  //向指定方向快速移动角色
          // if(effectMgr.hitArr && effectMgr.hitArr.length > 0){  //存在伤害列表说明是位移推开,减速
          //   effectMgr.dispSpeed -= effectMgr.hitArr.length / 5;
          //   for(let tuiKaiCreature of effectMgr.hitArr){
          //     tuiKaiCreature.EffectMgr.dispSpeed = effectMgr.dispSpeed;
          //   }
          // }
          // console.log(this.Owner.user.id + '，time='+(this.buff ? this.buff.time : '')+'，位移中dirDegree='+effectMgr.dirDegree+'，dispSpeed='+effectMgr.dispSpeed)
        }else if(this.buffEffect == BuffEffect.TuiKai && this.Owner.isTuiKaiing){ //被推开中
          let effectMgr = this.Owner.EffectMgr;
          // console.log('被推开中 name='+this.Owner.characterDefine.Name+'，speed='+(effectMgr.dispSpeed)+'，dirDegree='+effectMgr.dirDegree)
          this.Owner.Move(effectMgr.dirDegree, effectMgr.dispSpeed);  //向指定方向快速移动角色 
          // this.Owner.RotateHandle(effectMgr.dirDegree + 180);
          this.Owner.XYRotateHandle(30, effectMgr.dirDegree + 180);
        }else if(this.buffEffect == BuffEffect.Repel && this.Owner.isRepeling){  //被击退中
          console.log('repel logic update', "this.Owner = ", this.Owner);
          let effectMgr = this.Owner.EffectMgr;
          //判断在施法者攻击范围中则不衰减，否则衰减
          let isRangeInFlag:boolean = false;
          if(this.buff){
            let context = this.buff.Context;
            //musa added to ignore towers and crystals
            //modified by vincent at 01/16/2026
            if(context && context.Target !== null && context.Target !== undefined && context.Target.characterDefine && (context.Target?.characterDefine.Class == Constant.CharacterClass.ShuiJin ||
                context.Target?.characterDefine.Class == Constant.CharacterClass.Fyt)) {
                  console.log('skill-test repel fail');
                  return;
                }
            if(context && (this.Owner.Distance(context.Caster) < LogicRenderConvert.RenderToLogic_Value(context.skill.Define.CastRange))){
              isRangeInFlag = true;
              if(effectMgr.dispSpeed < 0){
                if(this.Owner.Distance(context.Caster) < -this.buff.Define.MoveDis * 1000){
                  effectMgr.dispSpeed = - Math.round((this.Owner.Distance(context.Caster)-10) / 100 / MathUtil.millisecondToFrame(this.buff.Define.Duration));  //AAAAAAAA
                }
              }
            }
          }
          if(!isRangeInFlag){  //不在范围中
            effectMgr.dispSpeed -= 0.02;
          }
          this.Owner.Move(effectMgr.dirDegree, effectMgr.dispSpeed);  //向指定方向快速移动角色           
          console.log('repel dirDegree : ', effectMgr.dirDegree + ' speed : ', effectMgr.dispSpeed);

        }else if(this.buffEffect == BuffEffect.FollowCaster && this.Owner.IsFollowingCaster){  //被击退中
          if (this.buff.Define.DelayTime) {
            //console.log('buffeffect error - has Delay time');
            if (this.buff.time < this.buff.Define.DelayTime) {
              //console.log('buffeffect error before delay time - stop logicupdate');
              return;
            }
          }
          if (this.buff.Define.Target.toString() == TargetType[TargetType.Self]) {
            let targetCreature = this.buff.Context.Target;
            if (targetCreature) {
              //console.log('buffeffect error - follow target creature');
              let logicDis = this.Owner.Distance(targetCreature);
              if(logicDis <= LogicRenderConvert.RenderToLogic_Value(this.Owner.characterDefine.Radius * this.buff.Define.MoveDis)){  //距离过近
                return;
              }
              //计算夹角
              let newDegree = Math.round(MathUtil.GetAngle(targetCreature.logicPosition.z - this.Owner.logicPosition.z, targetCreature.logicPosition.x - this.Owner.logicPosition.x));
              newDegree = BattleGlobal.AngleRangeHandle(newDegree);
              this.Owner.RotateHandle(newDegree);  //旋转朝向目标
              //向目标移动
              this.Owner.Move(newDegree, this.Owner.attributes.Speed.toNumber());  
            } else if (this.buff.Context.logicPositionX && this.buff.Context.logicPositionZ) {
                //console.log('buffeffect error - follow constantDesPos');
                let logicDis = this.Owner.Distance3(this.buff.Context.logicPositionX, this.buff.Context.logicPositionZ);
                if(logicDis <= LogicRenderConvert.RenderToLogic_Value(this.Owner.characterDefine.Radius * this.buff.Define.MoveDis)){  //距离过近
                  this.buff.OnRemove();
                  return;
                }
                //计算夹角
                let newDegree = Math.round(MathUtil.GetAngle(this.buff.Context.logicPositionZ - this.Owner.logicPosition.z, this.buff.Context.logicPositionX - this.Owner.logicPosition.x));
                newDegree = BattleGlobal.AngleRangeHandle(newDegree);
                this.Owner.RotateHandle(newDegree);  //旋转朝向目标
                //向目标移动
                this.Owner.Move(newDegree, this.Owner.attributes.Speed.toNumber());
                this.Owner.EffectMgr.dispSpeed = this.Owner.attributes.Speed.toNumber();
                this.Owner.EffectMgr.dirDegree = newDegree
            } else {
              //console.log('buffeffect error - followCaster result err - no target no constantDespos');

            }

          } else {
            
            let casterCreature = this.buff.Context.Caster;
            console.log("Effect: FollowCaster(): casterCreature = ", casterCreature, "this.Owner = ", this.Owner);
            let logicDis = this.Owner.Distance(casterCreature);
            if(logicDis <= LogicRenderConvert.RenderToLogic_Value(this.Owner.characterDefine.Radius * this.buff.Define.MoveDis)){  //距离过近
              return;
            }
            //计算夹角
            let newDegree = Math.round(MathUtil.GetAngle(casterCreature.logicPosition.z - this.Owner.logicPosition.z, casterCreature.logicPosition.x - this.Owner.logicPosition.x));
            newDegree = BattleGlobal.AngleRangeHandle(newDegree);
            if(this.Owner.characterDefine.Class == "Fyt" || this.Owner.characterDefine.Class == "ShuiJin") { 
              console.log("Effect: FollowCaster(): this.Owner.Class = ", this.Owner.characterDefine.Class);
            } else {
              this.Owner.RotateHandle(newDegree);  //旋转朝向目标
              //向目标移动
              this.Owner.Move(newDegree, this.Owner.attributes.Speed.toNumber()); 
            }
          }
        } else if(this.buffEffect == BuffEffect.RechargeSkill){ //击退
          if (this.buff.Define.Target.toString() == TargetType[TargetType.Self]) {
            let targetCreature = this.buff.Context.Target;
            if (!targetCreature) {
              return;
            }
            if (targetCreature.IsDeath && targetCreature.creatureType == CreatureType.Character) {
              for (let i = 0; i < this.buff.Define.RechargeSkill.length; i++) {
                const skillId = this.buff.Define.RechargeSkill[i];
                let skillType = 'Skill' + skillId;
                let skill = this.Owner.SkillMgr.GetSkillByType(skillType);
                if (skill) {
                  skill.RefreshCD();
                }
              }

            }
          }
        } else if(this.buffEffect == BuffEffect.LiftCamera){ // this Eff
          if (this.buff.Context.Caster.user.id == User.Instance.user.id) {
            let yDiff = this.buff.Define.MoveDis;
            if (this.buff.time < this.buff.Define.Duration / 2) {
              BattleGlobal.cameraYDiff = yDiff * this.buff.time / (this.buff.Define.Duration / 2);
            } else {
              BattleGlobal.cameraYDiff = yDiff * ( this.buff.Define.Duration - this.buff.time ) / (this.buff.Define.Duration / 2);
            }
          }
        } else if (this.buffEffect == BuffEffect.Fly) {
          // if (this.buff.Define.Target.toString() == TargetType[TargetType.Self]) {
          //   let yDiff = LogicRenderConvert.RenderToLogic_Value(this.buff.Define.MoveDis);
          //   let totalStepCount = this.buff.Define.Duration / NetConfig.frameTime;
          //   let diffPerFrame = yDiff / (totalStepCount / 2);
          //   if (this.buff.time < this.buff.Define.Duration / 2) {
          //     this.Owner.yPosOffSet = diffPerFrame;
          //     //console.log('buffeffect error - add yPosdiFF : ', this.Owner.yPosOffSet);
          //     // this.Owner.logicPosition.y = yDiff * this.buff.time / (this.buff.Define.Duration / 2);
          //   } else {
          //     this.Owner.yPosOffSet = -diffPerFrame;
          //     //console.log('buffeffect error - sub yPosdiFF : ', this.Owner.yPosOffSet);
          //     // this.Owner.logicPosition.y = yDiff * ( this.buff.Define.Duration - this.buff.time ) / (this.buff.Define.Duration / 2);
          //   }
          //   if (!this.Owner.IsDisplacementing && !this.Owner.IsFollowingCaster) {
          //     this.Owner.Move(0, 0.01);
          //   }
          // }
        }
      }
  

   /**
    * 回滚状态
    */
    rollback(data:EffectRecord):void{
      data.buffEffect = this.buffEffect;
    }
       
}