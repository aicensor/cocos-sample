import { ListViewItem } from "../Common/ListView/ListViewItem";

import { _decorator, Component, Node, Prefab, Label, Sprite, SpriteFrame, Input, resources } from 'cc';
import { UIWindow } from '../Common/UIWindow';
import { User } from '../../Models/User';
import { EventManager } from "../Common/Event/EventManager";
import { ListView } from "../Common/ListView/ListView";
import { DataManager } from "../../Managers/DataManager";
import { UIShopDetailItem } from "./UIShopDetailItem";
import { UIShop } from "./UIShop";
import { ShopItemDefine } from "../../Data/ShopItemDefine";
import { ItemDefine } from "../../Data/ItemDefine";
import { LoadResUtil } from "../../../../Scripts/Utils/LoadResUtil";
const { ccclass, property } = _decorator;

@ccclass('UIShopItem')
export class UIShopItem extends ListViewItem {

  @property(Label)
  public countLabel = null as unknown as Label;
  @property(Label)
  public nameLabel = null as unknown as Label;
  @property(Sprite)
  public imgSprite = null as unknown as Sprite;
  @property(Label)
  public priceLabel = null as unknown as Label;
  @property(Node)
  public selectBgNode = null as unknown as Node;

  public normalBgSpriteFrame = null as unknown as SpriteFrame;
  private nodeBgSprite: Sprite = null as unknown as Sprite;
  public shopItemDefine = null as unknown as ShopItemDefine;
  public uiShopDetailItem = null as unknown as UIShopDetailItem;
  private index: number = 0;
  private uiShop = null as unknown as UIShop;
  public itemDefine = null as unknown as ItemDefine;
  public id: number;  //唯一标识

  onLoad() {
    this.node.on(Input.EventType.TOUCH_END, this.OnPointerClick, this);
    this.nodeBgSprite = this.node.getComponent(Sprite) as Sprite;
    this.normalBgSpriteFrame = this.nodeBgSprite.spriteFrame as SpriteFrame;
    this.selectBgNode.active = false;
  }

  public async onSelected(selected: boolean) {
    selected ? this.selectBgNode.active = true : this.selectBgNode.active = false;
    if (!this.uiShopDetailItem || !this.itemDefine) {
      return;
    }
    if (selected) {  //选中，更新右边详细
      await this.uiShopDetailItem.SetItemInfo(this.itemDefine, this.shopItemDefine, this.index, this.uiShop);
      this.uiShop.selectedIndex = this.index;
    }
  }

  public async SetItemInfo(shopItemDefine: ShopItemDefine, uiShopDetailItem: UIShopDetailItem, selected: boolean = false, index: number = -1, uiShop: UIShop) {
    if (!shopItemDefine) {
      this.countLabel.string = '';
      this.imgSprite.spriteFrame = null;
      return;
    }
    this.shopItemDefine = shopItemDefine;
    if (index != -1) {
      this.index = index;
    }
    this.uiShop = uiShop;
    this.uiShopDetailItem = uiShopDetailItem;
    this.itemDefine = DataManager.Instance.items[shopItemDefine.ItemID];
    this.id = this.itemDefine.ID;
    //  this.countLabel.string=shopItemDefine.Count+'';
    // this.nameLabel.string = this.itemDefine.Name + 'x' + shopItemDefine.Count;
    // this.priceLabel.string = shopItemDefine.Price + '';

    // let this_ = this;
    // let imgUrl = this.itemDefine.Icon + '/spriteFrame';
    // resources.load(imgUrl, SpriteFrame, function (err, spriteFrame) {
    //   if (err) {
    //     //console.log(err)
    //     return;
    //   }
    //   //console.log('imgUrl=' + imgUrl + '，err=' + err)
    //   this_.imgSprite.spriteFrame = spriteFrame;
    // });

    this.imgSprite.spriteFrame = LoadResUtil.getPictures(this.itemDefine.Icon1);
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
  }
}