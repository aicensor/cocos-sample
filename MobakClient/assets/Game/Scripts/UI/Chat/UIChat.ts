
import { _decorator, Component, Node, Prefab, instantiate, Button, EditBox, Size, Label, size, Sprite, Layout, Input, game, sys, find, debug, RichText, UITransform } from 'cc';
import { UIWindow } from '../Common/UIWindow';
import { User } from '../../Models/User';
import proto from '../../../Proto/proto.js';
import { EventManager } from '../Common/Event/EventManager';
import { ListView } from '../Common/ListView/ListView';
import { UIChatItem } from './UIChatItem';
import { ListViewItem } from '../Common/ListView/ListViewItem';
import { EventType } from '../Common/Event/EventType';
import { TabView } from '../Common/TabView/TabView';
import { DataManager } from '../../Managers/DataManager';
import { MessageBox, MessageBoxType } from '../Common/MessageBox';
import { ItemService } from '../../Services/ItemService';
import { ChatManager } from '../../Managers/ChatManager';
import { UserService } from '../../Services/UserService';
import { ChatUserVo } from '../../Vo/ChatUserVo';
import { MathUtil } from '../../Utils/MathUtil';
import { UIChatUserItem } from './UIChatUserItem';
import { ChatService } from '../../Services/ChatService';
import { TipsManager } from '../TipsManager';
import List from '../Common/ScrollView/List';
import { LocalStorageUtil } from '../../Utils/LocalStorageUtil';
import { WxGame } from '../../Platform/WxGame';
import { ItemManager } from '../../Managers/ItemManager';
import { DataUtil } from '../../Utils/DataUtil';
import { MessageItemBox } from '../Common/MessageItemBox';
import { UIShowItem } from '../UIShowItem';
import { TabButton } from '../Common/TabView/TabButton';
import { UIManager } from '../../../../Scripts/UI/Common/UIManager';
import { Constant } from '../../../../Scripts/Utils/Constant';
import { UIChatReW } from './UIChatReW';
import { FollowService } from '../../Services/FollowService';
import { FollowManager } from '../../Managers/FollowManager';
import { Util } from '../../Utils/Util';
const { ccclass, property } = _decorator;

@ccclass('UIChat')
export class UIChat extends UIWindow {


    @property(TabView)
    public tab: TabView = null as unknown as TabView;
    @property(RichText)
    public contentEditBox = null as unknown as RichText;
    @property(ListView)
    public privateUserListMain: ListView = null as unknown as ListView;
    @property(Node)
    public compChatContent = null as unknown as Node;
    @property(Node)
    public privateChatContent = null as unknown as Node;
    // @property(Node)
    // public roomChatContent = null as unknown as Node;
    @property(Button)
    public select1Button = null as unknown as Button;
    @property(Button)
    public select2Button = null as unknown as Button;


    @property(Node)
    public chatIconBg = null as unknown as Node;
    @property(List)
    private compList = null as unknown as List;
    @property(List)
    private userList = null as unknown as List;
    @property(List)
    private privateList = null as unknown as List;
    // @property(Sprite)
    // public compChatMsgSprite: Sprite = null as unknown as Sprite;
    // @property(Sprite)
    // public privateChatMsgSprite: Sprite = null as unknown as Sprite;
    // @property(Sprite)
    // public roomChatMsgSprite: Sprite = null as unknown as Sprite;
    // @property(Label)
    // public daLaBaCountLabel: Label;
    // @property(Node)
    // public LaBaNode: Node;

    @property(Prefab)
    private uiChatReWPrefab = null as Prefab;

    @property(RichText)
    private mChatString = null as RichText;

    public index: number = -1;  //选择索引

    private uiChatUserItem = null as unknown as UIChatUserItem;
    private privateUserSelectedIndex = -1;   //私聊用户选择索引
    private selectedPrivateUserId = 0;  //私聊选择的用户id

    private mMessageIdArray: any = [];
    private mPrivateUserList: any = [];

