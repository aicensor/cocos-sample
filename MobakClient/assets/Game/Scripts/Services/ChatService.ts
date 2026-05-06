import { LogUtil } from "../Log/LogUtil";
import proto from '../../Proto/proto.js';
import { NetClient } from "../Network/NetClient";
import { MessageBox, MessageBoxType } from "../UI/Common/MessageBox";
import { EventManager } from "../UI/Common/Event/EventManager";
import { EventType } from "../UI/Common/Event/EventType";
import { SocketConst } from "../Network/SocketConst";
import { User } from "../Models/User";
import { director } from "cc";
import { ItemManager } from "../Managers/ItemManager";
import { ChatManager } from "../Managers/ChatManager";
import { TipsManager } from "../UI/TipsManager";
import { Util } from "../Utils/Util";
import { Constant } from "../../../Scripts/Utils/Constant";

export class ChatService {
    public static Instance: ChatService = new ChatService();

    public Init() {
        EventManager.Instance.addListener(EventType.OnChat, this.OnChat, this)
    }


    /**
     * 发送聊天
     */
    public SendChat(chatChannel: proto.Message.ChatChannel, msg: string, chatRoomType: number, toId?: number, toName?: string, toLevel?: number, toCCharacterId?: number, roomId?:number): void {
        LogUtil.log("SendChat");
        let message = new proto.Message.NetMessage();
        message.Request = new proto.Message.NetMessageRequest();
        message.Request.chatReq = new proto.Message.ChatRequest();
        message.Request.chatReq.chatMessage = new proto.Message.ChatMessage();
        message.Request.chatReq.chatMessage.chatChannel = chatChannel;
        message.Request.chatReq.chatMessage.fromId = User.Instance.user.id;
        message.Request.chatReq.chatMessage.fromName = User.Instance.user.nickname;
        message.Request.chatReq.chatMessage.fromLevel = User.Instance.user.character.level;
        message.Request.chatReq.chatMessage.fromCCharacterId = User.Instance.user.character.cid;
        message.Request.chatReq.chatMessage.chatRoomType = chatRoomType;
        message.Request.chatReq.chatMessage.toId = toId;
        message.Request.chatReq.chatMessage.toName = toName;
        message.Request.chatReq.chatMessage.toLevel = toLevel;
        message.Request.chatReq.chatMessage.toCCharacterId = toCCharacterId;
        message.Request.chatReq.chatMessage.msg = msg;
        message.Request.chatReq.chatMessage.zjRoomId = roomId;
        NetClient.Instance.SendMessage(message);
        if(roomId > 0){
            ChatManager.Instance.isSendZhaoJi = true;
        }
    }

     public SendChatIdArray(chatChannel: proto.Message.ChatChannel, msg: [], chatRoomType: number, toId?: number, toName?: string, toLevel?: number, toCCharacterId?: number, roomId?:number): void {
        
        let message = new proto.Message.NetMessage();
        message.Request = new proto.Message.NetMessageRequest();
        message.Request.chatReq = new proto.Message.ChatRequest();
        message.Request.chatReq.chatMessage = new proto.Message.ChatMessage();
        message.Request.chatReq.chatMessage.chatChannel = chatChannel;
        // message.Request.chatReq.chatMessage.fromId = User.Instance.user.id;
        // message.Request.chatReq.chatMessage.fromName = User.Instance.user.nickname;
        // message.Request.chatReq.chatMessage.fromLevel = User.Instance.user.character.level;
        // message.Request.chatReq.chatMessage.fromCCharacterId = User.Instance.user.character.cid;
        message.Request.chatReq.chatMessage.chatRoomType = chatRoomType;
        message.Request.chatReq.chatMessage.toId = toId;
        message.Request.chatReq.chatMessage.toName = toName;
        message.Request.chatReq.chatMessage.toLevel = toLevel;
        message.Request.chatReq.chatMessage.toCCharacterId = toCCharacterId;
        message.Request.chatReq.chatMessage.msg = msg;
        message.Request.chatReq.chatMessage.zjRoomId = roomId;
        LogUtil.log("===SendChat===" + JSON.stringify(message));
        NetClient.Instance.SendMessage(message);
        if(roomId > 0){
            ChatManager.Instance.isSendZhaoJi = true;
        }
    }


    /** 
     * 聊天响应
     */
    private OnChat(param: any): void {
        let response = param[0] as proto.Message.ChatResponse;
        LogUtil.log("===OnChat:{0}", response.result, response.errormsg);
        if (response.result == Constant.Result.Success) {
            ChatManager.Instance.AddMessages(proto.Message.ChatChannel.Comp, response.compMessages);
            ChatManager.Instance.AddMessages(proto.Message.ChatChannel.Private, response.privateMessages);
            ChatManager.Instance.AddMessages(proto.Message.ChatChannel.RoomChat, response.roomMessages);
        } else {
            TipsManager.Instance.showTips(response.errormsg);
        }
        // if(response.toId > 0){
        //     ChatManager.Instance.OnUserStatusChange(response.toId, response.toStatus);
        // }
    }
}