
import { _decorator, Component, Node, instantiate, Vec3 } from 'cc';
import { UIWorldElement } from './UIWorldElement';
import { UIHpBar } from './UIHpBar';
import proto from '../../../Proto/proto.js';
import { Creature } from './Enities/Creature';
import { DataManager } from '../../Managers/DataManager';
import { PopupType } from './enums/PopupType';
import { UIPopupText } from './UIPopupText';
import { EventManager } from '../Common/Event/EventManager';
import { EventType } from '../Common/Event/EventType';
import { PoolManager } from '../../Managers/PoolManager';
import { UIDrops } from './UI/Drop/UIDrops';
import { HashMap } from '../../../../Scripts/Utils/HashMap';
const { ccclass, property } = _decorator;

/**
 * 世界元素管理器
 */
@ccclass('UIWorldElementManager')
export class UIWorldElementManager extends Component {
    
    public static Instance:UIWorldElementManager=null;

    @property(Node)
    public hpBarNode:Node;
    @property(Node)
    public popupTextNode:Node;
    @property(Node)
    public dropNode:Node;

    public uiWorldElementMap=new HashMap();
    // [PERF Pkg-C] Parallel ordered list of all live world-UI elements.
    // Replaces `for (let id in uiWorldElementMap.data)` in updateRendering
    // — same determinism + perf reasoning as the creatureMap fix:
    //   - for-in on a Map-being-used-as-plain-object has engine-defined
    //     iteration order
    //   - the new-Array allocation on each .values() call was a per-frame
    //     GC contributor
    // Maintained in lockstep with the existing add/remove paths below.
    private orderedElements: Array<UIWorldElement> = [];

    private idx:number = 1;
    private get ID()
    {
        return this.idx++;
    }

    private Clear(){
        this.uiWorldElementMap.clear();
        this.orderedElements.length = 0;
    }


    onLoad () {
        UIWorldElementManager.Instance=this;
        this.Clear();
        
    }

    start(){
        this.preloadCreated();
    }

    /**
     * 预创建对象的对象池
     */
    private preloadCreated(){
        //创建血条对象池
        PoolManager.instance.preloadPool(this.hpBarNode, 20, this.hpBarNode.name);
        //创建弹字对象池
        PoolManager.instance.preloadPool(this.popupTextNode, 30, this.popupTextNode.name);
        //创建掉落对象池
        PoolManager.instance.preloadPool(this.dropNode, 8, this.dropNode.name);        
    }

    /**
     * 添加生物血条
     * @param owner 生物节点
     * @param creature  生物对象
     */
    public AddCharacterHpBar(owner:Node, creature:Creature){
        // //console.log('AddCharacterHpBar hpBarNode='+this.hpBarNode);
        //创建血条节点
        let hpBarNode2 = PoolManager.instance.getNode(this.hpBarNode, this.node);
        creature.hpBarNode=hpBarNode2;
        //获取血条节点 UIWorldElement、UIHpBar组件
        let uiWorldElement=hpBarNode2.getComponent(UIWorldElement);
        let uiHpBar=hpBarNode2.getComponent(UIHpBar);
        uiWorldElement.Owner=creature;
        uiWorldElement.height=creature.characterDefine.Height; 
        uiWorldElement.type = 1;
        uiHpBar.Owner=creature;

        uiWorldElement.id = this.ID;
        this.uiWorldElementMap.put(uiWorldElement.id, uiWorldElement);
        this.orderedElements.push(uiWorldElement);

    }

    /**
     * 移除生物血条
     * @param creature  生物对象
     */
    public RemoveCharacterHpBar(creature:Creature){
        if(creature.hpBarNode){
            let uiWorldElement = creature.hpBarNode.getComponent(UIWorldElement);
            this.uiWorldElementMap.remove(uiWorldElement.id);
            this._removeFromOrdered(uiWorldElement);

            // creature.hpBarNode.destroy();
            // creature.hpBarNode=null;
            creature.hpBarNode.removeFromParent();  // 将节点从父亲节点移除
            PoolManager.instance.putNode(creature.hpBarNode);  //回收到对象池
        }
    }

