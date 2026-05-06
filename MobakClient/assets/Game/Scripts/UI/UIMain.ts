
import { macro, _decorator, Component, Node, Label, tween, Tween, Sprite, director, sys, __private, SceneAsset, RichText, Animation, native, instantiate, Color, find, Layout, SpriteFrame, Button, UITransform, Vec2, Vec3, input, Input, EventKeyboard, game, KeyCode } from 'cc';
import { User } from '../Models/User';
import { DataManager } from '../Managers/DataManager';
import { UIShop } from './Shop/UIShop';
import { EventManager } from './Common/Event/EventManager';
import { EventType } from './Common/Event/EventType';
import { InputBox } from './Common/InputBox';
import { Validate } from '../Utils/Validate';
import { RoomService } from '../Services/RoomService';
import { UIChat } from './Chat/UIChat';
import { ChatManager } from '../Managers/ChatManager';
import { UICharacterDetail } from './UICharacterDetail/UICharacterDetail';
import { Util } from '../Utils/Util';
import { WxGame } from '../Platform/WxGame';
import { LoadingManager } from '../LoadingManager';
import { TipsManager } from './TipsManager';
import { UILogin } from './UILogin';  
import { UserService } from '../Services/UserService';
import { UIInputBox } from './Common/UIInputBox';
import { NetClient } from '../Network/NetClient';
import { NetClientBattle } from '../Network/Battle/NetClientBattle';
import { UIHistoryRecord } from './HistoryRecord/UIHistoryRecord';
import List from './Common/ScrollView/List';
import { ListView } from './Common/ListView/ListView';
import { UIHomeRankItem } from './Rank/UIHomeRankItem';
import { ListViewItem } from './Common/ListView/ListViewItem';
import { UIRank } from './Rank/UIRank';
import { UICharacterShop } from './UICharacterShop/UICharacterShop';
import { UIPromote } from './UIPromote/UIPromote';
import proto from '../../Proto/proto.js';
import { DouYingGame } from '../Platform/DouYinGame';
import { UIFollow } from './Follow/UIFollow';
import { qqGame } from '../Platform/qqGame';
import { FollowManager } from '../Managers/FollowManager';
import { LocalStorageUtil } from '../Utils/LocalStorageUtil';
import { UICharacterSelect } from './UICharacterDetail/UICharacterSelect';
import { SoundDefine } from '../../../Scripts/Sound/SoundDefine';
import { SoundManager } from '../../../Scripts/Sound/SoundManager';
import { UIManager } from '../../../Scripts/UI/Common/UIManager';
import { Constant } from '../../../Scripts/Utils/Constant';
import { LoadResUtil } from '../../../Scripts/Utils/LoadResUtil';
import AdManager from '../../../Scripts/Platform/Sdk/AdManager';
// import { CustomAdType } from '../../../Scripts/Platform/Sdk///WeChatAd';
import { BattleGlobal } from './Battle/Utils/BattleGlobal';
import { BattleMode } from './Battle/enums/BattleMode';
import { RandomUtil } from './Battle/Utils/RandomUtil';
import { UIRegister } from './Register/UIRegister';
import { UIRoomCategoryItem } from './BattleRoom/UIRoomCategoryItem';
import { UIBattleRoomItem } from './BattleRoom/UIBattleRoomItem';
import { NotificationService } from '../Services/NotificationService';
import { UserInfoScript } from './UserInfoScript';
import { UIFloatingNewsManager } from './Notification/UIFloatingNewsManager';
import { UINotification } from './Notification/UINotification';
import { UIAvatarShop } from './Avatar&Nicks/UIAvatarShop';
import { UILoginSignIn } from './SignIn/UILoginSignIn';
import { SoundConfig } from 'db://assets/Scripts/Sound/SoundConfig';
import { MatchService } from '../Services/MatchService';
import { UISnapAlert } from './Common/UISnapAlert';
import { UIChargeDiamond } from './Charge/UIChargeDiamond';
import { UIMatchRoomItem } from './UIMatchRoomItem';
import { UIRoomJoiner } from './Room/UIRoomJoiner';
import { UITask } from './Task/UITask';
import { MessageBox, MessageBoxType } from './Common/MessageBox';


const { ccclass, property } = _decorator;

@ccclass('UIMain')
export class UIMain extends Component {

  @property(Node)
  public mUserNode: Node = null as unknown as Node; // Added by kky1106

  @property(Label)
  public mTcntLabel: Label = null as unknown as Label;

  @property(Sprite)
  public selectSprite: Sprite = null as unknown as Sprite;

  @property(Node)
  public chatRedPoint: Node;

  @property(Node)
  public privateChatRedPoint: Node; //私聊聊天红点
  
  @property(Node)
  public charBg: Node; 
  
  @property(Label)
  public chatCount: Label = null as unknown as Label; //聊天红点

  @property(Label)
  public privateChatCount: Label = null as unknown as Label;

  @property(RichText)
  public chatLabel: RichText = null; //聊天内容

  @property(Node)
  public ValueNode: Node

  @property(Node)
  public UIMainLoad: Node = null;

  @property(UILogin)
  public uiLogin: UILogin = null;
  
  @property(UIRegister)
  public uiRegister: UIRegister = null;

  @property(Node)
  public lRBack: Node = null;

  @property(Node)
  public mButtonList: Node = null;

  @property(Node)
  public taskRedPoint: Node;
  
  @property(Node)
  private mRoomItemList = null as unknown as Node;

  @property(Node)
  private mRoomTypeItem = null as unknown as Node;
  
  @property(Node)
  private mRoomCategoryList = null as unknown as Node;

  @property(Node)
  private mRoomCategoryItem = null as unknown as Node;

  @property(Node)
  private mNormalModeNode = null as unknown as Node;

  @property(Node)
  private mTechModeNode = null as unknown as Node;


  @property(Node)
  public mFloatingNewsPanel = null as unknown as Node;

  @property(Node)
  public mTotalNewsCntNode = null as unknown as Node;

  @property(Label)
  private mMainLoadTitle: Label;

  @property(Label)
  private mFromName: Label = null as unknown as Label;

  

  private mainLoadCurrent: number = 0;
  public selectedIndex: number = 0;  
  public mTotalNewsCnt: number;
  public mUiNotification: UINotification;
  public mSnapAlert: UISnapAlert = null;

  private isPulicMsgRead = false;
  private isPrivateMsgRead = false;

  @property(Label)
  private mTechCnt: Label = null as unknown as Label;

  @property(Label)
  private mNormalCnt: Label = null as unknown as Label;

  @property(Node)
  private mMatchViewerCategory: Node = null as unknown as Node;

  @property(Node)
  private mRoomContent: Node = null as unknown as Node;

  @property(Node)
  private mMatchViewerContent: Node = null as unknown as Node;

  @property(Node)
  private matchViewerList = null as unknown as Node;

  @property(ListView)
  public matchViewerListMain: ListView = null as unknown as ListView;

  @property(Node)
  public mUIMatchRoomItem: Node;
  private mViewerRooms: Array<proto.Message.NRoom> = [];

  @property(Node)
  private mJoinerItem: Node;

  @property(Node)
  private mMyTeamContent: Node;
  
  @property(Node)
  private mEnemyTeamContent: Node;

  @property(Node)
  private mBgBoundary: Node;

  // @property(Node)
  // private bgRed: Node;

  // @property(Node)
  // private bgBlue: Node;

  @property(Label)
  private mMyTeamCount: Label;


