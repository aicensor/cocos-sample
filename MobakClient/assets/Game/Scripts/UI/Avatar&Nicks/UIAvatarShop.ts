import { _decorator, Node, sys, Label } from 'cc';
import { UIManager } from '../../../../Scripts/UI/Common/UIManager';
import { User } from '../../Models/User';
import { UserService } from '../../Services/UserService';
import { DropDownController } from '../Common/DropDown/DropDownController';

import { EventManager } from '../Common/Event/EventManager';
import { EventType } from '../Common/Event/EventType';
import { TabView } from '../Common/TabView/TabView';
import { UIWindow } from '../Common/UIWindow';
import { TipsManager } from '../TipsManager';
import { AvatarPageController } from './AvatarPageController';
import { NickPageController } from './NickPageController';
const { ccclass, property } = _decorator;

@ccclass('UIAvatarShop')
export class UIAvatarShop extends UIWindow {

    @property(TabView)
    public mTabs: TabView = null as unknown as TabView;

    @property(Node)
    public mAvatarPage: Node;

    @property(Node)
    public mNickPage: Node

    @property(Node)
    public mSortNode: Node

    @property(Node)
    public mBackPanel: Node

    private tabIndex: number = 0 as unknown as number;

    private mTabInitedArr = [0, 0];



    private mCurSortFunc: (a: any, b: any) => number;

    onLoad() {
        EventManager.Instance.addListener(EventType.OnAvatarListRefreshUI, this.OnAvatarListRefreshUI, this);
        EventManager.Instance.addListener(EventType.OnNickListRefreshUI, this.OnNickListRefreshUI, this);
        EventManager.Instance.addListener(EventType.OnBuyAvatarRefreshUI, this.OnBuyAvatarRefreshUI, this);
        EventManager.Instance.addListener(EventType.OnBuyNickRefreshUI, this.OnBuyNickRefreshUI, this);

        let ownAvatarArr = User.Instance.ownAvatarStr.split("/");
        this.mAvatarPage.getComponent(AvatarPageController).setOwnAvatarArr(ownAvatarArr);

        let ownNickArr = User.Instance.ownNicknameStr.split("/");
        this.mNickPage.getComponent(NickPageController).setOwnNickArr(ownNickArr);

    }

    Init() {
        //console.log("===UIAvatarShop Init===");
        this.tabIndex = 0;

        this.mTabInitedArr[0] = 1;
        this.sendAvatarInfoRequest();

        let options = ["AAA", "AAA", "AAA", "AAA"];
        this.mSortNode.getComponent(DropDownController).Init(options, this, this.doSort);
    }

