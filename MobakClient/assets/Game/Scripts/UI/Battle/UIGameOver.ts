
import { _decorator, Component, Node, director, Label, SpriteFrame, Sprite, cclegacy } from 'cc';
import { MatchService } from '../../Services/MatchService';
import { BattleGlobal } from './Utils/BattleGlobal';
import { CharacterManager } from './Managers/CharacterManager';
import { User } from '../../Models/User';
import { TeamType2 } from './enums/TeamType2';
import { UIGameAchievements } from './UI/UIGameAchievements';
import { BattleService } from '../../Services/BattleService';
import { RoomService } from '../../Services/RoomService';
import { NetClientBattle } from '../../Network/Battle/NetClientBattle';
import { DataManager } from '../../Managers/DataManager';
import { Creature } from './Enities/Creature';
import { EventManager } from '../Common/Event/EventManager';
import { EventType } from '../Common/Event/EventType';
import { TeamInfoVo } from '../../Vo/TeamInfoVo';
import { UserInfoVo } from '../../Vo/UserInfoVo';

import securityJS from '../Common/Js/security.js';
import { DataUtil } from '../../Utils/DataUtil';
import { EncryptUtil } from '../../Utils/EncryptUtil';
import { UserInfoVo2 } from '../../Vo/UserInfoVo2';
import { LookRecordType } from './enums/LookRecordType';
import { UIWindow } from '../Common/UIWindow';
import { UserService } from '../../Services/UserService';
import { TipsManager } from '../TipsManager';
import { sys } from 'cc';
import { UIShowItem } from '../UIShowItem';
import { AchievementVo } from './Vo/AchievementVo';
import { HashMap } from '../../../../Scripts/Utils/HashMap';
import { UIManager } from '../../../../Scripts/UI/Common/UIManager';
import { SoundDefine } from '../../../../Scripts/Sound/SoundDefine';
import { SoundManager } from '../../../../Scripts/Sound/SoundManager';
import { Constant } from '../../../../Scripts/Utils/Constant';
import AdManager from '../../../../Scripts/Platform/Sdk/AdManager';
const { ccclass, property } = _decorator;

@ccclass('UIGameOver')
export class UIGameOver extends UIWindow {

  // @property(Sprite)
  // public victorySprite: Sprite = null;
  
  // @property(Sprite)
  // public loseSprite: Sprite = null;

  @property(UIGameAchievements)
  public uiGameAchievements: UIGameAchievements = null;
  // @property(SpriteFrame)
  // public victorySpriteFrame: SpriteFrame = null;
  // @property(SpriteFrame)
  // public failSpriteFrame: SpriteFrame = null;

  // @property(Label)
  // public blueExpLabel: Label = null;
  // @property(Label)
  // public redExpLabel: Label = null;

  // @property(Label)
  // public blueExpValueLabel: Label = null;
  // @property(Label)
  // public redExpValueLabel: Label = null;

  // // @property(Node)
  // // public returnNode: Node = null;
  // @property(Node)
  // public backHallNode: Node = null;
  // @property(Node)
  // public playAgainNode: Node = null;
  // @property(Node)
  // public doubleRewardNode: Node = null;
  // @property(Label)
  // public doubleRewardCountLabel: Label = null;


  private lookRecordType: LookRecordType = LookRecordType.GameSettlement;   //类型
  private userId:any = 0;

