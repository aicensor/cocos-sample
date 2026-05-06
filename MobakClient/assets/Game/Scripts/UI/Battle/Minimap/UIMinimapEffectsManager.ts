
import { _decorator, Component, Node, UITransform, Rect, instantiate, MeshRenderer, Vec3, PhysicsSystem2D, ParticleSystem2D } from 'cc';
import { PoolManager } from '../../../Managers/PoolManager';
import { UIMinimapEffectItem } from './UIMinimapEffectItem';
const { ccclass, property } = _decorator;

/**
 * 小地图特效管理器
 */
@ccclass('UIMinimapEffectsManager')
export class UIMinimapEffectsManager extends Component {

    public static Instance:UIMinimapEffectsManager=null;

    @property([Node])
    private effects:Array<Node> = [];    //特效节点集合

    onLoad () {
        UIMinimapEffectsManager.Instance=this;
        for(let node of this.effects){
          node.active = false;
        }
    }

    /**
     * 小地图特效播放 
     * @param idnex 类型索引 0、大怪出现特效  1、其它特效  2、集合特效  3、保护特效  4、击杀特效
     */
    public playEffect(idnex:number, parent:Node){
        let prefab = this.effects[idnex];
        prefab.removeFromParent();
        prefab.active = false;
        
        let newNode = PoolManager.instance.getNode(prefab, this.node, false);
        let uiMinimapEffectItem = newNode.getComponent(UIMinimapEffectItem);
        uiMinimapEffectItem.parentNode = parent;
        newNode.active = true;
        let particle = newNode.getComponent(ParticleSystem2D);
        particle.resetSystem();
      }
  

    


}