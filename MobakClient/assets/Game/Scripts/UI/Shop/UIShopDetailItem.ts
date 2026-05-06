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
const { ccclass, property } = _decorator;

@ccclass('UIShopDetailItem')
export class UIShopDetailItem extends Component {

  @property(Label)
  public nameLabel = null as unknown as Label;
  @property(Label)
  public countLabel = null as unknown as Label;
  @property(Label)
  public priceLabel = null as unknown as Label;
  @property(Label)
  public descLabel = null as unknown as Label;
  @property(Sprite)
  public imgSprite = null as unknown as Sprite;
  @property(Node)
  public imgSpriteNode = null as unknown as Node;
  @property(Sprite)
  public imgSpriteBuff = null as unknown as Sprite;

  private index: number = 0;
  private itemDefine = null as unknown as ItemDefine;
  public shopItemDefine = null as unknown as ShopItemDefine;
  private money: string = '';
  private uiShop = null as unknown as UIShop;

  public async SetItemInfo(itemDefine: ItemDefine, shopItemDefine: ShopItemDefine, index: number = -1, uiShop: UIShop) {
    if (index != -1) {
      this.index = index;
    }
    this.uiShop = uiShop;
    this.itemDefine = itemDefine;
    this.shopItemDefine = shopItemDefine;
    this.imgSprite.spriteFrame = LoadResUtil.getPictures(this.itemDefine.Icon1);
    if (this.itemDefine.Icon3) {
      this.imgSpriteNode.active = true;
      this.imgSpriteBuff.spriteFrame = LoadResUtil.getPictures(this.itemDefine.Icon3);
    } else {
      this.imgSpriteNode.active = false;
    }

    this.nameLabel.string = this.itemDefine.Name;
    this.countLabel.string = '' + this.shopItemDefine.Count;
    this.priceLabel.string = UserService.Instance.numformat(this.itemDefine.Price);
    this.descLabel.string = '' + this.itemDefine.Description;
  }

  onDestroy() {
    //console.log('onDestroy')
    EventManager.Instance.removeAll(this);
  }
}