  @property(Label)
  private mEnemyTeamCount: Label;
  @property(Node)
  private mAdImg: Node;


  /**
   * @Author: vincent
   * @created_at: 01/20/2026
   * @description: Added for new design attachment
   */
  @property(Node)
  private mNormalNodeTree: Node;
  
  @property(Node)
  private mTectNodeTree: Node;

  // private mNormalMode = true as  Boolean;
  // private mTechMode = false as  Boolean;

  @property(Node)
  private mPlayNormalMode: Node;

  @property(Node)
  private mPlayTechMode: Node;

  @property(Label)
  public mNormalModeAllCnt: Label = null as unknown as Label;

  @property(Label)
  public mTechModeAllCnt: Label = null as unknown as Label;

  // end 01/20/2026


  private currentTween: any = null;

  public mFollowRequest: boolean = false;

  @property(Sprite)
  public mFollowReqRedPoint: Sprite = null as unknown as Sprite;

  @property(Node)
  public map01buttonNode:Node;

  @property(Node)
  public map02buttonNode: Node;

  @property(Label)
  public versionLabel: Label;
  private startTime = Date.now();

  onLoad() {
    Constant.mCurScene = "UIMain";    
    sys.localStorage.setItem("invitationReceive", 0); //AAAAAA

    EventManager.Instance.addListener(EventType.OnShowLoginUI, this.OnShowLoginUI, this);
    EventManager.Instance.addListener(EventType.OnUserLoginRefresh, this.OnUserLoginRefresh, this);
    EventManager.Instance.addListener(EventType.OnUIMainLoadShow, this.OnUIMainLoadShow, this);
    EventManager.Instance.addListener(EventType.OnUpdateNicknameSuccess_UI, this.OnUpdateNicknameSuccess_UI, this);
    EventManager.Instance.addListener(EventType.OnUserLoginSuccess, this.OnUserLoginSuccess, this);
    EventManager.Instance.addListener(EventType.OnChat_UI, this.OnChat_UI, this);
    // EventManager.Instance.addListener(EventType.OnSidebar_UI, this.OnHideSidebar, this);
    // EventManager.Instance.addListener(EventType.TiLiGetChange, this.TiLiGetChange, this);
    EventManager.Instance.addListener(EventType.OnChangeRedNum, this.OnChangeRedNum, this);
    EventManager.Instance.addListener(EventType.OnChangeTaskRedNum, this.OnChangeTaskRedNum, this);
    EventManager.Instance.addListener(EventType.OnNotificationRefreshUI, this.OnNotificationRefreshUI, this); 
    EventManager.Instance.addListener(EventType.UserCoinChange, this.OnUserCoinChange, this);
    EventManager.Instance.addListener(EventType.UserDiamondChange, this.OnUserDiamondChange, this);
    EventManager.Instance.addListener(EventType.UserBattleExpChange, this.OnUserBattleExpChange, this);
    EventManager.Instance.addListener(EventType.UserBattleLevelChange, this.OnUserBattleLevelChange, this);
    // EventManager.Instance.addListener(EventType.UserVipLevelUpExpChange, this.OnUserVipLevelUpExpChange, this);
    EventManager.Instance.addListener(EventType.CharacterExpChange, this.OnCharacterExpChange, this);
    EventManager.Instance.addListener(EventType.CharacterLevelChange, this.OnCharacterLevelChange, this);
    // EventManager.Instance.addListener(EventType.CharacterLevelUpExpChange, this.OnCharacterExpChange, this);
    // EventManager.Instance.addListener(EventType.TiLiChange, this.OnTiLiChange, this);
    // EventManager.Instance.addListener(EventType.PreLoadShow, this.OnPreLoadShow, this);
    EventManager.Instance.addListener(EventType.OnInviteRequest, this.OnInviteRequest, this)
    EventManager.Instance.addListener(EventType.OnCntRes, this.OnCntRes, this);
    EventManager.Instance.addListener(EventType.OnRefreshUserLogins_UI, this.OnRefreshUserLogins_UI, this);
    EventManager.Instance.addListener(EventType.OnWaitRoomCntRes, this.OnWaitRoomCntRes, this);

    EventManager.Instance.addListener(EventType.OnLiveRoomInfoRes, this.OnLiveRoomInfoRes, this);
    EventManager.Instance.addListener(EventType.OnFollowReqRes_UI, this.OnFollowReqRes_UI, this);
    EventManager.Instance.addListener(EventType.OnGameOver2Res, this.OnGameOver2Res, this);
    EventManager.Instance.addListener(EventType.RefreshTaskRedPoint, this.RefreshTaskRedPoint, this);
    EventManager.Instance.addListener(EventType.OnUserStatusProgressRes, this.OnUserStatusProgressRes, this);
    // this.bgBlue.active = false;
    // this.bgRed.active = false;
    // AdManager.Instance.HideCustomAd(CustomAdType.One);
    // AdManager.Instance.HideBannerAd();

    // Added by kky1106
    if(!Util.IsLogin){
      LoadingManager.Init();
      this.OnShowLoginUI ();
      // this.OnCntRequest();
      

      if(sys.platform == Constant.ANDROID){
        native.bridge.onNative = (event, data) => {
          if (event === 'send_message') {
            //console.log("===cid : " + data + "===");
            this.uiLogin.setUserCid(data);
            // UILogin.EventHandler(EventType.AuctionRefreshUI, )
          }
        }
      }    
      // ---end

    }else{
      this.UIMainLoad.active = false;
      UserService.Instance.GetUserStatusProgress();
    }    
    // SoundConfig.MusicOn = true;
    this.versionLabel.string = sys.localStorage.getItem(Constant.KEY_VERSION) ?? '1.0';

    input.on(Input.EventType.KEY_DOWN, this.down, this) // added by kky1106 for back button
  }

  // added by kky1106 for back button
  public async down(event: EventKeyboard) {
    if(event.keyCode == KeyCode.BACKSPACE){
      let message = "AAA AAAAAA?";            
      let confirmObj = await MessageBox.Show(message , "", MessageBoxType.Confirm);
      EventManager.Instance.addListener(EventType.UIMessageBox_OnClickYes, function () {                 
          game.end();
      }, confirmObj);    
  }
}
// ---end

  onEnable() {
      //console.log("===UIMain onEnable===" + Util.IsLogin);
      // this.getNotification(0); 
      ChatManager.Instance.roomMessages = [];      
      this.OnClickStartMatch(null);       
      if(Util.IsLogin){
        this.showUserInfos();
      }
  }

  OnRefreshUserLogins_UI() {
    // added by vincent for new main design at 01/20/2026
    // if( this.mNormalMode ) {
    //   this.mTectNodeTree.children.map((c)=> {
    //     c.getComponent(Sprite).color = new Color(255, 255, 255, 150);
    //     c.getComponent(Button).enabled = false;
    //   });
    //   this.mPlayTechMode.getComponent(Sprite).color = new Color(255, 255, 255, 150);
    //   this.mNormalMode = true;
    //   this.mTechMode = false;
    // }  
    // if( this.mTechMode ) {
    //   this.mNormalNodeTree.children.map((c)=> {
    //     c.getComponent(Sprite).color = new Color(255, 255, 255, 150)
    //     c.getComponent(Button).enabled = false;
    //   });
    //   this.mPlayNormalMode.getComponent(Sprite).color = new Color(255, 255, 255, 150);
    //   this.mNormalMode = false;
    //   this.mTechMode = true;
    // }
    // end 01/20/2026

    // UserService.Instance.OnCntRequest();
  }

