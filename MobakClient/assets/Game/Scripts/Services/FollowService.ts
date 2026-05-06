import { LogUtil } from "../Log/LogUtil";
import proto from '../../Proto/proto.js';
import { NetClient } from "../Network/NetClient";
import { MessageBox, MessageBoxType } from "../UI/Common/MessageBox";
import { EventManager } from "../UI/Common/Event/EventManager";
import { EventType } from "../UI/Common/Event/EventType";
import { SocketConst } from "../Network/SocketConst";
import { User } from "../Models/User";
import { director } from "cc";
import { TipsManager } from "../UI/TipsManager";

export class FollowService{

    public static Instance: FollowService = new FollowService();

    public Init() {
        
    }

    /**
     * 请求关注列表
     */
    public SendFollowList(queryUserState?:proto.Message.QueryUserState): void {
        LogUtil.log("SendFollowList");
        let message = new proto.Message.NetMessage();
        message.Request = new proto.Message.NetMessageRequest();
        message.Request.followListReq = new proto.Message.FollowListRequest();
        message.Request.followListReq.queryUserState = queryUserState;
        message.Request.followListReq.type = 0;
        NetClient.Instance.SendMessage(message);
    }

    /**
     * type=2: AAA AAAAA
     * type=3: AAAAAAA
     * type=4: AAAA
     */
    public SendFollowList2(type?: number): void {
        let message = new proto.Message.NetMessage();
        message.Request = new proto.Message.NetMessageRequest();
        message.Request.followListReq = new proto.Message.FollowListRequest();
        message.Request.followListReq.type = type;
        NetClient.Instance.SendMessage(message);
    }
}