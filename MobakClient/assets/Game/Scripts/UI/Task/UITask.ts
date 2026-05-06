
import { _decorator, Component, Node, Prefab, instantiate, Button, Label, game, ScrollView, find, Sprite, Animation, sys, AnimationComponent, resources } from 'cc';
import { UIWindow } from '../Common/UIWindow';
import { User } from '../../Models/User';
import { EventManager } from '../Common/Event/EventManager';
import { ListView } from '../Common/ListView/ListView';
import { ListViewItem } from '../Common/ListView/ListViewItem';
import { EventType } from '../Common/Event/EventType';
import { TabView } from '../Common/TabView/TabView';
import { DataManager } from '../../Managers/DataManager';
import { MessageBox, MessageBoxType } from '../Common/MessageBox';
import { ItemService } from '../../Services/ItemService';
import { UserService } from '../../Services/UserService';
import { RankManager } from '../../Managers/RankManager';
import List from '../Common/ScrollView/List';
import { NetClient } from '../../Network/NetClient';
import proto from "../../../Proto/proto";
import { UICharacterDetail } from '../UICharacterDetail/UICharacterDetail';
import { UITaskItem } from './UITaskItem';
import { MathUtil } from '../../Utils/MathUtil';
import { TipsManager } from '../TipsManager';
import { UIShowItem } from '../UIShowItem';
import { AchievementVo } from '../Battle/Vo/AchievementVo';
import { LoadResUtil } from '../../../../Scripts/Utils/LoadResUtil';
import { UIManager } from '../../../../Scripts/UI/Common/UIManager';
import { Constant } from 'db://assets/Scripts/Utils/Constant';
import { DataUtil } from '../../Utils/DataUtil';
const { ccclass, property } = _decorator;

@ccclass('UITask')
export class UITask extends UIWindow {

    // @property(List)
    // private taskItemList = null as unknown as List;
    // @property(ListView)
    // public taskListMain: ListView = null as unknown as ListView;

    @property(Node)
    public processValue: Node = null as unknown as Node;

    @property(Label)
    public todayActiveLabel = null as unknown as Label;

    @property(Label)
    public weekActveLabel = null as unknown as Label;

    @property(Node)
    public showItemNode: Node = null as unknown as Node;

    @property(Node)
    public mTab: Node = null as unknown as Node;

    @property(ListView)
    public dailyTasksListMain: ListView = null as unknown as ListView;

    @property(List)
    public dailyTasksViewList: List = null as unknown as List;

    @property(ListView)
    public allTasksListMain: ListView = null as unknown as ListView;
    @property(List)
    public allTasksViewList: List = null as unknown as List;

    @property(TabView)
    public tab: TabView = null as unknown as TabView;

    @property(Label)
    public mActiveValue = null as unknown as Label;

    @property(Label)
    public mNeedNum = null as unknown as Label;

    @property(Node)
    public scoresNode = null as unknown as Node;

    public dailyTasksList: any = [];

    public allTasksList: any = [];

    private tabIndex: number = -1 as unknown as number;


    private mDailyActiveValue: number = 0 as unknown as number;
    private mAllActiveValue: number = 0 as unknown as number;
    private mSelectedBoxId: number = 0 as unknown as number;
    private mReceivedBoxId: number = 0 as unknown as number;


    private dailyBoxRewardList: any = [];
    private allBoxRewardList: any = [];

    public boxAnimationTimer: any;


    onLoad() {
        this.tab.owner = this;
        this.dailyTasksListMain.owner = this;
        this.dailyTasksListMain.isAddScene = false;

        this.allTasksListMain.owner = this;
        this.allTasksListMain.isAddScene = false;
        // this.InitTaskInfo();
    }

    onEnable() {
        EventManager.Instance.addListener(EventType.OnTaskInfoRefreshUI, this.RefreshUI, this);
        EventManager.Instance.addListener(EventType.OnRewardTaskBoxRes, this.OnRewardTaskBox, this);
        EventManager.Instance.addListener(EventType.TabView_OnTabSelect, this.OnTabSelect, this);
        UserService.Instance.SendGetTaskInfo();
        // this.OnTabSelectFore();
        this.showItemNode.active = false;
        // this.unscheduleAllCallbacks();
        // this.LoadTasksInfo();
    }

