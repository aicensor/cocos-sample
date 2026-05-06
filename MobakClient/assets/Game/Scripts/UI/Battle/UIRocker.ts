import { _decorator, Component, Node, instantiate, input, Input, Vec2, Vec3, game, v3, UITransform, math, view, Size } from 'cc';
import { MathUtil } from '../../Utils/MathUtil';
import { BattleManager } from './Managers/BattleManager';
import { OptType } from './enums/OptType';
import { TeamType2 } from './enums/TeamType2';
import { BattleData } from './Utils/BattleData';
import { BattleGlobal } from './Utils/BattleGlobal';
import { EventManager } from '../Common/Event/EventManager';
import { EventType } from '../Common/Event/EventType';
const { ccclass, property } = _decorator;

/**
 * 摇杆操作
 */
@ccclass('UIRocker')
export class UIRocker extends Component {

    @property(Node)
    public MoveFront:Node=null;
    @property(Node)
    public MoveDir:Node=null;

    private startMoveVec2 = new Vec2();   //开始移动点位置
    private currentMoveVec2 = new Vec2();   //当前移动点位置
    private moveVec3=new Vec3();  //移动位置
    private bgRadius:number=0;  //背景半径
    private isTouchDown:boolean=false;  //是否按下
    private startBgX:number=0;
    private startBgY:number=0;
    private startFrontX:number=0;
    private startFrontY:number=0;
    private moveFrontRadius:number=0;  //小按钮半径
    private dirRadius:number = 0; //方向半径
    private currentSize:Size = new Size();


    start(){
        input.on(Input.EventType.TOUCH_MOVE, this.OnTouchMove, this)
        input.on(Input.EventType.TOUCH_END, this.OnTouchEnd, this)
        this.startBgX=this.startMoveVec2.x=this.node.worldPosition.x;
        this.startBgY=this.startMoveVec2.y=this.node.worldPosition.y;

        this.startFrontX=this.MoveFront.position.x;
        this.startFrontY=this.MoveFront.position.y;

        let bgRect=this.node.getComponent(UITransform).getBoundingBox();   //背景矩形
        this.bgRadius=bgRect.w/2;  //背景半径

        let moveFrontRect = this.MoveFront.getComponent(UITransform).getBoundingBox();   //小按钮矩形
        this.moveFrontRadius = moveFrontRect.w / 2; //小按钮半径
        this.MoveDir.active = false;

        this.dirRadius = this.MoveDir.position.x;
        this.currentSize = view.getVisibleSize();
        EventManager.Instance.addListener(EventType.OnMyDeathUI, this.OnMyDeathUI, this)
    }

    private touchTempVec2 = new Vec2();
    /** 
     * 摇杆开始移动
     */
    OnTouchMove(e) {    
        e.getUIStartLocation(this.touchTempVec2);  //开始移动点
        if (this.touchTempVec2.x < this.currentSize.width * 0.5) {  //屏幕左边50%滑动有效
            this.startMoveVec2.set(this.touchTempVec2.x, this.touchTempVec2.y);
            // //console.log('UIRocker OnTouchMove startMoveVec2=',this.startMoveVec2,'，canvas width='+game.canvas.width+'，currentSize width='+this.currentSize.width)
            e.getUILocation(this.currentMoveVec2);  //当前移动点
            this.isTouchDown=true;
        }        
    }
    
