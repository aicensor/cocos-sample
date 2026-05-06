import { _decorator, Button, Component, Label, Node, Sprite, sys } from 'cc';
import { UserService } from '../../Services/UserService';
import { ListViewItem } from '../Common/ListView/ListViewItem';
import { NotificationService } from '../../Services/NotificationService';
import { EventManager } from '../Common/Event/EventManager';
import { EventType } from '../Common/Event/EventType';
import { AchievementVo } from '../Battle/Vo/AchievementVo';
import { UIShowItem } from '../UIShowItem';
import { UIManager } from 'db://assets/Scripts/UI/Common/UIManager';
import { DateUtil } from '../../Utils/DateUtil';
import { DataUtil } from '../../Utils/DataUtil';
import { Constant } from 'db://assets/Scripts/Utils/Constant';
const { ccclass, property } = _decorator;

@ccclass('UINotificationItem')
export class UINotificationItem extends ListViewItem {
    @property(Label)
    public mTitle: Label = null as unknown as Label;
    @property(Label)
    public mDesc: Label = null as unknown as Label;
    @property(Label)
    public mTime: Label = null as unknown as Label;
    @property(Label)
    public mApproveCode: Label = null as unknown as Label;
    @property(Button)
    public mRewardBtn: Button = null as unknown as Button;
    @property(Label)
    public mRewardAmount : Label;

    private mRewardId: number = null;
    

    setItemInfo(param: any, tabIndex: any) {
        if( param !== undefined && param.title !== undefined) {
            this.mTitle.string = param.title;
        }

        if ( param !== undefined && param.content !== undefined) {
            if(param.subTitle == undefined) {
                // this.mDesc.string = "AAAA" + "\n" + param.content;
                this.mDesc.string = param.content;
            } else {
                this.mDesc.string = param.subTitle + "\n" + param.content;
            }
        }

        if ( param !== undefined && param.updateTime !== undefined) {
            if (tabIndex == 3) {
                this.mTime.string = UserService.Instance.getDateFromTimestamp2(param.updateTime, false, 0);
            } else {
                this.mTime.string = UserService.Instance.getDateFromTimestamp(param.updateTime, false, 0);
            }
        }

        this.mApproveCode.string = param.approvalNum;

        if(param.reward) {
            this.mRewardBtn.node.active  = true;
            this.mRewardAmount.string = UserService.Instance.numformat(param.reward);
            this.mRewardId = param.id;
        }

        if(param.isReceived !== undefined && param.isReceived ) {
            this.mRewardBtn.node.active  = true;
            this.mRewardAmount.string = 'AA';
            // this.mRewardBtn.node.getComponent(Sprite).grayscale = true;
            this.mRewardId = param.id;
        }

    }

    onEnable() {
        EventManager.Instance.addListener(EventType.OnRankRewardRes, this.OnRankRewardRes, this);
    }

    setItemInfo1(param: any) {
       

        if( param !== undefined && param.title !== undefined) {
            this.mTitle.string = param.title;            
        }        

        if ( param !== undefined && param.updateTime !== undefined) {
            this.mTime.string = UserService.Instance.getDateFromTimestamp(param.updateTime, false, 0);
        }

        if ( param !== undefined && param.approvalNum !== undefined) {
            this.mApproveCode.node.active = true;
            this.mApproveCode.string = param.approvalNum;
        }else{
            this.mApproveCode.node.active = false;
        }
        
        if(param.rewardAmounts){
            let rewards = param.rewardAmounts.split("/");
            let users = param.userNickNames.split("/");
            let content = "";
            // //console.log("===setItemInfo1===" + rewards.length + " : " + users.length);
            for(var i = 0; i < rewards.length; i++){
                if(rewards[i].length > 0){
                    content += (i+1) + "A " + users[i] + " AA " + UserService.Instance.numformat(parseInt(rewards[i])) + "A AAAA\n";
                }            
            }
            this.mDesc.string = content;
        }
        
    }

    OnSendReceiveReward() {
        if(this.mRewardId) {
            NotificationService.Instance.OnSendRankRewardRequest(this.mRewardId);
        }
    }

    async OnRankRewardRes(param: any) {
        let response = param[0];
        if(this && this.mRewardBtn) {
            if(this.mRewardId == response.id) {
                let itemList: Array<AchievementVo> = new Array<AchievementVo>();
            
                let coinId = DataUtil.queryItemByType(Constant.ItemType.COIN)?.ID;
                let achievementVo: AchievementVo = new AchievementVo(coinId, Number(response.reward));
                itemList.push(achievementVo);
    
                let uiShowItem = await UIManager.Instance.show("UIShowItem") as UIShowItem;
                if (uiShowItem) {
                    uiShowItem.SetItemInfoList('AAAA', itemList);
                }
                this.node.active = false;
                // this.mRewardBtn.node.getComponent(Sprite).grayscale = true;
            }

            let systemNews = sys.localStorage.getItem("rank_reward_alert");
            if(systemNews == null)systemNews = [];
            else systemNews = JSON.parse(systemNews);

            let tempArray = systemNews.filter((item)=> {
                return response.id !== item.id;
            })
            sys.localStorage.setItem("rank_reward_alert", JSON.stringify(tempArray));
        }

    }

}


