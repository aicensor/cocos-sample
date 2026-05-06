
import { _decorator, Component, Node, Prefab, instantiate, Button, Label } from 'cc';
import { UIWindow } from '../Common/UIWindow';
import { User } from '../../Models/User';
import proto from '../../../Proto/proto.js';
import { EventManager } from '../Common/Event/EventManager';
import { ListView } from '../Common/ListView/ListView';
import { UIHistoryRecordItem } from './UIHistoryRecordItem';
import { ListViewItem } from '../Common/ListView/ListViewItem';
import { EventType } from '../Common/Event/EventType';
import { TabView } from '../Common/TabView/TabView';
import { DataManager } from '../../Managers/DataManager';
import { MessageBox, MessageBoxType } from '../Common/MessageBox';
import { ItemService } from '../../Services/ItemService';
import { UserService } from '../../Services/UserService';
import { RankManager } from '../../Managers/RankManager';
import { FollowManager } from '../../Managers/FollowManager';
import List from '../Common/ScrollView/List';
import { FollowService } from '../../Services/FollowService';
const { ccclass, property } = _decorator;

@ccclass('UIHistoryRecord')
export class UIHistoryRecord extends UIWindow {

    @property(List) 
    private historyRecordList:List = null;
    @property(ListView)
    public listMain:ListView=null;

    private historyRecords:Array<any> = [];

    // added by vincent at 01/11/2025
    private mPageNum: number = 1 as unknown as number;
    private mTotalPage: number = 1 as unknown as number;

    @property(Label)
    public mEditPage: Label = null as unknown as Label;


    onEnable () {
        this.listMain.owner=this;
        this.listMain.isAddScene=false;
        EventManager.Instance.addListener( EventType.OnQueryHistoryRecordList, this.OnQueryHistoryRecordList,this );
    }

    public OnQueryHistoryRecordList(param: any){
        let response = param[0];
        this.historyRecords = response.historyRecords;
        this.mTotalPage = response.totalPage;
        this.RefreshUI();
    }

    public RefreshUI(){
        this.mEditPage.string = this.mPageNum + "";
        this.ClearList();
        this.InitHistoryRecord();
    }

     /**
     * 历史战绩列表初始化
     */
    private InitHistoryRecord(){
        this.historyRecordList.numItems = this.historyRecords ? this.historyRecords.length : 0; 
    }
    
   

    private ClearList():void{
        this.listMain.RemoveAll();
    }

     /**
     * 历史战绩列表渲染
     * @param node
     * @param index 
     */
    OnHistoryRecordListRender(node: Node, index: number) {
        if(!this.historyRecords){
            return;
        }
        let uiHistoryRecordItem=node.getComponent(UIHistoryRecordItem);
        this.listMain.AddItem(node,uiHistoryRecordItem as ListViewItem);
        uiHistoryRecordItem?.SetItemInfo(this.historyRecords[index]);
    }


    onDestroy(){
        this.listMain.removeListener();
        EventManager.Instance.removeAll(this);
    }

    next() {
        if( this.mPageNum < this.mTotalPage) {
            this.mPageNum ++;
        }
        this.mEditPage.string = this.mPageNum + "";
        UserService.Instance.SendQueryHistoryRecordList(User.Instance.user.id, this.mPageNum);
    }

    back() {
        if( this.mPageNum !== 1) {
            this.mPageNum --;
        }
        this.mEditPage.string = this.mPageNum + "";
        UserService.Instance.SendQueryHistoryRecordList(User.Instance.user.id, this.mPageNum);
    }

    fastForward() {
        this.mPageNum = this.mTotalPage;
        this.mEditPage.string = this.mPageNum + "";
        UserService.Instance.SendQueryHistoryRecordList(User.Instance.user.id, this.mTotalPage);
    }

    fastBackward() {
        this.mPageNum = 1;
        this.mEditPage.string = this.mPageNum + "";
        UserService.Instance.SendQueryHistoryRecordList(User.Instance.user.id, 1);
    }

    OnEditPage(editbox, customData) {
        let editPage = 1;
        if(editbox._string) editPage = parseInt(editbox._string);
        if(editPage > this.mTotalPage) {
            editPage = this.mTotalPage;
            this.mPageNum = editPage;
            this.mEditPage.string  = this.mTotalPage + "";
        } else {
            this.mPageNum = editPage;
            this.mEditPage.string  = editbox._string + "";
        }
        
        UserService.Instance.SendQueryHistoryRecordList(User.Instance.user.id, editPage);
       
    }

}
