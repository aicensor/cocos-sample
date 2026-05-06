import proto from '../../Proto/proto.js';
import { EventManager } from "../UI/Common/Event/EventManager";
import { EventType } from "../UI/Common/Event/EventType";
import { LocalStorageUtil } from "../Utils/LocalStorageUtil";
import { User } from '../Models/User';
import { MathUtil } from '../Utils/MathUtil';
import { ChatUserVo } from '../Vo/ChatUserVo';
import { UserService } from '../Services/UserService';
import { FollowManager } from './FollowManager';
import { Constant } from '../../../Scripts/Utils/Constant';
import { HashMap } from '../../../Scripts/Utils/HashMap';
import { sys } from 'cc';

export class ChatManager {
    public static Instance: ChatManager = new ChatManager();

    public compMessages = new Array<proto.Message.IChatMessage>();  //综合消息
    public roomMessages = new Array<proto.Message.IChatMessage>();  //房间消息
    public gameMessages = new Array<proto.Message.IChatMessage>();  //游戏消息
    public liveMessages = new Array<proto.Message.IChatMessage>();  //直播消息
    public privateMessages = new HashMap();  //私聊消息
    public chatUserVoList: Array<ChatUserVo> = [];
    private userIds = new Array<number>();

    public compNum = 0; //综合数量
    public privateUserNum = new HashMap();  //私聊用户未读消息数量
    public roomNum = 0; //房间数量
    public currentChatChannel = -1;   //当前所在频道
    public currentSelectIdUserId = 0;  //当前选中的用户
    public isOpenChatUI: boolean = false; //是否打开聊天UI
    private baoLiuNum: number = 30;   //保留消息条数
    public isSendZhaoJi: boolean = false;

    public Init() {
        // EventManager.Instance.addListener(EventType.OnUserStatusQuery_UI, this.OnPrivateUserStatusQuery_UI, this);
        EventManager.Instance.addListener(EventType.OnUserStatusChange_UI, this.OnUserStatusChange_UI, this);
        //清空聊天列表
        this.compMessages = [];
        this.roomMessages = [];
        this.gameMessages = [];
        this.liveMessages = [];
        this.isSendZhaoJi = false;
    }

    /**
     * 保留私聊用户消息到指定条数
     */
    private DeletePrivateMsg() {
        let privateMessages = this.privateMessages.data;
        for (let userId in privateMessages) {
            let chatMessageList = this.privateMessages.get(userId);
            if (chatMessageList && chatMessageList.length > this.baoLiuNum) {
                chatMessageList = chatMessageList.slice(chatMessageList.length - this.baoLiuNum);
                this.privateMessages.put(userId, chatMessageList);
            }
        }
    }

