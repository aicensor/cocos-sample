import { _decorator, Component, Node, Sprite, Label, SpriteFrame, tween, UITransform, Vec3, CameraComponent } from 'cc';
import { ItemDefine } from '../../../../Data/ItemDefine';
import { DataManager } from '../../../../Managers/DataManager';
import { MathUtil } from '../../../../Utils/MathUtil';
import { Creature } from '../../Enities/Creature';
import { BattleManager } from '../../Managers/BattleManager';
import { BattleSoundTipsManager } from '../../Managers/BattleSoundTipsManager';
import { UIWorldElementManager } from '../../UIWorldElementManager';
import { BattleGlobal } from '../../Utils/BattleGlobal';
import { LogicRenderConvert } from '../../Utils/LogicRenderConvert';
import { RandomUtil } from '../../Utils/RandomUtil';
import { SoundDefine } from '../../../../../../Scripts/Sound/SoundDefine';
import { Constant } from '../../../../../../Scripts/Utils/Constant';
import { LoadResUtil } from '../../../../../../Scripts/Utils/LoadResUtil';
import { RenderScaleOpt } from '../../Utils/RenderScaleOpt';
import { VisibilityLODOpt } from '../../Utils/VisibilityLODOpt';
const { ccclass, property } = _decorator;

@ccclass('UIDrops')
export class UIDrops extends Component {

  @property(Sprite)
  public icon: Sprite = null;  //图片
  @property(Label)
  public desc: Label = null;  //描述
  @property(Sprite)
  public iconZhuGong: Sprite = null;  //图片 助攻
  @property(Label)
  public descZhuGong: Label = null;  //描述 助攻
  @property(Sprite)
  public zhuGong: Sprite = null;  //助攻图标

  @property(CameraComponent)
  private cameraComponent: CameraComponent;

  private owner:Creature = null;
  private _targetPos: Vec3 = new Vec3(0, 0, 0);//目标位置
  private _costTime: number = 1;//缓动所需时间
  private _oriWorPos: Vec3 = new Vec3();//初始位置
  private _curWorPos: Vec3 = new Vec3();//当前位置
  
  private _isChangePos: boolean = false;//是否改变位置
  private target:Creature = null; //目标
  private itemDefine:ItemDefine;
  private isFollowOwner:boolean = false;  //是否跟随主角
  public height:number = 0;

  start() {

  }

  public init(owner:Creature, itemId: number, count: number, target:Creature, isZhugongFlag:boolean = false) {
    this.owner = owner;
    // //console.log('owner pos=', ownerParentWorldPosition, 'owner height='+height+'，target pos=', this.ownerParentWorldPosition, '，target height='+this.height)
    this.target = target;
    this._isChangePos = false;
    this.isFollowOwner = false;
    this.itemDefine = DataManager.Instance.items[itemId];
    this.node.setScale(1, 1, 1);    
    //子节点先全部隐藏
    let arrChildren = this.node.children;
        arrChildren.forEach((item) => {
            item.active = false;
        })
    if(isZhugongFlag){ //助攻
      if (this.itemDefine.Icon) {
        this.iconZhuGong.spriteFrame = LoadResUtil.getPictures(this.itemDefine.Icon);
      }
      this.descZhuGong.string = '+' + count;
      // this.iconZhuGong.node.active = this.descZhuGong.node.active = this.zhuGong.node.active = true;      // iro hide punch zhugong icon 
      this.iconZhuGong.node.active = this.descZhuGong.node.active = true;      // iro hide punch zhugong icon 
    }else{  //非助攻
      if (this.itemDefine.Icon) {
        this.icon.spriteFrame = LoadResUtil.getPictures(this.itemDefine.Icon);
      }
      this.desc.string = '+' + count;
      this.icon.node.active = this.desc.node.active =  true;
    }

    this.startAni();
  }

  /**
   * 开始动画
   */
  private startAni() {
    this._oriWorPos.set(0, 0, 0);
    this.height = this._oriWorPos.y;
    let this_ = this; 
      this.isFollowOwner = true;
      let dropVec2 = BattleGlobal.changeXYAngle(1, 1, this.owner.dropsAngle);
      this.owner.dropsAngle += 40;
      this._targetPos.set(dropVec2.x, this.owner.characterDefine.Height, dropVec2.y);

    this._isChangePos = true;
    
    //完成动画
    setTimeout(function(){
      this_.complete();
    }, this._costTime * 1000)

    if(this.itemDefine.Type != Constant.ItemType.EXPE){  //非经验，播放音效
      BattleSoundTipsManager.Instance.PlaySound(SoundDefine.SFX_DropGet, false, false, 2);
    }
  }

  /**
   * 完成
   */
  private complete() {
    this._isChangePos = false;
    UIWorldElementManager.Instance.RemoveDrops(this);  //移除
  }


  private newWorPos: Vec3 = new Vec3();//新的位置
  update(dt: number) {
    if(this._isChangePos){
        this._oriWorPos.lerp(this._targetPos, 0.1);
        if (this.isFollowOwner) {  //跟随自己
          Vec3.add(this.newWorPos, this._oriWorPos, this.owner.renderPosition);
        }else{
          this.newWorPos.set(this._oriWorPos);
        }
      // [PERF Pkg-O] Pre-cull off-screen drops before convertToUINode.
      // No-op when VisibilityLODOpt.ENABLED is false.
      if (VisibilityLODOpt.isCulled(this.newWorPos.x, this.newWorPos.z)) {
        if (this.node.active) this.node.active = false;
        return;
      }
      this.cameraComponent?.convertToUINode(this.newWorPos, this.node.parent, this._curWorPos);
      // [PERF Pkg-F bug fix] See UIWorldElement.updateRendering.
      RenderScaleOpt.CompensateUIVec3(this._curWorPos);
      this.node.setPosition(this._curWorPos);
    }
  }

}


