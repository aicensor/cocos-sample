
import { _decorator, Component, Node, Prefab, instantiate, Touch, Sprite, input, Input, EventTouch, EventMouse, Label } from 'cc';
import { UIWindow } from '../../Common/UIWindow';
import { User } from '../../../Models/User';
import proto from '../../../../Proto/proto.js';
import { EventManager } from '../../Common/Event/EventManager';
import { ListView } from '../../Common/ListView/ListView';
import { UIZhenWangTjItem } from './UIZhenWangTjItem';
import { ListViewItem } from '../../Common/ListView/ListViewItem';
import { EventType } from '../../Common/Event/EventType';
import { MessageBox, MessageBoxType } from "../../Common/MessageBox";
import { ItemService } from '../../../Services/ItemService';
import { InputBox } from '../../Common/InputBox';
import { Validate } from '../../../Utils/Validate';
import { ItemManager } from '../../../Managers/ItemManager';
import List from '../../Common/ScrollView/List';
import { UIInputBox } from '../../Common/UIInputBox';
import { Util } from '../../../Utils/Util';
import { BattleManager } from '../Managers/BattleManager';
import { Attacker } from '../Models/Attacker';
import { AttackerVo } from '../Vo/AttackerVo';
import { UserService } from '../../../Services/UserService';
const { ccclass, property } = _decorator;

@ccclass('UIZhenWangTj')
export class UIZhenWangTj extends UIWindow {

    @property(List)
    private zhenWangTjList:List = null;
    @property(ListView)
    public listMain: ListView = null;
    @property(Label)
    public time: Label = null;
    @property(Label)
    public sumDamage: Label = null;
    
    public attackerVoList = new Array<AttackerVo>();

    onEnable() {
        this.listMain.owner = this;
        this.listMain.isAddScene = false;
        this.RefreshUI();
    }

    public RefreshUI() {
        this.ClearList();
        this.Init();
    }

    /**
     * 初始化
     */
    public Init() {
        let currentCharacter = BattleManager.Instance.currentCharacter;
        let attackerMgr = currentCharacter.AttackerMgr;
        
        this.sumDamage.string = UserService.Instance.numformat(attackerMgr.sumDamage);
        this.time.string = attackerMgr.maxTime+'';

        this.attackerVoList = attackerMgr.attackerVoList;
        this.zhenWangTjList.numItems = this.attackerVoList ? this.attackerVoList.length : 0;
        this.zhenWangTjList.scrollTo(0);
    }

    private ClearList(): void {
        this.listMain.RemoveAll();
    }



    /**
    * 列表渲染
    * @param node
    * @param index 
    */
    async OnListRender(node: Node, index: number) {
        let uiZhenWangTjItem = node.getComponent(UIZhenWangTjItem);
        this.listMain.AddItem(node, uiZhenWangTjItem as ListViewItem);
        await uiZhenWangTjItem?.SetItemInfo(this.attackerVoList[index], this);
    }



    onDestroy() {
        //console.log('onDestroy')
        this.listMain.removeListener();
        EventManager.Instance.removeAll(this);
    }

}
