import { _decorator, Component, Node, Label, instantiate, Layout, ScrollView, UITransform, sys } from 'cc';
import { UserService } from '../../Services/UserService';
import { EventManager } from '../Common/Event/EventManager';
import { EventType } from '../Common/Event/EventType';
import { SuggestionItem } from './SuggestionItem';
import { User } from "../../Models/User";
import { TipsManager } from '../TipsManager';

const { ccclass, property } = _decorator;

@ccclass('SuggestionManager')
export class SuggestionManager extends Component {

    @property(Node)
    public mLeftItem: Node;

    @property(Node)
    public mRightItem: Node;

    @property(Node)
    public mSuggestionNode: Node;

    @property(ScrollView)
    public mSuggestionScroll: ScrollView;

    @property(Label)
    public mSuggestionLabel: Label;

    private mNotificationList: any[] = [];

    onLoad () {
        EventManager.Instance.addListener(EventType.OnSendSuggestionSuccess, this.OnSendSuccess, this);
    }

    start() {
    }

    Init (notiList: any[]) {
        this.mNotificationList = notiList;
        //console.log("===Suggestion Panel Init===" + this.mNotificationList.length);
        this.mSuggestionNode.removeAllChildren();
        for(var i = 0; i < this.mNotificationList.length; i++){
            //console.log("===Suggestion Item List===" + i + " : " + this.mNotificationList[i]);
            let noti = this.mNotificationList[i];
            if(noti["side"] == 0){
                this.addLeftItem(noti["comment"], noti["updateTime"], false);
            }else if(noti["side"] == 1){
                this.addRightItem(noti["comment"], noti["replyTime"], noti["updateTime"], false);
            }
        }
        if(this.mSuggestionNode.getComponent(Layout).paddingTop > 20){
            let height = this.mSuggestionNode.getComponent(UITransform)?.height;
            
            let topMargin = 360 - (height - this.mSuggestionNode.getComponent(Layout).paddingTop);
            if(topMargin < 20) topMargin = 20;
            //console.log("===the height after send===" + height + " : " + topMargin);

            this.mSuggestionNode.getComponent(Layout).paddingTop = topMargin;
            this.mSuggestionNode.getComponent(Layout).updateLayout(); 
        }           

        this.mSuggestionScroll.scrollToBottom();  
    }

    OnClickSend () {
        let comment = this.mSuggestionLabel.string;
        // console.log("===OnClickSend===" + comment.length);    
        if (comment.length < 10) {
            TipsManager.Instance.showTips("AAAA 10AA AAAAA AAA.");
        } else {
            UserService.Instance.SendSuggestion(comment);        
        }
    }

    OnSendSuccess () {
        this.addLeftItem(this.mSuggestionLabel.string, User.Instance.getServerTime(sys.now()), true);
        sys.localStorage.setItem("notification_comment_ut", JSON.stringify(User.Instance.getServerTime(sys.now()) + User.Instance.mTimeDifference));
    }

    addLeftItem (comment: string, updateTime: number, isNew: boolean){
        let item = instantiate(this.mLeftItem);
        let script = item.getComponent(SuggestionItem);
        script.Init(comment, updateTime);
        item.active = true;
        this.mSuggestionNode.addChild(item); 
        this.mSuggestionLabel.string = "";
        
        

        if(isNew){
            let data = {comment: comment, updateTime: updateTime, side: 0};
            this.mNotificationList.push(data);
            // if(this.mNotificationList.length == 0)this.mNotificationList.push(data);
            // else this.mNotificationList.splice(0, 0, data);
            localStorage.setItem("notification_comment_news", JSON.stringify(this.mNotificationList));
        }
        

        //console.log("===the padding top after send===" + this.mSuggestionNode.getComponent(Layout).paddingTop);

        if(this.mSuggestionNode.getComponent(Layout).paddingTop > 20){
            let height = this.mSuggestionNode.getComponent(UITransform)?.height;
            
            let topMargin = 360 - (height - this.mSuggestionNode.getComponent(Layout).paddingTop);
            if(topMargin < 20) topMargin = 20;
            //console.log("===the height after send===" + height + " : " + topMargin);

            this.mSuggestionNode.getComponent(Layout).paddingTop = topMargin;
            this.mSuggestionNode.getComponent(Layout).updateLayout(); 
        }           

        this.mSuggestionScroll.scrollToBottom();  
    }

    addRightItem (comment: string, replyTime: number, updateTime: number, isNew: boolean){
        let item = instantiate(this.mRightItem);
        let script = item.getComponent(SuggestionItem);
        script.Init1(comment, replyTime);
        item.active = true;
        this.mSuggestionNode.addChild(item); 
        this.mSuggestionLabel.string = "";
        
        

        if(isNew){
            let data = {comment: comment, replyTime: replyTime, updateTime: updateTime, side: 1};
            this.mNotificationList.push(data);
            // if(this.mNotificationList.length == 0)this.mNotificationList.push(data);
            // else this.mNotificationList.splice(0, 0, data);
            localStorage.setItem("notification_comment_news", JSON.stringify(this.mNotificationList));
        }
        

        //console.log("===the padding top after send===" + this.mSuggestionNode.getComponent(Layout).paddingTop);

        if(this.mSuggestionNode.getComponent(Layout).paddingTop > 20){
            let height = this.mSuggestionNode.getComponent(UITransform)?.height;
            
            let topMargin = 360 - (height - this.mSuggestionNode.getComponent(Layout).paddingTop);
            if(topMargin < 20) topMargin = 20;
            //console.log("===the height after send===" + height + " : " + topMargin);

            this.mSuggestionNode.getComponent(Layout).paddingTop = topMargin;
            this.mSuggestionNode.getComponent(Layout).updateLayout(); 
        }           

        this.mSuggestionScroll.scrollToBottom();  
    }
}


