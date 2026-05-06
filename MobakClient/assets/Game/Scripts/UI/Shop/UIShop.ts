
import { _decorator, Component, Node, Prefab, instantiate, Button, game } from 'cc';
import { UIWindow } from '../Common/UIWindow';
import { User } from '../../Models/User';
import { EventManager } from '../Common/Event/EventManager';
import { ListView } from '../Common/ListView/ListView';
import { UIShopItem } from './UIShopItem';
import { ListViewItem } from '../Common/ListView/ListViewItem';
import { UIShopDetailItem } from './UIShopDetailItem';
import { EventType } from '../Common/Event/EventType';
import { TabView } from '../Common/TabView/TabView';
import { DataManager } from '../../Managers/DataManager';
import { MessageBox, MessageBoxType } from '../Common/MessageBox';
import { ItemService } from '../../Services/ItemService';
import List from '../Common/ScrollView/List';
import { ShopItemDefine } from '../../Data/ShopItemDefine';
import { Validate } from '../../Utils/Validate';
import { MessageItemBox } from '../Common/MessageItemBox';
import { UIShowItem } from '../UIShowItem';
import { UIManager } from '../../../../Scripts/UI/Common/UIManager';
const { ccclass, property } = _decorator;

@ccclass('UIShop')
export class UIShop extends UIWindow {

    @property(List)
    private shopList = null as unknown as List;
    @property(TabView)
    public tab: TabView = null as unknown as TabView;
    @property(ListView)
    public listMain: ListView = null as unknown as ListView;
    @property(UIShopDetailItem)
    public uiShopDetailItem = null as unknown as UIShopDetailItem;
    @property(Button)
    public buyButton = null as unknown as Button;  //购买按钮
    public selectedIndex: number = 0;
    private index: number = 0;  //选择索引

    private uiShopItem: UIShopItem = null as unknown as UIShopItem;
    private shopItemList: Array<ShopItemDefine> = [];

    onLoad() {
        this.tab.owner = this;
        this.listMain.owner = this;
        this.listMain.isAddScene = false;
    }

    onEnable() {
        EventManager.Instance.addListener(EventType.TabView_OnTabSelect, this.OnTabSelect, this);
        EventManager.Instance.addListener(EventType.ListView_OnItemSelected, this.OnItemSelected, this);
        EventManager.Instance.addListener(EventType.OnItemBuy_UI, this.OnItemBuyUI, this);
        this.RefreshUI();
    }

    private OnItemSelected(param: any) {
        this.uiShopItem = param[0] as UIShopItem;
        if (this.uiShopItem.itemDefine) {
            this.uiShopDetailItem.node.active = true;
        } else {
            this.uiShopDetailItem.node.active = false;
        }
        //console.log('OnItemSelected=' + this.uiShopItem.itemDefine)
    }

    /**
     * 点击购买
     */
    public async OnClickBuy() {
        if (!this.uiShopItem || !this.uiShopItem.itemDefine) {
            MessageBox.Show("AAAAA AAA AAAAAA.", "AAAA");
            return;
        }
        let itemDefine = this.uiShopItem.itemDefine;

        let confirmObj = await MessageItemBox.Show("AA", this.uiShopItem.itemDefine);
        let this_ = this;
        EventManager.Instance.addListener(EventType.UIMessageItemBox_OnClickYes, function () {
            let count = parseInt(confirmObj.input.string);
            ItemService.Instance.SendItemBuy(this_.index + 1, itemDefine.ID, count);
        }, confirmObj);
    }

    /**
     * 购买成功响应
     * @param param 
     */
    private OnItemBuyUI(param: any) {
        let response = param[0];
        this.onShowItem(response.itemId, response.count);
    }

    //打开道具显示页面
    private async onShowItem(itemId: number, count: number) {
        await UIManager.Instance.show("UIShowItem");
        // UIShowItem.Instance.SetItemInfo(itemId, count);
        let uiShowItem = await UIManager.Instance.show("UIShowItem") as UIShowItem;
        if (uiShowItem) {
            uiShowItem.SetItemInfo(itemId, count);
        }
    }

    public RefreshUI() {
        this.ClearList();
        this.InitShop();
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
        this.selectedIndex = 0;
        //console.log('OnTabSelect index=' + this.index)
        this.RefreshUI();
    }


    /**
     * 初始化商店
     */
    public async InitShop() {
        this.shopItemList = [];
        let shopItems = DataManager.Instance.shopItems[this.index + 1];
        console.log("shopItems", DataManager.Instance.shopItems);
        if (!shopItems || Object.keys(shopItems).length < 1) {
            this.uiShopDetailItem.node.active = false;
        } else {
            this.uiShopDetailItem.node.active = true;
            let i = 0;
            for (let key in shopItems) {
                let shopItem = shopItems[key];
                if (shopItem.Status > 0) {
                    this.shopItemList.push(shopItem);
                    i++;
                }
            }
        }
        this.shopList.numItems = 24;
        this.shopList.scrollTo(0);
    }

    private ClearList(): void {
        this.listMain.RemoveAll();
    }

    /**
    * 商品列表渲染
    * @param node
    * @param index 
    */
    async OnShopListRender(node: Node, index: number) {
        let uiShopItem = node.getComponent(UIShopItem);
        uiShopItem.itemDefine = null;
        this.listMain.AddItem(node, uiShopItem as ListViewItem);
        await uiShopItem?.SetItemInfo(this.shopItemList[index], this.uiShopDetailItem, index == this.selectedIndex, index, this);
        // //console.log('OnShopListRender index='+index+'，name='+uiShopItem.itemDefine.Name)
    }


    onDestroy() {
        //console.log('onDestroy')
        this.listMain.removeListener();
        EventManager.Instance.removeAll(this);
    }

}
