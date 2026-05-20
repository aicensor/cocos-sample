
import { _decorator, Component, Node, Camera, v3, Vec3, CameraComponent, game, Sprite, Size, view, UITransform } from 'cc';
import { BattleManager } from './Managers/BattleManager';
import { UIPopupText } from './UIPopupText';
import { EventManager } from '../Common/Event/EventManager';
import { EventType } from '../Common/Event/EventType';
import { MathUtil } from '../../Utils/MathUtil';
import { NetConfig } from '../../Network/NetConfig';
import { Creature } from './Enities/Creature';
import { CreatureType } from './enums/CreatureType';
import { User } from '../../Models/User';
import { TweenPosition } from './Utils/Tween/TweenPosition';
import { BattleGlobal } from './Utils/BattleGlobal';
import { setPositionVec3IfChanged, setUniformScaleIfChanged } from './Utils/TransformOpt';
import { RenderScaleOpt } from './Utils/RenderScaleOpt';
import { VisibilityLODOpt } from './Utils/VisibilityLODOpt';
const { ccclass, property } = _decorator;
/**
 * 世界元素
 */
@ccclass('UIWorldElement')
export class UIWorldElement extends Component {

    public id:number = 0;
    private owner:Creature=null;
    public height:number=2.3;
    @property(Node)
    public camera:Node=null;
    public uiVec3:Vec3=new Vec3();  //ui坐标
    private worldVec3:Vec3=new Vec3();  //世界坐标

    public cameraComponent:CameraComponent=null;
    public isExecuteOnce:boolean = false; //是否只执行一次
    public isExecute:boolean = false; //是否已经执行
    public type:number = 1; //1、 血条  2、飘字  3、掉落
    private currentSize:Size = new Size();


    onLoad () {
      this.currentSize = view.getVisibleSize();
      this.cameraComponent=this.camera.getComponent(CameraComponent);
    }

    public set Owner(owner:Creature){
      this.owner = owner;
    }
    
    updateRendering(){
        if(this.owner && this.cameraComponent){
           if(this.isExecuteOnce && this.isExecute){  //只执行一次，并且已经执行
             return;
           }
            this.isExecute = true;
            this.owner.node.parent.getWorldPosition(this.worldVec3);

           // [PERF Pkg-O] Cheap world-space pre-cull. When the owner is
           // clearly outside the camera frustum's ground projection, skip
           // the expensive convertToUINode + CompensateUIVec3 + screen-rect
           // test below entirely. The shared AABB is refreshed once per
           // frame by UIWorldElementManager.updateRendering(). No-op when
           // VisibilityLODOpt.ENABLED is false. Owner XZ is used because
           // worldVec3.y is about to be mutated by the add3f below.
           if (VisibilityLODOpt.isCulled(this.worldVec3.x, this.worldVec3.z)) {
             if (this.node.active) this.node.active = false;
             return;
           }

           let pos = this.worldVec3.add3f(0, this.height, 0);


          this.cameraComponent.convertToUINode(pos, this.node.parent, this.uiVec3);
          // [PERF Pkg-F bug fix] Under render-scale, Cocos's
          // convertToUINode output is the correct local position
          // multiplied by `scale` — see RenderScaleOpt.CompensateUIVec3
          // for the derivation. One multiply per axis, no-op when
          // Pkg-F is off or scale == 1.0.
          RenderScaleOpt.CompensateUIVec3(this.uiVec3);
          // this.cameraComponent.camera.update();

          // [PERF Pkg-B/C] Off-screen short-circuit. The legacy code set
          // position + scale FIRST, then toggled active — meaning every
          // off-screen frame still fired setPosition + setScale + the
          // resulting invalidateChildren walks. Now we check visibility
          // first; off-screen elements simply deactivate and return
          // without writing to transforms at all.
          // [PERF Pkg-C] Extended to vertical axis: legacy code only
          // tested X. Padding of 1.2× lets things just-off-screen still
          // be active so they can scroll back in smoothly without a
          // pop-on flicker.
          const halfW = this.currentSize.width / 2 * 1.2;
          const halfH = this.currentSize.height / 2 * 1.2;
          let visible: boolean;
          if (this.type == 1) {       // HP bar
              visible = this.owner.IsShowHpNode
                     && halfW >= Math.abs(this.uiVec3.x)
                     && halfH >= Math.abs(this.uiVec3.y);
          } else if (this.type == 2 || this.type == 3) {  // popup text / drop
              visible = halfW >= Math.abs(this.uiVec3.x)
                     && halfH >= Math.abs(this.uiVec3.y);
          } else {
              visible = true;
          }

          if (!visible) {
              if (this.node.active) this.node.active = false;
              return;
          }
          if (!this.node.active) this.node.active = true;

          // [PERF Pkg-B] Memoize position write. A standing creature with
          // a static HP bar has uiVec3 unchanged across frames, so this
          // skips the invalidateChildren walk most of the time.
          setPositionVec3IfChanged(this.node, this.uiVec3);

           //计算元素大小
           let len = Vec3.distance(pos, this.camera.worldPosition);
           let scale=BattleManager.Instance.camCharDis / len ;
           scale=scale > 0.9 ? 0.9 : scale;
           // [PERF Pkg-B] Memoize scale write. Camera distance to a
           // standing creature changes only when the camera moves.
           setUniformScaleIfChanged(this.node, scale);

          //  if(this.isExecuteOnce){  //只执行一次
          //   //抛出事件
          //   EventManager.Instance.dispatchObj(EventType.OnWorldElementExecuteOnceSuccess, this);
          // }
        }
    }
}

