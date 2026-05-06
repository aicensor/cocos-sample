import { LogUtil } from "../Log/LogUtil";
import { SocketConst } from "./SocketConst";
import { Socket, director } from "cc";
import { EventManager } from "../UI/Common/Event/EventManager";
import { NetConfig } from "./NetConfig";
import { MessageDispatch } from "./MessageDispatch";
import { UserService } from "../Services/UserService";
import { MessageBox, MessageBoxType } from "../UI/Common/MessageBox";
import { EventType } from "../UI/Common/Event/EventType";
import { User } from "../Models/User";
import { LocalStorageUtil } from "../Utils/LocalStorageUtil";
import { NetClientBattle } from "./Battle/NetClientBattle";
import { UINetReconnect } from "../UI/Common/UINetReconnect";
import { Util } from "../Utils/Util";
import { UIManager } from "../../../Scripts/UI/Common/UIManager";

export class NetClientBase {

  public lockReconnect = false;//避免重复连接
  public reconnectCount: number = 0; //重连次数
  public uiNetReconnect: UINetReconnect = null;
  public isNetReconnect: boolean = true;  //是否重连标识
  public lastConnectTime: number = 0; //最后重连时间
  public kickOut = false;//被踢玩家不重连

  /**
   * 重新连接
   */
  public async reconnect() {
    this.lastConnectTime = new Date().getTime();
    //console.log('reconnect isNetReconnect=' + this.isNetReconnect + '，lockReconnect=' + this.lockReconnect + '，kickOut=' + this.kickOut);
    if (!this.isNetReconnect) {
      return;
    }
    if (this.kickOut) {
      return;
    }
    if (this.lockReconnect) {
      return;
    }
    this.lockReconnect = true;
    let this_ = this;
    
    //效验重连次数
    this.reconnectCount++;
    if (this.reconnectCount > NetConfig.maxReconnectCount) {
      this.reconnectCount = 0;
      if (this.uiNetReconnect) {
        this.uiNetReconnect.Close();
      }
      let confirmObj = await MessageBox.Show("AAAA AAAAAAA.", "AA", MessageBoxType.Information, "AA");
      EventManager.Instance.addListener(EventType.UIMessageBox_OnClickYes, function () {
        this_.lockReconnect = false;
        Util.ReLogin();
      }, confirmObj);
      return;
    }

    //打开重连面板
    if (!this.uiNetReconnect || !this.uiNetReconnect.node || !this.uiNetReconnect.node.parent) {
      this.uiNetReconnect = await UIManager.Instance.show("UINetReconnect") as UINetReconnect;
    }
    if (this.uiNetReconnect) {
      this.uiNetReconnect.SetContent(this.reconnectCount);
    }

    setTimeout(function () {
      this_.lockReconnect = false;
      this_.Connect();
    }, 3000)
  }

  /**
   * 开始Socket连接
   */
  public Connect(): void {
    this.isNetReconnect = true;
  }

  /**
  * 清理当前的Socket连接
  */
  public closeCurrentSocket() {
    this.isNetReconnect = false;
  }

  public kickOutUser(){
    this.kickOut = true;
  }

}