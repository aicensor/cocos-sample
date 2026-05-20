
import { _decorator, Component, Node, Label, tween, Tween, tweenUtil, Vec3, CCFloat, UITransform, view, CameraComponent } from 'cc';
import { PopupType } from './enums/PopupType';
import { RandomUtil } from './Utils/RandomUtil';
import { UIWorldElement } from './UIWorldElement';
import { BattleManager } from './Managers/BattleManager';
import { UIWorldElementManager } from './UIWorldElementManager';
import { Util } from '../../Utils/Util';
import { Creature } from './Enities/Creature';
import { BattleGlobal } from './Utils/BattleGlobal';
import { DamageType } from './enums/DamageType';
import { RenderScaleOpt } from './Utils/RenderScaleOpt';
import { VisibilityLODOpt } from './Utils/VisibilityLODOpt';
const { ccclass, property } = _decorator;


@ccclass('UIPopupText')
export class UIPopupText extends Component {

    @property(Label)
    public normalDamageText: Label = null;
    @property(Label)
    public critDamageText: Label = null;
    @property(Label)
    public healText: Label = null;
    @property(Label)
    public effectTipsText: Label = null;
    @property(Label)
    public hitText: Label = null;
    @property(Label)
    public critHitText: Label = null;
    @property(Label)
    public magicDamageText: Label = null;
    @property(Label)
    public pureDamageText: Label = null;

    // @property(Label)
    // public buffDamageText:Label=null;
    @property(CCFloat)
    public floatTime: number = 0.5;
    @property(CameraComponent)
    private cameraComponent: CameraComponent;

    private _tweenTip: any = null;//tween实例
    private _costTime: number = 1.5;//缓动所需时间
    private _isChangePos: boolean = false;//是否改变位置
    private _targetPos: Vec3 = new Vec3(0, 0, 0);//目标位置
    private _oriWorPos: Vec3 = new Vec3();//初始位置
    private _curWorPos: Vec3 = new Vec3();//当前位置
    private _oriScale: Vec3 = new Vec3(0.7, 0.7, 0.7);//初始缩放
    private _scale_1: Vec3 = new Vec3(1, 1, 1);//最开始缩放
    private _scale_2: Vec3 = new Vec3();//最终缩放

    private owner: Creature = null;
    private caster: Creature = null;
    private popupOffset : Vec3 = new Vec3();  //字体偏移
    private popup2Offset : Vec3 = new Vec3();  //字体偏移
    private type: PopupType = PopupType.None;
    private ownerParent:Node = null; 
    private isFollowOwner:boolean = false;  //是否跟随主角
    public height:number = 0;


    start() {
    }

