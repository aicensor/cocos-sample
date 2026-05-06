
import { _decorator, Node, EditBox, Sprite } from 'cc';
import { UIWindow } from '../Common/UIWindow';
import { EventManager } from '../Common/Event/EventManager';
import { ListView } from '../Common/ListView/ListView';
import { UIFollowItem } from './UIFollowItem';
import { ListViewItem } from '../Common/ListView/ListViewItem';
import { EventType } from '../Common/Event/EventType';
import { TabView } from '../Common/TabView/TabView';
import { FollowManager } from '../../Managers/FollowManager';
import List from '../Common/ScrollView/List';
import { FollowService } from '../../Services/FollowService';
import { TipsManager } from '../TipsManager';
import { RoomService } from '../../Services/RoomService';
import { UIRoom } from '../Room/UIRoom';
import proto from '../../../Proto/proto.js';
const { ccclass, property } = _decorator;

@ccclass('UIFollow')
export class UIFollow extends UIWindow {

    @property(List)
    private followList = null as unknown as List;
    @property(ListView)
    public listMain: ListView = null as unknown as ListView;
    @property(TabView)
    public tab: TabView = null as unknown as TabView;

    @property(Node)
    public nickNameInputNode: Node = null as unknown as Node;
    @property(EditBox)
    public nickNameInput: EditBox = null as unknown as EditBox;

    public selectedIndex: number = 0;  //选择索引
    private tabIndex: number = -1;  //选择的tab索引

    private uiFollowItem: UIFollowItem = null as unknown as UIFollowItem;
    
    private mMyFollows: any[];
    private mSearchK = 0;
    private mNRoom: any;

    @property(Sprite)
    private mFollowRedPoint: Sprite = null as unknown as Sprite;

    private mFollowRequest: boolean = false;

    private isRead: any = null;

    onLoad() {
        this.tab.owner = this;
        this.listMain.owner = this;
        this.listMain.isAddScene = false;

        this.mMyFollows = FollowManager.Instance.follows;
        this.mFollowRedPoint.enabled = this.mFollowRequest;
    }

    onEnable() {
        EventManager.Instance.addListener(EventType.TabView_OnTabSelect, this.OnTabSelect, this);
        EventManager.Instance.addListener(EventType.ListView_OnItemSelected, this.OnItemSelected, this);
        EventManager.Instance.addListener(EventType.FollowListRefreshUI, this.RefreshUI, this);
        EventManager.Instance.addListener(EventType.FollowListForseRefreshUI, this.OnTabSelectFore, this);
        EventManager.Instance.addListener(EventType.OnNickNameSearch_UI, this.OnNickNameSearch_UI, this);
        
        this.OnTabSelectFore();
        FollowManager.Instance.isOpenFollowUI = true;
        this.nickNameInput.string = "";
        this.mSearchK = 0;
        this.mNRoom = null;

        //console.log('===UIFollow enable===');
    }

    start() {
        this.mFollowRedPoint.enabled = this.mFollowRequest;
    }

    setNRoom(room: any){
        this.mNRoom = room;
    }

    isFollowRequest( show?: boolean, _callback?: any) {
        this.mFollowRedPoint.enabled = show;
        this.mFollowRequest = show;
        this.isRead = _callback;
    }

    /**
    * 切换选择
    * @param param 索引
    */
    private OnTabSelect(param: any) {
        let index = param[0];
        // if (this.tabIndex == index) {
        //     return;
        // }
        this.mFollowRedPoint.enabled = this.mFollowRequest;
        this.tabIndex = index;
        this.selectedIndex = 0;
        //console.log('===OnTabSelect UIFollow index===' + this.tabIndex);
        // this.nickNameInputNode.active = false;

        if (this.tabIndex == 0) {
            FollowService.Instance.SendFollowList2(4);
        } else if (this.tabIndex == 1) {
            // this.nickNameInputNode.active = true;
            if(this.mNRoom != null){
                FollowService.Instance.SendFollowList2(2);     
            }
            else{
                FollowService.Instance.SendFollowList2(3);     
            }            
        } else if( this.tabIndex == 2 ) {
            if(this.isRead !== null) this.isRead(false);
            this.mFollowRequest = false;
            this.mFollowRedPoint.enabled = false;
            FollowService.Instance.SendFollowList2(5);
        }

        this.nickNameInput.string = ""; // Added by kky1106
        // this.RefreshUI();
    }


    private OnTabSelectFore() {
        this.tab.SelectTabForse(this.tabIndex);
        //console.log('OnTabSelectFore=', this.tabIndex);
    }

    private OnItemSelected(param: any) {
        this.uiFollowItem = param[0] as UIFollowItem;
        //console.log('OnItemSelected=')
    }

