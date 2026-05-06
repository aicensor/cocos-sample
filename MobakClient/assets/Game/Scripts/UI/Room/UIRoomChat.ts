import { _decorator, Component, Node, director, Label, Sprite, SpriteFrame, Button, Input, Prefab, EditBox, instantiate, sys, find, UITransform } from 'cc';
const { ccclass, property } = _decorator;
import { UserService } from "../../Services/UserService";
import { WxGame } from "../../Platform/WxGame";
import proto from '../../../Proto/proto.js';
import { EventManager } from '../Common/Event/EventManager';
import { EventType } from '../Common/Event/EventType';
import { RoomService } from '../../Services/RoomService';
import { ChatManager } from '../../Managers/ChatManager';
import { User } from '../../Models/User';
import { UIRoom } from './UIRoom';
import { UICharacterDetail } from '../UICharacterDetail/UICharacterDetail';
import { UIChat } from '../Chat/UIChat';
import { MessageBox, MessageBoxType } from '../Common/MessageBox';
import { DataManager } from '../../Managers/DataManager';
import { TabView } from '../Common/TabView/TabView';
import { ListView } from '../Common/ListView/ListView';
import List from '../Common/ScrollView/List';
import { TipsManager } from '../TipsManager';
import { ChatService } from '../../Services/ChatService';
import { ChatUserVo } from '../../Vo/ChatUserVo';
import { UIChatItem } from '../Chat/UIChatItem';
import { Constant } from '../../../../Scripts/Utils/Constant';
import { UIChatReW } from '../Chat/UIChatReW';
import { Util } from '../../Utils/Util';


@ccclass('UIRoomChat')
export class UIRoomChat extends Component {

    @property(EditBox)
    public contentEditBox = null as unknown as EditBox;


    @property(Node)
    public chatIconBg = null as unknown as Node;
    @property(List)
    private roomList = null as unknown as List;
    private index: number = proto.Message.ChatChannel.RoomChat;  //选择索引

    @property(Prefab)
    private uiChatReWPrefab = null as Prefab;

    @property(EditBox)
    private mChatString = null as EditBox;

    private mMessageIdArray: [] = [];

    private mChatIdArray:any = [];

    public mChatDataList: any = [];



    onLoad() {
        //初始化房间列表
        let roomMessages = ChatManager.Instance.roomMessages;
        this.roomList.numItems = roomMessages.length;
        this.roomList.scrollTo(roomMessages.length);
        var chatData = sys.localStorage.getItem(Constant.CHAT_LIST);
        var chatDataList = [];
        if(chatData != null)chatDataList = JSON.parse(chatData);
        this.mChatDataList = chatDataList;
    }

    onEnable() {
        // ChatManager.Instance.isOpenChatUI = true;
    }

    onDisable() {
        //console.log('UIRoomChat onDisable')
        // ChatManager.Instance.isOpenChatUI = true;
    }

    start() {
        
        console.log('UIChat start')
        EventManager.Instance.addListener(EventType.OnChat_UI, this.OnChat_UI, this);
        
        //初始化所有表情
        let chatIconArr = this.chatIconBg.children;
        let tempChatIcon = null as unknown as Node;
        this.mChatIdArray = [];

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

    }

    /**
     * 表情点击
     * @param param 
     */
    private OnChatIconClick(param: any) {
        let name = param.currentTarget._name as string;
        var chatData = sys.localStorage.getItem(Constant.CHAT_LIST);
        var chatDataList = [];
        if(chatData != null)chatDataList = JSON.parse(chatData);
        
        // //console.log(name)
        this.contentEditBox.string = this.contentEditBox.string + '[' + name + ']';
        this.mChatIdArray.push(parseInt(name) + chatDataList.length);
        this.chatIconBg.active = false;
    }