  async start2() {
    let teamInfoVo = BattleGlobal.battleRecordData[0] as TeamInfoVo;
    let userInfoOtherDataMap = BattleGlobal.battleRecordData[1] as HashMap;
    let roomInfo = BattleGlobal.getRoomInfo();
    
    var sysData = sys.localStorage.getItem(Constant.KEY_SYS);
    var sysDataList = [];
    if(sysData != null)sysDataList = JSON.parse(sysData);
    
    let vipFeeData = sysDataList.find((item)=> {
      return item.id == "vipFeeReduce"
    });

    let roomPriceFeeData = sysDataList.find((item)=> {
      return item.id == "roomPriceFee"
    });


    var roomTypesData = sys.localStorage.getItem(Constant.KEY_ROOM_TYPES);
    var allRoomTypesList = JSON.parse(roomTypesData); 
    let room = null;
    
    if(allRoomTypesList) {
      room = allRoomTypesList.find((room) => {
        return room.id == roomInfo.roomTypeId;
      })
    };
    //console.log('UIGameOver start')
    // for (let j = 0; j < teamInfoVo.userList.length; j++) {
    //   let userInfoVo = teamInfoVo.userList[j];
    //   if (userInfoVo.userId == User.Instance.user.id) {  //当前用户
    //     if (userInfoVo.isVictory) {
    //       this.victorySprite.enabled = true;
    //       this.loseSprite.enabled = false;
    //     } else {
    //       this.victorySprite.enabled = false;
    //       this.loseSprite.enabled = true;
    //     }
    //     // this.resultSprite.spriteFrame = userInfoVo.isVictory ? this.victorySpriteFrame : this.failSpriteFrame;
    //     //展示获得的东西
    //     let itemList: Array<AchievementVo> = userInfoVo.achievementList;

    //     let coinId = DataUtil.queryItemByType(Constant.ItemType.COIN)?.ID;
    //     let expeId = DataUtil.queryItemByType(Constant.ItemType.EXPE)?.ID;

    //     let tempItemList = itemList.filter((item)=> {
    //       return item.itemId != coinId;
    //     });

    //     let coin:any = 0;
    //     let achievementVo: any = null;

    //     userInfoVo.achievementList = userInfoVo.achievementList.filter((item)=> {
    //       return item.itemId == expeId;
    //     });

    //     if(userInfoVo.isVictory) {
    //       coin =  Math.round(room.roomPrice * ((1- parseInt(roomPriceFeeData.configValue)/100) + parseInt(vipFeeData.configValue) * User.Instance.user.userLevel));
    //       achievementVo = new AchievementVo(coinId, coin);
    //       User.Instance.user.coin += coin;
    //     } else {
    //       User.Instance.user.coin -= room.roomPrice;
    //       achievementVo = new AchievementVo(coinId, -room.roomPrice);
    //     }

    //     tempItemList.push(achievementVo);
    //     userInfoVo.achievementList.push(achievementVo);

    //     for (let i = 0; i < userInfoVo.useSportsItemList.length; i++) {
    //       let reduceItemObj = userInfoVo.useSportsItemList[i];
    //       for (let i = 0; i < tempItemList.length; i++) {
    //         let itemObj = tempItemList[i];
    //         if (itemObj.itemId == reduceItemObj.itemId && itemObj.count > reduceItemObj.count) {
    //           itemObj.count -= reduceItemObj.count;
    //           console.log("=======reduce item obj count");
    //         }
    //       }
    //     }
    //     if (tempItemList.length > 0) {
    //       let uiShowItem = await UIManager.Instance.show("UIShowItem") as UIShowItem;
    //       if (uiShowItem) {
    //         uiShowItem.SetItemInfoList('AAA', tempItemList);
    //       }
    //     }
    //     break;
    //   }
    // }

    for (let j = 0; j < teamInfoVo.userList.length; j++) {
      let userInfoVo = teamInfoVo.userList[j];
      if (userInfoVo.userId == User.Instance.user.id) {  //当前用户        if (userInfoVo.isVictory) {
        // if (userInfoVo.isVictory) {
        //   this.victorySprite.enabled = true;
        //   this.loseSprite.enabled = false;
        // } else {
        //   this.victorySprite.enabled = false;
        //   this.loseSprite.enabled = true;
        // }
        // this.resultSprite.spriteFrame = userInfoVo.isVictory ? this.victorySpriteFrame : this.failSpriteFrame;
        //展示获得的东西
        let itemList: Array<AchievementVo> = userInfoVo.achievementList;
        for (let i = 0; i < userInfoVo.useSportsItemList.length; i++) {
          let reduceItemObj = userInfoVo.useSportsItemList[i];
          for (let i = 0; i < itemList.length; i++) {
            let itemObj = itemList[i];
            if (itemObj.itemId == reduceItemObj.itemId && itemObj.count > reduceItemObj.count) {
              itemObj.count -= reduceItemObj.count;
            }
          }
        }
        // if (itemList.length > 0) {
        //   let uiShowItem = await UIManager.Instance.show("UIShowItem") as UIShowItem;
        //   if (uiShowItem) {
        //     uiShowItem.SetItemInfoList('AAA', itemList);
        //   }
        // }
        break;
      }
    }


    // if (BattleGlobal.blueGameIsVictory) {  //蓝队胜利
    //   this.blueExpValueLabel.string = '+' + teamInfoVo.accountExpQuota;
    //   this.redExpValueLabel.string = '+0';
    // } else {
    //   this.blueExpValueLabel.string = '+0';
    //   this.redExpValueLabel.string = '+' + teamInfoVo.accountExpQuota;
    // }

    // if (teamInfoVo.accountExpQuota == 0) {
    //   this.blueExpLabel.node.active = false;
    //   this.redExpLabel.node.active = false;
    //   this.blueExpValueLabel.node.active = false;
    //   this.redExpValueLabel.node.active = false;
    // }

    this.uiGameAchievements.show(this.lookRecordType, User.Instance.user.id);
    // if (this.lookRecordType == LookRecordType.GameSettlement) {  //游戏结算
    //   // this.returnNode.active = false;
    //   this.backHallNode.active = true;
    //   // this.playAgainNode.active = true;
    //   this.doubleRewardNode.active = false;
    //   this.doubleRewardCountLabel.node.active = true;
    //   this.updateDoubleRewardCountLabel();
    // } else if (this.lookRecordType == LookRecordType.HistoryRecord) {  //历史战绩
    //   // this.returnNode.active = true;
    //   this.backHallNode.active = false;
    //   // this.playAgainNode.active = false;
    //   this.doubleRewardNode.active = false;
    //   this.doubleRewardCountLabel.node.active = false;
    // }

    EventManager.Instance.addListener(EventType.DoubleRewardUseChange, this.updateDoubleRewardCountLabel, this)
  }