    public RefreshUI() {
        // this.ClearList();
        this.InitTaskInfo();
        // this.LoadTasksInfo();
    }
    /**
    * 初始化
    */
    private InitTaskInfo(first: boolean = false) {
        let taskInfo = User.Instance.taskInfo;
        if (!taskInfo) {
            return;
        }


        let hasFinishedTask = false;
        // this.dailyTasksListMain.RemoveAll();
        this.dailyTasksList = [];
        this.allTasksList = [];
        let tasksData = sys.localStorage.getItem(Constant.TASKS);
        let tasksDataList = [];

        if (tasksData != null) tasksDataList = JSON.parse(tasksData);

        for (let taskId = 0; taskId < tasksDataList.length; taskId++) {
            const taskData = tasksDataList[taskId];
            if (taskData.taskType == 0) {
                this.dailyTasksList.push(taskData);
            } else if (taskData.taskType == 3) {
                this.allTasksList.push(taskData);
            }
        }

        for (let index = 0; index < this.dailyTasksList.length; index++) {
            const item = this.dailyTasksList[index];
            if (item.id == taskInfo.dailyTaskStateList[index].taskId) {
                item['isFinish'] = taskInfo.dailyTaskStateList[index].isFinish;
                item['nowValue'] = taskInfo.dailyTaskStateList[index].nowValue;
                item['takeRewardTime'] = taskInfo.dailyTaskStateList[index].takeRewardTime;
            }
        }


        for (let j = 0; j < this.allTasksList.length; j++) {
            const item = this.allTasksList[j];
            if (item.id == taskInfo.allTaskStateList[j].taskId) {
                item['isFinish'] = taskInfo.allTaskStateList[j].isFinish;
                item['nowValue'] = taskInfo.allTaskStateList[j].nowValue;
                item['takeRewardTime'] = taskInfo.allTaskStateList[j].takeRewardTime;
            }
        }

        // this.dailyTasksViewList.numItems = this.dailyTasksList.length;
        this.dailyBoxRewardList = taskInfo.dailyBoxRewardList;
        this.allBoxRewardList = taskInfo.allBoxRewardList;

        this.mDailyActiveValue = taskInfo.dailyActiveValue;
        this.mAllActiveValue = taskInfo.allActiveValue;
        this.OnTabSelect(undefined);
        // for (let k = 0; k < this.scoresNode.children.length; k++) {
        //     const node = this.scoresNode.children[k];
        //     if (k != 0) {
        //         node.getComponent(Label).string = Math.ceil(taskInfo.dailyTaskStateList.length * k / (this.scoresNode.children.length)) + "";
        //     }
        // }

        // this.mNeedNum.string = "AAAA " + this.dailyTasksList.length;
        // if (taskInfo.dailyActiveValue) {
        //     this.mActiveValue.string = taskInfo.dailyActiveValue + "";
        // } else {
        //     this.mActiveValue.string = "AA";
        // }

        // // this.processValue.setScale(this.mDailyActiveValue / (this.dailyTasksList.length -1) > 1 ? 1 : this.mDailyActiveValue / (this.dailyTasksList.length - 1), 1, 1);
        // let progress = this.mDailyActiveValue > (this.dailyTasksList.length - 2) ? 1 : this.mDailyActiveValue / (this.dailyTasksList.length - 2);
        // this.processValue.setScale(progress, 1, 1);


        // // for (let i = 0; i < taskInfo.dailyTaskList.length; i++) {
        // //     let taskVo = taskInfo.dailyTaskList[i] as proto.Message.NTaskVo;
        // //     this.tasksList.push(taskVo);
        // // }
        // // this.tasksList = this.tasksList.sort(MathUtil.sortBy('isFinish', true));  //状态倒序 
        // // this.todayActiveLabel.string = taskInfo.todayActiveValue + '';
        // // this.weekActveLabel.string = taskInfo.weekActiveValue + '';

        // // this.taskItemList.numItems = this.taskList.length;
        // // if (first) {
        // //     this.taskItemList.scrollTo(0);
        // // }
        // let isRed: boolean = false;

        // for (let i = 1; i <= taskInfo.dailyBoxRewardList.length; i++) {
        //     let isReward = taskInfo.dailyBoxRewardList[i - 1];
        //     let itemNode = find(`Panel/ProgressBonus/activeBoxButtion${i}`, this.node);
        //     if (!itemNode) itemNode = find(`Panel/SpecialBonus/activeBoxButtion${i}`, this.node);
        //     if (isReward == 1) {
        //         itemNode.getComponent(Sprite).grayscale = true;
        //         itemNode.getChildByName('Label-Get').active = true;
        //     } else {
        //         itemNode.getComponent(Sprite).grayscale = false;
        //         itemNode.getChildByName('Label-Get').active = false;
        //         //加宝箱跳动动画
        //         //  || (taskInfo.weekActiveValue >= (i - 5) * 500 && i > 5)
        //         if ((taskInfo.dailyActiveValue >= i * (taskInfo.dailyTaskStateList.length / 5))) {
        //             //运行摆动动画
        //             if (this.boxAnimationTimer) {
        //                 this.unschedule(this.boxAnimationTimer);
        //             }
        //             this.boxAnimationTimer = this.schedule(() => {
        //                 itemNode.getComponent(Animation).play('anim_baidong');
        //             }, 1, 10, 0);
        //             isRed = true;
        //         }
        //     }
        // }
        // //console.log('OnChangeTaskRedNum', isRed);
        // EventManager.Instance.dispatch(EventType.OnChangeTaskRedNum, isRed);

    }

