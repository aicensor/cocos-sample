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
import { MatchService } from "./MatchService";
import { NetClientBattle } from "../Network/Battle/NetClientBattle";
import { Util } from "../Utils/Util";
import { DataUtil } from "../Utils/DataUtil";
import { LocalStorageUtil } from "../Utils/LocalStorageUtil";
import { CharacterManager } from "../UI/Battle/Managers/CharacterManager";
import { TeamInfoVo } from "../Vo/TeamInfoVo";
import { BattleGlobal } from "../UI/Battle/Utils/BattleGlobal";
import { Creature } from "../UI/Battle/Enities/Creature";
import { RoomService } from "./RoomService";
import { ChatManager } from "../Managers/ChatManager";
import { NetClientBase } from "../Network/NetClientBase";
import { Constant } from "../../../Scripts/Utils/Constant";
import { UIManager } from "../../../Scripts/UI/Common/UIManager";


export class TipsService {
  public static Instance: TipsService = new TipsService();

  public Init() {
    EventManager.Instance.addListener(EventType.OnTips, this.OnTips, this)
  }

  /**
   * 提示响应
   */
  private async OnTips(param: any) {
    let response = param[0] as proto.Message.TipsResponse;
    UIManager.Instance.Close("UILoading");
    LogUtil.log("OnTips:{0} [{1}]", response.content, response.tipsType);
    if (response.content) {
      if (response.tipsType == Constant.TipsType.Tips) {   //字体提示
        TipsManager.Instance.showTips(response.content);
      } else if (response.tipsType == Constant.TipsType.Popup) {  //弹窗提示
        if (response.tipsWorkType == Constant.TipsWorkType.KickOutPlayer) {  //被顶号
          NetClient.Instance.kickOutUser();
        }
        
        let this_ = this;
        let confirmObj = await MessageBox.Show(response.content, "AA", MessageBoxType.Information, "AA");
        EventManager.Instance.addListener(EventType.UIMessageBox_OnClickYes, async function () {
            await this_.handleWork(response);
        }, confirmObj);
        return;
      }
    }

    await this.handleWork(response);
  }


  private async handleWork(response) {
    //业务消息
    if (response.tipsWorkType) {
      if (response.tipsWorkType == Constant.TipsWorkType.AuctionResult) {  //拍卖结算
        EventManager.Instance.dispatch(EventType.AuctionRefreshUI);
      } else if (response.tipsWorkType == Constant.TipsWorkType.DismissRoom) {  //解散房间
        //console.log('Tips handleWork 解散房间')
        User.Instance.room = null;
        ChatManager.Instance.ClearRoomChatMsg();
        EventManager.Instance.dispatch(EventType.OnMyRoom_CloseUI);
      } else if (response.tipsWorkType == Constant.TipsWorkType.KickOutRoom) {  //踢出房间
        //console.log('Tips handleWork 踢出房间')
        User.Instance.room = null;
        ChatManager.Instance.ClearRoomChatMsg();
        EventManager.Instance.dispatch(EventType.OnMyRoom_CloseUI);
      } else if (response.tipsWorkType == Constant.TipsWorkType.OutRoom) {  //AAA
        //console.log('Tips handleWork AAA')
        User.Instance.room = null;
        ChatManager.Instance.ClearRoomChatMsg();
        EventManager.Instance.dispatch(EventType.OnMyRoom_CloseUI);
      } else if (response.tipsWorkType == Constant.TipsWorkType.RoomMatch) {  //房间匹配
        //console.log('Tips handleWork 房间匹配')
        await MatchService.Instance.OpenUIRoomMatchWait(false);
      } else if (response.tipsWorkType == Constant.TipsWorkType.CancelRoomMatch) {  //取消房间匹配
        MatchService.Instance.CloseUIMatchWait();
      } else if (response.tipsWorkType == Constant.TipsWorkType.ReLogin) {  //重新登录
        Util.ReLogin();
      } else if (response.tipsWorkType == Constant.TipsWorkType.GameOver_) {  //游戏结束
        //console.log('Tips handleWork 游戏结束')
        User.Instance.room = null;
        ChatManager.Instance.ClearRoomChatMsg();
        EventManager.Instance.dispatch(EventType.OnMyRoom_CloseUI);
        LocalStorageUtil.RemoveItem(LocalStorageUtil.allFrameHandlesKey + User.Instance.user.id);  //清除上一次的帧操作缓存     
        LocalStorageUtil.RemoveItem(LocalStorageUtil.stateRecordKey + User.Instance.user.id);
      } else if (response.tipsWorkType == Constant.TipsWorkType.KickOutPlayer) {  //被顶号
        //console.log('Tips handleWork 被顶号')
        Util.ReLogin();
      }

    }
  }


}