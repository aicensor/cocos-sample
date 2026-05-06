import { ListViewItem } from "../Common/ListView/ListViewItem";

import { _decorator, Component, Node, Prefab, Label, Sprite, SpriteFrame, Button, Input } from 'cc';
import { UIWindow } from '../Common/UIWindow';
import { User } from '../../Models/User';
import proto from '../../../Proto/proto.js';
import { EventManager } from "../Common/Event/EventManager";
import { ListView } from "../Common/ListView/ListView";
import { DataManager } from "../../Managers/DataManager";
import { UIHistoryRecord } from "./UIHistoryRecord";
import { ShopItemDefine } from "../../Data/ShopItemDefine";
import { ItemDefine } from "../../Data/ItemDefine";
import { CharacterDefine } from "../../Data/CharacterDefine";
import { UserService } from "../../Services/UserService";
import { RankManager } from "../../Managers/RankManager";
import { UICharacterDetail } from "../UICharacterDetail/UICharacterDetail";
import { TipsManager } from "../TipsManager";
import { FollowManager } from "../../Managers/FollowManager";
import { RoomService } from "../../Services/RoomService";
import { UIRoom } from "../Room/UIRoom";
import { LoadResUtil } from "../../../../Scripts/Utils/LoadResUtil";
const { ccclass, property } = _decorator;

@ccclass('UIHistoryRecordItem')
export class UIHistoryRecordItem extends ListViewItem {

  @property(Sprite)
  public avatar: Sprite = null;
  // @property(Sprite)
  // public result: Sprite = null;

  // @property(SpriteFrame)
  // public successResult: SpriteFrame = null;
  // @property(SpriteFrame)
  // public failResult: SpriteFrame = null;

  @property(Label)
  public jiBaiLabel: Label = null;
  @property(Label)
  public siWangLabel: Label = null;
  @property(Label)
  public zhuGongLabel: Label = null;

  @property(Label)
  public levelLabel: Label = null;
  @property(Label)
  public powerLabel: Label = null;
  @property(Label)
  public defLabel: Label = null;
  @property(Label)
  public timeLabel: Label = null;
   @property(Label)
  public mRoomNumber: Label = null;
   @property(Sprite)
  public mRoomPriceSprite: Sprite = null as unknown as Sprite;
   @property(Label)
  public mRoomCategoryType: Label = null;

  @property(Label)
  public mDateLabel: Label = null;


  @property(Label)
  public mKillCnt: Label = null;
  @property(Label)
  public mDeathCnt: Label = null;
  @property(Label)
  public mAssistCnt: Label = null;
  @property(Label)
  public mLisianCnt: Label = null;

  private historyRecord: any = null;

  onLoad() {

  }


  public async SetItemInfo(historyRecord: any) {
    this.historyRecord = historyRecord;
    let characterDefine = DataManager.Instance.characters[historyRecord.cId] as CharacterDefine;
    this.avatar.spriteFrame = LoadResUtil.getPictures(characterDefine.Avatar);
    // this.result.spriteFrame = historyRecord.isVictory ? this.successResult : this.failResult;

    this.jiBaiLabel.string = historyRecord.renTou;
    this.siWangLabel.string = historyRecord.zhenWang;
    this.zhuGongLabel.string = historyRecord.zhuGong;

    this.levelLabel.string = historyRecord.level;
    this.powerLabel.string = UserService.Instance.numformat(Math.ceil(historyRecord.power)) + "";
    this.defLabel.string = historyRecord.def;

    this.mRoomNumber.string = UserService.Instance.numformat(Math.ceil(historyRecord.roomId));
    if(historyRecord.priceIconPath !== undefined && historyRecord.priceIconPath.length  > 0) {
      UserService.Instance.downloadImage("roomscore", historyRecord.priceIconPath, this.mRoomPriceSprite);
    } else {
      LoadResUtil.getPictures('icon_room_train');
    }
    
    if( historyRecord.roomPlayerNum == 0 ) {
      this.mRoomCategoryType.string = "AAA";
    } else {
      this.mRoomCategoryType.string = historyRecord.roomPlayerNum + "AA";
    }
    
    this.mKillCnt.string = historyRecord.renTou + '';
    this.mDeathCnt.string = historyRecord.zhenWang + '';
    this.mAssistCnt.string = historyRecord.zhuGong + '';
    this.mLisianCnt.string = historyRecord.renTouMax + '';
    
    if( historyRecord.roomPlayerNum !== 0 ) {
      this.mRoomCategoryType.string = historyRecord.roomPlayerNum + "AA";
    } else {
      this.mRoomCategoryType.string = "---";
    }
    

    // date and time formatation
    let dateTimeArray = historyRecord.time.split(" ");
    let dateStr = dateTimeArray[0].split("-");
    let timeStr = dateTimeArray[1].split(":");
    this.timeLabel.string = dateTimeArray[1];
    this.mDateLabel.string = dateStr[0] + "." + dateStr[1] + "." + dateStr[2] + ".";
  }

  /**
   * 点击历史战绩记录
   */
  public OnClickHistoryRecordItem() {
    UserService.Instance.SendQueryHistoryRecordDetailRequest(this.historyRecord.id, this.historyRecord.userId);
  }



  onDestroy() {
    //console.log('onDestroy')
    EventManager.Instance.removeAll(this);
  }
}