    private isCompMsgRead = false;
    private isPrivateMsgRead = false;

    private mChatIdArray:any = [];


    @property(Node)
    private mCompRedNode = null as Node;

    @property(Node)
    private mPrivateRedNode = null as Node;

    @property(Sprite)
    private mCompChatBg = null as unknown as Sprite;

    public mChatDataList: any = [];

    onLoad() {
        this.tab.owner = this;
        this.privateUserListMain.owner = this;
        this.privateUserListMain.isAddScene = false;
        var chatData = sys.localStorage.getItem(Constant.CHAT_LIST);
        var chatDataList = [];
        if(chatData != null)chatDataList = JSON.parse(chatData);
        this.mChatDataList = chatDataList;
        
    }

    onEnable() {
        //console.log('UIChat onEnable')
        EventManager.Instance.addListener(EventType.TabView_OnTabSelect, this.OnChangeChannel, this);
        EventManager.Instance.addListener(EventType.ListView_OnItemSelected, this.OnPrivateUserSelected, this);
        EventManager.Instance.addListener(EventType.OnChat_UI, this.OnChat_UI, this);
        EventManager.Instance.addListener(EventType.OnPrivateUserStatusChange, this.OnPrivateUserStatusChange, this);
        EventManager.Instance.addListener(EventType.OnChangeRedNum, this.OnChangeRedNum, this);
        EventManager.Instance.addListener(EventType.OnItemBuy_UI, this.OnItemBuyUI, this);
        EventManager.Instance.addListener(EventType.FollowListRefreshUI, this.updatePrivateUserRefresh_UI, this);
        //初始化所有表情
        let chatIconArr = this.chatIconBg.children;
        let tempChatIcon = null as unknown as Node;
        for (let i = 0; i < 63; i++) {
            let newChatIcon = null;
            if (i < chatIconArr.length) {
                newChatIcon = chatIconArr[i];
                if (!tempChatIcon) {
                    tempChatIcon = newChatIcon;
                }
            } else {
                newChatIcon = instantiate(tempChatIcon);
            }
            let iconName = i + 1 < 10 ? '0' + (i + 1) : i + 1;
            newChatIcon.name = iconName + '';
            let sprite = newChatIcon.getComponent(Sprite);
            sprite.spriteFrame = sprite.spriteAtlas.getSpriteFrame(iconName + '');
            this.chatIconBg.addChild(newChatIcon);
            newChatIcon.on(Input.EventType.TOUCH_END, this.OnChatIconClick, this);
        }
        ChatManager.Instance.isOpenChatUI = true;
        this.OnChangeRedNum();
        this.updateDaLaBaCountUI();
        this.privateUserListMain.RemoveAll();
        this.OnPrivateUserStatusChange();
        if (this.index == 0) {  //综合
            //初始化综合列表
            let compMessages = ChatManager.Instance.compMessages;
            this.compList.numItems = compMessages.length;
            if (compMessages.length < 5) {
                this.compList.scrollTo(0);
            } else {
                this.compList.scrollTo(compMessages.length);
            }
        }
    }

    start() {
        this.contentEditBox.string = '';
        this.mChatIdArray = [];
    }

    onDisable() {
        //console.log('UIChat onDisable')
        // this.privateUserSelectedIndex = -1;
        ChatManager.Instance.isOpenChatUI = false;
    }

    /**
     * 更新大喇叭数量UI
     */
    private updateDaLaBaCountUI() {
        //查询背包大喇叭数量
        let daLaBaCount = ItemManager.Instance.queryCountByItemType(Constant.ItemType.DALABA);
        //console.log('ChangeChatChannel daLaBaCount=', daLaBaCount)
        // this.daLaBaCountLabel.string = daLaBaCount + '';
    }

