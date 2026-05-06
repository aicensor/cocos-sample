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
import { BattleItemDefine } from "../../Data/BattleItemDefine";
import { LoadResUtil } from "../../../../Scripts/Utils/LoadResUtil";
import { UserService } from "../../Services/UserService";
import { UIBattleShop } from "./UIBattleShop";
const { ccclass, property } = _decorator;

@ccclass('UIBattleShopItemDetail')
export class UIBattleShopItemDetail extends Component {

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
  private battleItemDefine = null as unknown as BattleItemDefine;
  // public shopItemDefine = null as unknown as BattleItemDefine;
  private money: string = '';
  private uiBattleShop = null as unknown as UIBattleShop;

  protected onLoad(): void {
    EventManager.Instance.addListener(EventType.OnBattleItemClick, this.OnBattleItemClick, this);
    
  }

  protected onEnable(): void {
    // EventManager.Instance.addListener(EventType.OnBattleItemClick, this.OnBattleItemClick, this);
  }

  OnBattleItemClick(param : any) {
    let itemId = param[1];
    let itemDefine = DataManager.Instance.battleItems[itemId];
    this.SetItemInfo(itemDefine);
  }

  public async SetItemInfo(battleItemDefine: BattleItemDefine) {
    // if (index != -1) {
    //   this.index = index;
    // }
    this.node.active = true;
    // this.uiBattleShop = uiShop;
    this.battleItemDefine = battleItemDefine;
    // this.shopItemDefine = battleItemDefine;
    this.imgSprite.spriteFrame = LoadResUtil.getPictures(this.battleItemDefine.Icon);
    // if (this.battleItemDefine.Icon3) {
    //   this.imgSpriteNode.active = true;
    //   this.imgSpriteBuff.spriteFrame = LoadResUtil.getPictures(this.battleItemDefine.Icon3);
    // } else {
    //   this.imgSpriteNode.active = false;
    // }

    this.nameLabel.string = this.battleItemDefine.Name;
    // this.countLabel.string = '' + this.shopItemDefine.Count;
    // this.priceLabel.string = UserService.Instance.numformat(this.battleItemDefine.Price);
    this.descLabel.string = '' + this.battleItemDefine.FullDesc;
  }

  onDestroy() {
    //console.log('onDestroy')
    EventManager.Instance.removeAll(this);
  }
}