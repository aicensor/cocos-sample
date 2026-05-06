import { LogUtil } from "../Log/LogUtil";
import proto from '../../Proto/proto.js';
import { NetClient } from "../Network/NetClient";
import { EventManager } from "../UI/Common/Event/EventManager";
import { EventType } from "../UI/Common/Event/EventType";
import { Loading } from "../UI/Common/Loading";

export class NotificationService {

    public static Instance: NotificationService = new NotificationService();
    public Init() {
        EventManager.Instance.addListener(EventType.OnNotificationRes, this.OnNotificationRes, this)
    }

    public SendNotificationRequest(serverTime: number, rankTime: number, commentTime: number, systemTime: number, type: number): void {
        LogUtil.log("===SendNotificationRequest===" + serverTime + " : "  + rankTime + " : " + commentTime + " : " + systemTime + " : " + type);
        let message = new proto.Message.NetMessage();
        message.Request = new proto.Message.NetMessageRequest();
        message.Request.notificationReq = new proto.Message.NotificationRequest();
        message.Request.notificationReq.serverNewsUpdateTime = serverTime;
        message.Request.notificationReq.rankInfoUpdateTime = rankTime;
        message.Request.notificationReq.userCommentUpdateTime = commentTime;
        message.Request.notificationReq.systemAlertUpdateTime = systemTime;
        
        message.Request.notificationReq.type = type;
        NetClient.Instance.SendMessage(message);
    }

    public OnNotificationRes(param: any) {
        EventManager.Instance.dispatch("OnNotificationRefreshUI", param)
    }
    
    public OnSendRankRewardRequest(id: number) {
        let message = new proto.Message.NetMessage();
        message.Request = new proto.Message.NetMessageRequest();
        message.Request.receiveRankRewardReq = new proto.Message.ReceiveRankRewardRequest();
        message.Request.receiveRankRewardReq.id = id;
        console.log("OnSendRankRewardRequest", message);
        NetClient.Instance.SendMessage(message);
    }


}