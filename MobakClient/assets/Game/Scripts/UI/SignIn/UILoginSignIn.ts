import { sys, Label, Sprite, _decorator, Node, Button, EventTouch, instantiate, ScrollView, Layout, bits } from 'cc';
import { UIWindow } from '../Common/UIWindow';
import { EventManager } from '../Common/Event/EventManager';
import { EventType } from '../Common/Event/EventType';
import { NetClient } from '../../Network/NetClient';
import proto from '../../../Proto/proto.js'
import { UIShowItem } from '../UIShowItem';
import { User } from '../../Models/User';
import { TipsManager } from '../TipsManager';
import { UserService } from '../../Services/UserService';
import { SoundDefine } from '../../../../Scripts/Sound/SoundDefine';
import { SoundManager } from '../../../../Scripts/Sound/SoundManager';
import { UIManager } from '../../../../Scripts/UI/Common/UIManager';
import { Constant } from '../../../../Scripts/Utils/Constant';
import AdManager from '../../../../Scripts/Platform/Sdk/AdManager';
import { UIBonusItem } from '../Common/UIBonusItem';
import { LogUtil } from '../../Log/LogUtil';
import { UIMain } from '../UIMain';
import { UIBuffIcons } from '../Battle/UI/UIBuffIcons';
import { DataUtil } from '../../Utils/DataUtil';
import { AchievementVo } from '../Battle/Vo/AchievementVo';
const { ccclass, property } = _decorator;

enum SignInState {
    Unsigned,   // 未签到状态
    Signed,     // 已签到状态
    ReSignIn    // 补签状态
}
@ccclass('UILoginSignIn')
export class UILoginSignIn extends UIWindow {

    private signDays: number = 8
    private awardList: any = []; // 签到奖励列表
    private currsignDay: number = 0

    @property(Node)
    public mContiniousBonusItem: Node = null;

    // @property(ListView)
    // public listMain: ListView = null as unknown as ListView;

    @property(Node)
    private mContiniousContent = null as unknown as Node;

    @property(ScrollView)
    private mScrollView = null as ScrollView;

    @property(Label)
    private mLoginDay = null as Label;

    @property(Label)
    private mDefaultRewardLabel = null as Label;

    @property(Label)
    private mContiniousRewardLabel= null as Label;

    @property(Label)
    private mBrithRewardLabel = null as Label;

    @property(Label)
    private mHolidayRewardLabel = null as Label;

    @property(Node)
    private mTomorrowRewardNode: Node;



    private mContext: UIMain;
    private mK: number = 0;

    onLoad() {
    }

    Init (context: UIMain){
        this.mContext = context;
    }

    onEnable() {
        
        EventManager.Instance.addListener(EventType.OnSignIn, this.OnSignIn, this);
        EventManager.Instance.addListener(EventType.OnRewardCoin, this.OnReceivedRewardResponse, this);
        let scrollPercent = 1 / (User.Instance.mMaxLoginDays - 1);
        this.mScrollView.scrollToPercentHorizontal(scrollPercent * (User.Instance.loginDays-1), 0.1, false);

        // just for test        
        // this.mScrollView.scrollToPercentHorizontal(0.165*this.mK, 0.1, false);
        // this.mK++;
        // ---end

        // move to the nearest page.
        this.mScrollView.node.on(Node.EventType.TOUCH_END, this.autoScrollToNearestItem, this);
        this.mScrollView.node.on(Node.EventType.TOUCH_CANCEL, this.autoScrollToNearestItem, this);
    }   

    
  /**
   * Called when the user ends a touch on the scroll view.
   * Snaps the view to the nearest page (next or previous item).
   */
    private autoScrollToNearestItem(event: EventTouch) {
        // Current horizontal offset of the scroll view
        // const curOffsetX = this.mScrollView.getScrollOffset().x;

        /* Determine which page the user was most on.  
        * `mItemWidth` is the width that we use for each item.
        */
        // let targetIndex = Math.round(curOffsetX / this.mItemWidth) + 1; // 1‑based index
        let targetIndex = Math.round(Math.abs(this.mScrollView.getScrollOffset().x) / 270) + 1;
        console.log('========targetIndex', targetIndex);
        // Clamp to valid range
        const maxDays = User.Instance.mMaxLoginDays;
        if (targetIndex < 1) targetIndex = 1;
        if (targetIndex > maxDays) targetIndex = maxDays;

        /* Convert that index into a percentage for the scroll view.  
        * The original code uses `percent = (index-1)/(maxDays-1)` to
        * position each page.
        */
        const percent = (targetIndex - 1) / (maxDays - 1);

        // Animate to that page
        this.mScrollView.scrollToPercentHorizontal(percent, 0.1, false);

        /* Update UI after the animation finishes.  
        * The `scheduleOnce` guarantees we run it a bit later than the scroll
        * has completed.
        */
        // this.scheduleOnce(() => {
        // this.OnScroll(); // updates spacing and tomorrow‑reward node
        // }, 0.35);
    }

