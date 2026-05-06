import { Component, Label, ParticleSystem2D, SpriteFrame, _decorator, find, sys, Sprite } from 'cc'
import { UIWindow } from '../Common/UIWindow'
import { EventManager } from '../Common/Event/EventManager'
import { User } from '../../Models/User';
import { UserService } from '../../Services/UserService';
import { Constant } from 'db://assets/Scripts/Utils/Constant';
import { EventType } from '../Common/Event/EventType';
import { TabView } from '../Common/TabView/TabView';
import { MessageBox, MessageBoxType } from '../Common/MessageBox';
import { TipsService } from '../../Services/TipsService';
import { TipsManager } from '../TipsManager';
const { ccclass, property } = _decorator;

@ccclass('UIChargeDiamond')
export class UIChargeDiamond extends UIWindow {
    @property(Label)
    private mDiamondAmountLabel: Label;

    @property(Label)
    private mVipLvLabel: Label;

    @property(Label)
    private mExpLabel: Label;

    @property(Label)
    private mMoneyAmountLabel : Label;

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

    private particle2d: ParticleSystem2D;


    onLoad() {
        this.tab.owner = this;
        this.LoadList();
        console.log("onLoad", this.node);
         this.particle2d = find(`Particle2D`, this.node).getComponent(ParticleSystem2D);
    }

    onEnable() {   
        EventManager.Instance.addListener(EventType.TabView_OnTabSelect, this.OnTabSelect, this);
        EventManager.Instance.addListener(EventType.OnBuyDiamondRes, this.OnBuyDiamondRes, this);
        this.Init();
        this.OnTabSelectFore();
    }

    start() {
       
    }

    Init () {
        this.mDiamondAmountLabel.string = UserService.Instance.numformat(User.Instance.user.diamond);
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
        if(this.mTabIndex == 2) {
            let unFreeNode = detailNode.children[this.mTabIndex];
            unFreeNode.active = true;
            detailNode.children[0].active = false;
            detailNode.children[1].active = false;
            if(unFreeNode) {
                let price = unFreeNode.getChildByName("Des").getChildByName("price").getComponent(Label) as Label;
                let reward = unFreeNode.getChildByName("Des").getChildByName("reward").getComponent(Label) as Label;
                if(price) price.string = typeDataList[0].price;
                if(reward) reward.string = typeDataList[0].reward;
            }
        } else {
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
            
            detailNode.children[2].active = false;
            if(this.mTabIndex == 0) {
                detailNode.children[0].active = true;
                detailNode.children[1].active = false;
            } else {
                detailNode.children[0].active = false;
                detailNode.children[1].active = true;
            }
        }
    }

    
    private LoadList(): void{
        var typeData = sys.localStorage.getItem(Constant.BUY_COIN_DIAMOND_TYPE);
        var typeDataList = [];
        if(typeData != null)typeDataList = JSON.parse(typeData);

        let list = typeDataList.filter((i)=> {
            return i.dialogId == 1;
        });
        this.mTypeDataList = list;
    }


    private OnTabSelectFore() {
        this.tab.SelectTabForse(this.mTabIndex);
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
            UserService.Instance.SendBuyDiamondRequest(this_.mTabIndex, sendData);
        }, confirmObj);
        EventManager.Instance.addListener(EventType.UIMessageBox_OnClickNo, function () {
            TipsManager.Instance.showTips("AAAAAAA.");
        }, confirmObj);
    }

    public OnBuyDiamondRes(param: any) {
        console.log("UiChargeDiamond.response", param);
        TipsManager.Instance.showSuccessTips("\n+" + UserService.Instance.numformat(param[0].userDiamond));
        this.mDiamondAmountLabel.string = UserService.Instance.numformat(param[0].userDiamond) + '';
        User.Instance.user.userLevel = param[0].vipLv;
        User.Instance.user.userVipExp = param[0].vipExp;
        User.Instance.user.userVipLvExp = param[0].vipLvUpExp;
        this.mVipLvLabel.string = UserService.Instance.numformat(param[0].vipLv) + '';
        this.mExpLabel.string = UserService.Instance.numformat(param[0].vipExp) + '/' + UserService.Instance.numformat(param[0].vipLvUpExp);
        this.mExpProgress.fillRange = param[0].vipExp / param[0].vipLvUpExp;
    }

    public startParticle2d(): void {
        if(!this.particle2d){
            this.particle2d = find(`Particle2D`, this.node).getComponent(ParticleSystem2D);
        }
        this.particle2d.resetSystem();
    }
}