    /**
     * 列表渲染
     */
    public OnDailyTasksListRender(node: Node, index: number) {
        let uiTaskItem = node.getComponent(UITaskItem);
        this.dailyTasksListMain.AddItem(node, uiTaskItem as ListViewItem);
        uiTaskItem?.SetItemInfo(this.dailyTasksList[index], this.node.getComponent(UITask));
    }

    public OnAllTasksListRender(node: Node, index: number) {
        let uiTaskItem = node.getComponent(UITaskItem);
        this.allTasksListMain.AddItem(node, uiTaskItem as ListViewItem);
        uiTaskItem?.SetItemInfo(this.allTasksList[index], this.node.getComponent(UITask));
    }

    /**
     * 领取宝箱按钮
     */
    // private activeBoxButtion(param: any, EventData: any) {
    //     //console.log('activeBoxButtion:', EventData);
    //     let check: boolean = true;
    //     if ((User.Instance.taskInfo.todayActiveValue >= EventData * 2)) {
    //         check = false;
    //     }
    //     this.showItemNode.active = true;
    //     this.onShowBoxItem(EventData);
    //     let taskInfo = User.Instance.taskInfo;

    //     for (let i = 1; i <= taskInfo.boxRewardList.length; i++) {
    //         let isReward = taskInfo.boxRewardList[i - 1];
    //         if (isReward == 1 && i == EventData) {
    //             TipsManager.Instance.showTips("AAA AA AAAAA.");
    //             return;
    //         }
    //     }

    //     if (check) {
    //         TipsManager.Instance.showTips("AAA AAAAA.");
    //         return;
    //     }

    //     //条件判断
    //     UserService.Instance.SendRewardTaskBox(EventData);
    // }

    //打开道具显示页面
    private async onShowBoxItem(boxId: number) {
        let index = 1;
        if (this && this.tabIndex != 0) {
            boxId += 10;
        }
        let Name = `DailyTaskBoxList`;
        let NameAll = `AllTaskBoxList`;
        if (boxId > 10) {
            Name = `AllTaskBoxList`;
            index = 11;
        }
        sys.localStorage.getItem('GameConfig')[Name];
        let gameConfig = JSON.parse(sys.localStorage.getItem('GameConfig'));
        let Value = gameConfig[Name];
        let ValueAll = gameConfig[NameAll];



        let Values = Value.split("|");
        for (let i = 0; i < Values.length; i++) {
            if (i == boxId - index) {
                let itemVoStr: string = Values[i];
                let itemVos = itemVoStr.split(",");
                for (let i = 0; i < itemVos.length; i++) {
                    //宝箱道具展示
                    let itemVo: string = itemVos[i];
                    let itemDefine = DataManager.Instance.items[parseInt(itemVo.split(":")[0])];
                    let itemNode = find(`UIShowItem${i}`, this.showItemNode);
                    itemNode.getChildByName('imgSprite').getComponent(Sprite).spriteFrame = LoadResUtil.getPictures(itemDefine.Icon1);
                    itemNode.getChildByName('itemName').getComponent(Label).string = itemDefine.Name + `x${parseInt(itemVo.split(":")[1])}`;

                    // let timer = this.schedule(() => {
                    //      itemNode.getComponent(Animation).play('anim_baidong');
                    //  }, 1, 3, 0);
                }
            }
        }
    }