  /**
   * 更新双倍奖励内容
   */
  private updateDoubleRewardCountLabel() {
    let BattleGetDoubleRewardCount = DataManager.Instance.gameConfig.BattleGetDoubleRewardCount;
    // this.doubleRewardCountLabel.string = "";
  }


  /**
   * 打开处理
   */
  public openHandle(lookRecordType: LookRecordType) {
    this.lookRecordType = lookRecordType;
    this.start2();
    AdManager.Instance.HideBannerAd();
  }


  /**
  * 返回大厅
  */
  public OnClickBackHall() {
    director.loadScene('UIMain');
    if (sys.platform == Constant.BYTEDANCE_MINI_GAME) {
      // SoundManager.Instance.PlayMusic(SoundDefine.Music_Douyin);
    } else {
      // SoundManager.Instance.PlayMusic(SoundDefine.Music_Game);
    }
    AdManager.Instance.ShowChaPingAd();
  }

  /**
   * 再玩一次
   */
  public OnClickPlayAgain() {
    // MatchService.Instance.SendStartMatch(-1);
    AdManager.Instance.ShowChaPingAd();
  }

  /**
   * 双倍奖励
   */
  public OnClickDoubleReward() {
    let BattleGetDoubleRewardCount = DataManager.Instance.gameConfig.BattleGetDoubleRewardCount;
    // let leftCount = BattleGetDoubleRewardCount - User.Instance.user.doubleRewardUseCount;
    // if (leftCount <= 0) {
    //   TipsManager.Instance.showTips("AAAA");
    //   return;
    // }
    let teamInfoVo = BattleGlobal.battleRecordData[0] as TeamInfoVo;
    if (teamInfoVo.accountExpQuota < 0) {
      TipsManager.Instance.showTips("AA AAAAA AAAA.");
      return;
    }
    let _this = this;
    AdManager.Instance.ShowRewardedVideoAd(async () => {
      UserService.Instance.SendDataOperate(1);
      //展示获得的东西
      let teamInfoVo = BattleGlobal.battleRecordData[0] as TeamInfoVo;
      for (let j = 0; j < teamInfoVo.userList.length; j++) {
        let userInfoVo = teamInfoVo.userList[j];
        if (userInfoVo.userId == User.Instance.user.id) {  //当前用户
          let uiShowItem = await UIManager.Instance.show("UIShowItem") as UIShowItem;
          if (uiShowItem) {
            uiShowItem.SetItemInfoList('AA', userInfoVo.achievementList);
          }
        }
      }

      if (!AdManager.Instance.isdebug) {
        if (sys.platform == Constant.BYTEDANCE_MINI_GAME) {
          // SoundManager.Instance.PlayMusic(SoundDefine.Music_Douyin);
        } else {
          // SoundManager.Instance.PlayMusic(SoundDefine.Music_Game);
        }
      }
    }, () => { });

  }


  onDestroy() {
    EventManager.Instance.removeAll(this);
  }


}