    /**
     * 添加消息
     * @param channel  频道 
     * @param messages 消息体
     */
    public AddMessages(channel: proto.Message.ChatChannel, messages: Array<proto.Message.IChatMessage>) {
        if (!messages || messages.length == 0) {
            return;
        }
        //console.log('===AddMessages channel=' + channel + ',messages=' + JSON.stringify(messages)+'，是否综合消息='+(channel == proto.Message.ChatChannel.Comp))
        let redNumChangeFlag = false;
        for (let i = 0; i < messages.length; i++) {
            let chatMessage = messages[i];
            let redNumChangeFlag_ = this.updateChatRedNum(channel, chatMessage, (i == messages.length - 1));   //更新显示红点数量
            if (redNumChangeFlag_) {
                redNumChangeFlag = true;
            }
            if (channel == proto.Message.ChatChannel.Comp) {  //综合
                //召集成功效验
                if (this.isSendZhaoJi && chatMessage.fromId == User.Instance.user.id && chatMessage.zjRoomId > 0) { //点击发送了召集，是自己发送的并且是召集消息
                    this.isSendZhaoJi = false;
                    EventManager.Instance.dispatch(EventType.OnZhaoJiSuccess_UI);
                }
                this.compMessages.push(chatMessage);

                continue;
            }
            if (channel == proto.Message.ChatChannel.RoomChat) {  //房间
                var chatData = sys.localStorage.getItem(Constant.CHAT_LIST);
                var chatDataList = [];
                if(chatData != null)chatDataList = JSON.parse(chatData);
                let count = chatDataList.length + Constant.EMOTICON_COUNT;
                //console.log('AddMessages RoomChat type=' + chatMessage.chatRoomType);
                if (chatMessage.chatRoomType == Constant.ChatRoomType.Room_) {
                    this.roomMessages.push(chatMessage);
                } else if (chatMessage.chatRoomType == Constant.ChatRoomType.Game_) {
                    //console.log('AddMessages=======================' + chatMessage.msg)
                    if (chatMessage.msg && parseInt(chatMessage.msg[0]) > count) {  //battle order message
                        EventManager.Instance.dispatch(EventType.OnMingLingMsg, chatMessage.fromId, (chatMessage.msg[0] - chatDataList.length - Constant.EMOTICON_COUNT));
                        continue;
                    } else if (chatMessage.msg && chatMessage.msg.indexOf('[creatureClick]') != -1) {  //生物点击命令
                        EventManager.Instance.dispatch(EventType.OnCreatureClick, chatMessage.fromId, chatMessage.msg);
                        continue;
                    }

                    this.gameMessages.push(chatMessage);
                } else if (chatMessage.chatRoomType == Constant.ChatRoomType.Live_) {
                    this.liveMessages.push(chatMessage);
                }
                continue;
            }
            if (channel == proto.Message.ChatChannel.Private) {  //私聊
                let userId = (chatMessage.fromId != User.Instance.user.id ? chatMessage.fromId : chatMessage.toId);
                //console.log('AddMessages privateMessages fromId=' + chatMessage.fromId + '，toId=' + chatMessage.toId + '，currrent userId=' + User.Instance.user.id + ',userId=' + userId)
                //加入私聊用户消息集合
                let chatMessageList = this.privateMessages.get(userId);
                if (!chatMessageList) {
                    chatMessageList = new Array<proto.Message.ChatMessage>();
                    this.privateMessages.put(userId, chatMessageList);
                }
                chatMessageList.push(chatMessage);
                //更新私聊用户列表
                let chatUserVo = null as unknown as ChatUserVo;
                if (chatMessage.fromId != User.Instance.user.id) {
                    // let isExist = null;
                    // isExist = FollowManager.Instance.follows.find((e)=> {
                    //     return e.id == chatMessage.fromId
                    // })
                    
                    let status = FollowManager.Instance.getUserStatus(chatMessage.fromId);
                    for (let index = 0; index < ChatManager.Instance.chatUserVoList.length; index++) {
                        const element = ChatManager.Instance.chatUserVoList[index];
                        if (ChatManager.Instance.chatUserVoList[index].userId == chatMessage.fromId) {
                            status = ChatManager.Instance.chatUserVoList[index].status;
                        }
                    }
                    chatUserVo = new ChatUserVo(chatMessage.fromId, chatMessage.fromName, chatMessage.fromLevel, chatMessage.fromCCharacterId, status, chatMessage.time, chatMessage
                        .fromAvatar
                    );
                } else {
                    let status = FollowManager.Instance.getUserStatus(chatMessage.toId);
                    chatUserVo = new ChatUserVo(chatMessage.toId, chatMessage.toName, chatMessage.toLevel, chatMessage.toCCharacterId, status, chatMessage.time, chatMessage.toAvatar);
                }
                let tempUser = null;
                tempUser = ChatManager.Instance.chatUserVoList.filter((user)=> {
                    return user == chatUserVo
                })

                if(!tempUser) ChatManager.Instance.chatUserVoList.push(chatUserVo);
                
                this.UpdatePrivateUserListOrder(chatUserVo);

                //console.log("Addmessages.chatUserVoList", this.chatUserVoList);
                //console.log("Addmessages", ChatManager.Instance.chatUserVoList);
                continue;
            }
        }
        if (channel == proto.Message.ChatChannel.Private) {  //私聊，存储本地数据
            LocalStorageUtil.SetItem(LocalStorageUtil.privateMessagesKey + User.Instance.user.id, JSON.stringify(this.privateMessages));
        }
        EventManager.Instance.dispatch(EventType.OnChat_UI, channel, messages);
        //console.log('AddMessages redNumChangeFlag=', redNumChangeFlag, this.isOpenChatUI);
        if (redNumChangeFlag) {
            EventManager.Instance.dispatch(EventType.OnChangeRedNum);
        }
    }

