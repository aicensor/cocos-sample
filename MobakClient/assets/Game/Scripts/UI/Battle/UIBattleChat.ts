import { _decorator, Component, Node, Prefab, Label, Sprite, SpriteFrame, EditBox, Button } from 'cc';
const { ccclass, property } = _decorator;
import { BattleGlobal } from './Utils/BattleGlobal';
import { BattleMode } from './enums/BattleMode';
import { TabView } from '../Common/TabView/TabView';
import { EventManager } from '../Common/Event/EventManager';
import { EventType } from '../Common/Event/EventType';
import { ChatManager } from '../../Managers/ChatManager';
import { UIBattleChatItem } from './UIBattleChatItem';
import proto from '../../../Proto/proto.js';
import List from '../Common/ScrollView/List';
import { TipsManager } from '../TipsManager';
import { BattleService } from '../../Services/BattleService';
import { UIQuickMessageItem } from './UI/UIQuickMessageItem';
import { sys } from 'cc';
import { WxGame } from '../../Platform/WxGame';
import { User } from '../../Models/User';
import { Constant } from '../../../../Scripts/Utils/Constant';


@ccclass('UIBattleChat')
export class UIBattleChat extends Component{

    @property(TabView)
    public tab:TabView=null as unknown as TabView; 
    @property(List) 
    private chatList = null as unknown as List;
    @property(EditBox)
    public contentEditBox=null as unknown as EditBox;
    @property(List) 
    private quickMessageList = null as unknown as List;
    @property(Label) 
    private fanWeiLabel:Label;
    @property(Button) 
    private fanWeiButton:Button;

    private index:number=-1;  //选择索引 0、我方  1、观看直播粉丝 
    private messageList=new Array<proto.BattleMessage.IChatMessage>();  //消息集合
    private quickMessageList2=new Array<String>();  //消息集合
    private fanWeiType = proto.BattleMessage.FanWeiType.Team; //发送范围

    start () {
        if(this.tab){ //对战玩家
          this.tab.owner=this;
        }
        // else{   //观看直播用户
        //   this.OnChangeChannel([1]);
        // }
        this.OnChangeChannel([0]);

        EventManager.Instance.addListener(EventType.TabView_OnTabSelect,this.OnChangeChannel,this);
        EventManager.Instance.addListener(EventType.OnChat_UI, this.OnChat_UI, this);
        // this.changeQuickMessage();
    }

    onEnable(){
        // this.changeQuickMessage();
    }

    private changeQuickMessage(){
        var chatData = sys.localStorage.getItem(Constant.CHAT_LIST);
        var chatDataList = [];
        if(chatData != null)chatDataList = JSON.parse(chatData);


        this.quickMessageList2 = chatDataList;
        this.quickMessageList.numItems=chatDataList.length;
        this.quickMessageList.scrollTo(0);
    }

    /**
     * 收到消息更新
     * @param param 
     */
    private OnChat_UI(param:any){
        let channel = param[0] as proto.BattleMessage.ChatChannel;
        if(channel==proto.BattleMessage.ChatChannel.RoomChat){  //房间
            this.InitChat();
        } 
    }

    /**
     * 切换选择频道
     * @param param 索引
     */
    private OnChangeChannel(param:any){
        let index=param[0];
        if(this.index==index){
            return;
        }
        this.index=index;
        if(index == 0) {
            this.fanWeiType = proto.BattleMessage.FanWeiType.All;
        } else {
            this.fanWeiType = proto.BattleMessage.FanWeiType.Team;
        }
        this.InitChat();
        this.changeQuickMessage();
    }

    /**
     * 初始化聊天
     */
    public InitChat(){
        this.messageList = this.index==0 ? ChatManager.Instance.gameMessages : ChatManager.Instance.liveMessages;
        if(!this.messageList) {
            this.messageList = [];
        }
        if(this.chatList){
          this.chatList.numItems=this.messageList.length;
          this.chatList.scrollTo(this.messageList.length);
        }
        if(this.fanWeiButton){
          this.fanWeiButton.node.active = (this.index==0);
        }
    }

    /**
     * 聊天列表渲染
     * @param item 
     * @param index 
     */
    OnChatListRender(item: Node, index: number) {
        let uiBattleChatItem=item.getComponent(UIBattleChatItem);
        uiBattleChatItem?.SetItemInfo(this.messageList[index],  this.index);
    }

    /**
     * 快捷消息列表渲染
     * @param item 
     * @param index 
     */
    OnQuickMessageListRender(item: Node, index: number) {
        let uiQuickMessageItem=item.getComponent(UIQuickMessageItem);
        uiQuickMessageItem?.SetItemInfo(this.quickMessageList2[index],  this.index, this);
    }

    /**
     * 点击发送
     */
    public OnClickSend(){
        if(!this.contentEditBox.string){
            TipsManager.Instance.showTips('AAA AAAAA.');
            return;
        }
        if (sys.platform == Constant.WECHAT_GAME) {
            let this_ = this;
            let callback = (content) => {
                this_.sendMsg(content);
            }
            WxGame.wxMsgCheck(User.Instance.user.id, this.contentEditBox.string, callback);
            this.contentEditBox.string = '';
            return;
        }
        this.sendMsg(this.contentEditBox.string);
        this.contentEditBox.string='';
    }

    /**
     * 发送消息
     * @param msg 
     */
    public sendMsg(msg:any){
        console.log("UIBattleChat.msg", msg);
        //console.log('fanWeiType='+this.fanWeiType)
        BattleService.Instance.SendChat(proto.BattleMessage.ChatChannel.RoomChat, msg, Constant.ChatRoomType.Game_, this.fanWeiType);                 
    } 

    /**
     * 切换发送范围
     */
    public OnChangeSendFanWei(){
        if(this.fanWeiType == proto.BattleMessage.FanWeiType.Team){
            this.fanWeiType = proto.BattleMessage.FanWeiType.All;
            this.fanWeiLabel.string = 'AA';
        }else{
            this.fanWeiType = proto.BattleMessage.FanWeiType.Team;
            this.fanWeiLabel.string = 'AA';
        }
        //console.log('fanWeiType='+this.fanWeiType)
    }

}