    start() {
        let loginDays = User.Instance.loginDays > 7 ? 7 : User.Instance.loginDays;
        let rewardIncre = User.Instance.mLoginRewardIncrement;
        let defaultReward = User.Instance.mFirstLoginDayReward;
        let maxLoginDays = User.Instance.mMaxLoginDays;
        let birthDayReward = User.Instance.birthDayReward;
        let holidayReward = User.Instance.holidayReward;

        if( loginDays !== undefined ) {
            this.mLoginDay.string = loginDays + '';
        } 
        this.mDefaultRewardLabel.string = defaultReward + '';
        this.mContiniousRewardLabel.string = UserService.Instance.numformat(rewardIncre * loginDays);

        this.mBrithRewardLabel.string = birthDayReward !== 0 ? UserService.Instance.numformat(birthDayReward) : '0';

        if( User.Instance.holidayReward !== 0) {
            this.mHolidayRewardLabel.string = UserService.Instance.numformat(User.Instance.holidayReward);
        } else {
            this.mHolidayRewardLabel.string = '0';
        }

        console.log("==========logindays", loginDays);
        this.mContiniousContent.removeAllChildren();
        for(let i = 1; i <= maxLoginDays; i++){
            let coinAmount;
            if (i == loginDays) {
                coinAmount = birthDayReward + holidayReward + loginDays * rewardIncre + defaultReward;
            } else {
                coinAmount = i * rewardIncre + defaultReward;
            }
            let uiRewardItem = instantiate(this.mContiniousBonusItem);
            uiRewardItem.active = true;
            let script = uiRewardItem.getComponent(UIBonusItem);
            script?.setItemInfo(i, coinAmount);
            this.mContiniousContent.addChild(uiRewardItem);
        }

        // add last item
        let uiRewardItem = instantiate(this.mContiniousBonusItem);
        uiRewardItem.active = true;
        let script = uiRewardItem.getComponent(UIBonusItem);
        script?.setLastItem();
        this.mContiniousContent.addChild(uiRewardItem);

        let scrollPercent = 1 / (maxLoginDays - 1);
        this.mScrollView.scrollToPercentHorizontal(scrollPercent * (User.Instance.loginDays-1), 0.1, false);
    }
    
    async OnScroll () {        
        let curIndex = Math.round(Math.abs(this.mScrollView.getScrollOffset().x) / 270) + 1;
        console.log("========curindex : {}", curIndex);

        for(let i = 0; i < this.mContiniousContent.children.length; i++){
            let item = this.mContiniousContent.children[i];
            if(i + 1 == curIndex){                
                item.getChildByName('Panel').getComponent(Layout).spacingY = 15;
            }

            if(i + 1 != curIndex){
                item.getChildByName('Panel').getComponent(Layout).spacingY = 0;
            }
        }
        if (curIndex == User.Instance.loginDays) {
            this.mTomorrowRewardNode.active = true;
        } else {
            this.mTomorrowRewardNode.active = false;
        }

        this.mContiniousContent.getComponent(Layout).updateLayout();
    }

    /**
     * 禁用领取按钮
     * @param btn 
     */
    private checkOfShow(btn: Button): void {
        // let txtNode = btn.node.getChildByName('Label')
        // txtNode.getComponent(Label).color = new Color(137, 137, 137)
        btn.getComponent(Sprite).grayscale = true
        // btn.node.active = false
        // btn.enabled = false
    }

    /**
     * 验证当天是否已经签到
     * @returns 
     */
    private checkCurDayIsSignIn(): boolean {
        return User.Instance.signInDays[this.getCurDayOfWeek() - 1] === 1;
    }

    /**
     * 获取今天是星期几
     * @returns 
     */
    private getCurDayOfWeek(): number {
        let curDay = new Date().getDay();
        return curDay === 0 ? 7 : curDay;
    }

    /**
     * 获取按钮的状态
     * @param btnIndex 按钮索引
     * @returns 按钮的状态
     */
    private getButtonState(btnIndex: number): SignInState {
        if (btnIndex === this.getCurDayOfWeek() - 1) {
            // 如果是当前日期对应的按钮
            return User.Instance.signInDays[btnIndex] === 1 ? SignInState.Signed : SignInState.Unsigned;
        } else if (btnIndex < this.getCurDayOfWeek() - 1) {
            // 如果是当前日期之前的按钮
            return User.Instance.signInDays[btnIndex] === 1 ? SignInState.Signed : SignInState.ReSignIn;
        } else {
            // 如果是当前日期之后的按钮
            return SignInState.Unsigned;
        }
    }

    /**
     * 显示隐藏状态
     * @param state 
     */
    private showState(itemNode: Node, state: SignInState): void {
        if (state === SignInState.Signed) {
            // itemNode.getChildByName("Sprite").getComponent(Sprite).grayscale = true
            itemNode.getChildByName("get_flag").active = true;
        }
        itemNode.getChildByName("Unsign").active = state === SignInState.ReSignIn;
    }