    /**
     * 领取宝箱响应
     */
    private async OnRewardTaskBox(param: any): Promise<void> {

        console.log("OnRawrdTaskBox", param);
        let response = param[0];
        //弹出道具
        if (response.boxId !== 0 && response.boxId == this.mSelectedBoxId) {
            this.onShowItem(response.boxId, response.taskId);

            if (this.tabIndex == 0) {
                this.dailyBoxRewardList[response.boxId - 1] = 1;
                this.DrawBoxAnimation(0);
            } else if (this.tabIndex == 1) {
                this.allBoxRewardList[response.boxId - 11] = 1;
                this.DrawBoxAnimation(1);
            }
            EventManager.Instance.dispatch(EventType.OnChangeTaskRedNum, false);
        } else {
            // TipsManager.Instance.showTips(response.errormsg);
        }


        let task:any = null;
        if(this.tabIndex == 0) {
            for (let i = 0; i < this.dailyTasksList.length; i++) {
                const element = this.dailyTasksList[i];
                if(element.id == response.taskId) {
                    element['takeRewardTime'] = response.takeRewardTime;
                    task = element;
                }
            }

            this.dailyTasksViewList.numItems = this.dailyTasksList.length;

            this.dailyTasksViewList.node.active = true;
            this.allTasksViewList.node.active = false;
        } else {
            for (let j = 0; j < this.allTasksList.length; j++) {
                const element = this.allTasksList[j];
                if(element.id == response.taskId) {
                    element['takeRewardTime'] = response.takeRewardTime;
                    task = element;
                }
            }

            this.allTasksViewList.numItems = this.allTasksList.length;
            this.dailyTasksViewList.node.active = false;
            this.allTasksViewList.node.active = true;
        }
        
        if(task) {
            let itemList: Array<AchievementVo> = new Array<AchievementVo>();
            let coinId = DataUtil.queryItemByType(Constant.ItemType.COIN)?.ID;
            let achievementVo: AchievementVo = new AchievementVo(coinId, Number(task.reward));
            itemList.push(achievementVo);

            let uiShowItem = await UIManager.Instance.show("UIShowItem") as UIShowItem;
            if (uiShowItem) {
                uiShowItem.SetItemInfoList('AAAA', itemList);
            }
        } else {
            return;
        }
            
        if( response['allReceived'] !== undefined ) {
            EventManager.Instance.dispatch(EventType.RefreshTaskRedPoint, response['allReceived']);
        }
        
    }

    //打开道具显示页面
    private async onShowItem(boxId: number, taskId: number) {
        let Name = `DailyTaskBoxList`;
        let index = 1;
        if (boxId > 10) {
            Name = `AllTaskBoxList`;
            index = 11;
        }
        let Value = DataManager.Instance.gameConfig[Name];
        let Values = Value.split("|");
        let itemList: Array<AchievementVo> = new Array<AchievementVo>();
        // for (let i = 0; i < Values.length; i++) {
        //     if (i == boxId - index) {
                let itemVoStr: string = Values[boxId - index];
                let itemVos = itemVoStr.split(",");
                for (let i = 0; i < itemVos.length; i++) {
                    let itemVo: string = itemVos[i];
                    let achievementVo: AchievementVo = new AchievementVo(parseInt(itemVo.split(":")[0]), parseInt(itemVo.split(":")[1]));
                    itemList.push(achievementVo);
                }
        //     }
        // }
        if (itemList.length > 0) {
            let uiShowItem = await UIManager.Instance.show("UIShowItem") as UIShowItem;
            if (uiShowItem) {
                uiShowItem.SetItemInfoList('AAAA', itemList);
            }
        }
    }

    // private ClearList(): void {
    //     this.taskListMain.RemoveAll();
    // }

    private CloseUI(): void {
        UserService.Instance.GetUserStatusProgress();
        this.Close();
        // this.OnTabSelect(this.tabIndex);
        // if (User.Instance.taskInfo.todayActiveValue < 20) {
        //     AdManager.Instance.ShowChaPingAd();
        // }
    }

