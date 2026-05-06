import { TweenPool } from "./TweenPool";
import { tween, Vec3, Node } from "cc";
import { NetConfig } from "../../../../Network/NetConfig";

export class TweenPosition{
    
    private _tweens = new TweenPool();    
    private _targetPos = new Vec3();

    /**
     * tween更新
     * @param newPos  新坐标 
     * @param node 节点
     * @param posType 坐标类型 1世界坐标  2局部坐标
     * @param time 缓动时间  默认0.1
     * @param epsilon 允许的误差
     */
    public tweenUpdate(newPos:Vec3, node:Node, posType:number = 1, time:number = 0.1, epsilon?: number){
        if (!this._targetPos.equals(newPos, epsilon)) {
            this._targetPos.set(newPos);
            this._tweens.clear();
            if(posType == 1){  //世界坐标
                this._tweens.add(tween(node).to(time,  {worldPosition : this._targetPos } ).start())        
            }else{
                this._tweens.add(tween(node).to(time, {position : this._targetPos } ).start())
            }
        }
    }
}