
import { _decorator, Component, Node, game, sys, director } from 'cc';
import { UserService } from './Services/UserService';
import { DataManager } from './Managers/DataManager';
import { StatusService } from './Services/StatusService';
import { ItemService } from './Services/ItemService';
import { NetClient } from './Network/NetClient';
import { User } from './Models/User';
import { AuctionService } from './Services/AuctionService';
import { TipsService } from './Services/TipsService';
import { RoomService } from './Services/RoomService';
import { FollowManager } from './Managers/FollowManager';
import { ChatService } from './Services/ChatService';
import { ChatManager } from './Managers/ChatManager';
import { MatchService } from './Services/MatchService';
import { BattleService } from './Services/BattleService';
import { NetClientBattle } from './Network/Battle/NetClientBattle';
import { Creature } from './UI/Battle/Enities/Creature';
import { FollowService } from './Services/FollowService';
import { RankManager } from './Managers/RankManager';
import { MessageBox } from './UI/Common/MessageBox';
import { Util } from './Utils/Util';
import AdManager from '../../Scripts/Platform/Sdk/AdManager';
// import { CustomAdType } from '../../Scripts/Platform/Sdk///WeChatAd';
import { NotificationService } from './Services/NotificationService';
import { Loading } from './UI/Common/Loading';
const { ccclass, property } = _decorator;

export class LoadingManager {

  public static Init() {

    DataManager.Instance.Load();
    NetClient.Instance.Init();
    NetClientBattle.Instance.Init();
    MessageBox.Init();
    Loading.Init(); // added by kky1106;
    AdManager.Instance.InitRewardedVideoAd();
    AdManager.Instance.InitChaPingAd();
    // AdManager.Instance.CreateCustomAd(CustomAdType.Heng);
    // AdManager.Instance.CreateCustomAd(CustomAdType.One);
    // //console.log('LoadingManager onLoad end')

    UserService.Instance.Init();
    StatusService.Instance.Init();
    ItemService.Instance.Init();
    AuctionService.Instance.Init();
    TipsService.Instance.Init();
    RoomService.Instance.Init();
    FollowManager.Instance.Init();
    ChatService.Instance.Init();
    MatchService.Instance.Init();
    BattleService.Instance.Init();
    FollowService.Instance.Init();
    ChatManager.Instance.Init();
    RankManager.Instance.Init();
    NotificationService.Instance.Init();
    // //console.log('LoadingManager onLoad end2')
  }
}