    /**
     * 切换聊天频道 0、综合  1、私聊  2、房间
     */
    public ChangeChatChannel(index: number, user?: proto.Message.NUser) {
        
        console.log('ChangeChatChannel index=', index)
        if (index < 0) {
            index = 0;
        }
        this.tab.defaultIndex = index;
        this.tab.isSelectedRepeatDispatch = true;
        if (index == 1 && user) {    //私聊列表更新用户
            //console.log('ChangeChatChannel index == 1 && user')
            let chatUserVo = new ChatUserVo(user.id, user.nickname, user.userLevel, user.id, user.status ? 0 : 1, new Date().getTime(), user.avatar);
            ChatManager.Instance.UpdatePrivateUserListOrder(chatUserVo);
            this.PrivateUserSelected(chatUserVo, 0);
        }
    }

    /**
     * 表情点击
     * @param param 
     */
    private OnChatIconClick(param: any) {
        let name = param.currentTarget._name as string;
        // //console.log(name)
        var chatData = sys.localStorage.getItem(Constant.CHAT_LIST);
        var chatDataList = [];
        if(chatData != null)chatDataList = JSON.parse(chatData);

        // if(this.contentEditBox.string.length > 0) {
        //     let isExist = this.contentEditBox.string.includes(",");
        //     if(isExist) {
        //         this.contentEditBox.string = this.contentEditBox.string + (parseInt(name) + chatDataList.length) + ',';
        //     } else {
        //         this.contentEditBox.string = this.contentEditBox.string + "," + (parseInt(name) + chatDataList.length) + ',';
        //     }
            
        // } else {
        //     this.contentEditBox.string = this.contentEditBox.string + ' ' +(parseInt(name) + chatDataList.length) + ' ';
        // }

        this.contentEditBox.string += Util.getChatContent("[" + name + "]", -1)
        // this.contentEditBox.string += str;
        this.mChatIdArray.push(parseInt(name) + chatDataList.length);
        this.chatIconBg.active = false;
    }

    /**
     * 用户选择
     * @param param 
     */
    private OnPrivateUserSelected(param: any) {
        if (this.index == 0) {  //不是私聊
            return;
        }
        this.uiChatUserItem = param[0] as UIChatUserItem;
        //console.log('OnPrivateUserSelected selectedPrivateUserId=' + this.selectedPrivateUserId)
        this.PrivateUserSelected(this.uiChatUserItem.chatUserVo, this.uiChatUserItem.index);
    }

    /**
     * 用户选择
     * @param chatUserVo 
     * @param index 
     */
    private PrivateUserSelected(chatUserVo: ChatUserVo, index: number) {
        this.privateUserSelectedIndex = index;
        if (chatUserVo) {
            this.selectedPrivateUserId = chatUserVo.userId;
        }

        //私聊用户信息列表
        this.updatePrivateList();
        ChatManager.Instance.SelectedChannel(null, this.selectedPrivateUserId, this.index);
    }


    /**
     * 点击发送
     */
    public async OnClickSend() {
        var chatData = sys.localStorage.getItem(Constant.CHAT_LIST);
        var chatDataList = [];
        if(chatData != null)chatDataList = JSON.parse(chatData);

        this.index = this.index < 0 ? 0 : this.index;
        //console.log('OnClickSend index=' + this.index)
        if (!this.contentEditBox.string) {
            TipsManager.Instance.showTips('AAA AAA AAAAAA.');
            return;
        }

        if (sys.platform == Constant.WECHAT_GAME) {
            let this_ = this;
            let callback = (content) => {
                this_.sendChat(content);
            }
            WxGame.wxMsgCheck(User.Instance.user.id, this.contentEditBox.string, callback);
            this.contentEditBox.string = '';
            return;
        }
        //console.log("this.mMessaagIdArray", this.mMessageIdArray);
        //console.log("this.mChatString.string.", this.mChatString.string);

        this.sendChatIdArray(this.mChatIdArray);
        this.mMessageIdArray = [];
        this.mChatIdArray = [];
        this.mChatString.string = "";
        this.contentEditBox.string = "";

    }

