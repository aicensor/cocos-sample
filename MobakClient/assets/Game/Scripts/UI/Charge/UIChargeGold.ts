import { Label, _decorator, find, sys, Sprite } from 'cc'
import { UIWindow } from '../Common/UIWindow'
import { EventManager } from '../Common/Event/EventManager'
import { User } from '../../Models/User';
import { UserService } from '../../Services/UserService';
import { EventType } from '../Common/Event/EventType';
import { TabView } from '../Common/TabView/TabView';
import { Constant } from 'db://assets/Scripts/Utils/Constant';
import { TipsManager } from '../TipsManager';
import { MessageBox, MessageBoxType } from '../Common/MessageBox';
const { ccclass, property } = _decorator;

@ccclass('UIChargeGold')
export class UIChargeGold extends UIWindow {

    @property(Label)
    private mCoinAmountLabel: Label;

    @property(Label)
    private mVipLvLabel: Label;

    @property(Label)
    private mMoneyAmountLabel: Label;

    @property(Label)
    private mExpLabel: Label;

    @property(Sprite)
    private mExpProgress : Sprite;


    @property(Label)
    private mScoreTypeLabel: Label;

    @property(Label)
    private mTotalDesLabel: Label;
    private mTypeDataList: any = [];

    @property(TabView)
    public tab: TabView = null as unknown as TabView;

    private mTabIndex = -1;

    onLoad(): void {
        this.tab.owner = this;
        this.LoadList();
    }

    onEnable() {
     
        EventManager.Instance.addListener(EventType.TabView_OnTabSelect, this.OnTabSelect, this);
        EventManager.Instance.addListener(EventType.OnBuyCoinRes, this.OnBuyCoinRes, this);
        this.Init();
        this.OnTabSelectFore();
    }

    Init () {
        this.mCoinAmountLabel.string = UserService.Instance.numformat(User.Instance.user.coin);
        this.mVipLvLabel.string = User.Instance.user.userLevel + "";
        this.mMoneyAmountLabel.string = "50 000";
        this.mExpLabel.string = UserService.Instance.numformat(User.Instance.user.userVipExp) + '/' + UserService.Instance.numformat(User.Instance.user.userVipLvExp);
        this.mExpProgress.fillRange = (User.Instance.user.userVipExp / User.Instance.user.userVipLvExp);
    }

    private CloseUI(): void {
        this.Close();
    }

    onDestroy() {
        //console.log('onDestroy')
        EventManager.Instance.removeAll(this)
    }


    private LoadList(): void{
        var typeData = sys.localStorage.getItem(Constant.BUY_COIN_DIAMOND_TYPE);
        var typeDataList = [];
        if(typeData != null)typeDataList = JSON.parse(typeData);

        let list = typeDataList.filter((i)=> {
            return i.dialogId == 0;
        });
        this.mTypeDataList = list;
    }

    OnTabSelect(param:any) {
        let tabIndex = param[0];
        if(this.mTabIndex == tabIndex) return;

        this.mTabIndex = tabIndex;
        let detailNode = find('Panel/Pages', this.node);
        let items = [];
        let typeDataList = [];
        typeDataList = this.mTypeDataList.filter((i)=> {
            return i.tabId == this.mTabIndex + 1;
        })
        
        if(this.mTabIndex !== 2) {
            let unFreeNode = detailNode.children[this.mTabIndex];
            
            if(unFreeNode) {
                items = unFreeNode.children;
                items.forEach((element, index) => {
                    let value = element.getChildByName('score').getChildByName('value').getComponent(Label) as Label;
                    let golds = element.getChildByName('golds').getComponent(Label) as Label;
                    if(typeDataList[index] && typeDataList[index].status == 1) {
                        value.string = UserService.Instance.numformat(typeDataList[index].price) + "";
                        golds.string = UserService.Instance.numformat(typeDataList[index].reward);
                    } else {
                        return;
                    }
                });
            }
        } else {
            console.log("typeDataList",typeDataList);
        }
        
        let specialPurchaseDuration = find('Panel/specialPurchaseDuration', this.node);
        if(this.mTabIndex == 0) {
            detailNode.children[0].active = true;
            detailNode.children[1].active = false;
            detailNode.children[2].active = false;
            detailNode.children[3].active = false;
            specialPurchaseDuration.active = false;
        } else if(this.mTabIndex == 1) {
            detailNode.children[0].active = false;
            detailNode.children[1].active = true;
            detailNode.children[2].active = false;
            detailNode.children[3].active = false;
            specialPurchaseDuration.active = false;
        }else if(this.mTabIndex == 2) {
            detailNode.children[0].active = false;
            detailNode.children[1].active = false;
            detailNode.children[2].active = true;
            detailNode.children[3].active = false;
            specialPurchaseDuration.active = false;
        }else if(this.mTabIndex == 3) {
            detailNode.children[0].active = false;
            detailNode.children[1].active = false;
            detailNode.children[2].active = false;
            detailNode.children[3].active = true;
            
            specialPurchaseDuration.active = true;
        }
    }

    
    async OnItemCick(param: any, customEventData: any) {
        let list = this.mTypeDataList.filter((i)=> {
            return i.tabId == this.mTabIndex + 1;
        })
        console.log("list", list);
        let sendData = null;
        if(list) {
            sendData = list[customEventData];
        }
        console.log("sendData.", sendData);
        let confirmObj = await MessageBox.Show(UserService.Instance.numformat(sendData.price) + "AAA AA " + UserService.Instance.numformat(sendData.reward) + "AA AAAAAAA?", "AAAAAAAA", MessageBoxType.Confirm, "AA", "AA");
        let this_ = this;
        EventManager.Instance.addListener(EventType.UIMessageBox_OnClickYes, function () {
            UserService.Instance.SendBuyCoinRequest(this_.mTabIndex, sendData);
        }, confirmObj);
        EventManager.Instance.addListener(EventType.UIMessageBox_OnClickNo, function () {
            TipsManager.Instance.showTips("AAAAAAA.");
        }, confirmObj);
    }


    private OnTabSelectFore() {
        this.tab.SelectTabForse(this.mTabIndex);
    }

    public OnBuyCoinRes(param: any) {
        console.log("UiChargeDiamond.response", param);
        TipsManager.Instance.showSuccessTips("\n+" + UserService.Instance.numformat(param[0].userCoin));
        User.Instance.user.userLevel = param[0].vipLv;
        User.Instance.user.userVipExp = param[0].vipExp;
        User.Instance.user.userVipLvExp = param[0].vipLvUpExp;
        
        this.mCoinAmountLabel.string = UserService.Instance.numformat(param[0].userCoin) + "";
        this.mVipLvLabel.string = UserService.Instance.numformat(param[0].vipLv) + '';
        this.mExpLabel.string = UserService.Instance.numformat(param[0].vipExp) + '/' + UserService.Instance.numformat(param[0].vipLvUpExp);
        this.mExpProgress.fillRange = param[0].vipExp / param[0].vipLvUpExp;
    }
}