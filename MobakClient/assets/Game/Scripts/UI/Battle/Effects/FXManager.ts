import { _decorator, instantiate, Node, Component, Vec3, AnimationComponent, Prefab, UITransform, Vec2 } from 'cc';
import { EffectController } from './EffectController';
import { EffectType } from './EffectType';
import { BattleManager } from '../Managers/BattleManager';
import { BattleGlobal } from '../Utils/BattleGlobal';
import { PoolManager } from '../../../Managers/PoolManager';
import { HashMap } from '../../../../../Scripts/Utils/HashMap';
const { ccclass, property } = _decorator;

@ccclass('FXManager')
export class FXManager extends Component{

    @property([Prefab])
    public prefabs=new Array<Prefab>();
    //key=>name  value=>node
    private Effects = new HashMap();

    public static Instance:FXManager=null;

    onLoad () {
        FXManager.Instance=this;
        console.log('FXManager Instance')
    }

    public start()
    {
        // FXManager.Instance=this;
        // console.log('FXManager Instance')
        this.Effects.clear();
        for(let i = 0; i < this.prefabs.length; i++)
        {
            let rootNode = this.prefabs[i].data;
            rootNode.active=false;
            this.Effects.put(rootNode.name, rootNode);

            //创建对象池
            PoolManager.instance.preloadPool(rootNode, 2, rootNode.name);
            
            // console.log('FXManager createPool name='+rootNode.name)
        }

    }

    public CreateEffect(name:string):EffectController
    {
            console.log('FXManager CreateEffect：'+name)
            //获取对象实例
            let go = PoolManager.instance.getNode2(name);
            if(go){
                BattleManager.Instance.AllBattleEffectsNode.addChild(go);
                return go.getComponent(EffectController);
            }
        return null;
    }

    public CreateEffect2(name:string, pos:Vec3, parentNode?:Node):Node
    {
            // console.log('FXManager CreateEffect2：'+name)
            //获取对象实例
            if(parentNode && parentNode.children.length > 0){  //父节点已存在特效，则用之前的特效
              let go = parentNode.children[0];
              go.worldPosition = pos;
              return go;
            }else{
                let go = PoolManager.instance.getNode2(name);
                if(go){
                    if(parentNode){
                        parentNode.addChild(go);
                    }else{
                        BattleManager.Instance.AllBattleEffectsNode.addChild(go);
                    }
                    go.worldPosition = pos;
                    return go;
                }
            }
        return null;
    }
 
    public PlayEffect(type:EffectType,  name:string, target:Node, pos:Vec3, duration:number)
    {
        let effect = this.CreateEffect(name);
        if (!effect)
        {
            console.log("Effect:{0} not found.", name);
            return;
        }
        effect.Init(type, this.node, target, pos, duration);
        console.log('***BattleManager PlayEffect***');
        BattleGlobal.playParticleEffect(effect.node);
    }

	public PlayEffect2(name:string, pos:Vec3, parentNode?:Node):Node
    {
        let effectNode = this.CreateEffect2(name, pos, parentNode);
        if (!effectNode)
        {
            console.log("effectNode:{0} not found.", name);
            return null;
        }
        console.log('***BattleManager PlayEffect 2***');
        BattleGlobal.playParticleEffect(effectNode);
        return effectNode;
    }

    public PlayEffect3(name:string, parentNode:Node):Node{
        //debugger
        let effectNode = PoolManager.instance.getNode2(name);
        if(effectNode){
            parentNode.addChild(effectNode);
            console.log('***BattleManager PlayEffect 3***' + name);
            BattleGlobal.playParticleEffect(effectNode);
        }
        return effectNode;
    }

    /**
     * 回收粒子节点
     */
    public recoveryNode(node:Node){
        if(!node){
            return;
        }
        node.active = false;
        node.removeFromParent();  // 将节点从父亲节点移除
        PoolManager.instance.putNode(node);  //回收到对象池
    } 
    
}