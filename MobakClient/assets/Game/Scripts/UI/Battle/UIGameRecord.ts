
import { _decorator, Component, Node, director, Label, SpriteFrame, Sprite } from 'cc';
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
import { HashMap } from '../../../../Scripts/Utils/HashMap';
import { SoundDefine } from '../../../../Scripts/Sound/SoundDefine';
import { SoundManager } from '../../../../Scripts/Sound/SoundManager';
import { Constant } from '../../../../Scripts/Utils/Constant';
const { ccclass, property } = _decorator;

@ccclass('UIGameRecord')
export class UIGameRecord extends UIWindow {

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

  start2() {
    let teamInfoVo = BattleGlobal.battleRecordData[0] as TeamInfoVo;
    // let userInfoOtherDataMap = BattleGlobal.battleRecordData[1] as HashMap;

    this.userId == 0 ? User.Instance.user.id : this.userId;
    //console.log('UIGameRecord start userId:', this.userId)
    let userInfoVo:UserInfoVo = null;
    for (let j = 0; j < teamInfoVo.userList.length; j++) {
      userInfoVo = teamInfoVo.userList[j];
      if (userInfoVo.userId == this.userId) {  //当前用户
        break;
      }
    }

    // if (userInfoVo.isVictory && userInfoVo.teamType2 == TeamType2.Blue) {  //蓝队胜利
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

    this.uiGameAchievements.show(this.lookRecordType, this.userId);
    
  }


  /**
   * 打开处理
   */
  public openHandle(lookRecordType: LookRecordType, userId:any) {
    
    this.lookRecordType = lookRecordType;
    this.userId = userId;
    this.start2();
  }

  onDestroy() {
    EventManager.Instance.removeAll(this);
  }


}