    private async sendChat(content: string): Promise<void> {
        if (this.index == 0) {   //综合
            let dalabaCount = ItemManager.Instance.queryCountByItemType(Constant.ItemType.DALABA);
            // if (dalabaCount < 1) {
            //     let itemDefine = DataUtil.queryItemByType(Constant.ItemType.DALABA);
            //     if (itemDefine) {
            //         let confirmObj = await MessageItemBox.Show("AA", itemDefine);
            //         let this_ = this;
            //         EventManager.Instance.addListener(EventType.UIMessageItemBox_OnClickYes, function () {
            //             let count = parseInt(confirmObj.input.string);
            //             ItemService.Instance.SendItemBuy(3, itemDefine.ID, count);
            //         }, confirmObj);
            //         TipsManager.Instance.showTips('A AAAA AAAAA AA AAAAAA.');
            //     }
            //     return;
            // }
            ChatService.Instance.SendChat(proto.Message.ChatChannel.Comp, content, Constant.ChatChannel.Comp);
            this.contentEditBox.string = '';
        } else if (this.index == 1) {    //私聊
            if (!this.uiChatUserItem) {
                MessageBox.Show("AAA AAAA AAAAAA.", "AA");
                return;
            }
            this.contentEditBox.string = '';
            let chatUserVo = this.uiChatUserItem.chatUserVo;
            ChatService.Instance.SendChat(proto.Message.ChatChannel.Private, content, Constant.ChatChannel.Private, chatUserVo.userId, chatUserVo.nickName, chatUserVo.level,
                chatUserVo.cCharacterId);
        } else if (this.index == 2) {    //A
            //console.log('room SendChat=' + (JSON.stringify(ChatManager.Instance.roomMessages)) + ',index=' + this.index);
            ChatService.Instance.SendChat(proto.Message.ChatChannel.RoomChat, content, Constant.ChatRoomType.Room_);
        }
    }

    private async sendChatIdArray(content: []): Promise<void> {
        if (this.index == 0) {   //public
            let dalabaCount = ItemManager.Instance.queryCountByItemType(Constant.ItemType.DALABA);
            // if (dalabaCount < 1) {
            //     let itemDefine = DataUtil.queryItemByType(Constant.ItemType.DALABA);
            //     if (itemDefine) {
            //         let confirmObj = await MessageItemBox.Show("AA", itemDefine);
            //         let this_ = this;
            //         EventManager.Instance.addListener(EventType.UIMessageItemBox_OnClickYes, function () {
            //             let count = parseInt(confirmObj.input.string);
            //             ItemService.Instance.SendItemBuy(3, itemDefine.ID, count);
            //         }, confirmObj);
            //         TipsManager.Instance.showTips('A AAAA AAAAA AA AAAAAA.');
            //     }
            //     return;
            // }
            ChatService.Instance.SendChatIdArray(proto.Message.ChatChannel.Comp, content, Constant.ChatChannel.Comp);
            this.contentEditBox.string = '';
        } else if (this.index == 1) {    //private
            if (!this.uiChatUserItem) {
                MessageBox.Show("AAA AAAA AAAAAA.", "AA");
                return;
            }
            this.contentEditBox.string = '';
            let chatUserVo = this.uiChatUserItem.chatUserVo;
            ChatService.Instance.SendChatIdArray(proto.Message.ChatChannel.Private, content, Constant.ChatChannel.Private, chatUserVo.userId, chatUserVo.nickName, chatUserVo.level,
                chatUserVo.cCharacterId);
        } else if (this.index == 2) {    //A
            //console.log('room SendChat=' + (JSON.stringify(ChatManager.Instance.roomMessages)) + ',index=' + this.index);
            ChatService.Instance.SendChatIdArray(proto.Message.ChatChannel.RoomChat, content, Constant.ChatRoomType.Room_);
        }
    }

    /**
    * 购买成功响应
    * @param param 
    */
    private OnItemBuyUI(param: any) {
        let response = param[0];
        this.updateDaLaBaCountUI();
        this.onShowItem(response.itemId, response.count);
    }

