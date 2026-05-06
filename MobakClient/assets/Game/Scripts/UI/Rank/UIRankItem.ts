import { ListViewItem } from "../Common/ListView/ListViewItem";

import { _decorator, Component, Node, Prefab, Label, Sprite, SpriteFrame, Button, Input, ImageAsset, assetManager, Color } from 'cc';
import { UIWindow } from '../Common/UIWindow';
import { User } from '../../Models/User';
import proto from '../../../Proto/proto.js';
import { EventManager } from "../Common/Event/EventManager";
import { ListView } from "../Common/ListView/ListView";
import { DataManager } from "../../Managers/DataManager";
import { ShopItemDefine } from "../../Data/ShopItemDefine";
import { ItemDefine } from "../../Data/ItemDefine";
import { CharacterDefine } from "../../Data/CharacterDefine";
import { UserService } from "../../Services/UserService";
import { RankManager } from "../../Managers/RankManager";
import { UIRank } from "./UIRank";
import { UICharacterDetail } from "../UICharacterDetail/UICharacterDetail";
import { Util } from "../../Utils/Util";
import { UIManager } from "../../../../Scripts/UI/Common/UIManager";
import { LoadResUtil } from "../../../../Scripts/Utils/LoadResUtil";
const { ccclass, property } = _decorator;

@ccclass('UIRankItem')
export class UIRankItem extends ListViewItem {

  @property(Sprite)
  public rank1Img = null as unknown as Sprite;
  @property(Sprite)
  public rank2Img = null as unknown as Sprite;
  @property(Sprite)
  public rank3Img = null as unknown as Sprite;
  @property(Label)
  public rankNum = null as unknown as Label;
  @property(Sprite)
  public imgSprite: Sprite;
  @property(Label)
  public nickNameLabel = null as unknown as Label;
  @property(Sprite)
  public genderImg = null as unknown as Sprite;
  @property(Label)
  public levelLabel = null as unknown as Label;
  @property(Label)
  public power1Label = null as unknown as Label;
  @property(Label)
  public power2Label = null as unknown as Label;
  @property(Label)
  public power3Label = null as unknown as Label;
  @property(Label)
  public power4Label = null as unknown as Label;
  @property(Node)
  public zhanJiNode = null as unknown as Node;
  @property(Label)
  public mvpLabel = null as unknown as Label;
  @property(Label)
  public vPctLabel = null as unknown as Label;
  @property(Label)
  public vCountLabel = null as unknown as Label;
  @property(Label)
  public statusLabel = null as unknown as Label;
  @property(Sprite)
  public mNormal: Sprite;




  public rankVo: proto.Message.NUserRankVo = null;

  Init() {
    this.rank1Img.node.active = false;
    this.power1Label.node.active = false;
    this.rank2Img.node.active = false;
    this.power2Label.node.active = false;
    this.rank3Img.node.active = false;
    this.power3Label.node.active = false;
    this.power4Label.node.active = false;
    this.rankNum.string = '';
    this.zhanJiNode.active = false;
  }

  onLoad() {
    this.node.on(Input.EventType.TOUCH_END, this.onClick, this);
    this.mNormal.node.active = true;
  }

  public async onClick() {
    if (!this.rankVo) {
      return;
    }
    let uiCharacterDetail = await UIManager.Instance.show("UICharacterDetail") as UICharacterDetail;
    if (uiCharacterDetail) {
      uiCharacterDetail.SendCharacterDetail(this.rankVo.uid, this.rankVo.cId);
    }
  }

  public SetItemInfo(rankVo: proto.Message.NUserRankVo, index: number) {
    // //console.log("===UIRankItem===", rankVo.avatar);
    this.Init();
    if(rankVo !== null && rankVo !== undefined) {
        this.rankVo = rankVo;
      // if(rankVo.fightCount > 0){
      //     this.zhanJiNode.active = true;
      //     this.mvpLabel.string = 'MVP:' + rankVo.mvpCount;
      //     this.vPctLabel.string = 'AAA:' + Util.toFixed((rankVo.vicCount / rankVo.fightCount * 100), 0)  + '%';
      //     this.vCountLabel.string = 'AA:' + rankVo.vicCount;
      //   }
        if (rankVo.rank == 1) {
          this.rank1Img.node.active = true;
        } else if (rankVo.rank == 2) {
          this.rank2Img.node.active = true;
        } else if (rankVo.rank == 3) {
          this.rank3Img.node.active = true;
        } else {
          this.rankNum.string = rankVo.rank + "";
        }
        this.nickNameLabel.string = rankVo.name;
        this.power1Label.node.active = true;
        this.power1Label.string = rankVo.rankValue + '';
        if(rankVo.avatar == "avatar_male" || rankVo.avatar == "avatar_female"){
          this.imgSprite.spriteFrame = null;
          this.imgSprite.spriteFrame = LoadResUtil.getPictures(rankVo.avatar);
        } else {
          this.imgSprite.spriteFrame = null;
          UserService.Instance.downloadImage("avatar", rankVo.avatar, this.imgSprite);
        }
        if(rankVo.uid == User.Instance.user.id) {
          this.mNormal.node.active = false;
        } else {
          this.mNormal.node.active = true;
        }
    } else if(rankVo == null){
        this.nickNameLabel.string = "* * *";
        this.power1Label.string = "---";
        this.power2Label.string = "---";
        this.power3Label.string = "---";
        this.power4Label.string = "---";
        this.imgSprite.node.active  = false;
    }
  }

  onDestroy() {
    //console.log('onDestroy')
    EventManager.Instance.removeAll(this);
  }


  
}