  RefreshRoomUI(event: any, customEventData: any) {
    // if(customEventData == 0) {
    //   this.mNormalNodeTree.children.map((c)=> {
    //     c.getComponent(Sprite).color = new Color(255, 255, 255, 255);
    //     c.getComponent(Button).enabled = true;
    //   });
    //   this.mTectNodeTree.children.map((c)=> {
    //     c.getComponent(Sprite).color = new Color(255, 255, 255, 150);
    //     c.getComponent(Button).enabled = false;
    //   });
    //   this.mPlayTechMode.getComponent(Sprite).color = new Color(255, 255, 255, 150);
    //   this.mPlayNormalMode.getComponent(Sprite).color = new Color(255, 255, 255, 255);
    //   this.mNormalMode = true;
    //   this.mTechMode = false;
    //   Constant.mPlayMode = 0;
    // } 
    // if(customEventData == 1) {
    //   this.mTectNodeTree.children.map((c)=> {
    //     c.getComponent(Sprite).color = new Color(255, 255, 255, 255);
    //     c.getComponent(Button).enabled = true;
    //   });
    //   this.mNormalNodeTree.children.map((c)=> {
    //     c.getComponent(Sprite).color = new Color(255, 255, 255, 150);
    //     c.getComponent(Button).enabled = false;
    //   });

    //   this.mPlayNormalMode.getComponent(Sprite).color = new Color(255, 255, 255, 150);
    //   this.mPlayTechMode.getComponent(Sprite).color = new Color(255, 255, 255, 255);
    //   this.mNormalMode = false;
    //   this.mTechMode = true;
    //   Constant.mPlayMode = 1;
    // }
  }




  
  

  onDestroy() {
    //console.log('onDestroy')
    EventManager.Instance.removeAll(this);
    Constant.mCurScene = "Battle";

    // added by kky1106 for ram test
    sys.garbageCollect(); 
    if(sys.platform == Constant.ANDROID){
      native.garbageCollect();
    }        
    // ---end
  }  

  RefreshAllPlayerCount(cnt: number) {
    if(cnt !== null && cnt >= 0 ) {
      this.mTcntLabel.string = cnt + "";
    }
  }

  RefreshPlayModeCount(param: any) {
    try {
      this.mNormalModeAllCnt.string = UserService.Instance.numformat(param.normalModeCnt) + "";
      this.mTechModeAllCnt.string = UserService.Instance.numformat(param.techModeCnt) + "";
    } catch (error) {
      console.log("===RefreshPlayModeCount: error===", error);
      return;
    }
  }

  OnCntRes(param: any) {
    
    this.RefreshAllPlayerCount(param[0].allCnt);
    // this.RefreshPlayModeCount(param[0]);
    this.startTime = Date.now();
    return;
    let response = param[0];
    let normalModeCnt = response.normalModeCnt;
    let roomTypeCnt = response.roomTypeCntList;
    let subModeCntList = response.subModeCntList;
    let techModeCnt = response.techModeCnt;
    let roomCntList = response.roomCnt;
    for (let i = 0; i < this.mRoomCategoryList.children.length - 1; i++) {
      const itemNode = this.mRoomCategoryList.children[i];
      if(itemNode) {
        itemNode.getChildByName("badge").getChildByName("Label").getComponent(Label).string = UserService.Instance.numformat(subModeCntList[i]) + "";
        // itemNode.getChildByName("badge").getChildByName("room_redpoint").active = true;
      }
      
    }

    for (let j = 1; j < this.mRoomItemList.children.length; j++) {
      const item = this.mRoomItemList.children[j];
      if(item) {
        item.getChildByName("joinCount").getComponent(Label).string = UserService.Instance.numformat(roomTypeCnt[j - 1]) + "A";
      }
      
    }

    for (let k = 0; k < this.mRoomItemList.children.length; k++) {
      const element = this.mRoomItemList.children[k];
      let personNode = element.getChildByName('progress').getChildByName('Layout').children;

      if(roomCntList[k] !== 0) {
        if(roomCntList[k] > personNode.length) roomCntList[k] = personNode.length;
        for (let l = 0; l < roomCntList[k]; l++) {
          const item = personNode[l];
          if(item) personNode[l].getChildByName('person').active = true;
          
        }
      } else {
        for (let m = 0; m < personNode.length; m++) {
          const element = personNode[m];
          if(element) element.getChildByName('person').active = false;
        }
      }

      if (roomCntList[k] == personNode.length) {
        // this.scheduleOnce(() => {
          for (let i = 0; i < personNode.length; i++) {
            const element = personNode[i];
            if (element) element.getChildByName('person').active = false;
          }
        // }, 0.5);
      }

    }

    this.mTechCnt.string = UserService.Instance.numformat(techModeCnt) + "";
    this.mNormalCnt.string = UserService.Instance.numformat(normalModeCnt) + "";
    this.mTcntLabel.string = UserService.Instance.numformat(response.allCnt) + "";
    
  }

  OnWaitRoomCntRes(param: any) {
    return;
    let response = param[0];
    let roomIndex = response.roomIndex;
    let roomCnt = response.roomCnt;
    let parentNode = this.mRoomItemList.children[roomIndex];
    
    let personNode = parentNode.getChildByName('progress').getChildByName('Layout').children;
    if(personNode.length > 0) {

      for (let k = 0; k < personNode.length; k++) {
        const element = personNode[k];
        if(element) personNode[k].getChildByName('person').active = false;
      }

      if(roomCnt !== 0) {
        if(roomCnt > personNode.length) roomCnt = personNode.length;
        for (let i = 0; i < roomCnt; i++) {
          const item = personNode[i];
          if(item) personNode[i].getChildByName('person').active = true;
          
        }
      } else {
        for (let j = 0; j < personNode.length; j++) {
          const element = personNode[j];
          if(element) element.getChildByName('person').active = false;
        }
      }

      if (roomCnt == personNode.length) {
        this.scheduleOnce(() => {
          for (let i = 0; i < personNode.length; i++) {
            const element = personNode[i];
            if (element) element.getChildByName('person').active = false;
          }
        }, 0.5);
      }
      
    }
  }

  //===AAAAAAA===//
  private OnShowLoginUI (){
      this.lRBack.active = true;
      this.uiLogin.node.active = true;
      this.uiRegister.node.active = false; 
      if (Constant.isShowAd) {
        this.mAdImg.active = true;
        UserService.Instance.downloadImage('help', '1.png', this.mAdImg.getComponent(Sprite));
      } else  {
        this.mAdImg.active = false;
      }
      // UserService.Instance.downloadImage('advertisement', '1.png', this.mAdImg.getComponent(Sprite));
  }
  
  private ClickAdImg() {
    this.mAdImg.active = false;
  }

  private OnUserLoginRefresh() {
      //console.log('===User Login Success===(AAAAAA:' + User.Instance.alreadyGetTodayReward + ") : " + Util.IsLogin);
      this.ValueNode.setScale(this.mainLoadCurrent, 1, 1);
      MatchService.Instance.CheckExistMatch();
  }

