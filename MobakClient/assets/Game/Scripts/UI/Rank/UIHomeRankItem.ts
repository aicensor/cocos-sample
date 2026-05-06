import { ListViewItem } from "../Common/ListView/ListViewItem";

import { _decorator, Component, Node, Prefab, Label, Sprite, SpriteFrame, Button, Input, assetManager, ImageAsset } from 'cc';
import proto from '../../../Proto/proto.js';
import { EventManager } from "../Common/Event/EventManager";
import { DataManager } from "../../Managers/DataManager";
import { UIRank } from "./UIRank";
import { UIManager } from "../../../../Scripts/UI/Common/UIManager";
import { LoadResUtil } from "../../../../Scripts/Utils/LoadResUtil";
const { ccclass, property } = _decorator;

@ccclass('UIHomeRankItem')
export class UIHomeRankItem extends ListViewItem {

  @property(Sprite)
  public imgSprite = null as unknown as Sprite;

  onLoad() {
    // this.node.on(Input.EventType.TOUCH_END, this.onClick, this);
  }

  public async onClick() {
    let uiRank = await UIManager.Instance.show("UIRank") as UIRank;
  }


  public SetItemInfo(rankVo: proto.Message.NUserRankVo) {
    if (rankVo.avatar) {
      this.imgSprite.spriteFrame = LoadResUtil.getPictures(DataManager.Instance.uAvatars[1].Avatar);
      LoadResUtil.getAndSetRemoteImage(rankVo.avatar, this.imgSprite);
    } else {
      this.imgSprite.spriteFrame = LoadResUtil.getPictures(DataManager.Instance.uAvatars[1].Avatar);
    }
  }

  onDestroy() {
    //console.log('onDestroy')
    EventManager.Instance.removeAll(this);
  }
}