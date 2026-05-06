
import { _decorator, Component, Node, Prefab, instantiate, Button, game, random, Label } from 'cc';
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
import { BattleGlobal } from '../Battle/Utils/BattleGlobal';
import { BattleData } from '../Battle/Utils/BattleData';
import { BattleManager } from '../Battle/Managers/BattleManager';
import { BattleItemDefine } from '../../Data/BattleItemDefine';
import { UIBattleShopItem } from './UIBattleShopItem';
import { UIBattleShopItemDetail } from './UIBattleShopItemDetail';
import { RandomUtil } from '../Battle/Utils/RandomUtil';
import { ItemGraph2 } from './UIBattleItemGraph2';
import { TipsManager } from '../TipsManager';
import { UserService } from '../../Services/UserService';
const { ccclass, property } = _decorator;

@ccclass('UIBattleShop')
export class UIBattleShop extends UIWindow {

    @property(List)
    private shopList = null as unknown as List;
    @property(TabView)
    public tab: TabView = null as unknown as TabView;
    @property(ListView)
    public listMain: ListView = null as unknown as ListView;
    @property(UIBattleShopItemDetail)
    public uiBattleShopItemDetail = null as unknown as UIBattleShopItemDetail;
    @property(ItemGraph2)
    public uiItemGraph = null as unknown as ItemGraph2;
    @property(Button)
    public buyButton = null as unknown as Button;  //购买按钮
    
    @property(Button)
    public preBuyButton = null as unknown as Button;  //购买按钮
    @property(Label)
    public buttonStateLabel: Label;
    @property(Label)
    public buttonPriceValueLabel: Label;
    @property(Label)
    public userCoin:Label;
    public selectedIndex: number = 0;
    public selectedItemId: any = 0;
    public isPurchasedItem: boolean;
    public buttonPriceValue : number;
    private index: number = 0;  //选择索引

    private uiBattleShopItem: UIBattleShopItem = null as unknown as UIBattleShopItem;
    private shopItemList: Array<BattleItemDefine> = [];

    private updateCoinTimer: any;

    private coin: number = 0;

    private updateIndex : number = 0;

    onLoad() {
        this.tab.owner = this;
        this.listMain.owner = this;
        this.listMain.isAddScene = false;
    }

    onEnable() {
        EventManager.Instance.addListener(EventType.TabView_OnTabSelect, this.OnTabSelect, this);
        // EventManager.Instance.addListener(EventType.ListView_OnItemSelected, this.OnItemSelected, this);
        EventManager.Instance.addListener(EventType.OnItemBuy_UI, this.OnItemBuyUI, this);
        // EventManager.Instance.addListener(EventType.OnBattleItemsRefreshUI, this.RefreshUI, this);
        EventManager.Instance.addListener(EventType.OnBattleItemClick, this.OnBattleItemClick, this);
        EventManager.Instance.addListener(EventType.OnBattleItemsRefreshUI, this.OnBattleItemsRefreshUI, this);

        this.RefreshUI();
        if (BattleManager.Instance.uiDieInBattle.isShow()) {
            BattleManager.Instance.uiDieInBattle.removeTouchEvent();
        }
        BattleManager.Instance.currentCharacter.ItemMgr.RefreshUI();
        // this.updateCoinTimer = setInterval(() => {
        //     let randomCoin = RandomUtil.limitBattle(3, 5);
        //     this.coin += randomCoin;
        //     // BattleManager.Instance.currentCharacter.user.coin += randomCoin;
        //     this.userCoin.string = Math.floor(this.coin) + '';
        // }, 1000);
    }
    
    update(dt : number) {
        if (this.updateIndex++ % 10 == 0)  {
            this.userCoin.string = UserService.Instance.numformat(Math.ceil(BattleManager.Instance.currentCharacter.CoinMgr.getCoin())) + '';
        }
    }

    OnBattleItemClick(param : any) {
        let clickedItemId = param[1];
        this.selectedItemId = clickedItemId;
        this.isPurchasedItem = param[3];
        this.buyButton.node.active = true;
        this.preBuyButton.node.active = true;
        if (this.isPurchasedItem) {
            this.buttonStateLabel.string = 'AA';
            this.buttonPriceValue = DataManager.Instance.battleItems[clickedItemId].SellPrice;
            this.buttonPriceValueLabel.string = this.buttonPriceValue + '';
        } else {
            this.buttonStateLabel.string = 'AA'
            this.buttonPriceValue = param[4];
            this.buttonPriceValueLabel.string = this.buttonPriceValue + '';
        }
    }