  private async OnUserLoginSuccess() {

      //console.log('===OnUserLoginSuccess===' + Constant.existMatch);
     
      this.mainLoadCurrent = 0;
      this.UIMainLoad.active = true;
      this.getNotification(0); 

      UserService.Instance.OnCntRequest();
      // this.OnBattleResourceLoad();
      this.doProcessForMainShow();


      // if(Constant.existMatch == Constant.MatchState.None){
      //     this.doProcessForMainShow();
      //     // this.OnBattleResourceLoad();
      // }else{
      //   if(Constant.existMatch == Constant.MatchState.Exist)return;
      //   // this.OnBattleResourceLoad();
      // }
      this.refreshFollowReqRedPoint(false);
      this.taskRedPoint.active = !User.Instance.allReceived;
      // setInterval

  }

  private async doProcessForMainShow (){
        let _this = this;
        let step = Constant.existMatch == Constant.MatchState.Exist?0.002:0.05;

        let timer = setInterval(function () {
          if (_this.mainLoadCurrent < 1) {
            _this.mainLoadCurrent += step;
            let value = _this.mainLoadCurrent > 1 ? 1 : _this.mainLoadCurrent;
            _this.ValueNode.setScale(value, 1, 1)
          }else{
            clearInterval(timer);
            _this.UIMainLoad.active = false;
            if(Constant.existMatch == Constant.MatchState.Exist){
                // Util.ToBattleScene();
            }
          }
        }, 20)

        // _this.UIMainLoad.active = false;
        // if(Constant.existMatch == Constant.MatchState.Exist){
        //     Util.ToBattleScene();
        // }

        this.showUserInfos();
  }  

  showUserInfos () {      
      this.mUserNode.getComponent(UserInfoScript).Init();
      this.mTcntLabel.string = UserService.Instance.numformat(User.Instance.mLoginUsers);
      this.showSelectHeroIcon();
      this.mButtonList.getChildByName('DailyRewardBtn').getChildByName('redPoint').active = (User.Instance.alreadyGetTodayReward?false:true);
  }

  private OnUIMainLoadShow() {
      //console.log("===OnUIMainLoadShow===");
      this.uiLogin.node.active = false;
      this.uiRegister.node.active = false;
      this.lRBack.active = false;

      this.UIMainLoad.active = true;
      this.ValueNode.setScale(this.mainLoadCurrent, 1, 1);
  } 
  
  async OnBattleResourceLoad (){
    return;
    console.log('===========start loading battle resource');
        UIManager.Instance.Close("UILoading");
        UIManager.Instance.CloseAll();
        if (User.Instance.room != null) {
          let enterGameLoadUi = await UIManager.Instance.show('UIEnterGameLoad');
          // enterGameLoadUi.start2();
          enterGameLoadUi.startFirstResourceLoading();

        }

        //console.log('===OnBattleResourceLoad Start===' + Constant.existMatch);
        console.log("User.Instance.room", User.Instance.room);
        // let playerNum = 0;
        // let NRoom = User.Instance.room;
        // if(NRoom !== null) {
        //   playerNum = User.Instance.room.my.length;
        // }
        let _this = this;
        // let timer = null;
        // this.UIMainLoad.active = true;

        // let purposePercent = Constant.existMatch == Constant.MatchState.New?1:0.9;
        // if(Constant.existMatch == Constant.MatchState.New){
        //   UIManager.Instance.CloseAll();

        //   this.UIMainLoad.children[0].getComponent(Sprite).spriteFrame = LoadResUtil.getPictures("bg_enter_battle");
        // }

        // let step = Constant.existMatch == Constant.MatchState.New?0.003:0.002;
        // if(Constant.existMatch > Constant.MatchState.None){
        //   this.mMainLoadTitle.string = "AAA...";
        //   this.mBgBoundary.active = true;
        //   if(playerNum !== 0) {
        //     this.mMyTeamCount.string = playerNum + "";
        //     this.mEnemyTeamCount.string = playerNum + "";
        //   } else {
        //     this.mMyTeamCount.string = "";
        //     this.mEnemyTeamCount.string = "";
        //   }
          
        //   this.bgRed.active = true;
        //   this.bgBlue.active = true;

        //   let spacingX = 170 - (30*playerNum);
        //   this.mMyTeamContent.getComponent(Layout).spacingX = spacingX;
        //   this.mEnemyTeamContent.getComponent(Layout).spacingX = spacingX;
      
        //   let totalPlayers = NRoom.my.length + NRoom.enemy.length;
        //   let isFull = totalPlayers == playerNum;
        //   //===AAAAA AAA===//
          
        //   for(let i = 0; i < playerNum; i++){
        //       let item = this.mMyTeamContent.children[i];
        //       let mustAdd = false;
        //       if(item == null){
        //         item = instantiate(this.mJoinerItem);
        //         item.active = true;
        //         mustAdd = true;
        //       }
        //       let script = item.getComponent(UIRoomJoiner);
        //       let nUser = NRoom.my[i];
        //       if(!nUser || !nUser.user){
        //         script.doEmpty(NRoom.type);
        //       }else{
        //         script.mCountDown = 30;
        //         script.setUserInfo(NRoom.type, nUser, false, isFull);   
        //       }
        //       item.getChildByName('status').active = false;
        //       if(mustAdd)this.mMyTeamContent.addChild(item);
        //   }
        //   //===//
      
        //   for(let i = 0; i < playerNum; i++){
        //       let item = this.mEnemyTeamContent.children[i];
        //       let mustAdd = false;
        //       if(item == null){
        //         item = instantiate(this.mJoinerItem);
        //         console.log("item", item);
                
        //         item.active = true;
        //         mustAdd = true;
        //       }
        //       let script = item.getComponent(UIRoomJoiner);
        //       let nUser = NRoom.enemy[i];
        //       if(!nUser || !nUser.user){
        //         script.doEmpty(NRoom.type);
        //         script.setBlue();
        //       }else{
        //         script.mCountDown = 30;
        //         script.setUserInfo(NRoom.type, nUser, true, isFull);   
        //       }
        //       item.getChildByName('status').active = false;
        //       if(mustAdd)this.mEnemyTeamContent.addChild(item);       
        //   } 


        //   timer = setInterval(function () {
        //     if (_this.mainLoadCurrent < purposePercent) {
        //       _this.mainLoadCurrent += step;            
        //       _this.ValueNode.setScale(_this.mainLoadCurrent , 1, 1)
        //     }else{
        //       clearInterval(timer);
        //     }
        //   }, 20)
        // } else {
        //   this.mBgBoundary.active = false;
        //   this.mMyTeamCount.string = "";
        //   this.mEnemyTeamCount.string = "";
        //   this.bgRed.active = false;
        //   this.bgBlue.active = false;
        // }
        
        // let time0 = Date.now();

        // const loadedAssets: any[] = [];
        // let len = Constant.ResBattleBundleList.length;
        // for (let i = 0; i < len; i++) {
        //   const data = await LoadResUtil.loadDir(Constant.ResBattleBundleList[i]);
        //   loadedAssets.push(...data); 
        //   let per = ((i + 1) / len);
        //   let totalPercent = 0.5 * per;
        //   //console.log('===preloadScene ResBattleBundleList===' + per + " : " + totalPercent);
        // }
        // console.log('=============load assets time analyze total cost time : ', Date.now() - time0);


        let time0 = Date.now();
        const loadedAssets: any[] = [];
        let len = Constant.ResBattleBundleListWithPath.length;
        for (let i = 0; i < len; i++) {
          let time1 = Date.now();
          const data = await LoadResUtil.loadDirWithPath(Constant.ResBattleBundleList[0], Constant.ResBattleBundleListWithPath[i]);
          console.log('=============load battle assets time analyze, dir name : ' + Constant.ResBattleBundleListWithPath[i] + ' : ', Date.now() - time1, ' load start time : ', time1);
          loadedAssets.push(...data); 
          let per = ((i + 1) / len);
          let totalPercent = 0.5 * per;
          //console.log('===preloadScene ResBattleBundleList===' + per + " : " + totalPercent);
        }
        console.log('=============load battle assets time analyze total cost time : ', Date.now() - time0);


        LoadResUtil.setLoadedAssets(loadedAssets);
        //console.log('===preLoad ResBattleBundleList end===');        
      //  UIManager.Instance.CloseAll();
        
        
        // director.preloadScene('Map01',
        //   function (completedCount: number, totalCount: number, item: any) {
        //     let loadPercent = Math.round(completedCount / totalCount * 100);
        //     // //console.log('===preloadScene Map01 success===' + loadPercent)            
        //   },

        //   function (error: Error, sceneAsset?: SceneAsset) {
        //     //console.log('===preloadScene Map01 finish===')
        //     // if(timer != null)clearInterval(timer);
        //     if(Constant.existMatch == Constant.MatchState.New){
        //       _this.ValueNode.setScale(1 , 1, 1);
        //       setTimeout(function () {                
        //         Util.ToBattleScene();
        //       }, 500);             
        //     }else _this.doProcessForMainShow();
        //   }
        // );


        // origin code start======================================
        director.preloadScene(Constant.MapMode,
          function (completedCount: number, totalCount: number, item: any) {
            // let loadPraent = Math.round(completedCount / totalCount * 100);
            // console.log('Preload battle scene resources progress=' + loadPraent)
          },
          function (error: Error, sceneAsset?: SceneAsset) {
            console.log('Preload battle scene resources completed---------------------------')
            // _this.proText.string = 'Scene initialization completed...';
            // _this.proLabel.string = '';
            setTimeout(function () {
              // _this.pro_progress.active = false;
              Constant.preLoadEnd = true;
            }, 1000)
          });
        //end ====================================================
  }
  //===//  
  