    //打开道具显示页面
    private async onShowItem(itemId: number, count: number) {
        await UIManager.Instance.show("UIShowItem");
        // UIShowItem.Instance.SetItemInfo(itemId, count);
        let uiShowItem = await UIManager.Instance.show("UIShowItem") as UIShowItem;
        if (uiShowItem) {
            uiShowItem.SetItemInfo(itemId, count);
        }
    }

    /**
   * 打开表情框
   */
    public async OnClickChatIcon() {
        if (this.chatIconBg.active) {
            this.chatIconBg.active = false;
        } else {
            this.chatIconBg.active = true;
        }
    }


    /**
    * 切换选择频道
    * @param param 索引
    */
    private OnChangeChannel(param: any) {

        let index = param[0];
        // if (this.index == index) {
        //     return;
        // }
        this.index = index;
        // if (index == 0) {  //综合
        //     this.LaBaNode.active = true;
        // } else {
        //     this.LaBaNode.active = false;
        // }
        //console.log('OnChangeChannel index=' + this.index)
        //切换频道显示聊天
        this.compChatContent.active = (index == 0);
        this.privateChatContent.active = (index == 1);
        // this.roomChatContent.active = (index == 2);
        if(ChatManager.Instance.compNum == 0) {
            this.isCompMsgRead =true;
        } 
        if(ChatManager.Instance.GetPrivateChatMsgNum() == 0) {
            this.isPrivateMsgRead = true;
        }
        this.mCompRedNode.getChildByName('Label').getComponent(Label).string = ChatManager.Instance.compNum + "";
        this.mPrivateRedNode.getChildByName('Label').getComponent(Label).string = ChatManager.Instance.GetPrivateChatMsgNum() + "";
        if (index == 0) {  //综合
            ChatManager.Instance.SelectedChannel(proto.Message.ChatChannel.Comp, 0, this.index);
            this.compList.numItems = ChatManager.Instance.compMessages.length;
            if (ChatManager.Instance.compMessages.length >= 5) {
                this.compList.scrollTo(ChatManager.Instance.compMessages.length);
            } else {
                this.compList.scrollTo(0);
            }

            if (ChatManager.Instance.compMessages.length > 0) {
                let lastCompMessage = ChatManager.Instance.compMessages[ChatManager.Instance.compMessages.length - 1];
                LocalStorageUtil.SetItem(LocalStorageUtil.compLastMsgTime, lastCompMessage.time + '');
            }
            
            if(!this.isCompMsgRead) this.mCompRedNode.active = true;
            this.isCompMsgRead =true;
            if(!this.isPrivateMsgRead) this.mPrivateRedNode.active = true;
            this.mCompChatBg.node.active = true;
        } else if (index == 1) {  //私聊
            this.mCompChatBg.node.active = false;
            // ChatManager.Instance.chatUserVoList = [];
            FollowService.Instance.SendFollowList2(4);
            
            let chatUserList = ChatManager.Instance.chatUserVoList;
            // // this.mPrivateUserList = ChatManager.Instance.chatUserVoList;
            ChatManager.Instance.chatUserVoList = [];
            for (let index = 0; index < FollowManager.Instance.follows.length; index++) {
                const follow = FollowManager.Instance.follows[index];
                let vo = null;
                chatUserList = chatUserList.filter((vo)=> {
                    return vo.userId !== follow.id;
                });
                // ChatManager.Instance.UpdatePrivateUserListOrder(chatUserVo);
            }
            
            //console.log("chatUserList", chatUserList);
            for (let index = 0; index < chatUserList.length; index++) {
                const element = chatUserList[index];
                ChatManager.Instance.chatUserVoList.push(element);
            }

            //console.log("follows", FollowManager.Instance.follows);
            for (let index = 0; index < FollowManager.Instance.follows.length; index++) {
                const follow = FollowManager.Instance.follows[index];
                let vo = new ChatUserVo(follow.id, follow.nickname, follow.userLevel, follow.id, follow.status ? 0 : 1, new Date().getTime(), follow.avatar);
                ChatManager.Instance.chatUserVoList.push(vo);
                // ChatManager.Instance.UpdatePrivateUserListOrder(chatUserVo);
            }
            



            // //console.log("UIChat.chatUserVoList2", ChatManager.Instance.chatUserVoList);
            // //console.log("chatUserList", chatUserList);
            // //console.log("Follower.Instance.follows", FollowManager.Instance.follows);
            // //console.log("this.mPrivateUserList", this.mPrivateUserList);

            // for (let index = 0; index < chatUserList.length; index++) {
            //     const element = chatUserList[index];
            //     this.mPrivateUserList.push(element);
            // }

            // for (let index = 0; index < chatUserList.length; index++) {
            //     const element = chatUserList[index];
            //     ChatManager.Instance.chatUserVoList.push(element);
            // }
            for (let index = 0; index < ChatManager.Instance.chatUserVoList.length; index++) {
                const element = ChatManager.Instance.chatUserVoList[index];
                if(element.userId == this.selectedPrivateUserId) {
                    this.privateUserSelectedIndex == index;                    
                }
            }
            
            //私聊用户列表
            ChatManager.Instance.SelectedChannel(proto.Message.ChatChannel.Private, this.selectedPrivateUserId, this.index);
            this.userList.numItems = ChatManager.Instance.chatUserVoList.length;
            this.userList.scrollTo(0);
            //console.log('userList length=' + this.userList.numItems)
            //私聊用户信息列表
            this.updatePrivateList();
            if(!this.isPrivateMsgRead) this.mPrivateRedNode.active = true;
            
            this.isPrivateMsgRead = true;
            if(!this.isCompMsgRead) this.mCompRedNode.active = true;
        }
        // else if (index == 2) {  //房间
        //     ChatManager.Instance.SelectedChannel(proto.Message.ChatChannel.RoomChat)
        //     this.roomList.numItems = ChatManager.Instance.roomMessages.length;
        //     this.roomList.scrollTo(ChatManager.Instance.roomMessages.length);
        // }
    }

