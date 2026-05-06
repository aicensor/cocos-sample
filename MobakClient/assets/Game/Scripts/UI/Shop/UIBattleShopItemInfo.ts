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
import { BattleManager } from "../Battle/Managers/BattleManager";
import { EventType } from "../Common/Event/EventType";
import { UserService } from "../../Services/UserService";
const { ccclass, property } = _decorator;

@ccclass('UIBattleShopItemInfo')
export class UIBattleShopItemInfo extends ListViewItem {

  // @property(Label)
  // public countLabel = null as unknown as Label;
  // @property(Label)
  // public nameLabel = null as unknown as Label;
  @property(Sprite)
  public imgSprite = null as unknown as Sprite;
  @property(Label)
  public priceLabel = null as unknown as Label;
  @property(Node)
  public selectBgNode = null as unknown as Node;
  @property(Node)
  public purchasedNode = null as unknown as Node;

  public normalBgSpriteFrame = null as unknown as SpriteFrame;
  private nodeBgSprite: Sprite = null as unknown as Sprite;
  public uiBattleShopItemDetail = null as unknown as UIBattleShopItemDetail;
  // public uiItemGraph = null as unknown as ItemGraph2;
  private index: number = 0;
  private uiBattleShop = null as unknown as UIBattleShop;
  public battleItemDefine = null as unknown as BattleItemDefine;
  public id: number;  //唯一标识
  public isDrawItemGraph: boolean;
  public isPurchasedItem: boolean;
  public price : number;

  onLoad() {
    this.node.on(Input.EventType.TOUCH_END, this.OnClickItem, this);
    // this.node.on(Input.EventType.TOUCH_END, this.OnPointerClick, this);
    // this.nodeBgSprite = this.node.getComponent(Sprite) as Sprite;
    // this.normalBgSpriteFrame = this.nodeBgSprite.spriteFrame as SpriteFrame;
    this.selectBgNode.active = false;
  }

  protected onEnable(): void {
    EventManager.Instance.addListener(EventType.OnBattleItemClick, this.OnBattleItemClick, this);
    EventManager.Instance.addListener(EventType.OnBattleItemsRefreshUI, this.OnBattleItemsRefreshUI, this);
  }

  protected onDisable(): void {
    EventManager.Instance.removeListener(EventType.OnBattleItemClick, this.OnBattleItemClick, this);
    EventManager.Instance.addListener(EventType.OnBattleItemsRefreshUI, this.OnBattleItemsRefreshUI, this);

  }

  OnBattleItemClick(param : any) {
    console.log('check clicked item');
    let clickedUuid = param[0];
    if (this.uuid == clickedUuid) {
      this.selectBgNode.active = true;
    } else {
      this.selectBgNode.active = false;
    }
  }

  OnBattleItemsRefreshUI(param : any) {
    if (!this.battleItemDefine || this.isPurchasedItem)return;
    let ownItemIds = param[0];
    if (ownItemIds.includes(this.battleItemDefine.ID)) {
      this.purchasedNode.active = true;
    } else {
      this.purchasedNode.active = false;
    }

    this.price = BattleManager.Instance.currentCharacter.ItemMgr.calcCostConsideringInventory(this.battleItemDefine.ID);
    this.priceLabel.string = UserService.Instance.numformat(this.price) + '';

    this.selectBgNode.active = false;
  }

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