  //===AAAA===//
  private OnChat_UI(param: any) {
    //console.log("===OnChat_UI===", param);
    let channel = param[0] as proto.Message.ChatChannel;
    let messages = param[1] as Array<proto.Message.ChatMessage>;
    console.log("ChatManager.Instance.compMessages", ChatManager.Instance.compMessages);
    console.log("ChatManager.Instance.compNum", ChatManager.Instance.compNum);
    let privateMessages = [];
    let publicMessages = [];
    if (messages && messages.length > 0) {
        
        messages = messages.filter((message)=> {
          return !message.roomId
        });

        privateMessages = messages.filter(item=> {
          return item.toId == User.Instance.user.id
        });

        publicMessages = messages.filter(item=> {
          return !item.toId;
        });

        var chatData = LocalStorageUtil.GetItem(LocalStorageUtil.CHAT_LIST);
        var chatDataList = [];
        var chatItemArray = [];
        if(chatData != null)chatDataList = JSON.parse(chatData);
        for (let index = 0; index < chatDataList.length; index++) {
            const item = chatDataList[index];
            chatItemArray.push(item);
        }

        if(publicMessages.length > 0) {
          this.chatRedPoint.active = true;
          this.chatCount.string = publicMessages.length + '';
        } else {
          this.chatRedPoint.active = false;
          this.chatCount.string = "";
        }
        
        if(privateMessages.length > 0) {
          this.privateChatRedPoint.active  = true;
          this.privateChatCount.string = privateMessages.length + "";
        } else {
          this.privateChatRedPoint.active = false;
          this.privateChatCount.string = "";
        }


        let chatString = '';
        

        let lastChatMessage = publicMessages[publicMessages.length - 1];
        // this.isFirstTime = true;
        if(lastChatMessage) {
          for (let index = 0; index < lastChatMessage.msg.length; index++) {
            const item = lastChatMessage.msg[index];
            if(item >= chatDataList.length) {
              chatString += "[" + (item - chatDataList.length) + "]";
            } else {
              let str = chatItemArray.filter((x)=> {
                return x['id'] == item;
              })
              if(str.length > 0) chatString += str[0]['content'];
            }
            
            
          }
          this.chatLabel.node.parent.children[0].active = true;
          let msg = chatString;
          this.mFromName.string = lastChatMessage.fromName + ":";
          
          let content = Util.getChatContent(msg, -1);
          /**
           * @author vincent
           * @created_at 01/30/2026
           * @description Stop previous tween if it exists
           */
          if (this.currentTween) {
              this.currentTween.stop();
          }

          // Reset position before changing content
          this.chatLabel.node.setPosition(0, this.chatLabel.node.position.y, this.chatLabel.node.position.z);

          this.chatLabel.string = content;

          let _tween: any = null;
          const textWidth = this.chatLabel.node.getComponent(UITransform).width;

          if (textWidth > 800) {
              const startPos = new Vec3(0, this.chatLabel.node.position.y, this.chatLabel.node.position.z);
              const endPos = new Vec3(0 - textWidth, this.chatLabel.node.position.y, this.chatLabel.node.position.z);
              
              // Create tween with single animation
              _tween = tween(this.chatLabel.node)
                  .to(20, { position: endPos })
                  .repeat(3)
                  .start();

              this.currentTween = _tween;
          } else {
              this.currentTween = null;
          }

          /**====================end============== */
        }
        return;
      }
    if (channel == proto.Message.ChatChannel.Comp) {  //综合
      
    }
  }

  private async OnChangeRedNum() {
    console.log("OnChangeRedNum.Chantanager", ChatManager.Instance);
    let privateNum = ChatManager.Instance.GetPrivateChatMsgNum();
    let publicNum = ChatManager.Instance.compNum;
    if (privateNum > 0) {
      this.privateChatRedPoint.active = true;
      this.privateChatCount.string = privateNum + "";
      // if (FollowManager.Instance.isOpenFollowUI && !ChatManager.Instance.isOpenChatUI) {
      //   let uiChat = await UIManager.Instance.show("UIChat") as UIChat;
      //   if (uiChat) {
      //     uiChat.ChangeChatChannel(1);
      //   }
      // }
    } else {
      this.privateChatRedPoint.active = false;
      this.privateChatCount.string = "";
    }

    if(publicNum > 0) {
      if(!this.isPulicMsgRead) {
        this.isPulicMsgRead = true;
      } else {
        this.isPulicMsgRead = false;
        this.chatCount.string = "";
      }

      this.chatCount.string = publicNum + "";
      
      // if (FollowManager.Instance.isOpenFollowUI && !ChatManager.Instance.isOpenChatUI) {
      //   let uiChat = await UIManager.Instance.show("UIChat") as UIChat;
      //   if (uiChat) {
      //     uiChat.ChangeChatChannel(0);
      //   }
      // }
    } else {
      this.chatRedPoint.active = false;
      this.chatCount.string = "";
    }

    
  }

  private async OnChangeTaskRedNum(param: any) {
    if (!User.Instance.user) {
      return;
    }
    if (param[0]) {
      this.taskRedPoint.active = true;
      LocalStorageUtil.SetItem(User.Instance.user.id + LocalStorageUtil.taskRedPoint, '1');
    } else {
      this.taskRedPoint.active = false;
      LocalStorageUtil.SetItem(User.Instance.user.id + LocalStorageUtil.taskRedPoint, '0');
    }
  }
  //===//