    private SendRewardTaskBox(param: any, customEventData: any) {
        let boxId = parseInt(customEventData);
        if (this.tabIndex == 1) {

            let isExist = false;
            const element = this.allBoxRewardList[boxId - 1];
            if (element) isExist = true;

            if ((isExist || this.mReceivedBoxId !== 0) || this.mReceivedBoxId == boxId + 10) {
                this.showItemNode.active = true;
                this.onShowBoxItem(boxId);
                this.mSelectedBoxId = boxId;
                // TipsManager.Instance.showTips("AA AAA AAAAA.");
            } else {
                if (boxId * (this.allTasksList.length / 5) > this.mAllActiveValue) {
                    this.showItemNode.active = true;
                    this.onShowBoxItem(boxId);
                    // TipsManager.Instance.showTips("AAA AAAAAA.");
                    boxId += 10;
                } else {
                    this.showItemNode.active = false;
                    boxId += 10;
                    UserService.Instance.SendRewardTaskBox(boxId, 0);
                }
                this.mSelectedBoxId = boxId;
            }

        } else {
            this.tabIndex = 0;
            let isExist = false;
            const element = this.dailyBoxRewardList[boxId - 1];
            if (element) isExist = true;

            if ((isExist || this.mReceivedBoxId !== 0) || this.mReceivedBoxId == boxId) {
                this.showItemNode.active = true;
                this.onShowBoxItem(boxId);
                this.mSelectedBoxId = boxId;
                // TipsManager.Instance.showTips("AA AAA AAAAA.");
            } else {
                if (boxId * (this.dailyTasksList.length / 5) > this.mDailyActiveValue) {
                    this.showItemNode.active = true;
                    this.onShowBoxItem(boxId);
                    this.mSelectedBoxId = boxId;
                    // TipsManager.Instance.showTips("AAA AAAAAA.");
                } else {
                    this.showItemNode.active = false;
                    this.mSelectedBoxId = boxId;
                    UserService.Instance.SendRewardTaskBox(boxId, 0);
                }
            }

        }
    }

    


    onDestroy() {
        //console.log('onDestroy')
        // this.taskListMain.removeListener();
        EventManager.Instance.removeAll(this);
    }


    // Added by kky1106
    OnTabSelect(param: any) {
        let tabIndex = param == undefined ? 0 : param[0];
        // if (this.tabIndex == tabIndex) return;
        this.tabIndex = tabIndex;

        this.showItemNode.active = false;

        if (this.tabIndex == 0) {
            this.dailyTasksListMain.RemoveAll();
            this.allTasksListMain.RemoveAll();

            this.dailyTasksViewList.node.active = true;
            this.allTasksViewList.node.active = false;
            this.dailyTasksViewList.numItems = this.dailyTasksList.length;

            // let uiTaskItem = this.dailyTasksListMain.getComponent(UITaskItem);
            // this.dailyTasksListMain.AddItem(uiTaskItem, uiTaskItem as ListViewItem);
            // uiTaskItem?.SetItemInfo(this.dailyTasksList[index], this.node.getComponent(UITask));

            // this.mDailyActiveValue = 
            if (this.mDailyActiveValue) {
                this.mActiveValue.string = this.mDailyActiveValue + "";
            } else {
                this.mActiveValue.string = "AA";
            }
            // this.processValue.setScale(this.mDailyActiveValue / (this.dailyTasksList.length - 1) > 1 ? 1 : this.mDailyActiveValue / (this.dailyTasksList.length - 1), 1, 1);
            let progress = this.mDailyActiveValue > (this.dailyTasksList.length - 2) ? 1 : this.mDailyActiveValue / (this.dailyTasksList.length - 2);
            this.processValue.setScale(progress, 1, 1);

            for (let k = 0; k < this.scoresNode.children.length; k++) {
                const node = this.scoresNode.children[k];
                if (k != 0) {
                    node.getComponent(Label).string = Math.ceil(this.dailyTasksList.length * k / (this.scoresNode.children.length)) + "";
                }
            }
            this.mNeedNum.string = "AAAA " + this.dailyTasksList.length;
            this.DrawBoxAnimation(0);
        } else if (this.tabIndex == 1) {
            this.dailyTasksListMain.RemoveAll();
            this.allTasksListMain.RemoveAll();

            this.dailyTasksViewList.node.active = false;
            this.allTasksViewList.node.active = true;
            this.allTasksViewList.numItems = this.allTasksList.length;
            if (this.mAllActiveValue) {
                this.mActiveValue.string = this.mAllActiveValue + "";
            } else {
                this.mActiveValue.string = "AA";
            }
            // this.processValue.setScale(this.mAllActiveValue / (this.allTasksList.length - 1) > 1 ? 1 : this.mAllActiveValue / (this.allTasksList.length - 1), 1, 1);
            let progress = this.mAllActiveValue > (this.allTasksList.length - 4) ? 1 : this.mAllActiveValue / (this.allTasksList.length - 4);
            this.processValue.setScale(progress, 1, 1);

            for (let k = 0; k < this.scoresNode.children.length; k++) {
                const node = this.scoresNode.children[k];
                if (k != 0) {
                    node.getComponent(Label).string = Math.ceil(this.allTasksList.length * k / (this.scoresNode.children.length)) + "";
                }
            }

            this.mNeedNum.string = "AAAA " + this.allTasksList.length;
            this.DrawBoxAnimation(1);
        }
    }

