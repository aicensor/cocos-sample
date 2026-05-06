import { ListViewItem } from "../Common/ListView/ListViewItem";

import { _decorator, Component, Node, Prefab, Label, Sprite, SpriteFrame, Button } from 'cc';
import proto from '../../../Proto/proto.js';
import { UIWindow } from '../Common/UIWindow';
import { User } from '../../Models/User';
import { EventManager } from "../Common/Event/EventManager";
import { ListView } from "../Common/ListView/ListView";
import { DataManager } from "../../Managers/DataManager";
import { EventType } from "../Common/Event/EventType";
import { ItemService } from "../../Services/ItemService";
import { MessageBox, MessageBoxType } from "../Common/MessageBox";
import { ItemDefine } from "../../Data/ItemDefine";
import { InputBox } from "../Common/InputBox";
import { Validate } from "../../Utils/Validate";
import { TipsManager } from "../TipsManager";
import { ItemManager } from "../../Managers/ItemManager";
import { UIShop } from "./UIShop";
import { ShopItemDefine } from "../../Data/ShopItemDefine";
import { LoadResUtil } from "../../../../Scripts/Utils/LoadResUtil";
import { UserService } from "../../Services/UserService";
import { BattleData } from "../Battle/Utils/BattleData";
import { BattleManager } from "../Battle/Managers/BattleManager";
import { UIBattleShopItemInfo } from "./UIBattleShopItemInfo";
const { ccclass, property } = _decorator;

@ccclass('UIBattleShopPurchaseInfo')
export class UIBattleShopPurchaseInfo extends Component {

  @property([Node])
  public purchaseItems:Array<Node> = [];

  @property(Node)
  public sellButton:Node;
  // @property(Label)
  // public nameLabel = null as unknown as Label;
  // @property(Label)
  // public countLabel = null as unknown as Label;
  // @property(Label)
  // public priceLabel = null as unknown as Label;
  // @property(Label)
  // public descLabel = null as unknown as Label;
  // @property(Sprite)
  // public imgSprite = null as unknown as Sprite;
  // @property(Node)
  // public imgSpriteNode = null as unknown as Node;
  // @property(Sprite)
  // public imgSpriteBuff = null as unknown as Sprite;

  private index: number = 0;
  private itemDefine = null as unknown as ItemDefine;
  public shopItemDefine = null as unknown as ShopItemDefine;
  private money: string = '';
  private uiShop = null as unknown as UIShop;

  protected onLoad(): void {
    EventManager.Instance.addListener(EventType.OnBattleItemsRefreshUI, this.OnBattleItemRefreshUI, this);
    this.init();
  }

  private init() {
    this.purchaseItems.forEach(uiNode => {
      uiNode.getComponent(UIBattleShopItemInfo).SetItemInfo(undefined, false, false, true);
    })
  }

/**
 * Refresh the UI icons that represent items owned by the player.
 *
 * @param itemIds  Array of numeric IDs that are currently in the shop.
 */
OnBattleItemRefreshUI(param:any): void {
  // Make sure we start from a clean slate (if you really want to reset it).
  // this.purchaseItems = [];

  // If the UI already has pre‑allocated nodes, you can skip the push below 
  // and just re‑use them.  Here we create a new node for each item id.
  let ownItemIds = param[0];
  let uiIdx = 0;
  this.purchaseItems.forEach(uiNode => {
    let itemDefine = DataManager.Instance.battleItems[ownItemIds[uiIdx++]];
    uiNode.getComponent(UIBattleShopItemInfo).SetItemInfo(itemDefine, false, true, true);
    // let iconNode = uiNode.getChildByName('item_icon');
    // if (iconNode) {
    //   iconNode.getComponent(Sprite).spriteFrame = null;
    // }
  });
  // ownItemIds.forEach(itemId => {
  //     const itemDefine = DataManager.Instance.battleItems[itemId] ?? undefined;

  //     if (!itemDefine) {
  //         console.warn(`No definition found for item ID ${itemId}`);
  //         return;
  //     }

  //     // Create / reuse a UI node that will hold the icon.
  //     let uiNode = this.purchaseItems[uiIdx++];
  //     // if (!uiNode) {
  //     //     // Replace this with whatever prefab/Node creation logic you have:
  //     //     uiNode = new Node(`battleItem_${itemId}`);
  //     //     this.purchaseItems.push(uiNode);
  //     // }

  //     const iconNode = uiNode.getChildByName('item_icon');
  //     if (iconNode) {
  //         const sprite = iconNode.getComponent(Sprite);
  //         if (sprite) {
  //             // Load the sprite frame safely.
  //             const spriteFrame = LoadResUtil.getPictures(itemDefine.Icon);
  //             if (spriteFrame) {
  //                 sprite.spriteFrame = spriteFrame;
  //             } else {
  //                 console.warn(`Could not load sprite for icon "${itemDefine.Icon}"`);
  //             }
  //         } else {
  //             console.warn('Item icon node has no Sprite component.');
  //         }
  //     } else {
  //         console.warn('No child named "item_icon" found on UI node.');
  //     }

  //     // Logging the actual item id helps with debugging.
  //     console.log(`battle shop - own item id: ${itemId}`);
  // });
}

  public async SetItemInfo(itemDefine: ItemDefine, shopItemDefine: ShopItemDefine, index: number = -1, uiShop: UIShop) {
    // if (index != -1) {
    //   this.index = index;
    // }
    // this.uiShop = uiShop;
    // this.itemDefine = itemDefine;
    // this.shopItemDefine = shopItemDefine;
    // this.imgSprite.spriteFrame = LoadResUtil.getPictures(this.itemDefine.Icon1);
    // if (this.itemDefine.Icon3) {
    //   this.imgSpriteNode.active = true;
    //   this.imgSpriteBuff.spriteFrame = LoadResUtil.getPictures(this.itemDefine.Icon3);
    // } else {
    //   this.imgSpriteNode.active = false;
    // }

    // this.nameLabel.string = this.itemDefine.Name;
    // this.countLabel.string = '' + this.shopItemDefine.Count;
    // this.priceLabel.string = UserService.Instance.numformat(this.itemDefine.Price);
    // this.descLabel.string = '' + this.itemDefine.Description;
  }

  // OnClickItem(param: any, itemId: number) {
  //   console.log('battle shop - clicked item id : ', itemId);
  //   // this.sellButton.active = true;
  //   BattleManager.Instance.currentCharacter.ItemMgr.removeItem(itemId);

  // }

  onDestroy() {
    //console.log('onDestroy')
    EventManager.Instance.removeAll(this);
  }
}