import { ListViewItem } from "../Common/ListView/ListViewItem";

import { _decorator, Component, Node, Prefab, Label, Sprite, SpriteFrame, Input, Touch, input } from 'cc';
import proto from '../../../Proto/proto.js';
import { UIWindow } from '../Common/UIWindow';
import { User } from '../../Models/User';
import { EventManager } from "../Common/Event/EventManager";
import { ListView } from "../Common/ListView/ListView";
import { DataManager } from "../../Managers/DataManager";
import { ItemDefine } from "../../Data/ItemDefine";
import { EventType } from "../Common/Event/EventType";
import { UIPromote } from "./UIPromote";
import { LoadResUtil } from "../../../../Scripts/Utils/LoadResUtil";
const { ccclass, property } = _decorator;

@ccclass('UIPromoteItem')
export class UIPromoteItem extends ListViewItem {

  @property(Label)
  public countLabel = null as unknown as Label;
  @property(Sprite)
  public imgSprite = null as unknown as Sprite;
  @property(Sprite)
  public imgSprite2 = null as unknown as Sprite;
  @property(Node)
  public selectBgNode = null as unknown as Node;
  @property(Label)
  public mLvlLabel = null as unknown as Label;


  public normalBgSpriteFrame = null as unknown as SpriteFrame;
  private nodeBgSprite: Sprite = null as unknown as Sprite;
  public item = null as unknown as proto.Message.INItem;
  public index: number = 0;
  private uiPromote = null as unknown as UIPromote;
  public define = null as unknown as ItemDefine;

  start() {
    // this.imgSprite.node.on(Input.EventType.TOUCH_END,this.OnPointerClick,this);
    this.nodeBgSprite = this.node.getComponent(Sprite) as Sprite;
    this.normalBgSpriteFrame = this.nodeBgSprite.spriteFrame as SpriteFrame;
    this.selectBgNode.active = false;
    this.node.on(Node.EventType.TOUCH_END, this.onTouchEnd2, this);

  }


  private onTouchEnd2(touch: Touch) {
    // //console.log('onTouchEnd2')
    this.OnPointerClick();
  }

  public onSelected(selected: boolean): void {
    // //console.log('selected=' + selected)
    selected ? this.selectBgNode.active = true : this.selectBgNode.active = false;
    if (!this.item) {
      return;
    }
    if (selected) {  //选中
      this.uiPromote.selectedIndex = this.index;
    }
  }

  public async SetItemInfo(item: proto.Message.INItem, selected: boolean = false, index: number = -1, uiPromote: UIPromote) {
      if (!item) {
        this.countLabel.string = '';
        this.imgSprite.spriteFrame = null;
        this.imgSprite2.spriteFrame = null;
        this.mLvlLabel.string = "";  
        return;
      }
      this.item = item;
      if (index != -1) {
        this.index = index;
      }
      this.uiPromote = uiPromote;
      this.define = DataManager.Instance.items[item.itemId];
      this.countLabel.string = '+' + item.count + '';
      if ( item && this.define.Spot !== undefined ) {
        this.mLvlLabel.string = this.define.Spot + 'A';
      } else {
        this.mLvlLabel.string = "";  
      }
      
      this.imgSprite.spriteFrame = LoadResUtil.getPictures(this.define.Icon1);
      this.imgSprite2.spriteFrame = LoadResUtil.getPictures(this.define.Icon3);
      if (selected) {
        this.selectBgNode.active = true;
        this.OnPointerClick();

      } else {
        this.selectBgNode.active = false
      }

  }

  onDestroy() {
    //console.log('onDestroy')
    EventManager.Instance.removeAll(this);
    this.node.off(Node.EventType.TOUCH_END)
    this.node.off(Node.EventType.TOUCH_START)
    this.node.off(Node.EventType.TOUCH_MOVE)
  }
}