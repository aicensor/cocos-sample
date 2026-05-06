
import { _decorator, Component, Node, Label, Sprite, SpriteFrame, loader, resources, director, Font, Prefab, instantiate } from 'cc';
import { MessageBox } from '../Common/MessageBox';
import { UISystemConfig } from '../UISystemConfig';
import { User } from '../../Models/User';
import { DataManager } from '../../Managers/DataManager';
import { TabView } from '../Common/TabView/TabView';
import { EventManager } from '../Common/Event/EventManager';
import { EventType } from '../Common/Event/EventType';
import { CharacterDefine } from '../../Data/CharacterDefine';
import proto from '../../../Proto/proto.js';
import { UIFollowLiveItem } from './UIFollowLiveItem';
import { ListView } from '../Common/ListView/ListView';
import { ListViewItem } from '../Common/ListView/ListViewItem';
import { FollowManager } from '../../Managers/FollowManager';
import List from '../Common/ScrollView/List';
import { FollowService } from '../../Services/FollowService';
const { ccclass, property } = _decorator;

/**
 * 关注直播
 */
@ccclass('UIFollowLive')
export class UIFollowLive extends Component {

    @property(List)
    private followLiveList = null as unknown as List;
    @property(TabView)
    public tab: TabView = null as unknown as TabView;
    @property(Prefab)
    public itemPrefab: Prefab = null as unknown as Prefab;
    @property(ListView)
    public listMain: ListView = null as unknown as ListView;
    private followList: Array<any> = [];

    private index: number = -1;  //选择索引
    private timer = null;
    start() {
        this.tab.isSelectedRepeatDispatch = true;
        this.listMain.isAddScene = false;
        EventManager.Instance.addListener(EventType.FollowListRefreshUI, this.FollowListRefreshUI, this);
        EventManager.Instance.addListener(EventType.TabView_OnTabSelect, this.OnTabSelect, this);
        let this_ = this;
        this.timer = setInterval(function () {
            //console.log('定时器刷新关注直播列表--------')
            this_.SendFollowList();
        }, 5000)
    }

    /**
     * 关注数据响应
     */
    private FollowListRefreshUI() {
        this.RefreshUI();
    }

    /**
     * 刷新UI
     */
    public RefreshUI() {
        //console.log('RefreshUI')

        this.ClearList();
        //获取对应索引
        this.followList = FollowManager.Instance.follows;
        this.followLiveList.numItems = this.followList.length;
    }

    /**
     * 切换选择
     * @param param 索引
     */
    private OnTabSelect(param: any) {
        let index = param[0];
        // if(this.index==index){
        //     return;
        // }
        this.index = index;
        //console.log('OnTabSelect index=' + this.index, this)
        this.SendFollowList();
    }

    private SendFollowList() {
        let queryUserState: proto.Message.QueryUserState = null;
        if (this.index == 0) {  //直播中
            queryUserState = proto.Message.QueryUserState.Live2_;
        } else if (this.index == 1) {  //在线
            queryUserState = proto.Message.QueryUserState.OnLine;
        } else if (this.index == 2) {  //离线
            queryUserState = proto.Message.QueryUserState.OffLine;
        }
        FollowService.Instance.SendFollowList(queryUserState);
    }

    private ClearList(): void {
        this.listMain.RemoveAll();
    }


    /**
     * 返回
     */
    back() {
        director.loadScene('UIMain');
    }

    /**
     * 关注/直播列表渲染
     * @param node
     * @param index 
     */
    OnFollowLiveListRender(node: Node, index: number) {
        let uiFollowLiveItem = node.getComponent(UIFollowLiveItem);
        this.listMain.AddItem(node, uiFollowLiveItem as ListViewItem);
        uiFollowLiveItem?.SetItemInfo(this.followList[index], this.index);
    }

    onDestroy() {
        //console.log('onDestroy')
        clearInterval(this.timer);
        EventManager.Instance.removeAll(this);
    }

}