    /**
     * 更新显示红点数量
     */
    private updateChatRedNum(channel: proto.Message.ChatChannel, chatMessage: proto.Message.IChatMessage, isLastMsgFlag: boolean): boolean {
        if (chatMessage.fromId == User.Instance.user.id) {  //用户自己发送的消息
            return false;
        }
        //console.log('updateChatRedNum currentChatChannel=' + this.currentChatChannel + '，channel=' + channel)
        //需要考虑当前选择的，不需要更新红点数量
        if (channel == proto.Message.ChatChannel.Comp) {  //综合
            if (this.currentChatChannel == channel && this.isOpenChatUI) {  //当前选择的频道
                if (isLastMsgFlag) {
                    LocalStorageUtil.SetItem(LocalStorageUtil.compLastMsgTime, chatMessage.time + '');
                }
                return false;
            }
            //最后一条消息
            if (isLastMsgFlag) {
                let compLastMsgTime = LocalStorageUtil.GetItem(LocalStorageUtil.compLastMsgTime);
                if (compLastMsgTime && Number(compLastMsgTime) >= chatMessage.time) {
                    return false;
                }
            }
            this.compNum++;
        } else if (channel == proto.Message.ChatChannel.RoomChat) {  //房间
            if (this.currentChatChannel == channel && this.isOpenChatUI) {  //当前选择的频道
                return false;
            }
            if (chatMessage.chatRoomType != Constant.ChatRoomType.Room_) {  //不是大厅房间消息
                return false;
            }
            this.roomNum++;
        } else if (channel == proto.Message.ChatChannel.Private) {  //私聊
            if (this.currentChatChannel == channel && this.isOpenChatUI && this.currentSelectIdUserId == chatMessage.fromId) {  //当前选择的频道
                return false;
            }
            let privateNum = this.privateUserNum.get(chatMessage.fromId);
            if (!privateNum) {
                privateNum = 0;
            }
            privateNum++;
            this.privateUserNum.put(chatMessage.fromId, privateNum);
        }
        return true;
    }

    /**
     * 切换频道
     * @param channel  频道 
     * @param currentSelectIdUserId  当前选择用户id 
     */
    public SelectedChannel(channel: proto.Message.ChatChannel, currentSelectIdUserId?: number, chatTabIndex?:number) {
        //console.log('SelectedChannel channel=' + channel + ' currentSelectIdUserId=' + currentSelectIdUserId)
        if (channel == proto.Message.ChatChannel.Comp) {  //综合
            this.compNum = 0;
        } else if (channel == proto.Message.ChatChannel.RoomChat) {  //房间
            this.roomNum = 0;
        } else if (currentSelectIdUserId) {  //私聊
            if (currentSelectIdUserId == 0 || chatTabIndex == 0) {
                return;
            }
            this.currentSelectIdUserId = currentSelectIdUserId;
            this.privateUserNum.put(currentSelectIdUserId, 0);
        }
        if (channel || channel == proto.Message.ChatChannel.Comp) {
            this.currentChatChannel = channel;
        }
        EventManager.Instance.dispatch(EventType.OnChangeRedNum);
    }

    /**
     * 获取频道未读消息数量 这里改成只获取私聊未读
     * @param type  1、主页面  2、房间
     */
    public GetChannelChatRedNum(type: number): Array<number> {
        //console.log('GetChannelChatRedNum currentChatChannel=' + this.currentChatChannel + ', type=' + type)
        if (type == 1) {  //主界面
            if (this.currentChatChannel == proto.Message.ChatChannel.Comp) {
                return [proto.Message.ChatChannel.Comp, this.compNum];
            }
            if (this.currentChatChannel == proto.Message.ChatChannel.Private) {
                let privateNum = this.GetPrivateChatMsgNum();
                return [proto.Message.ChatChannel.Private, privateNum];
            }
        } else {  //房间
            if (this.currentChatChannel == proto.Message.ChatChannel.RoomChat) {
                return [proto.Message.ChatChannel.RoomChat, this.roomNum];
            }
        }
        return [proto.Message.ChatChannel.Comp, this.compNum];

        // let privateNum = this.GetPrivateChatMsgNum();
        // return [proto.Message.ChatChannel.Private, privateNum];
    }

    /**
     * 获取私聊聊天数量
     */
    public GetPrivateChatMsgNum(): number {
        let privateUserMap = this.privateUserNum.data;
        let privateNum = 0;
        for (let key in privateUserMap) {
            privateNum += privateUserMap[key];
        }
        return privateNum;
    }

    /**
     * 添加初始房间消息
     */
    public AddRoomChatMsg(chatMessage: string, roomUser: proto.Message.NRoomUser): void {
        let message = new proto.Message.ChatMessage();
        message.chatChannel = proto.Message.ChatChannel.RoomChat;
        message.fromId = roomUser.userId;
        message.fromName = roomUser.nickName;
        message.fromAvatar = roomUser.user.avatar;
        message.fromLevel = roomUser.user.character.level;
        message.fromCCharacterId = roomUser.user.character.cid;
        message.chatRoomType = Constant.ChatRoomType.Room_;
        message.msg = chatMessage;
        //console.log("AddRoomChatMsg chatMessage:", chatMessage);
        this.roomMessages.push(message);
    }

    /**
     * 清空房间消息
     */
    public ClearRoomChatMsg(): void {
        this.roomMessages = [];
    }