    doSort(context: any, selected: string) {
        //console.log("===doSort===" + selected);
        context.mBackPanel.active = false;

        UIManager.Instance.show("UILoading");
        switch (selected) {
            case "AAA_1":
                context.mCurSortFunc = function (a, b) {
                    let ownNickNames = User.Instance.ownNicknameStr.split("/");
                    let bIsPurchased = 0;
                    let aIsPurchased = 0;
                    for (let index = 0; index < ownNickNames.length; index++) {
                        if (b.name == ownNickNames[index]) bIsPurchased = 1;
                        if (a.name == ownNickNames[index]) aIsPurchased = 1;
                    }
                    let ownAvatarArr = User.Instance.ownAvatarStr.split("/");
                    for (let index = 0; index < ownAvatarArr.length; index++) {
                        if (b.name == ownAvatarArr[index]) bIsPurchased = 1;
                        if (a.name == ownAvatarArr[index]) aIsPurchased = 1;
                    }
                    return bIsPurchased - aIsPurchased;
                }
                // context.mCurSortFunc = function (a, b) {
                //     let aIsPurchased = a.isPurchased ? 1 : 0;
                //     let bIsPurchased = b.isPurchased ? 1 : 0;
                //     return bIsPurchased - aIsPurchased;
                // }
                break;
            case "AAA_0":
                context.mCurSortFunc = function (a, b) {
                    let ownNickNames = User.Instance.ownNicknameStr.split("/");
                    let bIsPurchased = 0;
                    let aIsPurchased = 0;
                    for (let index = 0; index < ownNickNames.length; index++) {
                        if (b.name == ownNickNames[index]) bIsPurchased = 1;
                        if (a.name == ownNickNames[index]) aIsPurchased = 1;
                    }
                    let ownAvatarArr = User.Instance.ownAvatarStr.split("/");
                    for (let index = 0; index < ownAvatarArr.length; index++) {
                        if (b.name == ownAvatarArr[index]) bIsPurchased = 1;
                        if (a.name == ownAvatarArr[index]) aIsPurchased = 1;
                    }
                    return aIsPurchased - bIsPurchased;
                }
                // context.mCurSortFunc = function (a, b) {
                //     let aIsPurchased = a.isPurchased ? 1 : 0;
                //     let bIsPurchased = b.isPurchased ? 1 : 0;
                //     return aIsPurchased - bIsPurchased;
                // }
                break;
            case "AAA_1":
                context.mCurSortFunc = function (a, b) {
                    if (!b.isNew) b.isNew = 0;
                    if (!a.isNew) a.isNew = 0;
                    return b.isNew - a.isNew
                }
                break;
            case "AAA_0":
                context.mCurSortFunc = function (a, b) {
                    if (!b.isNew) b.isNew = 0;
                    if (!a.isNew) a.isNew = 0;
                    return a.isNew - b.isNew
                }
                break;
            case "AAA_1":
                context.mCurSortFunc = function (a, b) {
                    if (!b.priceType) b.priceType = 0;
                    if (!a.priceType) a.priceType = 0;
                    let compare = b.priceType - a.priceType;
                    if (compare != 0) return compare;

                    if (!b.price) b.price = 0;
                    if (!a.price) a.price = 0;
                    return b.price - a.price
                };
                break;
            case "AAA_0":
                context.mCurSortFunc = function (a, b) {
                    if (!b.priceType) b.priceType = 0;
                    if (!a.priceType) a.priceType = 0;
                    let compare = a.priceType - b.priceType;
                    if (compare != 0) return compare;

                    if (!b.price) b.price = 0;
                    if (!a.price) a.price = 0;
                    return a.price - b.price
                };
                break;
            case "AAA_1":
                context.mCurSortFunc = function (a, b) {
                    if (!b.remain) b.remain = 0;
                    if (!a.remain) a.remain = 0;
                    return b.remain - a.remain
                };
                break;
            case "AAA_0":
                context.mCurSortFunc = function (a, b) {
                    if (!b.remain) b.remain = 0;
                    if (!a.remain) a.remain = 0;
                    return a.remain - b.remain
                };
                break;
        }

        if (context.tabIndex == 0) context.mAvatarPage.getComponent(AvatarPageController).doSort(User.Instance.mAllAvatarList, context.mCurSortFunc);
        else context.mNickPage.getComponent(NickPageController).doSort(User.Instance.mAllNickList, context.mCurSortFunc);
    }

    OnAvatarListRefreshUI(param: any) {
        let newAvatarList = param[0][0]['avatars'];
        console.log("===OnAvatarListRefreshUI avatars===" + newAvatarList.length);
        console.log("User.Intance.allNickNameList", User.Instance.mAllNickList);

        if (newAvatarList != null && newAvatarList.length > 0) {
            let realAvatarList = [];
            for (var i = 0; i < newAvatarList.length; i++) {
                let exist = false;
                for (var j = 0; j < User.Instance.mAllAvatarList.length; j++) {
                    if (newAvatarList[i].id == User.Instance.mAllAvatarList[j].id) {
                        User.Instance.mAllAvatarList[j] = newAvatarList[i];
                        exist = true;
                        break;
                    }
                }
                if (!exist) {
                    realAvatarList.push(newAvatarList[i]);
                }
            }

            sys.localStorage.setItem("avatar_list_ut", newAvatarList[0].updateTime);
            User.Instance.mAllAvatarList = realAvatarList.concat(User.Instance.mAllAvatarList);
            sys.localStorage.setItem("avatar_list", JSON.stringify(User.Instance.mAllAvatarList));
        }
        this.mTabs.node.children[0].children[0].children[1].getComponent(Label).string = "(" + UserService.Instance.numformat(User.Instance.mAllAvatarList.length) + ")";

        let newCount = param[0][0]['nicknameCount'];
        // if(newCount < User.Instance.mAllNickList.length) newCount = User.Instance.mAllNickList.length;
        newCount = User.Instance.mAllNickList.length;
        this.mTabs.node.children[1].children[0].children[1].getComponent(Label).string = "(" + UserService.Instance.numformat(newCount) + ")";

        // this.mCurSortFunc = function (a, b) {
        //     let ownAvatarArr = User.Instance.ownAvatarStr.split("/");
        //     let bIsPurchased = 0;
        //     let aIsPurchased = 0;
        //     for (let index = 0; index < ownAvatarArr.length; index++) {
        //         if (b.name == ownAvatarArr[index]) bIsPurchased = 1;
        //         if (a.name == ownAvatarArr[index]) aIsPurchased = 1;
        //     }
        //     return bIsPurchased - aIsPurchased;
        // };


        this.doSort(this, "AAA_1");
        // this.mAvatarPage.getComponent(AvatarPageController).Init(User.Instance.mAllAvatarList, this.mCurSortFunc);
    }