    public InitPopup(type: PopupType, text: string, isCrit: boolean, owner: Creature, costTime:number=1.5, caster?: Creature, damageType?: string): void {

        this._isChangePos = false;
        this.isFollowOwner = false;
        this.type = type;
        this.owner = owner;
        this.caster = caster;
        this._costTime = costTime;
        this.ownerParent = this.owner.node.parent;
        this.popupOffset.set(this.owner.GetPopupOffset());
        this.popup2Offset.set(this.owner.GetPopup2Offset());
        let arrChildren = this.node.children;
        arrChildren.forEach((item) => {
            item.active = false;
        })
        let label:Label = null;
        if (type == PopupType.Damage) {  //伤害敌人
            this.normalDamageText.string = text;
            this.critDamageText.string = text;
            if(isCrit){ //暴击
                type = PopupType.Crit;
                this.critDamageText.node.active = true;
                label = this.critDamageText;       
                this._oriWorPos.set(this.popupOffset).add(this.ownerParent.worldPosition);         
            }else{  //普通伤害
                if (damageType == DamageType[DamageType.Magic]) {
                    console.log('damage type is Magic');
                    this.magicDamageText.node.active = true;
                    label = this.magicDamageText;
                    this.magicDamageText.string = text;
                } else if( damageType == DamageType[DamageType.Pure]) {
                    console.log('damage type is Pure');
                    this.pureDamageText.node.active = true;
                    label = this.pureDamageText;
                    this.pureDamageText.string = text;
                } else {
                    console.log('damage type is Normal');
                    this.normalDamageText.node.active = true;
                    label = this.normalDamageText;
                }
                this._oriWorPos.set(this.popup2Offset).add(this.ownerParent.worldPosition);
            }            
        } else if (type == PopupType.Hit) {  //受到伤害
            this.hitText.string = text;
            this.critHitText.string = text;
            if(isCrit){ //暴击
                type = PopupType.Crit;
                this.critHitText.node.active = true;
                label = this.critHitText;       
                this._oriWorPos.set(this.popup2Offset).add(this.ownerParent.worldPosition);         
            }else{  //普通伤害
                this.hitText.node.active = true;
                label = this.hitText;
                this._oriWorPos.set(0, 0 ,0).add(this.ownerParent.worldPosition);
            }            
        } else if (type == PopupType.Heal) {  //回血
            this.healText.string = text;
            this.healText.node.active = true;
            label = this.healText;
            this._oriWorPos.set(this.popupOffset);
            this.isFollowOwner = true;
        } else if (type == PopupType.EffectTips) {  //效果提示
            this.effectTipsText.string = text;
            this.effectTipsText.node.active = true;
            label = this.effectTipsText;
            // this._oriWorPos.set(0, 0 ,0);
            this._oriWorPos.set(0, this.owner.characterDefine.Height + 0.5, 0);
            this.isFollowOwner = true;
        }
        this.height = this._oriWorPos.y;
        if(!label){
            return;
        }
        
        this._closeTweenTip();
        this.node.setScale(this._oriScale);

        let pos = this.node.getPosition();
        let width: number = label.getComponent(UITransform)?.width!;
        let height: number = label.getComponent(UITransform)?.height!;

        let rect = view.getViewportRect()
        if ((Math.abs(pos.x) + width / 2) > rect.width / 2) {
            let w = rect.width / 2 - width / 2;
            pos.x = pos.x > 0 ? w : -w;
        }

        if ((Math.abs(pos.y) + height / 2) > rect.height / 2) {
            let h = rect.height / 2 - height / 2;
            pos.y = pos.y > 0 ? h : -h;
        }
        this.node.setPosition(pos);

        this.getTargetPos(type);

        // //console.log('UIPopupText InitPopup=' + this.node.position)

        this._isChangePos = true;
        if (type == PopupType.Crit) {  //暴击
            this._tweenTip = tween(this.node)
            .to(this._costTime * 0.4, { scale: this._scale_1 }, { easing: 'smooth' })
            .delay(0.5)
            .to(this._costTime * 0.4, { scale: this._scale_2 })
            .call(() => {
                this.complete();
            })
            .start();
        }else if (type == PopupType.Damage) {  //伤害敌人
            this._tweenTip = tween(this.node)
            .to(this._costTime * 0.4, { scale: this._scale_1 }, { easing: 'smooth' })
            .to(this._costTime * 0.4, { scale: this._scale_2 }, { easing: "smooth" })
            .call(() => {
                this.complete();
            })
            .start();
        } else if (type == PopupType.Hit) {  //受到伤害
            this._tweenTip = tween(this.node)
            .to(this._costTime * 0.4, { scale: this._scale_1 }, { easing: 'smooth' })
            .to(this._costTime * 0.4, { scale: this._scale_2 }, { easing: "smooth" })
            .call(() => {
                this.complete();
            })
            .start();
        }else if (type == PopupType.Heal) {  //回血
            this._tweenTip = tween(this.node)
            .to(this._costTime * 0.3, { scale: this._scale_1 }, { easing: 'smooth' })
            .to(this._costTime * 0.3, { scale: this._scale_1 }, { easing: "smooth" })
            .call(() => {
                this.complete();
            })
            .start();
        } else if (type == PopupType.EffectTips) {  //效果提示
            this.node.setScale(this._scale_1.x, this._scale_1.y, this._scale_1.z);
            this._tweenTip = tween(this.node)
            //.to(this._costTime, { scale: this._scale_1 }, { easing: 'smooth' })
            .delay(this._costTime)
            .to(0, { scale: this._scale_2 }, { easing: "backIn" })
            .call(() => {
                this.complete();
            })
            .start();
        }
    }