    DrawBoxAnimation(tabIndex : number) {
        this.unscheduleAllCallbacks();

        if (tabIndex == 0) {
            let isRed: boolean = false;
            for (let i = 1; i <= this.dailyBoxRewardList.length; i++) {
                let isReward = this.dailyBoxRewardList[i - 1];
                let itemNode = find(`Panel/ProgressBonus/activeBoxButtion${i}`, this.node);
                if (!itemNode) itemNode = find(`Panel/SpecialBonus/activeBoxButtion${i}`, this.node);
                if (isReward == 1) {
                    itemNode.getComponent(Sprite).grayscale = true;
                    itemNode.getChildByName('Label-Get').active = true;
                } else {
                    itemNode.getComponent(Sprite).grayscale = false;
                    itemNode.getChildByName('Label-Get').active = false;
                    //加宝箱跳动动画
                    //  || (taskInfo.weekActiveValue >= (i - 5) * 500 && i > 5)
                    if ((this.mDailyActiveValue >= i * (this.dailyTasksList.length / 5))) {
                        //运行摆动动画
                        // if (this.boxAnimationTimer) {
                        //     this.unschedule(this.boxAnimationTimer);
                        // }
                        this.boxAnimationTimer = this.schedule(() => {
                            itemNode.getComponent(Animation).play('anim_baidong');
                        }, 1, 10, 0);
                        isRed = true;
                    }
                }
            }
            EventManager.Instance.dispatch(EventType.OnChangeTaskRedNum, isRed);
        } else if (tabIndex == 1) {
            let isRed: boolean = false;
            for (let i = 1; i <= this.allBoxRewardList.length; i++) {
                let isReward = this.allBoxRewardList[i - 1];
                let itemNode = find(`Panel/ProgressBonus/activeBoxButtion${i}`, this.node);
                if (!itemNode) itemNode = find(`Panel/SpecialBonus/activeBoxButtion${i}`, this.node);
                if (isReward == 1) {
                    itemNode.getComponent(Sprite).grayscale = true;
                    itemNode.getChildByName('Label-Get').active = true;
                } else {
                    itemNode.getComponent(Sprite).grayscale = false;
                    itemNode.getChildByName('Label-Get').active = false;
                    //加宝箱跳动动画
                    //  || (taskInfo.weekActiveValue >= (i - 5) * 500 && i > 5)
                    if ((this.mAllActiveValue >= i * (this.allTasksList.length / 5))) {
                        //运行摆动动画
                        // if (this.boxAnimationTimer) {
                        //     this.unschedule(this.boxAnimationTimer);
                        // }
                        this.boxAnimationTimer = this.schedule(() => {
                            itemNode.getComponent(Animation).play('anim_baidong');
                        }, 1, 10, 0);
                        isRed = true;
                    }
                }
            }
            EventManager.Instance.dispatch(EventType.OnChangeTaskRedNum, isRed);
        }
    }
}
// ---end

// OnTabSelectFore() {
//     this.tab.SelectTabForse(this.tabIndex);
// }
