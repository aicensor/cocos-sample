import { ListViewItem } from "../Common/ListView/ListViewItem";

import { _decorator, Component, Node, Prefab, Label, Sprite, SpriteFrame, Input, resources } from 'cc';
import { UIWindow } from '../Common/UIWindow';
import { User } from '../../Models/User';
import { EventManager } from "../Common/Event/EventManager";
import { ListView } from "../Common/ListView/ListView";
import { DataManager } from "../../Managers/DataManager";
import { BattleItemDefine } from "../../Data/BattleItemDefine";
import { LoadResUtil } from "../../../../Scripts/Utils/LoadResUtil";
import { UIBattleShopItemDetail } from "./UIBattleShopItemDetail";
import { UIBattleShop } from "./UIBattleShop";
import { UIBattleShopItemInfo } from "./UIBattleShopItemInfo";
import { EventType } from "../Common/Event/EventType";
const { ccclass, property } = _decorator;

@ccclass('UIBattleShopItem')
export class UIBattleShopItem extends ListViewItem {

  @property(Label)
  public countLabel = null as unknown as Label;
  @property(Label)
  public nameLabel = null as unknown as Label;
  @property(Label)
  public shortDescLabel = null as unknown as Label;
  @property(Sprite)
  public imgSprite = null as unknown as Sprite;
  @property(Label)
  public priceLabel = null as unknown as Label;
  @property(Node)
  public selectBgNode = null as unknown as Node;
  @property(UIBattleShopItemInfo)
  public uiBattleShopItemInfo : UIBattleShopItemInfo;

  public normalBgSpriteFrame = null as unknown as SpriteFrame;
  private nodeBgSprite: Sprite = null as unknown as Sprite;
  public uiBattleShopItemDetail = null as unknown as UIBattleShopItemDetail;
  private index: number = 0;
  private uiBattleShop = null as unknown as UIBattleShop;
  public battleItemDefine = null as unknown as BattleItemDefine;
  public id: number;  //唯一标识

  onLoad() {
    // this.node.on(Input.EventType.TOUCH_END, this.OnPointerClick, this);
    this.node.on(Input.EventType.TOUCH_END, this.OnClickItem, this);
    this.nodeBgSprite = this.node.getComponent(Sprite) as Sprite;
    this.normalBgSpriteFrame = this.nodeBgSprite.spriteFrame as SpriteFrame;
    this.selectBgNode.active = false;
  }

  OnClickItem() {
    this.uiBattleShopItemInfo.OnClickItem();
    // EventManager.Instance.dispatch(EventType.OnBattleItemClick, this.uuid);
  }

  // protected onEnable(): void {
  //   EventManager.Instance.addListener(EventType.OnBattleItemClick, this.OnBattleItemClick, this);
    
  // }

  // protected onDisable(): void {
  //   EventManager.Instance.removeListener(EventType.OnBattleItemClick, this.OnBattleItemClick, this);
    
  // }

  // async OnBattleItemClick(param : any) {
  //   let clickedUuid = param[0];
  //   if (clickedUuid == this.uuid) {
  //     this.uiBattleShop.selectedIndex2 = this.uuid;
  //     this.selectBgNode.active = true;
  //     await this.uiBattleShopItemDetail.SetItemInfo(this.battleItemDefine, this.index, this.uiBattleShop);
  //   }
  // }



  // public async onSelected(selected: boolean) {
  //   selected ? this.selectBgNode.active = true : this.selectBgNode.active = false;
  //   if (!this.uiBattleShopItemDetail || !this.battleItemDefine) {
  //     return;
  //   }
  //   if (selected) {  //选中，更新右边详细
  //     await this.uiBattleShopItemDetail.SetItemInfo(this.battleItemDefine, this.index, this.uiBattleShop);
  //     this.uiBattleShop.selectedIndex = this.index;
  //   }
  // }

  public async SetItemInfo(battleItemDefine: BattleItemDefine, uiBattleShopItemDetail: UIBattleShopItemDetail, selected: boolean = false, index: number = -1, uiShop: UIBattleShop) {
    if (!battleItemDefine) {
      this.countLabel.string = '';
      this.imgSprite.spriteFrame = null;
      return;
    }
    if (index != -1) {
      this.index = index;
    }
    this.uiBattleShop = uiShop;
    this.uiBattleShopItemDetail = uiBattleShopItemDetail;
    this.battleItemDefine = battleItemDefine;
    this.id = this.battleItemDefine.ID;
    //  this.countLabel.string=shopItemDefine.Count+'';
    this.nameLabel.string = battleItemDefine.Name;
    this.shortDescLabel.string = battleItemDefine.ShortDesc;
    // this.priceLabel.string = battleItemDefine.Price + '';

    this.uiBattleShopItemInfo.SetItemInfo(battleItemDefine, selected, true, false);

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

    // this.imgSprite.spriteFrame = LoadResUtil.getPictures(this.battleItemDefine.Icon);
    // if (selected) {
    //   this.selectBgNode.active = true;
    //   // this.OnPointerClick();
    // } else {
    //   this.selectBgNode.active = false
    // }
  }

  public getItemId() {
    return this.uiBattleShopItemInfo?.battleItemDefine?.ID;
  }


  onDestroy() {
    //console.log('onDestroy')
    EventManager.Instance.removeAll(this);
  }
}