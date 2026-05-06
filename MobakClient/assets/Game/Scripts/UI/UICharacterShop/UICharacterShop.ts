
import { _decorator, Component, Node, Label, Sprite, SpriteFrame, loader, resources, director, Font, Prefab, instantiate, game, Button, find, Layout } from 'cc';
import { MessageBox } from '../Common/MessageBox';
import { UISystemConfig } from '../UISystemConfig';
import { User } from '../../Models/User';
import { DataManager } from '../../Managers/DataManager';
import { TabView } from '../Common/TabView/TabView';
import { EventManager } from '../Common/Event/EventManager';
import { EventType } from '../Common/Event/EventType';
import { CharacterDefine } from '../../Data/CharacterDefine';
import proto from '../../../Proto/proto.js';
import { UICharacterShopItem } from './UICharacterShopItem';
import { ListView } from '../Common/ListView/ListView';
import { ListViewItem } from '../Common/ListView/ListViewItem';
import List from '../Common/ScrollView/List';
import { Util } from '../../Utils/Util';
import { UIWindow } from '../Common/UIWindow';
const { ccclass, property } = _decorator;

/**
 * 英雄商店
 */
@ccclass('UICharacterShop')
export class UICharacterShop extends UIWindow {

    @property(List)
    private characterList = null as unknown as List;
    @property(TabView)
    public tab: TabView = null as unknown as TabView;
    @property(ListView)
    public listMain: ListView = null as unknown as ListView;

    private characterDefineList: Array<CharacterDefine> = [];
    private allDefineList: Array<CharacterDefine> = [];
    private attackDefineList: Array<CharacterDefine> = [];
    private defendDefineList: Array<CharacterDefine> = [];
    private assistDefineList: Array<CharacterDefine> = [];

    private index: number = -1;  //选择索引

    onLoad() {
        this.tab.owner = this;
        this.listMain.owner = this;
        this.listMain.isAddScene = false;
        let charactersMap = DataManager.Instance.characters;
        for (let id in charactersMap) {
            if (parseInt(id) > 1000) {
                continue;
            }
            let define = charactersMap[id];
            this.allDefineList.push(define);
            if(define.Type == 1) {
                this.attackDefineList.push(define);
            } else if(define.Type ==2) {
                this.defendDefineList.push(define);
            } else if(define.Type == 3) {
                this.assistDefineList.push(define);
            }
        }

        if( this.allDefineList.length > 0 ) {
            this.tab.node.children[0].children[0].children[1].getComponent(Label).string = '(' + this.allDefineList.length + ')';
            this.tab.node.children[1].children[0].children[1].getComponent(Label).string = '(' + this.attackDefineList.length + ')';
            this.tab.node.children[2].children[0].children[1].getComponent(Label).string = '(' + this.defendDefineList.length + ')';
            this.tab.node.children[3].children[0].children[1].getComponent(Label).string = '(' + this.assistDefineList.length + ')';
        }

        this.allDefineList.sort((a, b) => {
            return b.IsNew - a.IsNew;
        });

    }

    onEnable() {
        EventManager.Instance.addListener(EventType.TabView_OnTabSelect, this.OnTabSelect, this);
        EventManager.Instance.addListener(EventType.UICharacterSelect_list, this.RefreshUI, this);
        this.RefreshUI();
    }

    // added by vincent at 04/11/2025
    start() {
        
    }


    /**
     * 刷新UI
     */
    public RefreshUI() {
        //console.log('RefreshUI')

        this.ClearList();
        //获取对应索引的英雄
        let charactersMap = DataManager.Instance.characters;
        this.characterDefineList = [];
        this.attackDefineList = [];
        this.defendDefineList = [];
        this.assistDefineList = [];
        for (let id in charactersMap) {
            if (parseInt(id) > 1000) {
                continue;
            }
            let define = charactersMap[id];
            //0 all 1AA 2AA 3AA 4AA
            // if (this.index == 0) {
            //     this.characterDefineList.push(define);
            // } else if (this.index == 1 && this.index == define.Type) {
            //     this.characterDefineList.push(define);
            // } else if (this.index == 2 && this.index == define.Type) {
            //     this.characterDefineList.push(define);
            // } else if (this.index == 3 && this.index == define.Type) {
            //     this.characterDefineList.push(define);
            // } else if (this.index == 4 && this.index == define.Type) {
            //     this.characterDefineList.push(define);
            // }
            this.characterDefineList.push(define);

        }

        this.characterDefineList.sort((a, b) => {
            return b.IsNew - a.IsNew;
        });
        this.characterList.numItems = this.characterDefineList.length;
        // this.characterList.scrollTo(0);

        
    }

    /**
     * 切换选择
     * @param param 索引
     */
    private OnTabSelect(param: any) {
        let index = param[0];
        if (this.index == index) {
            return;
        }
        this.index = index;
        // //console.log('OnTabSelect index=' + this.index, this)
        this.RefreshUI();
    }

    private ClearList(): void {
        this.listMain.RemoveAll();
    }


    /**
    * 英雄列表渲染
    * @param node
    * @param index 
    */
    OnCharacterListRender(node: Node, index: number) {
        let uiCharacterShopItem = node.getComponent(UICharacterShopItem);
        this.listMain.AddItem(node, uiCharacterShopItem as ListViewItem);
        uiCharacterShopItem?.SetItemInfo(this.characterDefineList[index]);
    }

    onDestroy() {
        //console.log('onDestroy')
        EventManager.Instance.removeAll(this);
    }

}
