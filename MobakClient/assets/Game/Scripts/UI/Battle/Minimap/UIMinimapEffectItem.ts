
import { _decorator, Component, Node, UITransform, Rect, instantiate, MeshRenderer, Vec3, ParticleSystem2D } from 'cc';
import { PoolManager } from '../../../Managers/PoolManager';
import { MathUtil } from '../../../Utils/MathUtil';
import { BattleData } from '../Utils/BattleData';
import { BattleGlobal } from '../Utils/BattleGlobal';
const { ccclass, property } = _decorator;

/**
 * 小地图特效元素
 */
@ccclass('UIMinimapEffectItem')
export class UIMinimapEffectItem extends Component {
 
    private endFrameId:number = -1;  //结束帧
    public parentNode:Node;   //父节点

    onEnable(){
        this.endFrameId = BattleData.executeFrameId + BattleGlobal.minimapTakeEffectFrameCount;
        if(this.parentNode){
            this.node.setPosition(this.parentNode.position);   
        }
    }


    update(dt:number){
        if(this.parentNode){
          this.node.setPosition(this.parentNode.position);   
        }
        if(BattleData.executeFrameId >= this.endFrameId){  //结束播放粒子
            this.node.removeFromParent();   
            // let particle = this.node.getComponent(ParticleSystem2D);
            // particle.resetSystem();
            this.node.active = false;
            PoolManager.instance.putNode(this.node);  //回收到对象池
        }
    }
}