    public zeroRoomChatMsg(): boolean {
        return this.roomMessages.length == 0;
    }

    /**
     * 查询私聊用户状态
     */
    public InitPrivateUserList() {
        //获取缓存私聊信息
        let privateMessagesValue = LocalStorageUtil.GetItem(LocalStorageUtil.privateMessagesKey + User.Instance.user.id);
        this.privateMessages.clear();
        if (privateMessagesValue) {
            this.privateMessages.data = JSON.parse(privateMessagesValue).map || {};
            this.DeletePrivateMsg();
        }
        this.userIds = [];
        let privateMessages = ChatManager.Instance.privateMessages.data;
        for (let userId in privateMessages) {
            //console.log('userId=' + userId)
            if (userId) {
                this.userIds.push(parseInt(userId));
            }
        }
        if (this.userIds && this.userIds.length > 0) {
            // //console.log('SendUserStatusQuery ====================userIds=' + this.userIds)
            // UserService.Instance.SendUserStatusQuery(this.userIds);
            this.OnPrivateUserStatusQuery_UI(null);
        }
    }

    /**
    * 查询私聊用户状态响应
    */
    private OnPrivateUserStatusQuery_UI(param: any) {
        let chatUserVoList = new Array<ChatUserVo>();
        for (let i = 0; i < this.userIds.length; i++) {
            let userId = this.userIds[i];
            let status = FollowManager.Instance.getUserStatus(userId);
            let chatMessageList = ChatManager.Instance.privateMessages.get(userId) as Array<proto.Message.ChatMessage>;
            if (chatMessageList && chatMessageList.length > 0) {
                let chatMessage = chatMessageList[chatMessageList.length - 1] as proto.Message.ChatMessage;
                let chatUserVo = null as unknown as ChatUserVo;
                if (chatMessage.fromId != User.Instance.user.id) {
                    chatUserVo = new ChatUserVo(chatMessage.fromId, chatMessage.fromName, chatMessage.fromLevel, chatMessage.fromCCharacterId, status, chatMessage.time, chatMessage.fromAvatar);
                } else {
                    chatUserVo = new ChatUserVo(chatMessage.toId, chatMessage.toName, chatMessage.toLevel, chatMessage.toCCharacterId, status, chatMessage.time, chatMessage.toAvatar);
                }
                chatUserVoList.push(chatUserVo);
            }
        }
        //console.log('OnPrivateUserStatusQuery_UI====chatUserVoList:' + chatUserVoList.length);
        this.chatUserVoList = chatUserVoList;
        //初始化用户列表
        this.chatUserVoList = chatUserVoList.sort(MathUtil.sortBy('time', false));  //发送日期倒序 
    }


    /**
     * 更新私聊用户列表
     */
    public UpdatePrivateUserListOrder(cuv: ChatUserVo) {
        let isCzFlag = false;
        let isCzIndex = -1;
        for (let i = 0; i < this.chatUserVoList.length; i++) {
            let chatUserVo = this.chatUserVoList[i];
            if (chatUserVo.userId == cuv.userId) { //已存在，和第一交换位置
                isCzFlag = true;
                // if (this.chatUserVoList.length > 3) {
                //     let oneObj = this.chatUserVoList[0];
                //     this.chatUserVoList[0] = chatUserVo;
                //     this.chatUserVoList[i] = oneObj;
                // }
                isCzIndex = i;
                break;
            }
        }
        if(isCzFlag){
            this.chatUserVoList.splice(isCzIndex, 1);
            this.chatUserVoList.unshift(cuv);
        }
        if (!isCzFlag) { //不存在，加入第一个
            this.chatUserVoList.unshift(cuv);
        }
        //console.log('UpdatePrivateUserListOrder isCzFlag=' + isCzFlag + ' cuv.userId=' + cuv.userId + ' isCzIndex=' + isCzIndex)
    }

    /**
     * 更新私聊用户列表
     */
    public getNowIndex(curUserId: number):number {
        let index = 0;
        for (let i = 0; i < this.chatUserVoList.length; i++) {
            let chatUserVo = this.chatUserVoList[i];
            if (chatUserVo.userId == curUserId) {
                return i;
            }
        }
        return index;
    }

    /**
     * 用户状态变更响应
     */
    private OnUserStatusChange_UI(param: any) {
        let response = param[0];
        for (let index = 0; index < ChatManager.Instance.chatUserVoList.length; index++) {
            const element = ChatManager.Instance.chatUserVoList[index];
            if (element.userId == response['userStatusChanges'][0].status) {
                ChatManager.Instance.chatUserVoList[index].status = response[0].status;
            }
        }
    }

}