    /**
     * 点击发送
     */
    public async OnClickSend() {
        // if (!this.contentEditBox.string) {
        //     TipsManager.Instance.showTips('请输入发送的内容');
        //     return;
        // }
        // if (sys.platform == Constant.WECHAT_GAME) {
        //     let callback = (content) => {
        //         ChatService.Instance.SendChat(proto.Message.ChatChannel.RoomChat, content, Constant.ChatRoomType.Room_);
        //     }
        //     WxGame.wxMsgCheck(User.Instance.user.id, this.contentEditBox.string, callback);
        //     return '';
        // } else {
        //     ChatService.Instance.SendChatIdArray(proto.Message.ChatChannel.RoomChat, this.mMessageIdArray, Constant.ChatRoomType.Room_);
        // }
        // // //console.log('room SendChat=' + (JSON.stringify(ChatManager.Instance.roomMessages)) + ',index=' + this.index) 
        // this.contentEditBox.string = '';
        if (!this.contentEditBox.string) {
            TipsManager.Instance.showTips('AAA AAA AAAAAA.');
            return;
        }
        ChatService.Instance.SendChatIdArray(proto.Message.ChatChannel.RoomChat, this.mChatIdArray, Constant.ChatRoomType.Room_);
        this.mMessageIdArray = [];
        this.mChatIdArray = [];
        this.mChatString.string = "";
        this.contentEditBox.string = '';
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

    // Added by kky1106 for chat
    public async OnClickChatTextIcon() {
        let this_ = this;
        var uiChatReWPrefab = instantiate(this.uiChatReWPrefab);
        if(uiChatReWPrefab != null){    
            var parent = find("UIRoom");
            parent.addChild(uiChatReWPrefab);
            uiChatReWPrefab.setPosition(0, 0);

            // chatReservedWords.parent = find("UIRoom");

            var script = uiChatReWPrefab.getComponent("UIChatReW") as UIChatReW;
            script.init(this.mChatString.string, this.mChatIdArray,  (chatString: string, chatIdArray: []) => {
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
                    if(this_.contentEditBox.getComponent(UITransform).contentSize.width < 260) {
                        this_.contentEditBox.string += str;
                    }
                    // this_.contentEditBox.string += str;
                }
                this_.mChatIdArray = chatIdArray;
                // this_.mChatString.string = chatString;
                // this_.mMessageIdArray = chatIdArray;
            });
        }
    }


    // added by vincent at 2025/09/29
    onClickChatContent() {
        let this_ = this;
        var uiChatReWPrefab = instantiate(this.uiChatReWPrefab);
        if(uiChatReWPrefab != null){    
            var parent = find("UIRoom");
            parent.addChild(uiChatReWPrefab);
            uiChatReWPrefab.setPosition(200, 0);

            // chatReservedWords.parent = find("UIRoom");

            var script = uiChatReWPrefab.getComponent("UIChatReW") as UIChatReW;
            script.init(this.mChatString.string, (chatString: string, chatIdArray: []) => {
                uiChatReWPrefab.parent = null;
                uiChatReWPrefab = null;
                this_.mChatString.string = chatString;
            });
        }
    }

    /**
     * 房间列表渲染
     * @param item 
     * @param index 
     */
    OnRoomListRender(item: Node, index: number) {
        let uiChatItem = item.getComponent(UIChatItem);
        //console.log("ChatManager.Instance.roomMessages", ChatManager.Instance.roomMessages);
        uiChatItem?.SetItemInfo(ChatManager.Instance.roomMessages[index], 25, index, this.index); // Blocked by kky1106 for chat
    }

    /**
     * 收到消息更新
     * @param param 
     */
    private OnChat_UI(param: any) {
        let channel = param[0] as proto.Message.ChatChannel;
        let messages = param[1] as Array<proto.Message.ChatMessage>;
        //console.log("===OnChat_UI===" + JSON.stringify(messages));
        if (channel == proto.Message.ChatChannel.RoomChat) {  //房间
            this.roomList.numItems = ChatManager.Instance.roomMessages.length;
            this.roomList.scrollTo(ChatManager.Instance.roomMessages.length);
        }
    }

    onDestroy() {
        //console.log('onDestroy')
        // ChatManager.Instance.isOpenChatUI = false;
        EventManager.Instance.removeAll(this);
    }

    // Added by kky1106
    OnTextChanged (){
        //console.log("===OnTextChanged===" + this.contentEditBox.string);
    }
}