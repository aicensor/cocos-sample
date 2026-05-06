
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
           let pos = this.worldVec3.add3f(0, this.height, 0);

           
          this.cameraComponent.convertToUINode(pos, this.node.parent, this.uiVec3);
          // this.cameraComponent.camera.update();
          

          if(this.type == 1){  //血条
              this.node.position=this.uiVec3;            
              if(!this.owner.IsShowHpNode || this.currentSize.width / 2 < Math.abs(this.uiVec3.x)){
                this.node.active = false;
              }else{
                this.node.active = true;
              }
          }else if(this.type == 2 || this.type == 3){  //飘字、掉落
            this.node.position=this.uiVec3;
            if(this.currentSize.width / 2 < Math.abs(this.uiVec3.x)){
              this.node.active = false;
            }else{
              this.node.active = true;
            }
          }
          
           //计算元素大小
           let len = Vec3.distance(pos, this.camera.worldPosition);
           let scale=BattleManager.Instance.camCharDis / len ;
           scale=scale > 0.9 ? 0.9 : scale;
           this.node.setScale(scale, scale, scale);
          
          //  if(this.isExecuteOnce){  //只执行一次   
          //   //抛出事件
          //   EventManager.Instance.dispatchObj(EventType.OnWorldElementExecuteOnceSuccess, this);
          // }
        }
    }
}

