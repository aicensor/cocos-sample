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
import { Util } from "../Utils/Util";
import { Constant } from "../../../Scripts/Utils/Constant";

export class ItemService {
    public static Instance: ItemService = new ItemService();

    public Init() {
        EventManager.Instance.addListener(EventType.OnBagHandle, this.OnBagHandle, this)
        EventManager.Instance.addListener(EventType.OnItemBuy, this.OnItemBuy, this)
    }

    /**
     * 请求背包操作
     */
    public SendBagHandle(itemId: number, count: number, bagHandleType: number, money?: number): void {
        LogUtil.log("BagHandleRequest:itemId :" + itemId + "，bagHandleType=" + bagHandleType + "，money=" + money);
        let message = new proto.Message.NetMessage();
        message.Request = new proto.Message.NetMessageRequest();
        message.Request.bagHandleReq = new proto.Message.BagHandleRequest();
        message.Request.bagHandleReq.itemId = itemId;
        message.Request.bagHandleReq.count = count;
        message.Request.bagHandleReq.bagHandleType = bagHandleType;
        NetClient.Instance.SendMessage(message);
    }

    /**
     * 背包操作响应
     */
    private OnBagHandle(param: any): void {
        let response = param[0] as proto.Message.BagHandleResponse;
        LogUtil.log("OnBagHandle:{0} [{1}]", response.result, response.errormsg);
        if (response.result == Constant.Result.Success) {   //成功
            TipsManager.Instance.showTips(response.errormsg);
            EventManager.Instance.dispatch(EventType.OnBagHandle_UI, response);
        } else {
            TipsManager.Instance.showTips(response.errormsg);
        }
    }

    /**
     * 请求购买操作
     */
    public SendItemBuy(shopId: number, itemId: number, count: number): void {
        LogUtil.log("ItemBuyRequest::shopId：" + shopId + "，itemId :" + itemId + "，count=" + count);
        let message = new proto.Message.NetMessage();
        message.Request = new proto.Message.NetMessageRequest();
        message.Request.itemBuy = new proto.Message.ItemBuyRequest();
        message.Request.itemBuy.shopId = shopId;
        message.Request.itemBuy.itemId = itemId;
        message.Request.itemBuy.count = count;
        NetClient.Instance.SendMessage(message);
    }

    /**
     * 购买操作响应
     */
    private OnItemBuy(param: any): void {
        let response = param[0] as proto.Message.ItemBuyResponse;
        LogUtil.log("OnItemBuy:{0} [{1}]", response.result, response.errormsg);
        if (response.result == Constant.Result.Success) {   //成功
            // TipsManager.Instance.showTips(response.errormsg);
            EventManager.Instance.dispatch(EventType.OnItemBuy_UI, response);
        } else {
            TipsManager.Instance.showTips(response.errormsg);
        }
    }

}