    OnBattleItemsRefreshUI() {
        this.buyButton.node.active = false;
        this.preBuyButton.node.active = false;
    }

    // private OnItemSelected(param: any) {
    //     this.uiBattleShopItem = param[0] as UIBattleShopItem;
    //     if (this.uiBattleShopItem.battleItemDefine) {
    //         this.uiBattleShopItemDetail.node.active = true;
    //         this.uiItemGraph.node.active = true;
    //         this.uiItemGraph.DrawItemTree(this.uiBattleShopItem.battleItemDefine.ID);
    //     } else {
    //         this.uiBattleShopItemDetail.node.active = false;
    //         this.uiItemGraph.node.active = false;

    //     }
    //     console.log('battle shop - OnItemSelected=' + this.uiBattleShopItem.battleItemDefine.ID);
    // }

    /**
     * 点击购买
     */
    public async OnClickBuy() {
        // if (!this.uiBattleShopItem || !this.uiBattleShopItem.battleItemDefine) {
        if (this.selectedItemId == 0) {
            MessageBox.Show("AAAAA AAA AAAAAA.", "AAAA");
            return;
        }
        if (this.isPurchasedItem) {
            BattleManager.Instance.currentCharacter.ItemMgr.trySellItem(this.selectedItemId);
        } else {
            BattleManager.Instance.currentCharacter.ItemMgr.tryBuyItem(this.selectedItemId);
            this.uiBattleShopItemDetail.node.active = false;
        }

        // let confirmObj = await MessageItemBox.Show("AA", this.uiShopItem.itemDefine);
        // let this_ = this;
        // EventManager.Instance.addListener(EventType.UIMessageItemBox_OnClickYes, function () {
        //     let count = parseInt(confirmObj.input.string);
        //     ItemService.Instance.SendItemBuy(this_.index + 1, itemDefine.ID, count);
        // }, confirmObj);
    }

    public async OnClickPrebuy() {
        // TipsManager.Instance.showTips('AAAA AAAA.');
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
        console.log('battle shop - OnTabSelect index=' + this.index)
        this.RefreshUI();
    }


    /**
     * 初始化商店
     */
    public async InitShop() {
        console.log('battle shop - init shop');
        this.shopItemList = [];
        // let shopItems = DataManager.Instance.battleItems[this.index + 1];
        // console.log("battle shop - shopItems", shopItems);
        // if (!shopItems || Object.keys(shopItems).length < 1) {
        //     this.uiShopDetailItem.node.active = false;
        // } else {
            this.uiBattleShopItemDetail.node.active = false;
            let shopItems = DataManager.Instance.battleItems;
            let i = 0;
            for (let key in shopItems) {
                let shopItem = shopItems[key];
                if (shopItem.Type == this.index) {
                    this.shopItemList.push(shopItem);
                    i++;
                }
                // if (shopItem.Status > 0) {
                // }
            }
        // }
        console.log('battle shop - uiShopDetailItem.node.active = ', this.uiBattleShopItemDetail.node.active);
        this.shopList.numItems = i;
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
        let uiBattleShopItem = node.getComponent(UIBattleShopItem);
        // uiBattleShopItem.itemDefine = null;
        this.listMain.AddItem(node, uiBattleShopItem as ListViewItem);
        await uiBattleShopItem?.SetItemInfo(this.shopItemList[index], this.uiBattleShopItemDetail, this.shopItemList[index].ID == this.selectedItemId, index, this);
        // //console.log('OnShopListRender index='+index+'，name='+uiShopItem.itemDefine.Name)
    }

    public hide(): void { 
        this.node.active = false; 
        if (BattleManager.Instance.uiDieInBattle.isShow()) {
            BattleManager.Instance.uiDieInBattle.addTouchEvent();
        }
    }

    public close() {
        // if (this.updateCoinTimer) clearInterval(this.updateCoinTimer);
    }

    public isShow() {
        return this.node.active;
    }

    onDestroy() {
        //console.log('onDestroy')
        this.listMain.removeListener();
        // this.updateCoinTimer.clear();
        if (this.updateCoinTimer) clearInterval(this.updateCoinTimer);
        EventManager.Instance.removeAll(this);
    }

}