  //====AAAAA===//
  public getNotification(tabIndex: number) {
    let serverNewsUpdateTime = 1;
    let rankUpdateTime = 1;
    let commentUpdateTime = 1;
    let systemAlertUpdateTime = 1;

    if(sys.localStorage.getItem('notification_server_ut')) serverNewsUpdateTime = sys.localStorage.getItem('notification_server_ut');
    if(sys.localStorage.getItem('notification_rank_ut')) rankUpdateTime = sys.localStorage.getItem('notification_rank_ut');    
    if(sys.localStorage.getItem('notification_comment_ut')) commentUpdateTime = sys.localStorage.getItem('notification_comment_ut');    
    if(sys.localStorage.getItem('notification_system_ut')) systemAlertUpdateTime = sys.localStorage.getItem('notification_system_ut');

    NotificationService.Instance.SendNotificationRequest(serverNewsUpdateTime, rankUpdateTime, commentUpdateTime, systemAlertUpdateTime, tabIndex);
    
  }
  
  OnNotificationRefreshUI(param: any) {
    console.log("===vincent: delta====", Date.now() - this.startTime);
    this.startTime = Date.now();    
    let newNotifications = param[0][0]['notificationList'];
    //console.log("===UIMain OnNotificationRefreshUI===" + newNotifications.length + " : " + param);
    
    let serverNewsCount = param[0][0].serverNewsCount;
    let rankNewsCount = param[0][0].rankInfoCount;
    let userCommentCount = param[0][0].userCommentCount;
    let sysTemAlertCount = param[0][0].systemAlertCount;

    let oldServerNewsCnt = sys.localStorage.getItem("notification_server_cnt"); 
    if(oldServerNewsCnt == null)oldServerNewsCnt = 0;
    else oldServerNewsCnt = parseInt(oldServerNewsCnt);

    let totalServerNewsCnt = (serverNewsCount + oldServerNewsCnt);
    this.mTotalNewsCnt = totalServerNewsCnt + rankNewsCount + sysTemAlertCount + userCommentCount;

    let serverNews = sys.localStorage.getItem("notification_server_news");
    if(serverNews == null)serverNews = [];
    else serverNews = JSON.parse(serverNews);

    if(newNotifications != null && newNotifications.length > 0){
        let realNewNotifications = []; 
        for(var i = 0; i < newNotifications.length; i++){
          let exist = false;
          for(var j = 0; j < serverNews.length; j++){
            if(newNotifications[i].id == serverNews[j].id){
              serverNews[j] = newNotifications[i];
              exist = true;
              break;
            }
          }
          if(!exist){
            realNewNotifications.push(newNotifications[i]);
          }
        }

        
        if(!this.mUiNotification)sys.localStorage.setItem("notification_server_ut", newNotifications[0].updateTime);     
        serverNews = realNewNotifications.concat(serverNews);
        //console.log("===OnNotifiationList server===" + serverNews.length); 
        sys.localStorage.setItem("notification_server_news", JSON.stringify(serverNews));
    }

    if(!this.mUiNotification){    
      sys.localStorage.setItem("notification_server_cnt", totalServerNewsCnt);

        
      // if(this.mTotalNewsCnt > 0){
        let floatingNewsScript = this.mFloatingNewsPanel.getComponent(UIFloatingNewsManager);
        floatingNewsScript.Init(serverNews);
      // }

      this.showTotalNewsCnt();
      
    }else{
        // this.mTotalNewsCnt = serverNewsCount + rankNewsCount + sysTemAlertCount + userCommentCount;
        let script = this.mUiNotification.getComponent(UINotification);
        script.OnNotificationRefreshUI(param);
    }    
  }

  public showTotalNewsCnt() {
    if(this.mTotalNewsCnt > 0){
      this.mTotalNewsCntNode.active = true;
      this.mTotalNewsCntNode.children[0].getComponent(Label).string = this.mTotalNewsCnt + "";
      
    }else{
      this.mTotalNewsCntNode.active = false;
      this.mTotalNewsCntNode.children[0].getComponent(Label).string = "0";
    }
  } 
  //====//
  

  //===AAAAAAAA===//
  // private loadRoomCategory() {
  //   this.mRoomCategoryList.removeAllChildren();
  //   if(Constant.mRoomTypesMap.length > 0){
  //     for(var i = 0; i < Constant.mRoomTypesMap[Constant.mPlayMode].length; i++){
  //       let item = instantiate(this.mRoomCategoryItem);
  //       item.active = true;
  //       item.getComponent(UIRoomCategoryItem).init(Constant.mRoomTypesMap[Constant.mPlayMode][i][0].playerNum + "AA", 0);
  //       this.mRoomCategoryList.addChild(item);
  //     }
  //   }
  //   // this.mMatchViewerCategory.active = true;
  //   // this.mRoomCategoryList.addChild(this.mMatchViewerCategory);
  // }

  // private onClickRoomCategory(event: any){
  //   console.log("===Constant.mRoomTypesMap===" + Constant.mRoomTypesMap.length);
  //   if(Constant.mRoomTypesMap.length > 0){
  //     this.mRoomContent.active = true;
  //     this.mMatchViewerContent.active = false;
  //     this.mRoomItemList.removeAllChildren();
  //     this.matchViewerList.removeAllChildren();
  //     if(event == null){
  //       for(var i = 0; i < this.mRoomCategoryList.children.length; i++){
  //         let item = this.mRoomCategoryList.children[i];
  //         if(Constant.mSubMode == i){
  //           item.children[0].children[0].active = true;
  //           item.children[1].getComponent(Label).color = new Color(0, 0, 0);          
  //           this.loadRoomTypes(Constant.mRoomTypesMap[Constant.mPlayMode][Constant.mSubMode]);
  //         }else{
  //           item.children[0].children[0].active = false;
  //           item.children[1].getComponent(Label).color = new Color(251, 241, 209);
  //         }          
  //       }
  //     }else{
  //       let node = event.target;    
        
  //       for(var i = 0; i < this.mRoomCategoryList.children.length; i++){
  //         let item = this.mRoomCategoryList.children[i];
  //         if(item == node){
  //           item.children[0].children[0].active = true;
  //           item.children[1].getComponent(Label).color = new Color(0, 0, 0);
  //           Constant.mSubMode = i;
  //           console.log("===loadRoomTypes===" + Constant.mRoomTypesMap.length + " : " + Constant.mPlayMode + " : " + Constant.mSubMode)
  //           this.loadRoomTypes(Constant.mRoomTypesMap[Constant.mPlayMode][Constant.mSubMode]);
  //         }else{
  //           item.children[0].children[0].active = false;
  //           item.children[1].getComponent(Label).color = new Color(251, 241, 209);
  //         }
  //       }
  //     }
  //     EventManager.Instance.dispatch(EventType.OnRefreshUserLogins_UI);  
  //   }
      
  // }

  private OnMatchViewerClick(event: any) {
    this.mRoomContent.active = false;
    this.mMatchViewerContent.active = true;

    let node = event.target;
    for(var i = 0; i < this.mRoomCategoryList.children.length; i++){
      let item = this.mRoomCategoryList.children[i];
      if(item == node){
        item.children[0].children[0].active = true;
        item.children[1].getComponent(Label).color = new Color(0, 0, 0);
        // Constant.mSubMode = i;
        // this.loadRoomTypes(Constant.mRoomTypesMap[Constant.mPlayMode][Constant.mSubMode]);
      }else{
        item.children[0].children[0].active = false;
        item.children[1].getComponent(Label).color = new Color(251, 241, 209);
      }
    }

    UserService.Instance.getMatchViewerList(1);
  }