    // Show selected award item in UI with optional value doubling
    private async onShowItem(index: number, isDouble: boolean) {
        // await UIManager.Instance.show("UIShowItem");
        for (let i = 0; i < this.awardList.length; i++) {
            let pair = this.awardList[i];
            const [key, value] = pair.split(":");
            if (i == index - 1) {
                // UIShowItem.Instance.SetItemInfo(parseInt(key), isDouble ? parseInt(value) * 2 : parseInt(value));
                let uiShowItem = await UIManager.Instance.show("UIShowItem") as UIShowItem;
                if (uiShowItem) {
                    uiShowItem.SetItemInfo(parseInt(key), isDouble ? parseInt(value) * 2 : parseInt(value));
                }
            }
        }
    }

    /**
     * 请求签到点击
     * @param day 
     * @param itemNode 
     */
    private OnSignClick(): void {
        if (this.checkCurDayIsSignIn()) {
            TipsManager.Instance.showTips("AA AAA AA AAAAA.");
            return;
        }
        this.reqSignIn(this.getCurDayOfWeek())
    }

    //This function is for onStartClick()
    

    /**
     * 请求双倍签到点击
     * @param day 
     * @param itemNode 
     */
    private OnDoubleSignClcik(): void {
        if (this.checkCurDayIsSignIn()) {
            TipsManager.Instance.showTips("AA AAA AA AAAAA.");
            return;
        }
        let this_ = this;
        AdManager.Instance.ShowRewardedVideoAd(() => {
            this_.reqSignIn(this.getCurDayOfWeek(), true);
            if (!AdManager.Instance.isdebug) {
                if (sys.platform == Constant.BYTEDANCE_MINI_GAME) {
                    // SoundManager.Instance.PlayMusic(SoundDefine.Music_Douyin);
                } else {
                    // SoundManager.Instance.PlayMusic(SoundDefine.Music_Game);
                }
            }
        }, () => { });
    }

    /**
     * 请求补签点击
     * @param day 
     * @param itemNode 
     */
    private OnUnSignItemClcik(Event: EventTouch) {
        const targetNode = Event.target;
        const index = targetNode.getSiblingIndex(); // get the index from the parent node 
        let showState = this.getButtonState(index - 1);
        //console.log("请求签到领取状态:" + showState + ",index:" + index + ",day:" + this.getCurDayOfWeek());
        if (showState === SignInState.Signed) {
            TipsManager.Instance.showTips("已补签！");
            return;
        }
        let this_ = this;
        AdManager.Instance.ShowRewardedVideoAd(() => {
            this_.reqSignIn(index);
            if (!AdManager.Instance.isdebug) {
                if (sys.platform == Constant.BYTEDANCE_MINI_GAME) {
                    // SoundManager.Instance.PlayMusic(SoundDefine.Music_Douyin);
                } else {
                    // SoundManager.Instance.PlayMusic(SoundDefine.Music_Game);
                }
            }
        }, () => { });
    }

    //请求
    private reqSignIn(day: number, isDouble: boolean = false) {
        this.currsignDay = day
        let message = new proto.Message.NetMessage()
        message.Request = {
            signInReq: {
                day: day,
                isDouble: isDouble
            }
        };
        NetClient.Instance.SendMessage(message);
        //console.log("请求签到天数:" + day);
    }

    //响应
    private OnSignIn(param: any): void {
        let response = param[0];
        User.Instance.signInDays = response?.signInDays ?? [];
        if (response.result == 0) {
            this.onShowItem(this.currsignDay, response.isDouble)
        }
    }

    onDestroy() {
        //console.log('onDestroy');
        EventManager.Instance.removeAll(this);
    }

    


    SendRewardReceiveRequest() {
        if(!User.Instance.alreadyGetTodayReward) {
            UserService.Instance.SendReceivedRewardRequest();
        } else {
            TipsManager.Instance.showTips("AA AAA AA AAAAA.");
        }
    }

    // added by vincent at 24/10/2025
    async OnReceivedRewardResponse(param: any) {
        UIManager.Instance.Close("UILoading");
        LogUtil.log("===OnRewardReceivedRes param===", param[0].curCoin);
        let receivedCoin = param[0].curCoin;

        if(receivedCoin != -1){
            // this.mContext.OnUserCoinChange("");
            this.mContext.mButtonList.getChildByName('DailyRewardBtn').getChildByName('redPoint').active = false;
            // TipsManager.Instance.showTips("AAAAA AAAAA AAAAA.");
            let coinId = DataUtil.queryItemByType(Constant.ItemType.COIN)?.ID;
            let achievementVo: AchievementVo = new AchievementVo(coinId, Number(receivedCoin));
            let itemList: Array<AchievementVo> = new Array<AchievementVo>();
            itemList.push(achievementVo);

            let uiShowItem = await UIManager.Instance.show("UIShowItem") as UIShowItem;
            if (uiShowItem) {
                uiShowItem.SetItemInfoList('AAAA', itemList);
            }

            User.Instance.updateAlreadyGetDayRewardState(true);
            this.mContiniousContent.children[User.Instance.loginDays - 1].getComponent(UIBonusItem).updateReceiveBtnState();
        } else {
            TipsManager.Instance.showTips('AAAAAA');
        }
    }

}


