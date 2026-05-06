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

export class AuctionService{
   public static Instance: AuctionService = new AuctionService();

   public Init() {
      EventManager.Instance.addListener(EventType.OnOfferPrice, this.OnOfferPrice, this)
      EventManager.Instance.addListener(EventType.OnAuction, this.OnAuction, this)
      EventManager.Instance.addListener(EventType.OnGetAuctionList, this.OnGetAuctionList, this)
   }

    /**
     * 请求出价操作
     */
    public SendOfferPrice(id: number, money: number): void {
        LogUtil.log("SendOfferPrice::id :" + id+"，money="+money);
        let message = new proto.Message.NetMessage();
        message.Request = new proto.Message.NetMessageRequest();
        message.Request.offerPriceReq = new proto.Message.OfferPriceRequest();
        message.Request.offerPriceReq.id=id;
        message.Request.offerPriceReq.money=money;
        NetClient.Instance.SendMessage(message);
    }

    /**
     * 出价操作响应
     */
    private OnOfferPrice(param: any): void {
        let response = param[0] as proto.Message.OfferPriceResponse;
        LogUtil.log("OnOfferPrice:{0} [{1}]", response.result, response.errormsg);
        if(response.result == Constant.Result.Success){   //成功
            TipsManager.Instance.showTips(response.errormsg);
            EventManager.Instance.dispatch(EventType.AuctionRefreshUI,response); 
        }else{
            TipsManager.Instance.showTips(response.errormsg);
        }
    }

    /**
     * 请求拍卖操作
     */
    public SendAuction(itemId: number, money: number, count: number, onePrice: number): void {
        LogUtil.log("SendAuction::itemId :" + itemId+"，money="+money+'，count='+count+'，onePrice='+onePrice);
        let message = new proto.Message.NetMessage();
        message.Request = new proto.Message.NetMessageRequest();
        message.Request.auctionReq = new proto.Message.AuctionRequest();
        message.Request.auctionReq.itemId=itemId;
        message.Request.auctionReq.money=money;
        message.Request.auctionReq.count=count;
        message.Request.auctionReq.onePrice=onePrice;
        NetClient.Instance.SendMessage(message);
    }

    /**
     * 拍卖操作响应
     */
    private OnAuction(param: any): void {
        let response = param[0] as proto.Message.AuctionResponse;
        LogUtil.log("OnAuction:{0} [{1}]", response.result, response.errormsg);
        if(response.result == Constant.Result.Success){   //成功
            TipsManager.Instance.showTips(response.errormsg);
            EventManager.Instance.dispatch(EventType.OnAuction_UI,response); 
        }else{
            TipsManager.Instance.showTips(response.errormsg);
        }
    }

    /**
     * 请求获取拍卖列表
     */
    public SendGetAuctionList(type:number): void {
        LogUtil.log("SendGetAuctionList");
        let message = new proto.Message.NetMessage();
        message.Request = new proto.Message.NetMessageRequest();
        message.Request.getAuctionListReq = new proto.Message.GetAuctionListRequest();
        message.Request.getAuctionListReq.type = type;
        NetClient.Instance.SendMessage(message);
    }

    /**
     * 获取拍卖列表响应
     */
    private OnGetAuctionList(param: any): void {
        let response = param[0] as proto.Message.GetAuctionListResponse;
        EventManager.Instance.dispatch(EventType.OnGetAuctionList_UI,response.auctionItems); 
    }

}