  public OnLiveRoomInfoRes(param: any) {
    console.log("OnLiveRoomInfoRes", param);
    let response = param[0];
    this.mViewerRooms = response;
    this.RefreshMatchViewer();
  }

  public RefreshMatchViewer() {
    if(this.mViewerRooms['liveRooms'] && this.mViewerRooms['liveRooms'].length > 0) {
      for (let i = 0; i < this.mViewerRooms['liveRooms'].length; i++) {
        const element = this.mViewerRooms['liveRooms'][i];
        let item = instantiate(this.mUIMatchRoomItem);
        item.active = true;
        item.getComponent(UIMatchRoomItem).init(element);
        this.matchViewerList.addChild(item);
      }
    }
  }



  private loadRoomTypes(roomTypesList: any) {
    if(roomTypesList.length > 0){
      for(var i = 0; i < roomTypesList.length; i++){
        let roomType = roomTypesList[i];
        let item = instantiate(this.mRoomTypeItem);
        item.active = true;
        item.getComponent(UIBattleRoomItem).init(roomType);
        this.mRoomItemList.addChild(item);
      }
    }        
  }
  //===//

  //===AAAA===//  
  showSelectHeroIcon () {
    this.selectSprite.spriteFrame = LoadResUtil.getPictures(DataManager.Instance.characters[User.Instance.user.character?.cid]?.Avatar);
  }

  public OnUserCoinChange(param: any) {
    //console.log("===OnUserCoinChange===");
    this.mUserNode.getComponent(UserInfoScript).OnUserCoinChange(param); // Added by kky1106
  }

  public OnUserDiamondChange(param: any) {
    //console.log("===OnUserCoinChange===");
    this.mUserNode.getComponent(UserInfoScript).OnUserDiamondChange(param); // Added by kky1106
    
  }

  public OnUserBattleExpChange(param: any) {
    this.mUserNode.getComponent(UserInfoScript).OnUserBattleExpChange(param);

  }

  public OnUserBattleLevelChange(param: any) {
    this.mUserNode.getComponent(UserInfoScript).OnUserBattleLvChange(param);

  }

  // public OnUserVipLevelUpExpChange(param: any) {
  //   this.mUserNode.getComponent(UserInfoScript).OnUserVipLevelUpExpChange(param);
  // }

  private OnCharacterExpChange(param: any) {    
    this.mUserNode.getComponent(UserInfoScript).OnCharacterExpChange(param);
  }

  
  private OnCharacterLevelChange(param: any) {
    this.mUserNode.getComponent(UserInfoScript).OnCharacterLevelChange(param);
  }

  public OnUpdateNicknameSuccess_UI() {
    this.mUserNode.getComponent(UserInfoScript).OnUpdateNicknameSuccess_UI();
  }

  public OnUpdateAvatarSuccess_UI() {
    this.mUserNode.getComponent(UserInfoScript).OnUpdateAvatarSuccess_UI();
  }

  //AAAAA.
  private async OnInviteRequest(param: any) {
      let request = param[0] as proto.Message.InviteRequest;
      //console.log("===OnInviteRequest===" + JSON.stringify(request));
      if(this.mSnapAlert == null){
        //console.log("===UISnapAlert Attached===");
        this.mSnapAlert = await UIManager.Instance.show("UISnapAlert") as UISnapAlert;
        this.mSnapAlert.setContext(this);
      }
      
      this.mSnapAlert.showSnap(0, request);
  }

  private CloseSnapAlert(){
    UIManager.Instance.Close("UISnapAlert");
    this.mSnapAlert = null;
  }
  //===// 

  
  //===UIAAAAAA===//
  //AAA
  public async OnClickStartMatch(event: any) {
      Constant.mPlayMode = 0;    
      // this.loadRoomCategory();
      // this.onClickRoomCategory(null);

      this.mNormalModeNode.setScale(1, 1);
      this.mNormalModeNode.getComponent(Sprite).grayscale = false;  
      this.mTechModeNode.setScale(0.8, 0.8); 
      this.mTechModeNode.getComponent(Sprite).grayscale = true;
      EventManager.Instance.dispatch(EventType.OnRefreshUserLogins_UI);
  }

  //AAA
  public async OnClickTeamStart() {    
      Constant.mPlayMode = 1;    
      // this.loadRoomCategory();
      // this.onClickRoomCategory(null);

      this.mTechModeNode.setScale(1, 1);
      this.mTechModeNode.getComponent(Sprite).grayscale = false;  
      this.mNormalModeNode.setScale(0.8, 0.8);
      this.mNormalModeNode.getComponent(Sprite).grayscale = true;
      EventManager.Instance.dispatch(EventType.OnRefreshUserLogins_UI);      
  }  

  //AAAA
  public async OnClickChat(event: any, customEventData: any) {
    let tabIndex = -1;
    if(customEventData == undefined) tabIndex = 0;
    tabIndex = customEventData;
    let uiChat = await UIManager.Instance.show("UIChat") as UIChat;
    uiChat.ChangeChatChannel(tabIndex);
    if(tabIndex == 0) {
      this.chatRedPoint.active = false;
      this.chatCount.string = ""
      this.isPulicMsgRead = true;
    } else {
      this.privateChatRedPoint.active = false;
      this.privateChatCount.string = "";
    }
    // if (uiChat) {
    //   if (this.chatRedPoint.active) {
    //     this.chatRedPoint.active = false;
    //     this.chatCount.string = '';
    //   } else {
    //     uiChat.ChangeChatChannel(uiChat.index);
    //   }
    // }
  }

  //AAAAA
  public async OnClickAvatar() {
    let uiCharacterDetail = await UIManager.Instance.show("UICharacterDetail") as UICharacterDetail;
    if (uiCharacterDetail) {
      uiCharacterDetail.getComponent(UICharacterDetail).setContext(this);
      uiCharacterDetail.SendCharacterDetail(User.Instance.user.id, User.Instance.user.character?.tid as number);
    }
  }

  //AAAA
  public async OnClickSelectHeroButton() {
    this.CloseSnapAlert();
    let uiCharacter = await UIManager.Instance.show("UICharacterSelect") as UICharacterSelect;
    if (uiCharacter) {
      uiCharacter.setContext(this);
      uiCharacter.SendCharacter(User.Instance.user.character?.cid);
    }
  }

  //AAAA
  public async OnClickHeroButton() {
    this.CloseSnapAlert();
    await UIManager.Instance.show("UICharacterShop") as UICharacterShop;
  }

  //AAAA
  public async OnClickPromoteButton() {
    this.CloseSnapAlert();
    let uiPromote = await UIManager.Instance.show("UIPromote") as UIPromote;    
  }

  //AAAA
  public async OnClickShop() {
    this.CloseSnapAlert();
    let uiShop = await UIManager.Instance.show("UIShop") as UIShop;
  }

  //AA
  public async OnClickRank() {    
    this.CloseSnapAlert();
    let uiRank = await UIManager.Instance.show("UIRank") as UIRank;
  }

  //AAAA
  public async OnClickLoginSignIn() {
    let ui = await UIManager.Instance.show("UILoginSignIn");
    ui.getComponent(UILoginSignIn).Init(this);
  }

  //AAAA A AAAA
  async OnClickOpenAvatarShop () {
    this.CloseSnapAlert();
    let ui = await UIManager.Instance.show("UIAvatarShop") as UIAvatarShop;
    let script = ui.getComponent(UIAvatarShop);
    script.Init();
  }

