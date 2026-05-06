
import { _decorator, Component, Node, game } from 'cc';
import { EventManager } from './Event/EventManager';
import { EventType } from './Event/EventType';
import { Util } from '../../Utils/Util';
import { UIManager } from '../../../../Scripts/UI/Common/UIManager';
import { User } from '../../Models/User';
const { ccclass, property } = _decorator;

@ccclass('UIWindow')
export class UIWindow extends Component {

  // onEnable() {
  //   //屏幕适配
  //   Util.ScreenAdapt(this.node);
  // }



  public Close(result = WindowResult.None): void {
    // SoundManager.Instance.PlaySound(SoundDefine.SFX_UI_Win_Close);
    if (this.node) {
      UIManager.Instance.Close(this.node.name);
      this.node.removeFromParent();
    }
    EventManager.Instance.dispatch(EventType.UIWindow_OnClose, result);
    EventManager.Instance.dispatch(EventType.OnRefreshUserLogins_UI);
    EventManager.Instance.removeAll(this);
  }
  
  public OnCloseClick(): void {
    this.Close();
    EventManager.Instance.dispatch(EventType.OnRefreshUserLogins_UI);
  }

  public OnYesClick(): void {
    this.Close(WindowResult.Yes);
  }

  public OnNoClick(): void {
    this.Close(WindowResult.No);
  }
}


export enum WindowResult {
  None = 0,
  Yes,
  No
}