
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

    private idx:number = 1;
    private get ID()
    {
        return this.idx++; 
    }

    private Clear(){
        this.uiWorldElementMap.clear();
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

    }

    /**
     * 移除生物血条
     * @param creature  生物对象
     */
    public RemoveCharacterHpBar(creature:Creature){
        if(creature.hpBarNode){
            let uiWorldElement = creature.hpBarNode.getComponent(UIWorldElement);
            this.uiWorldElementMap.remove(uiWorldElement.id);

            // creature.hpBarNode.destroy();
            // creature.hpBarNode=null;
            creature.hpBarNode.removeFromParent();  // 将节点从父亲节点移除
            PoolManager.instance.putNode(creature.hpBarNode);  //回收到对象池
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

    }

    /**
     * 移除弹字
     */
    public RemovePopupText(uiPopupText:UIPopupText){
        if(uiPopupText){
            let uiWorldElement = uiPopupText.node.getComponent(UIWorldElement);
            this.uiWorldElementMap.remove(uiWorldElement.id);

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
  
          uiDrops.node.removeFromParent();  // 将节点从父亲节点移除
          EventManager.Instance.removeAll(uiWorldElement);
          PoolManager.instance.putNode(uiDrops.node);  //回收到对象池
        }
      } catch(e) {
        console.error(e)
      }
    }


    public updateRendering(){
        if(!this.uiWorldElementMap){
            return;
        }
        let uiWorldElementData = this.uiWorldElementMap.data;
        for(let id in uiWorldElementData){
            let uiWorldElement = this.uiWorldElementMap.get(id) as UIWorldElement;
            uiWorldElement.updateRendering();
        }
    }

    onDestroy(){
        this.Clear();
    }
}