    /**
     * 完成
     */
    private complete(){
        this._closeTweenTip();
        this._isChangePos = false;
        UIWorldElementManager.Instance.RemovePopupText(this);  //移除弹字
    }

    /**
    * 获取血量目标位置
    */
    private getTargetPos(type: PopupType) {
        if (type == PopupType.Crit) {  //暴击    
          let creature:Creature = null;
          if(this.caster){
            creature = this.caster;
          }else{
            creature = BattleManager.Instance.currentCharacter;
          }
          let nor = creature.node.parent.forward.normalize();           
          this._targetPos.set(-nor.x, this.owner.characterDefine.Height, -nor.z);
          this._targetPos.add(this.ownerParent.worldPosition);
  
        }else if (type == PopupType.Damage) {  //伤害敌人   
          let currentCharacter = BattleManager.Instance.currentCharacter;
          let nor = currentCharacter.node.parent.forward.normalize();
          let disperse = RandomUtil.limit2(-0.8, 1.5);
          this._targetPos.set(-nor.x + disperse, this.owner.characterDefine.Height * 1.8, -nor.z + disperse);
          this._targetPos.add(this.ownerParent.worldPosition);

        }else if (type == PopupType.Hit) {  //受到伤害    
            if(!this.caster){
                return;
            }
            let nor = this.caster.node.parent.forward.normalize();
            let disperse = RandomUtil.limit2(-0.7, -0.3);
            this._targetPos.set(-nor.x + disperse, this.owner.characterDefine.Height * 0.7, -nor.z + disperse);
            this._targetPos.add(this.ownerParent.worldPosition);
  
        } else if (type == PopupType.Heal) {  //回血
          this._targetPos.set(0, this.owner.characterDefine.Height + 0.5, 0);

        } else if (type == PopupType.EffectTips) {  //效果提示
          this._targetPos.set(0, this.owner.characterDefine.Height + 0.5, 0);

        }
    }

    private _closeTweenTip() {
        if (this._tweenTip) {
            this._tweenTip.stop();
            this._tweenTip = null;
        }
    }

    private newWorPos: Vec3 = new Vec3();//新的位置
    lateUpdate(deltaTime: number) {
        if (this._isChangePos) {           
            this._oriWorPos.lerp(this._targetPos, BattleGlobal.piaoZiChaZhi);
            if (this.isFollowOwner) {  //跟随主角
                Vec3.add(this.newWorPos, this._oriWorPos, this.ownerParent.worldPosition);
                // [PERF Pkg-O] Pre-cull off-screen popups before the
                // expensive convertToUINode call. No-op when the LOD
                // package is disabled.
                if (VisibilityLODOpt.isCulled(this.newWorPos.x, this.newWorPos.z)) {
                    if (this.node.active) this.node.active = false;
                    return;
                }
                this.cameraComponent?.convertToUINode(this.newWorPos, this.node.parent, this._curWorPos);
                // [PERF Pkg-F bug fix] See UIWorldElement.updateRendering.
                RenderScaleOpt.CompensateUIVec3(this._curWorPos);
                this.node.setPosition(this._curWorPos);
            }else{
                // [PERF Pkg-O] Same pre-cull for stationary popups.
                if (VisibilityLODOpt.isCulled(this._oriWorPos.x, this._oriWorPos.z)) {
                    if (this.node.active) this.node.active = false;
                    return;
                }
                this.cameraComponent?.convertToUINode(this._oriWorPos, this.node.parent, this._curWorPos);
                // [PERF Pkg-F bug fix] See UIWorldElement.updateRendering.
                RenderScaleOpt.CompensateUIVec3(this._curWorPos);
                this.node.setPosition(this._curWorPos);
            }
        }
    }
}
 