    /** [PERF Pkg-C] Linear scan O(n) — n is at most ~58 (20 HP bars + 30
     *  popup-text + 8 drops), and removes are rare (death / despawn /
     *  popup expiry), so this stays trivially cheap. */
    private _removeFromOrdered(el: UIWorldElement): void {
        const arr = this.orderedElements;
        for (let i = 0; i < arr.length; i++) {
            if (arr[i] === el) { arr.splice(i, 1); return; }
        }
    }


    /**
     * 显示弹字
     * @param type 
     * @param creature 
     * @param damage 
     * @param isCrit 
     * @param costTime
     */
    public ShowPopupText(type:PopupType, creature:Creature, text: string, isCrit:boolean = false, costTime:number=1.5, caster?: Creature, damageType?: string)
    {
        // if (type != PopupType.Damage || !isCrit) {
        //     return;
        // }
        let goPopup = PoolManager.instance.getNode(this.popupTextNode, this.node);

        let uiPopupText = goPopup.getComponent(UIPopupText);
        uiPopupText.InitPopup(type, text, isCrit, creature, costTime, caster, damageType);

        let uiWorldElement=goPopup.getComponent(UIWorldElement);
        uiWorldElement.Owner = creature;
        uiWorldElement.height = uiPopupText.height; 
        uiWorldElement.isExecute = false;
        uiWorldElement.isExecuteOnce=true;
        uiWorldElement.type = 2;

        uiWorldElement.id = this.ID;
        this.uiWorldElementMap.put(uiWorldElement.id, uiWorldElement);
        this.orderedElements.push(uiWorldElement);

    }

    /**
     * 移除弹字
     */
    public RemovePopupText(uiPopupText:UIPopupText){
        if(uiPopupText){
            let uiWorldElement = uiPopupText.node.getComponent(UIWorldElement);
            this.uiWorldElementMap.remove(uiWorldElement.id);
            this._removeFromOrdered(uiWorldElement);

            uiPopupText.node.removeFromParent();  // 将节点从父亲节点移除
            EventManager.Instance.removeAll(uiWorldElement);
            PoolManager.instance.putNode(uiPopupText.node);  //回收到对象池
            // uiPopupText.node.destroy();
        }
    }

    /**
     * 显示掉落
     * @param creature 
     * @param text 
     */
     public ShowDrops(creature:Creature, itemId:number, count:number, target:Creature, isZhugongFlag:boolean = false):UIDrops
     {
         let dropsNode = PoolManager.instance.getNode(this.dropNode, this.node);

         let uiDrops = dropsNode.getComponent(UIDrops);
         uiDrops.init(creature, itemId, count, target, isZhugongFlag);

         let uiWorldElement=dropsNode.getComponent(UIWorldElement);
         uiWorldElement.Owner = creature;
         uiWorldElement.height = uiDrops.height; 
         uiWorldElement.isExecute = false;
         uiWorldElement.isExecuteOnce=true;
         uiWorldElement.type = 3;
 
         uiWorldElement.id = this.ID;
         this.uiWorldElementMap.put(uiWorldElement.id, uiWorldElement);
         this.orderedElements.push(uiWorldElement);

         return uiDrops;
     }

    /**
     * 移除掉落
     */
    public RemoveDrops(uiDrops:UIDrops){
      try{
        if(uiDrops){
          let uiWorldElement = uiDrops.node.getComponent(UIWorldElement);
          this.uiWorldElementMap.remove(uiWorldElement.id);
          this._removeFromOrdered(uiWorldElement);

          uiDrops.node.removeFromParent();  // 将节点从父亲节点移除
          EventManager.Instance.removeAll(uiWorldElement);
          PoolManager.instance.putNode(uiDrops.node);  //回收到对象池
        }
      } catch(e) {
        console.error(e)
      }
    }


    public updateRendering(){
        // [PERF Pkg-C] Walk the ordered list directly — replaces the
        // legacy for-in over uiWorldElementMap.data (Map-as-plain-object,
        // engine-defined iteration order, and a per-call HashMap.get()
        // round-trip).  Same iteration order on every client.
        const arr = this.orderedElements;
        for (let i = 0; i < arr.length; i++) {
            arr[i].updateRendering();
        }
    }

    onDestroy(){
        this.Clear();
    }
}