  //AA
  public async OnClickDraw() {
    this.CloseSnapAlert();
    await UIManager.Instance.show("UIDraw");
  }

  //AAAA
  public async OnClickFollow() {    
      let uiFollow = await UIManager.Instance.show("UIFollow") as UIFollow;
      uiFollow.isFollowRequest( this.mFollowRequest, ()=> {
          this.mFollowRequest = false;
          this.mFollowReqRedPoint.enabled = false;
      } );
  }

  //AA
  public async OnClickTask() {
    this.CloseSnapAlert();
    this.taskRedPoint.active = false;
    LocalStorageUtil.SetItem(User.Instance.user.id + LocalStorageUtil.taskRedPoint, '0');
    let uiTask = await UIManager.Instance.show("UITask") as UITask;
  }

  //AAAA
  public async OnClickHistoryRecord() {
      this.CloseSnapAlert();
      // director.loadScene('FollowLive');
      let uiHistoryRecord = await UIManager.Instance.show("UIHistoryRecord") as UIHistoryRecord;
      UserService.Instance.SendQueryHistoryRecordList(User.Instance.user.id, 1);
  }  

  //AAAA
  onClickChargeGold () {
    this.CloseSnapAlert();
      let ui = UIManager.Instance.show("UIChargeGold");
  }

  //AAAA 
  async onClickChargeDiamond () {
    this.CloseSnapAlert();
      let ui = await UIManager.Instance.show("UIChargeDiamond") as UIChargeDiamond;      
  }  

  //AAA
  public async OnClickOpenNotification() {
    this.CloseSnapAlert();
    //console.log("===UIMain OnClickOpenNotification===" + (this.mUiNotification != null));
    this.mUiNotification = await UIManager.Instance.show("UINotification") as UINotification;
    let script = this.mUiNotification.getComponent(UINotification);
    script.Init(this);   
  }

  //AAA
  onClickHelp () {
    this.CloseSnapAlert();
      let ui = UIManager.Instance.show("UIHelp");
  }

  //AA
  async OnClickSettings() {
    let obj = UIManager.Instance.show("UISystemConfig");    
  }
  //===//

  public OnMatchViewerListRender(node: Node, index: number) {
    let uiMatchRoomItem = node.getComponent(UIMatchRoomItem);
    // uiRankItem.rankVo = null;
    this.matchViewerListMain.AddItem(node, uiMatchRoomItem as ListViewItem);
    uiMatchRoomItem?.SetItemInfo('', index);
  }

  // random(1),
  // invite(2),
  // single(3)

  private ClickNoramlTrainButton() {
    // if (Constant.mPlayMode == 1) {  // tech match type
    //   MatchService.Instance.SendStartMatch(30, 1);
    // } else {
      MatchService.Instance.SendStartMatch(3, 1);
    // }
    // console.log('========click train button')
  }

  private ClickNoramlRandomButton() {
    // console.log('========click random button');
    // if (Constant.mPlayMode == 1) {  // tech match type
    //   MatchService.Instance.SendStartMatch(47, 1);
    // } else {
      MatchService.Instance.SendStartMatch(20, 1);
    // }
  }

  private ClickNormalInviteButton() {
    // console.log('========click invite button');
    // if (Constant.mPlayMode == 1) {  // tech match type
    //   MatchService.Instance.SendStartMatch(47, 2);
    // } else {
      MatchService.Instance.SendStartMatch(20, 2);
    // }
  }

  private ClickTechTrainButton() {
    // if (Constant.mPlayMode == 1) {  // tech match type
      MatchService.Instance.SendStartMatch(30, 1);
    // } else {
    //   MatchService.Instance.SendStartMatch(3, 1);
    // }
    // console.log('========click train button')
  }

  private ClickTechRandomButton() {
    // console.log('========click random button');
    // if (Constant.mPlayMode == 1) {  // tech match type
      MatchService.Instance.SendStartMatch(47, 1);
    // } else {
    //   MatchService.Instance.SendStartMatch(20, 1);
    // }
  }

  private ClickTechInviteButton() {
    // console.log('========click invite button');
    // if (Constant.mPlayMode == 1) {  // tech match type
      MatchService.Instance.SendStartMatch(47, 2);
    // } else {
    //   MatchService.Instance.SendStartMatch(20, 2);
    // }
  }

  private ClickMap02_1v1Button() {
    console.log('========click 1v1 button');
    if (Constant.mPlayMode == 1) {  // tech match type
      // MatchService.Instance.SendStartMatch(31, 1);// 1v1, roomPrice 10
      MatchService.Instance.SendStartMatch(39, 1);  // 2v2, roomPrice 10
    } else {
      MatchService.Instance.SendStartMatch(31, 1);
    }
  }
  
  private ClickMap01_1v1Button() {
    console.log('========click 1v1 button');
    if (Constant.mPlayMode == 1) {  // tech match type
      // MatchService.Instance.SendStartMatch(31, 1);// 1v1, roomPrice 10
      MatchService.Instance.SendStartMatch(39, 1);  // 2v2, roomPrice 10
    } else {
      MatchService.Instance.SendStartMatch(31, 1);
    }
  }

  private ClickMap01() {
    Constant.MapMode = 'Map01';
    this.map01buttonNode.getComponent(Sprite).grayscale = false;
    this.map02buttonNode.getComponent(Sprite).grayscale = true;
  }

  private ClickMap02() {

    Constant.MapMode = 'Map02';
    this.map01buttonNode.getComponent(Sprite).grayscale = true;
    this.map02buttonNode.getComponent(Sprite).grayscale = false;
  }

  private OnFollowReqRes_UI( param:any ) {
    if( param[0] && param[0]['fromUser'] && param[0]['isAdd']) {
      this.refreshFollowReqRedPoint( true );
    } else {
      this.refreshFollowReqRedPoint( false );
    }
  }

  private refreshFollowReqRedPoint( show: boolean ) {
    this.mFollowReqRedPoint.enabled = show;
    this.mFollowRequest = show;
  }


  // added by vincent
  private OnGameOver2Res( param: any ) {
    let response = param[0];
    this.taskRedPoint.active = response['allReceived'];
    User.Instance.allReceived = response['allReceived'];
  } 

  private RefreshTaskRedPoint( param: any ) {
    User.Instance.allReceived = param;
    this.taskRedPoint.active = !param;
  }

  public OnUserStatusProgressRes( param: any ) {
    let response = param[0];
    if( response ) {
      this.RefreshTaskRedPoint(response['allReceived']);
      this.refreshFollowReqRedPoint(response['incomingRequest']);
      this.mTcntLabel.string = response['allPlayerCnt'];
    }
  }
  /*
  OnClickOpenRoom() {
    RoomService.Instance.SendValidateOpenRoom();
  }
  
  async OnClickJoinRoom() {
    let inputBox = await InputBox.Show('请输入房间id', "加入");
    let this_ = this;
    EventManager.Instance.addListener(EventType.UIInputBox_OnClickYes, function (param: any): string {
      let roomId = param[0];
      if (!Validate.isIntegerLarge0(roomId)) {
        return '房间id必须大于0';
      }
      RoomService.Instance.SendAddRoomRequest(roomId);
      return '';
    }, inputBox);
  }
  */
}


/*
    Sample Code
    //     //AAAAiconAAA
    //     // this.schedule(() => {
    //     //   this.fuliNode.getComponent(Animation).play('anim_baidong');
    //     // }, 2, macro.REPEAT_FOREVER, 0);
*/