    onChatContentClick() {
        this.chatIconBg.active = false;
    }

    /**
     * 更新私聊列表 
     */
    private updatePrivateList() {
        let userId = this.selectedPrivateUserId;
        // if (!userId) {  //取第一个用户
        //     if (ChatManager.Instance.chatUserVoList.length > 0) {
        //         let chatUserVo = ChatManager.Instance.chatUserVoList[0];
        //         userId = chatUserVo.userId;
        //     }
        // }
        if (userId) {
            let chatMessageList = ChatManager.Instance.privateMessages.get(userId) || [];
            //console.log('updatePrivateList', chatMessageList);
            this.privateList.numItems = chatMessageList.length;
            if (chatMessageList.length < 4) {
                this.privateList.scrollTo(0);
            } else {
                this.privateList.scrollTo(chatMessageList.length);
            }
        }
    }

    /**
     * 综合列表渲染
     * @param item 
     * @param index 
     */
    OnCompListRender(item: Node, index: number) {
        //console.log('OnCompListRender index=' + index)
        let uiChatItem = item.getComponent(UIChatItem);
        uiChatItem?.SetItemInfo(ChatManager.Instance.compMessages[index], 25, index, 0);
    }

    /**
     * 用户列表渲染
     * @param item 
     * @param index 
     */
    OnUserListRender(item: Node, index: number) {
        if (this.index == 0) {  //不是私聊
            return;
        }
        let uiChatUserItem = item.getComponent(UIChatUserItem);
        let selected = (this.privateUserSelectedIndex == index);
        this.privateUserListMain.AddItem(item, uiChatUserItem);
        uiChatUserItem?.SetItemInfo(ChatManager.Instance.chatUserVoList[index], selected, index);
    }

