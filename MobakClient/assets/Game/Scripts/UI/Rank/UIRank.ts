
import { _decorator, Component, Node, Prefab, instantiate, Button, Label, game, ScrollView, Sprite } from 'cc';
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
import { UIRankItem } from './UIRankItem';
import proto from "../../../Proto/proto";
import { UICharacterDetail } from '../UICharacterDetail/UICharacterDetail';
import { LoadResUtil } from 'db://assets/Scripts/Utils/LoadResUtil';
const { ccclass, property } = _decorator;

@ccclass('UIRank')
export class UIRank extends UIWindow {

    @property(List)
    private rankingList = null as unknown as List;
    @property(ListView)
    public rankListMain: ListView = null as unknown as ListView;
    @property(TabView)
    public tab: TabView = null as unknown as TabView;
    @property(Label)
    public myRankLabel = null as unknown as Label;

    public selectedIndex: number = 0;// 选择的Item
    private tabIndex: number = 3;  //选择的tab索引

    private rankList: Array<proto.Message.NUserRankVo> = [];

    // added by vincent at 05/11/2025
    private mPlayMode = 1;
    private mRankType = 0;

    @property(Label)
    public mMyRank = null as unknown as Label;
    

    @property(TabView)
    public mPlayModeTab: TabView = null as unknown as TabView;

    private mMyRanking:number = 0 as unknown as number;

    @property(Sprite)
    public avatarSprite: Sprite = null as unknown as Sprite;

    @property(Node)
    public mMyInfo: Node;

    onLoad() {
        this.tab.owner = this;
        this.mPlayModeTab.owner = this;
        this.rankListMain.owner = this;
        this.rankListMain.isAddScene = false;
        // this.mMyInfo.active = false;
    }

    onEnable() {
        EventManager.Instance.addListener(EventType.TabView_OnTabSelect, this.OnTabSelect, this);
        EventManager.Instance.addListener(EventType.ListView_OnItemSelected, this.OnItemSelected, this);
        EventManager.Instance.addListener(EventType.RankInfoRefreshUI, this.InitRankInfo, this);
        this.RefreshUI();
    }

    public RefreshUI() {
        this.ClearList();
        this.rankList = [];
        this.tabIndex = 3; // AAAA
        this.mPlayMode = 2; // AAA
        UserService.Instance.SendGetRankInfo(this.tabIndex, this.mPlayMode);
        // this.InitRankInfo();
    }

    /**
    * 排行榜初始化
    */
    private InitRankInfo(param: any) {
        console.log("===vincent: UIRank: InitRankInfo: {param}", param[0]);
        this.rankListMain.RemoveAll();
        this.rankList = [];
        let response = param[0] as proto.Message.GetRankInfoResponse;
        let tempArray = response.topRanks;
        let mergedArray = [];
        if(response.myAroundRanks.length > 0) tempArray.push(null);
        
        mergedArray = [...tempArray, ...response.myAroundRanks];
        this.rankList = mergedArray;
        if (response.myRanking) {
            // this.mMyRank.string = response.myRanking + "";
            // this.mMyInfo.active = true;
            this.mMyInfo.getChildByName('rank').getComponent(Label).string = response.myRanking + "";
        } else {
            // this.mMyRank.string = "AA";
            // this.mMyInfo.active = false;
            this.mMyInfo.getChildByName('rank').getComponent(Label).string = "AA";
        }
        this.mMyInfo.getChildByName('userName').getChildByName("Label").getComponent(Label).string = User.Instance.user.nickname;
            
        if (User.Instance.user.avatar == "avatar_male" || User.Instance.user.avatar == "avatar_female") {
            this.avatarSprite.spriteFrame = LoadResUtil.getPictures(User.Instance.user.avatar);
        } else {
            UserService.Instance.downloadImage("avatar", User.Instance.user.avatar, this.avatarSprite);
        }


        this.rankingList.numItems = mergedArray.length;
        this.mMyRanking = response.myRanking;
        if(response.myRanking - 2 > 0) {
            this.rankingList.scrollTo(response.myRanking - 3);
        } else {
            this.rankingList.scrollTo(response.myRanking - 1);
        }


        
    }

    /**
     * 排行列表渲染
     */
    public OnRankingListRender(node: Node, index: number) {
        console.log("OnRankingListRender: rankingList", this.rankList);
        let uiRankItem = node.getComponent(UIRankItem);
        this.rankListMain.AddItem(node, uiRankItem as ListViewItem);
        uiRankItem?.SetItemInfo(this.rankList[index], index);
    }


    private ClearList(): void {
        this.rankListMain.RemoveAll();
    }

    /**
    * 切换选择
    * @param param 索引
    */
    private OnTabSelect(param: any) {
        // let index = param[0];
        // let tabButton = param[1];
        // // if (this.tabIndex == index) {
        // //     return;
        // // }

        // if (tabButton.tabName._string == "AAA") {
        //     this.mPlayMode = 1;
        // } else if(tabButton.tabName._string == "AAA"){
        //     this.mPlayMode = 2;
        // }

        // if (tabButton.tabName._string == "AAA") {
        //     this.tabIndex = 0;
        // } else if(tabButton.tabName._string == "AAA"){
        //     this.tabIndex = 1;
        // }else if(tabButton.tabName._string == "AAA"){
        //     this.tabIndex = 2;
        // }else if(tabButton.tabName._string == "AAAA"){
        //     this.tabIndex = 3;
        // }
        
        // this.selectedIndex = 0;
        // this.rankList = [];
        // this.tabIndex = 3;
        // if(this.mPlayMode) {
        //     UserService.Instance.SendGetRankInfo(this.tabIndex, this.mPlayMode);
        // }
    }


    private async OnItemSelected(param: any) {
        let uiRankItem = param[0] as UIRankItem;
        //console.log('OnItemSelected')
    }


    onDestroy() {
        //console.log('onDestroy')
        this.rankListMain.removeListener();
        EventManager.Instance.removeAll(this);
    }

    OnMoveToMyRank() {
        this.rankingList.scrollTo(this.mMyRanking - 1);
    }

}
