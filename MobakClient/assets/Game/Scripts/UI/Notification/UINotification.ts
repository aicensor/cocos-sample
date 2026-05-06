import { _decorator, Node, sys, Label, director} from 'cc';
import { UIManager } from '../../../../Scripts/UI/Common/UIManager';
import { NotificationService } from '../../Services/NotificationService';
import { CustomTabView } from '../Common/TabView/CustomTabView';
import { UIWindow } from '../Common/UIWindow';
import { UIMain } from '../UIMain';
import { NotificationManager } from './NotificationManager';
import { SuggestionManager } from './SuggestionManager';
const { ccclass, property } = _decorator;

@ccclass('UINotification')
export class UINotification extends UIWindow {    

    @property(CustomTabView)
    public mTabs: CustomTabView = null as unknown as CustomTabView;

    @property(Node)
    public mPages: Node;

    private tabIndex: number = 0 as unknown as number;

    private mContext: UIMain;

    private mTabInitedArr = [0, 0, 0, 0];

    onLoad () {
        // EventManager.Instance.addListener(EventType.OnNotificationRefreshUI, this.OnNotificationRefreshUI, this); 
    }

    Init (context: UIMain) {
        this.mContext = context;

        //console.log("===UINotification Init===" + this.tabIndex);
        this.mTabs.SelectTabForse(this.tabIndex);       
        
        this.showFirstPage();
    }

    private showFirstPage () {
        this.mTabInitedArr[0] = 1;

        let serverNews = sys.localStorage.getItem("notification_server_news");
        if(serverNews == null)serverNews = [];
        else serverNews = JSON.parse(serverNews);
        this.mPages.children[0].getComponent(NotificationManager).Init(serverNews, 0);

        let oldServerNewsCnt = sys.localStorage.getItem("notification_server_cnt"); 
        this.mTabs.node.children[0].children[0].children[1].active = oldServerNewsCnt > 0;
        this.mTabs.node.children[0].children[0].children[1].children[0].getComponent(Label).string = oldServerNewsCnt;

        if(this.mTabs.node.children[0].children[0].children[1].active){
            let _this = this;
            // setTimeout(function () {     // iro block
                _this.mTabs.node.children[0].children[0].children[1].active = false;
            // }, 0);
        }
        
        this.getNotification(0);     
    }

    public getNotification(tabIndex: number) {
        let serverNewsUpdateTime = 1;
        let rankUpdateTime = 1;
        let commentUpdateTime = 1;
        let systemAlertUpdateTime = 1;
    
        if(sys.localStorage.getItem('notification_server_ut')) serverNewsUpdateTime = sys.localStorage.getItem('notification_server_ut');
        if(sys.localStorage.getItem('notification_rank_ut')) rankUpdateTime = sys.localStorage.getItem('notification_rank_ut');    
        if(sys.localStorage.getItem('notification_comment_ut')) commentUpdateTime = sys.localStorage.getItem('notification_comment_ut');    
        if(sys.localStorage.getItem('notification_system_ut')) systemAlertUpdateTime = sys.localStorage.getItem('notification_system_ut');
    
        NotificationService.Instance.SendNotificationRequest(serverNewsUpdateTime, rankUpdateTime, commentUpdateTime, systemAlertUpdateTime, tabIndex);
    }

    