    /**
     * 用户私聊列表渲染
     * @param item 
     * @param index 
     */
    OnPrivateListRender(item: Node, index: number) {
        if (this.privateUserSelectedIndex == -1) {
            return;
        }
        let uiChatItem = item.getComponent(UIChatItem);
        let chatMessageList = ChatManager.Instance.privateMessages.get(this.selectedPrivateUserId);
        if (chatMessageList && chatMessageList.length > 0) {
            uiChatItem?.SetItemInfo(chatMessageList[index], 15, index, this.index, chatMessageList);
        }
    }

    /**
     * 房间列表渲染
     * @param item 
     * @param index 
     */
    OnRoomListRender(item: Node, index: number) {
        let uiChatItem = item.getComponent(UIChatItem);
        uiChatItem?.SetItemInfo(ChatManager.Instance.roomMessages[index], 25, index, this.index);
    }

    /**
     * 收到消息更新
     * @param param 
     */
    private OnChat_UI(param: any) {
        let channel = param[0] as proto.Message.ChatChannel;
        let messages = param[1] as Array<proto.Message.ChatMessage>;
        //console.log('OnChat_UI total=' + (channel == proto.Message.ChatChannel.Comp))
        if (channel == proto.Message.ChatChannel.Comp) {  //综合
            this.compList.numItems = ChatManager.Instance.compMessages.length;
            if (ChatManager.Instance.compMessages.length < 5) {
                this.compList.scrollTo(0);
            } else {
                this.compList.scrollTo(ChatManager.Instance.compMessages.length);
            }

            this.updateDaLaBaCountUI();
        } else if (channel == proto.Message.ChatChannel.Private) {
            let privateMessages = ChatManager.Instance.privateMessages;
            //更新私聊用户列表
            if (this.userList.numItems != privateMessages.length) {
                this.userList.numItems = privateMessages.length;
                this.userList.scrollTo(0);
            }

            //私聊用户信息列表
            this.updatePrivateList();
            let selectIndex = ChatManager.Instance.getNowIndex(this.selectedPrivateUserId);
            this.PrivateUserSelected(null, selectIndex);
            this.OnPrivateUserStatusChange();
        }
        // else if (channel == proto.Message.ChatChannel.RoomChat) {  //房间
        //     this.roomList.numItems = ChatManager.Instance.roomMessages.length;
        //     this.roomList.scrollTo(ChatManager.Instance.roomMessages.length);
        // }
    }

    /**
     * 私聊列表用户状态变更
     */
    private OnPrivateUserStatusChange() {
        let chatUserVoList = ChatManager.Instance.chatUserVoList;
        this.userList.numItems = chatUserVoList.length;
    }

    /**
     * 消息数量改变
     */
    private OnChangeRedNum() {
        let privateNum = ChatManager.Instance.GetPrivateChatMsgNum();
        //console.log('UIChat OnChangeRedNum:privateNum=' + privateNum)

        if (ChatManager.Instance.compNum > 0) {
            this.mCompRedNode.active = true;
            this.mCompRedNode.getChildByName('Label').getComponent(Label).string = ChatManager.Instance.compNum + "";
            this.isCompMsgRead = false;
        } else {
            this.mCompRedNode.active = false;
        }

        if (privateNum > 0) {
            this.mPrivateRedNode.active = true;
            this.mPrivateRedNode.getChildByName('Label').getComponent(Label).string = privateNum + "";
            this.isPrivateMsgRead = false;
        } else {
            this.mPrivateRedNode.active = false;
        }

        // if (ChatManager.Instance.roomNum > 0) {
        //     this.roomChatMsgSprite.node.active = true;
        // } else {
        //     this.roomChatMsgSprite.node.active = false;
        // }

    }

    onDestroy() {
        //console.log('onDestroy')
        ChatManager.Instance.isOpenChatUI = false;
        this.privateUserListMain.removeListener();
        EventManager.Instance.removeAll(this);
    }

