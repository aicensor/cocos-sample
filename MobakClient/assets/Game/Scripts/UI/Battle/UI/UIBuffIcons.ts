import { _decorator, Component, Node, instantiate } from 'cc';
import { Creature } from '../Enities/Creature';
import { EventManager } from '../../Common/Event/EventManager';
import { EventType } from '../../Common/Event/EventType';
import { Buff } from '../Models/Buff';
import { UIBuffItem } from './UIBuffItem';
import { HashMap } from '../../../../../Scripts/Utils/HashMap';
const { ccclass, property } = _decorator;

@ccclass('UIBuffIcons')
export class UIBuffIcons extends Component {

    private owner:Creature;

    @property(Node)
    public prefabBuff:Node;

    private buffs=new HashMap();

    onEnable() {
        this.prefabBuff.active = false;
    }

    onDestroy(){
        this.Clear();	
    }

    public SetOwner(owner:Creature)
    {
        if(this.owner != null && this.owner != owner)
        {
            this.Clear();
        }
        this.owner = owner;
        let this_ = this;
        EventManager.Instance.addListener(EventType.DoAddBuff, function(param:any){
            let buff = param[0] as Buff;
            this_.OnBuffAdd(buff);
        }, owner);
        EventManager.Instance.addListener(EventType.DoRemoveBuff, function(param:any){
            let buff = param[0] as Buff;
            this_.OnBuffRemove(buff);
        }, owner);

        this.InitBuffs();
    }

    private InitBuffs()
    {
        for(var buff of this.owner.BuffMgr.Buffs)
        {
            this.OnBuffAdd(buff);
        }
    }

    private Clear()
    {
        EventManager.Instance.removeAll(this);

        // for(var buff of this.buffs.values())
        // {
        //     (buff as Node).destroy();
        // }
        this.buffs.clear();
    }

    private OnBuffAdd(buff:Buff)
    {
        // //console.log('OnBuffAdd', this.prefabBuff)
        let go = instantiate(this.prefabBuff);
        this.node.addChild(go);
        go.name = buff.Define.ID+'';
        let bi = go.getComponent(UIBuffItem);
        bi.SetItem(buff);
        go.active = true;
        this.buffs.put(buff.BuffID, go);
    }

    private OnBuffRemove(buff:Buff)
    {
        if(!buff){
            return;
        }
        // //console.log('OnBuffRemove BuffID=' + buff.BuffID)
        let go = this.buffs.get(buff.BuffID);
        if(go){
            this.buffs.remove(buff.BuffID);
            (go as Node).destroy();
        }
    }
}