    OnNotificationRefreshUI(param: any) {
        UIManager.Instance.Close("UILoading")        

        let serverNewsCount = param[0][0].serverNewsCount;
        let rankNewsCount = param[0][0].rankInfoCount;
        let userCommentCount = param[0][0].userCommentCount;
        let sysTemAlertCount = param[0][0].systemAlertCount;    
        
        this.mContext.mTotalNewsCnt = serverNewsCount + rankNewsCount + sysTemAlertCount + userCommentCount;
        //console.log("===OnNotificationRefreshUI===" + this.mContext.mTotalNewsCnt);

        if (this.mTabInitedArr[1] == 0){
            this.mTabs.node.children[0].children[1].children[1].active = rankNewsCount > 0;
            this.mTabs.node.children[0].children[1].children[1].children[0].getComponent(Label).string = rankNewsCount;
        }

        if (this.mTabInitedArr[2] == 0){
            this.mTabs.node.children[0].children[2].children[1].active = userCommentCount > 0;
            this.mTabs.node.children[0].children[2].children[1].children[0].getComponent(Label).string = userCommentCount;
        }

        if (this.mTabInitedArr[3] == 0){
            this.mTabs.node.children[0].children[3].children[1].active = sysTemAlertCount > 0;
            this.mTabs.node.children[0].children[3].children[1].children[0].getComponent(Label).string = sysTemAlertCount;
        }

        sys.localStorage.setItem("notification_server_cnt", 0);

        let readCnt = 0;

        if(this.tabIndex == 1){
            //console.log("===OnNotificationRefreshUI tabIndex===" + this.tabIndex);           

            let rankNews = sys.localStorage.getItem("notification_rank_news");
            if(rankNews == null)rankNews = [];
            else rankNews = JSON.parse(rankNews);
            
            let newNotifications = param[0][0]['rankInfoList'];
            readCnt = newNotifications.length;
            if(newNotifications != null && newNotifications.length > 0){
                let realNewNotifications = []; 
                for(var i = 0; i < newNotifications.length; i++){
                    let exist = false;
                    for(var j = 0; j < rankNews.length; j++){
                        if(newNotifications[i].id == rankNews[j].id){
                            rankNews[j] = newNotifications[i];
                            exist = true;
                            break;
                        }
                    }
                    if(!exist){
                        realNewNotifications.push(newNotifications[i]);
                    }
                }        
                
                sys.localStorage.setItem("notification_rank_ut", newNotifications[0].updateTime);     
                rankNews = realNewNotifications.concat(rankNews);
                //console.log("===OnNotifiationList rankNews===" + rankNews.length); 
                sys.localStorage.setItem("notification_rank_news", JSON.stringify(rankNews));  
    
            }
            this.mPages.children[1].getComponent(NotificationManager).Init(rankNews, 1);
        }else if(this.tabIndex == 3){
            //console.log("===OnNotificationRefreshUI tabIndex===" + this.tabIndex);           
            let systemNews = sys.localStorage.getItem("rank_reward_alert");
            if(systemNews == null)systemNews = [];
            else systemNews = JSON.parse(systemNews);
            
            let rankRewardList = param[0][0]['rankRewardAlert'];
            readCnt = rankRewardList.length;

            if(rankRewardList != null && rankRewardList.length > 0){
                let realNewNotifications = []; 
                for(var i = 0; i < rankRewardList.length; i++){
                    let exist = false;
                    for(var j = 0; j < systemNews.length; j++){
                        if(rankRewardList[i].id == systemNews[j].id){
                            systemNews[j] = rankRewardList[i];
                            exist = true;
                            break;
                        }
                    }
                    if(!exist){
                        realNewNotifications.push(rankRewardList[i]);
                    }
                }        
                
                sys.localStorage.setItem("rank_reward_alert_ut", rankRewardList[0].updateTime);     
                systemNews = realNewNotifications.concat(systemNews);
                //console.log("===OnNotifiationList systemNews===" + systemNews.length); 
                sys.localStorage.setItem("rank_reward_alert", JSON.stringify(systemNews));  

                // iro add
                sys.localStorage.setItem("notification_system_ut", rankRewardList[0].updateTime);
            }
            this.mPages.children[3].getComponent(NotificationManager).Init(systemNews, 3);
        }else if(this.tabIndex == 2){
            //console.log("===OnNotificationRefreshUI tabIndex===" + this.tabIndex);           

            let commentNews = sys.localStorage.getItem("notification_comment_news");
            if(commentNews == null)commentNews = [];
            else commentNews = JSON.parse(commentNews);
            
            let newNotifications = param[0][0]['userCommentList'];
            readCnt = newNotifications.length;
            if(newNotifications != null && newNotifications.length > 0){
                let realNewNotifications = []; 
                for(var i = 0; i < newNotifications.length; i++){
                    let exist = false;
                    for(var j = 0; j < commentNews.length; j++){
                        if(commentNews[j].id && newNotifications[i].id == commentNews[j].id){
                            commentNews[j] = {id: newNotifications[i].id, comment: newNotifications[i].replyContent, updateTime: newNotifications[i].updateTime, replyTime: newNotifications[i].replyTime, side: 1};
                            exist = true;
                            break;
                        }
                    }
                    if(!exist){
                        let data = {id: newNotifications[i].id, comment: newNotifications[i].replyContent, updateTime: newNotifications[i].updateTime, replyTime: newNotifications[i].replyTime, side: 1};
                        realNewNotifications.push(data);
                    }
                }        
                
                sys.localStorage.setItem("notification_comment_ut", newNotifications[0].updateTime);     
                commentNews = commentNews.concat(realNewNotifications);
                //console.log("===OnNotifiationList commentNews===" + commentNews.length); 
                sys.localStorage.setItem("notification_comment_news", JSON.stringify(commentNews));  

            }
            this.mPages.children[2].getComponent(SuggestionManager).Init(commentNews);
        }

        
        // if(this.mContext.mTotalNewsCnt > 0)this.mContext.mTotalNewsCnt -= parseInt(this.mTabs.node.children[0].children[this.tabIndex].children[1].children[0].getComponent(Label).string);
        if(this.mContext.mTotalNewsCnt > 0)this.mContext.mTotalNewsCnt -= readCnt;
        if(this.mContext.mTotalNewsCnt < 0)this.mContext.mTotalNewsCnt = 0;
    }

    



    public OnTabSelect(event: any, tabIndex: number){
        
        this.tabIndex = tabIndex;        
        this.mTabs.SelectTab(this.tabIndex); 

        if(this.mTabInitedArr[tabIndex] == 0){
            this.mTabInitedArr[tabIndex] = 1;
            UIManager.Instance.show("UILoading");
            this.getNotification(tabIndex);
        }else{
            if(tabIndex != 2){
                this.mPages.children[tabIndex].getComponent(NotificationManager).mNotificationScroll.scrollToTop();
            } else {
                this.mPages.children[tabIndex].getComponent(SuggestionManager).mSuggestionScroll.scrollToBottom();
            }
        }

        // //console.log("===OnTabSelect===" + tabIndex + " : " + this.mContext.mTotalNewsCnt);
        if(this.mTabs.node.children[0].children[tabIndex].children[1].active){
            let _this = this;
            // setTimeout(function () {     // iro block
                _this.mTabs.node.children[0].children[tabIndex].children[1].active = false;
            // }, 0);
        }
    }    

    private OnNotificationScrollEvent() {
        // //console.log("===OnNotificationScrollEvent===" + this.tabIndex);
        
        // if(this.tabIndex == 0){
        //   this.mServerNewsNode.active = false;
        // }else if(this.tabIndex == 2){
        //   this.mUserCommentNode.active = false;
        // }else if(this.tabIndex == 3){
        //   this.mSystemAlertNode.active = false;
        // }
    }

    public Show(){
        director.getScene()?.addChild(this.node);
    }

    public Hide(): void {
        //console.log("===UI Notification Hide===");
        this.OnTabSelect(null, 0);
        this.mContext.mUiNotification = null;
        this.mContext.showTotalNewsCnt();
        UIManager.Instance.Close("UINotification");
    }    
}