    /**
     * 搜索点击
     */
    OnSearchClick() {
        if (!this.nickNameInput.string) {
            if(this.tabIndex == 0){
                FollowManager.Instance.follows = this.mMyFollows;
                this.RefreshUI();
                return;
            }
            TipsManager.Instance.showTips('AAA AAAAAA.');
            return;
        }
        if (this.nickNameInput.string.length < 2) {
            TipsManager.Instance.showTips('3AAAAAAAAAA.');
            return;
        }

        // Added by kky1106
        if(this.tabIndex == 1){RoomService.Instance.SendNickNameSearch(this.nickNameInput.string);}
        else{
            let follows = [];
            if(this.mMyFollows){
                for(var i = 0; i < this.mMyFollows.length; i++){
                    let friend = this.mMyFollows[i];
                    if(friend.nickname.indexOf(this.nickNameInput.string) >= 0){
                        follows.push(friend);
                    }
                }
                //console.log("===search follows===" + follows.length);
                FollowManager.Instance.follows = follows;
                this.RefreshUI();
            }
        }
        //  ---end
    }

    public OnNickNameSearch_UI(param: any) {        
        this.RefreshUI();
    }

    public RefreshUI() {
        //console.log('===UIFollow RefreshUI===');
        this.ClearList();
        this.InitFollow();
    }

    /**
    * 关注列表初始化
    */
    private InitFollow() {
        //console.log('===UIFollow InitFollow===' + FollowManager.Instance.follows.length + " : " + FollowManager.Instance.tuiJianFollows?.length);
        if (this.tabIndex == 1) {
            let follows = FollowManager.Instance.tuiJianFollows;
            this.followList.numItems = follows ? follows.length : 0;
        } else if( this.tabIndex == 2 ) {
            let followRequest = FollowManager.Instance.followRequests;
            this.followList.numItems = followRequest ? followRequest.length: 0;
        } else {
            // let follows = FollowManager.Instance.follows;
            let _follows = [];
            for (let i = 0; i < FollowManager.Instance.follows.length; i++) {
                const element = FollowManager.Instance.follows[i];
                _follows.push(element);
            }
            this.followList.numItems = FollowManager.Instance.follows ? FollowManager.Instance.follows.length : 0;
        }
    }

    private ClearList(): void {
        this.listMain.RemoveAll();
    }

    /**
    * 关注列表渲染
    * @param node
    * @param index 
    */
    OnFollowListRender(node: Node, index: number) {
        let follows;
        if (this.tabIndex == 1) {
            follows = FollowManager.Instance.tuiJianFollows;
        } else if( this.tabIndex == 2 ) {
            follows = FollowManager.Instance.followRequests;
        } else {
            follows = FollowManager.Instance.follows;
            //console.log("===follows===" + follows.length);
        }
        if (!follows) {
            return;
        }

        follows.sort((a : any, b : any) => {
            let bIsOnline = b?.status == true ? 1 : 0;
            let aIsOnline = a?.status == true ? 1 : 0;
            return bIsOnline - aIsOnline;
        });

        let uiFollowItem = node.getComponent(UIFollowItem);
        this.listMain.AddItem(node, uiFollowItem as ListViewItem);

        uiFollowItem?.SetItemInfo(follows[index]);

        if(this.tabIndex == 1){
            if(this.mNRoom != null) uiFollowItem.inviteButton.active = true;
            else uiFollowItem.followButton.active = true;
            uiFollowItem.mAcceptButton.active = false;
            uiFollowItem.mRejectButton.active = false;
        } else if( this.tabIndex == 2 ) {
            uiFollowItem.inviteButton.active = false;
            uiFollowItem.cancelFollowButton.active = false;
            uiFollowItem.mAcceptButton.active = true;
            uiFollowItem.mRejectButton.active = true;
        }
        else{
            if(this.mNRoom != null && uiFollowItem.user.status) uiFollowItem.inviteButton.active = true;
            else if(this.mNRoom == null) uiFollowItem.cancelFollowButton.active = true;
            uiFollowItem.mAcceptButton.active = false;
            uiFollowItem.mRejectButton.active = false;
        }
    }

    onDestroy() {
        //console.log('===UIFollow onDestroy===')
        FollowManager.Instance.isOpenFollowUI = false;
        this.listMain.removeListener();
        EventManager.Instance.removeAll(this);
    }

    // Added by kky1106
    onNickNameEnter() {
        //console.log('===onNickNameEnter===');
        this.OnSearchClick();
    }    

    public OnCloseClick(): void {
        super.Close();
        //console.log('===UIFollow OnCloseClick===');
        this.nickNameInput.string = "";
    }

    OnClickInvite (event: any){
        if(this.mNRoom == null)return;
        event.target.active = false;
        let parent = event.target.parent.parent;
        let script = parent.getComponent("UIFollowItem");
        RoomService.Instance.SendInviteRequest(script.user.id, UIRoom.inviteTeamType);

        let node = event.target;
        setTimeout(function(){
            node.active = true;
        }, 9000);
    }
    // ---end

    
}
