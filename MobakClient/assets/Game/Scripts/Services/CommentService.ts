import { LogUtil } from "../Log/LogUtil";

import { NetClient } from "../Network/NetClient";
import proto from "../../Proto/proto.js";

// added by vincent at 2025/09/20
export class CommentService {

    public static Instance: CommentService = new CommentService();

    public SendComment(cmt: string): void {
      //console.log("=============CommentService: SendComment():===============");
      let message = new proto.Message.NetMessage();
      message.Request = new proto.Message.NetMessageRequest();
      message.Request.commentReq = new proto.Message.CommentRequest();
      message.Request.commentReq.comment = cmt;

      if (!NetClient.Instance.connected) {
            this.ConnectToServer();
        }

      NetClient.Instance.SendMessage(message);
    }

    public ConnectToServer(): void {
        // LogUtil.log("ConnectToServer() Start ");
        NetClient.Instance.Connect();
    }
}