    OnNickListRefreshUI(param: any) {
        let newNickList = param[0][0]['nicknames'];
        //console.log("===OnNickListRefreshUI nicknames===" + newNickList.length);        

        if (newNickList != null && newNickList.length > 0) {
            let realNickList = [];
            for (var i = 0; i < newNickList.length; i++) {
                let exist = false;
                for (var j = 0; j < User.Instance.mAllNickList.length; j++) {
                    if (newNickList[i].id == User.Instance.mAllNickList[j].id) {
                        User.Instance.mAllNickList[j] = newNickList[i];
                        exist = true;
                        break;
                    }
                }
                if (!exist) {
                    realNickList.push(newNickList[i]);
                }
            }

            sys.localStorage.setItem("nick_list_ut", newNickList[0].updateTime);
            User.Instance.mAllNickList = realNickList.concat(User.Instance.mAllNickList);
            let ownNickNames = User.Instance.ownNicknameStr.split('/');
            User.Instance.mAllNickList = User.Instance.mAllNickList.filter((item) => {
                for (let index = 0; index < ownNickNames.length; index++) {
                    if (item.name == ownNickNames[index]) {
                        return 1;
                    }
                }
                return item.remain;
            })
            sys.localStorage.setItem("nick_list", JSON.stringify(User.Instance.mAllNickList));
        }

        this.mTabs.node.children[1].children[0].children[1].getComponent(Label).string = "(" + UserService.Instance.numformat(User.Instance.mAllNickList.length) + ")";

        // this.mCurSortFunc = function (a, b) {
        //     let ownNickArr = User.Instance.ownNicknameStr.split("/");
        //     let bIsPurchased = 0;
        //     let aIsPurchased = 0;
        //     for (let index = 0; index < ownNickArr.length; index++) {
        //         if (b.name == ownNickArr[index]) bIsPurchased = 1;
        //         if (a.name == ownNickArr[index]) aIsPurchased = 1;
        //     }
        //     return bIsPurchased - aIsPurchased;
        // };
        // this.mNickPage.getComponent(NickPageController).Init(User.Instance.mAllNickList, this.mCurSortFunc);
        this.doSort(this, "AAA_1");
    }

    public OnTabSelect(event: any, tabIndex: number) {
        this.tabIndex = tabIndex;
        this.mTabs.SelectTab(this.tabIndex);

        if (this.mTabInitedArr[tabIndex] == 0) {
            this.mTabInitedArr[tabIndex] = 1;
            if (tabIndex == 1) {
                this.sendNickInfoRequest();
            }
        }
    }

    private sendNickInfoRequest() {
        UIManager.Instance.show("UILoading");
        setTimeout(function () {
            let updateTime = sys.localStorage.getItem("nick_list_ut");
            if (updateTime == null) updateTime = 1;
            else updateTime = parseInt(updateTime);
            UserService.Instance.SendNickInfoRequest(updateTime);
        }, 100)

    }

    private sendAvatarInfoRequest() {
        UIManager.Instance.show("UILoading");
        setTimeout(function () {
            let updateTime = sys.localStorage.getItem("avatar_list_ut");
            if (updateTime == null) updateTime = 1;
            else updateTime = parseInt(updateTime);
            UserService.Instance.SendAvatarInfoRequest(updateTime);
        }, 100)

    }

    public Hide(): void {
        //console.log("===UIAvatarShop Hide===");
        this.OnTabSelect(null, 0);
        this.mAvatarPage.getComponent(AvatarPageController).mScrollView.scrollToTop();
        this.OnClickBackPanel();
        UIManager.Instance.Close("UIAvatarShop");
    }

    OnClickBackPanel() {
        this.mSortNode.getComponent(DropDownController).dropUp();
        this.mBackPanel.active = false;
    }

    showBackPanel() {
        this.mBackPanel.active = true;
    }

    OnBuyAvatarRefreshUI(param: any) {

        //console.log("===OnBuyAvatarRefreshUI===" + + param[0][0].avatarId);

        let avatarId = param[0][0].avatarId;
        if (avatarId) {
            //console.log("===OnBuyAvatarRefreshUI===" + avatarId);
            this.mAvatarPage.getComponent(AvatarPageController).checkPurchasedMark(avatarId);
            TipsManager.Instance.showTips("AAAAA AAAAAAA.");
        } else {
            TipsManager.Instance.showTips("AAA AAAAAAA.");
        }
        UIManager.Instance.Close("UILoading");
    }

    OnBuyNickRefreshUI(param: any) {
        let nickId = param[0][0].nicknameId;
        if (nickId) {
            //console.log("===OnBuyNickRefreshUI===" + nickId);
            this.mNickPage.getComponent(NickPageController).checkPurchasedMark(nickId);
            TipsManager.Instance.showTips("AAAAA AAAAAAA.");
        } else {
            TipsManager.Instance.showTips("AAA AAAAAAA.");
        }
        UIManager.Instance.Close("UILoading");
    }
}