    /**
     * 摇杆按下
     */
    TouchDown(){
        let radiusMaxLen = this.bgRadius - this.moveFrontRadius; //圆范围内最大距离
            //计算圆心到移动点位置
            let len=MathUtil.GetDistance(this.node.worldPosition.x, this.node.worldPosition.y, this.currentMoveVec2.x, this.currentMoveVec2.y);
            // //console.log(len+'==='+this.bgRadius)
            if(len <= radiusMaxLen){  //圆范围内
                this.moveVec3.x=this.currentMoveVec2.x;
                this.moveVec3.y=this.currentMoveVec2.y;
                this.moveVec3.z=0;
                this.MoveFront.setWorldPosition(this.moveVec3);
            }else{  //圆范围外，求圆上点位置
                let xLen=this.currentMoveVec2.x-this.startMoveVec2.x;
                let yLen=this.currentMoveVec2.y-this.startMoveVec2.y;
                let yuanX= xLen / len * radiusMaxLen;  //圆上x轴
                let yuanY= yLen / len * radiusMaxLen;  //圆上y轴

                this.moveVec3.x=yuanX;
                this.moveVec3.y=yuanY;
                this.moveVec3.z=0;
                this.MoveFront.setPosition(this.moveVec3);
            }

            let degree = MathUtil.GetAngle(this.currentMoveVec2.y-this.startMoveVec2.y, this.currentMoveVec2.x-this.startMoveVec2.x);
            
            //摇杆方向显示
            let xLen=this.currentMoveVec2.x-this.startMoveVec2.x;
            let yLen=this.currentMoveVec2.y-this.startMoveVec2.y;
            let yuanX= xLen / len * this.dirRadius;  //圆上x轴
            let yuanY= yLen / len * this.dirRadius;  //圆上y轴
            if(xLen == 0 || yLen == 0){
                return;
            }

            let currentCharacter = BattleManager.Instance.currentCharacter;
            if(!currentCharacter){
                return;
            }

            if(currentCharacter.teamType2 == TeamType2.Blue){  //蓝队
                degree = 180 - degree;
            }else{
                degree = 180 - degree;

                // degree = -degree;
            }
            
            // //console.log('UIRocker degree='+degree+'，xLen='+xLen+'，yLen='+yLen+'，len='+len)
            this.MoveDir.setPosition(yuanX, yuanY, 0);
            this.MoveDir.setRotationFromEuler(0, 0, BattleGlobal.AngleRangeHandle(currentCharacter.teamType2 == TeamType2.Blue ? degree - 90 : degree - 90));
            this.MoveDir.active = true;
            console.log("UIRocker.OnTouchDown(): dirDegree = ", degree);
            // //console.log('degree='+degree)
            //封装操作
            if(!BattleData.frameHandle.opt || BattleData.frameHandle.opt==OptType.Rocker){
                BattleData.frameHandle.opt=OptType.Rocker;
                BattleData.frameHandle.optValue1= BattleGlobal.AngleHandle(degree);  //角度
            }
    }

    /**
     * 摇杆结束移动
     */
    OnTouchEnd(e){
      try{  
        if(e){
            e.getUIStartLocation(this.touchTempVec2);  //开始移动点
            if (this.touchTempVec2.x < this.currentSize.width * 0.5) {  //屏幕左边50%滑动有效
            }else{
                return;
            }
        }
        // if(this.isTouchDown){
        //     BattleData.frameHandle.opt=OptType.Up;
        // }
        this.MoveDir.active = false;
        this.isTouchDown=false;
        this.startMoveVec2.x = this.startBgX;
        this.startMoveVec2.y = this.startBgY;
        this.moveVec3.x=this.startFrontX;
        this.moveVec3.y=this.startFrontY;
        this.moveVec3.z=0;
        this.MoveFront.setPosition(this.moveVec3);
        //更新摇杆点击位置
        this.node.setWorldPosition(this.startBgX, this.startBgY, 0);
      }catch(e){
        console.error(e);
      }
    }

    update(){
        if(this.isTouchDown){
            this.TouchDown();
            //更新摇杆点击位置
            this.node.setWorldPosition(this.startMoveVec2.x, this.startMoveVec2.y, 0);
        }
    }

    private OnMyDeathUI(){
        //console.log('OnMyDeathUI======')
        this.OnTouchEnd(undefined);
    }

    onDestroy() {
        EventManager.Instance.removeAll(this);
    }
}