  public async SetItemInfo(battleItemDefine: BattleItemDefine, selected: boolean, isDrawItemGraph: boolean, isPurchasedItem: boolean) {
    if (!battleItemDefine) {
      // this.countLabel.string = '';
      this.imgSprite.spriteFrame = null;
      this.purchasedNode.active = false;
      this.priceLabel.string = '';
      this.battleItemDefine = null;
      return;
    }
    // if (index != -1) {
    //   this.index = index;
    // }
    // this.uiBattleShop = uiShop;
    // this.uiBattleShopItemDetail = uiBattleShopItemDetail;
    // this.uiItemGraph = uiItemGraph;
    this.battleItemDefine = battleItemDefine;
    this.id = this.battleItemDefine.ID;
    //  this.countLabel.string=shopItemDefine.Count+'';
    // this.nameLabel.string = battleItemDefine.Name;
    if (!isPurchasedItem) {
      if (BattleManager.Instance.currentCharacter.ItemMgr.hasItem(battleItemDefine.ID)) {
        this.price = BattleManager.Instance.currentCharacter.ItemMgr.getFullPrice(battleItemDefine.ID);
      } else {
        this.price = BattleManager.Instance.currentCharacter.ItemMgr.calcCostConsideringInventory(battleItemDefine.ID);
      }
      this.priceLabel.string = UserService.Instance.numformat(this.price) + '';
  
      if (BattleManager.Instance.currentCharacter.ItemMgr.hasItem(battleItemDefine.ID)) {
        this.purchasedNode.active = true;
      } else {
        this.purchasedNode.active = false;
      }
    } else {
      this.priceLabel.string = '';
      this.purchasedNode.active = false;
    }


    this.isDrawItemGraph = isDrawItemGraph;
    this.isPurchasedItem = isPurchasedItem;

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

    this.imgSprite.spriteFrame = LoadResUtil.getPictures(this.battleItemDefine.Icon);
    if (selected) {
      this.selectBgNode.active = true;
      // this.OnPointerClick();
    } else {
      this.selectBgNode.active = false
    }

  }

  public calcItemPrice(itemId : number, excludeOwnItems : boolean) {
    let itemDefine = DataManager.Instance.battleItems[itemId];
    let recipeLength = !Array.isArray(itemDefine?.RecipeIds) ? 0 : itemDefine.RecipeIds.length;

    // if (BattleManager.Instance.currentCharacter.ItemMgr.hasItem(itemId)) {
    //   return 0;
    // }

    if (excludeOwnItems) {
      if (BattleManager.Instance.currentCharacter.ItemMgr.hasItem(itemId)) {
        return 0;
      }
    } else {

    }

    if (recipeLength == 2) {
      return this.calcItemPrice(itemDefine.RecipeIds[0], excludeOwnItems) + this.calcItemPrice(itemDefine.RecipeIds[1], excludeOwnItems) + itemDefine.RecipePrice;
    } else if (recipeLength == 3) {
      return this.calcItemPrice(itemDefine.RecipeIds[0], excludeOwnItems) + this.calcItemPrice(itemDefine.RecipeIds[1], excludeOwnItems) + this.calcItemPrice(itemDefine.RecipeIds[2], excludeOwnItems) + itemDefine.RecipePrice;
    } else {
      return itemDefine.RecipePrice;
    }
  }

  public getAllRecipes(itemId : number) {
    let itemDefine = DataManager.Instance.battleItems[itemId];
    let recipeLength = !Array.isArray(itemDefine?.RecipeIds) ? 0 : itemDefine.RecipeIds.length;

    if (recipeLength == 0) {

    }
  }
  

  OnClickItem() {
    if (!this.battleItemDefine) {
      console.log('battle item define is null');
      return;
    }
    console.log('calc recipes : ', BattleManager.Instance.currentCharacter.ItemMgr.getExistItemRecipes(this.battleItemDefine.RecipeIds));   // ➜ [4, 5]

    EventManager.Instance.dispatch(EventType.OnBattleItemClick, this.uuid, this.battleItemDefine.ID, this.isDrawItemGraph, this.isPurchasedItem, this.price);
    console.log('uibattle shop item info clicked , clicked name : ', this.uuid);
    console.log('uibattle shop item info clicked , clicked name : ', this.node.uuid);
    // this.uiBattleShop.selectedIndex2 = this.uuid;
    // if (this.type == 1) {
    //   this.uiItemGraph.DrawItemTree(this.battleItemDefine.ID);
    // }
    // this.uiBattleShop.uiItemGraph.DrawItemTree(this.battleItemDefine.ID);
    // this.uiBattleShopItemDetail.SetItemInfo(this.battleItemDefine, -1, this.uiBattleShop);
  }


  onDestroy() {
    //console.log('onDestroy')
    EventManager.Instance.removeAll(this);
  }
}