    public async OnClickChatTextIcon() {
        let this_ = this;
        let childNode = this.node.getChildByName("UIChatReW");
        if(childNode == null) {
            var uiChatReWPrefab = instantiate(this.uiChatReWPrefab);
            if(uiChatReWPrefab != null){    
                var parent = find("UIChat");
                parent.addChild(uiChatReWPrefab);
                uiChatReWPrefab.active = true;
                uiChatReWPrefab.setPosition(0, 0);
                var script = uiChatReWPrefab.getComponent("UIChatReW") as UIChatReW;
                console.log("===vincent: UIChat: {this.mChatIdArray}", this.mChatIdArray);
                script.init(this.mChatString.string, this.mChatIdArray, (chatString: string, chatIdArray: []) => {
                    uiChatReWPrefab.parent = null;
                    uiChatReWPrefab = null;
                    this_.contentEditBox.string = '';
                    for (let i = 0; i < chatIdArray.length; i++) {
                        let str = '';
                        const item = chatIdArray[i];
                        
                        if(item > this_.mChatDataList.length) {
                            str = Util.getChatContent("[" + (item - this_.mChatDataList.length) + "]", -1)
                        } else {
                            let existItem = this_.mChatDataList.filter((x)=> {
                                return x['id'] == item;
                            })
                            if(existItem.length > 0 ) str = existItem[0]['content'];
                            
                        }
                        this_.contentEditBox.string += str;
                        // if(this_.contentEditBox.getComponent(UITransform).contentSize.width < 250) {
                            
                        // }
                        // this_.contentEditBox.string += str;
                    }
                    this_.mChatIdArray = chatIdArray;
                });
            }
        } else {
            childNode.active = true;
        }
    }

    OnCloseClick() {
        this.Close();
        let childNode = this.node.getChildByName("UIChatReW");
        if(childNode) childNode.active = false;
        this.chatIconBg.active = false;
        
    }

    updatePrivateUserRefresh_UI(param: any) {
        // console.log("FollowManager.Instance.follows", FollowManager.Instance.follows);
        // console.log("User.Instance", User.Instance.user);
        // let chatUserList = ChatManager.Instance.chatUserVoList;
        // ChatManager.Instance.chatUserVoList = [];
        // for (let index = 0; index < FollowManager.Instance.follows.length; index++) {
        //     const follow = FollowManager.Instance.follows[index];
        //     let chatUserVo = new ChatUserVo( follow.id, follow.nickname, follow.userLevel, follow.id, follow.status ? 0 : 1, new Date().getTime(), follow.avatar );
        //     ChatManager.Instance.chatUserVoList.push( chatUserVo );
        //     // ChatManager.Instance.UpdatePrivateUserListOrder(chatUserVo);
        // }
        //     // this.mPrivateUserList = ChatManager.Instance.chatUserVoList;

        // // for (let index = 0; index < FollowManager.Instance.follows.length; index++) {
        // //     const follow = FollowManager.Instance.follows[index];
        // //     let vo = null;
        // //     chatUserList = chatUserList.filter((vo)=> {
        // //         return vo.userId !== follow.id;
        // //     });
        // //     // ChatManager.Instance.UpdatePrivateUserListOrder(chatUserVo);
        // // }

        // for (let index = 0; index < chatUserList.length; index++) {
        //     const element = chatUserList[index];
        //     ChatManager.Instance.chatUserVoList.push(element);
        // }

        // this.userList.numItems = ChatManager.Instance.chatUserVoList.length;
        // this.userList.scrollTo(0);
    }

    OnCompMessagesRefreshUI(param: any) {
        //console.log("OnCompMessagesRefeshUI: {param}", param);
    }

    OnTextChangedEnded(param: any) {
        let idString = param._string;
        let tempArray: any = [];
        for (let index = 0; index < idString.length; index++) {
            const element = parseInt(idString[index]);
            //console.log("element", element);
            if(!Number.isNaN(element)) tempArray.push(idString[index]);
        }
        this.mMessageIdArray = tempArray;
    }
}
