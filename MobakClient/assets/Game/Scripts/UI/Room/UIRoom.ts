
import { _decorator, Component, Node, director, Label, Sprite, SpriteFrame, Button, Input, Toggle, Color, EditBox, find, instantiate, Layout, Prefab, sys, UITransform, RichText } from 'cc';
import { EventManager } from '../Common/Event/EventManager';
import { EventType } from '../Common/Event/EventType';
import proto from '../../../Proto/proto.js';
import { RoomService } from '../../Services/RoomService';
import { DataManager } from '../../Managers/DataManager';
import { MessageBox, MessageBoxType } from "../Common/MessageBox";
import { User } from '../../Models/User';
import { UICharacterDetail } from '../UICharacterDetail/UICharacterDetail';
import { UIChat } from '../Chat/UIChat';
import { ChatManager } from '../../Managers/ChatManager';
import { UserService } from '../../Services/UserService';
import { UIWindow } from '../Common/UIWindow';
import { TabView } from '../Common/TabView/TabView';
import { UIChatItem } from '../Chat/UIChatItem';
import { LoadingManager } from '../../LoadingManager';
import { ChatService } from '../../Services/ChatService';
import { TabButton } from '../Common/TabView/TabButton';
import { TipsManager } from '../TipsManager';
import { Util } from '../../Utils/Util';
import { ItemManager } from '../../Managers/ItemManager';
import { DataUtil } from '../../Utils/DataUtil';
import { MessageItemBox } from '../Common/MessageItemBox';
import { ItemService } from '../../Services/ItemService';
import { UIManager } from '../../../../Scripts/UI/Common/UIManager';
import { Constant } from '../../../../Scripts/Utils/Constant';
import { ListView } from '../Common/ListView/ListView';
import List from '../Common/ScrollView/List';
import { UIMyTeamItem } from './UIMyTeamItem';
import { ListViewItem } from '../Common/ListView/ListViewItem';
import { UIEnemyTeamITem } from './UIEnemyTeamITem';
import { MatchService } from '../../Services/MatchService';
import { Long } from 'protobufjs';
import { UIChatReW } from '../Chat/UIChatReW';
import { UIRoomJoiner } from './UIRoomJoiner';
import { UILoading } from '../Common/UILoading';
import { UIFollow } from '../Follow/UIFollow';
const { ccclass, property } = _decorator;

@ccclass('UIRoom')
export class UIRoom extends UIWindow {

  @property(Label)
  public mTitle: Label = null as unknown as Label;

  @property(Label)
  private mRoomNumber: Label = null as unknown as Label;

  @property(Sprite)
  private mRoomScoreSprite: Sprite = null as unknown as Sprite;  

  @property(Label)
  private mMyTeamCount: Label = null as unknown as Label;

  @property(Label)
  private mEnemyCount: Label = null as unknown as Label;


  @property(Node)
  private mMyTeamContent: Node;
  
  @property(Node)
  private mEnemyTeamContent: Node;

  @property(Node)
  private mJoinerItem: Node;

  @property(Prefab)
  private uiChatReWPrefab = null as Prefab;

  @property(EditBox)
  private mChatString = null as EditBox; 

  @property(RichText)
  public contentEditBox = null as unknown as RichText;

  @property(Label)
  public myTeamCount = null as unknown as Label;

  @property(Label)
  public enemyTeamCount = null as unknown as Label;

  private mNRoom: any;
  public static inviteTeamType = null as unknown as proto.Message.TeamType;
  private mPlayerNum = 0;
  private mMessageIdArray: [] = [];

  private mChatIdArray:any = [];

  public mChatDataList: any = [];
  private playMode : any;
  public techModeLv: number = 5;

  @property(Node)
  public chatIconBg = null as unknown as Node;


  onLoad() {
    var chatData = sys.localStorage.getItem(Constant.CHAT_LIST);
    var chatDataList = [];
    if(chatData != null)chatDataList = JSON.parse(chatData);
    this.mChatDataList = chatDataList;
  }

  onEnable() {
    UIManager.Instance.Close("UILoading");
    
    EventManager.Instance.addListener(EventType.OnZhaoJiSuccess_UI, this.OnZhaoJiSuccess_UI, this);   
    EventManager.Instance.addListener(EventType.OnReadyStatusChangedRes, this.OnReadyStatusChangedRes, this)

  }

  start() {
      
      console.log('UIChat start')
      // EventManager.Instance.addListener(EventType.OnChat_UI, this.OnChat_UI, this);
      
      //初始化所有表情
      let chatIconArr = this.chatIconBg.children;
      let tempChatIcon = null as unknown as Node;
      this.mChatIdArray = [];
      this.contentEditBox.string = '';
      for (let i = 0; i < Constant.EMOTICON_COUNT; i++) {
          let newChatIcon = null;
          if (i < chatIconArr.length) {
              newChatIcon = chatIconArr[i];
              if (!tempChatIcon) {
                  tempChatIcon = newChatIcon;
              }
          } else {
              newChatIcon = instantiate(tempChatIcon);
          }
          let iconName = i + 1 < 10 ? '0' + (i + 1) : i + 1;
          newChatIcon.name = iconName + '';
          let sprite = newChatIcon.getComponent(Sprite);
          sprite.spriteFrame = sprite.spriteAtlas.getSpriteFrame(iconName + '');
          this.chatIconBg.addChild(newChatIcon);
          newChatIcon.on(Input.EventType.TOUCH_END, this.OnChatIconClick, this);
      }

      var sysData = sys.localStorage.getItem(Constant.KEY_SYS);
      var sysDataList = [];
      if (sysData != null) sysDataList = JSON.parse(sysData);
  
      this.techModeLv = parseInt(sysDataList.find((item) => {
        return item.id == "techRoomCharacterLevel"
      }).configValue) ?? 5;

  }

  private OnChatIconClick(param: any) {
      let name = param.currentTarget._name as string;
      var chatData = sys.localStorage.getItem(Constant.CHAT_LIST);
      var chatDataList = [];
      if(chatData != null)chatDataList = JSON.parse(chatData);
      
      // //console.log(name)
      this.contentEditBox.string += Util.getChatContent("[" + name + "]", -1)
      this.mChatIdArray.push(parseInt(name) + chatDataList.length);
      this.chatIconBg.active = false;
  }



  setRoomInfo () {
    this.mMyTeamContent.removeAllChildren();
    this.mEnemyTeamContent.removeAllChildren();
    this.mNRoom = User.Instance.room;
    //console.log("===setRoomInfo===" + this.mNRoom.roomTypeId)
    let roomType = RoomService.Instance.getRoomType(this.mNRoom.roomTypeId);
    this.mNRoom.playerNum = roomType.playerNum;
    this.mNRoom.roomPrice = roomType.roomPrice;
    this.playMode = roomType.playMode;
    //console.log("===setRoomInfo 2===" + roomType.playerNum);

    //====AAAAAA===//
    this.mPlayerNum = roomType.playerNum / 2;
    this.mMyTeamCount.string = this.mPlayerNum + "";
    this.mEnemyCount.string = this.mPlayerNum + "";
    this.mTitle.string = roomType.playerNum + "AA";
    UserService.Instance.downloadImage("roomscore", "ic_room_score_" + roomType.roomPrice + ".png", this.mRoomScoreSprite);
    this.mRoomNumber.string = UserService.Instance.numformat(this.mNRoom.roomId);
    //===//     
    
    let spacingX = 170 - (30*this.mPlayerNum);
    this.mMyTeamContent.getComponent(Layout).spacingX = spacingX;
    this.mEnemyTeamContent.getComponent(Layout).spacingX = spacingX;

    let totalPlayers = this.mNRoom.my.length + this.mNRoom.enemy.length;
    let isFull = totalPlayers == roomType.playerNum;
    //===AAAAA AAA===//
    
    for(let i = 0; i < this.mPlayerNum; i++){
        let item = this.mMyTeamContent.children[i];
        let mustAdd = false;
        if(item == null){
          item = instantiate(this.mJoinerItem);
          item.active = true;
          mustAdd = true;
        }
        let script = item.getComponent(UIRoomJoiner);
        let nUser = this.mNRoom.my[i];
        if(!nUser || !nUser.user){
          script.doEmpty(this.mNRoom.type);
        }else{
          script.mCountDown = 30;
          script.setUserInfo(this, this.mNRoom.type, nUser, true, isFull);   
        }
        if(mustAdd)this.mMyTeamContent.addChild(item);
    }
    //===//

    for(let i = 0; i < this.mPlayerNum; i++){
        let item = this.mEnemyTeamContent.children[i];
        let mustAdd = false;
        if(item == null){
          item = instantiate(this.mJoinerItem);
          item.active = true;
          mustAdd = true;
        }
        let script = item.getComponent(UIRoomJoiner);
        let nUser = this.mNRoom.enemy[i];
        if(!nUser || !nUser.user){
          script.setBlue();
          script.doEmpty(this.mNRoom.type);
        }else{
          script.mCountDown = 30;
          script.setUserInfo(this, this.mNRoom.type, nUser, false, isFull);
        }
        if(mustAdd)this.mEnemyTeamContent.addChild(item);       
    } 
    //===//

  }


  public OnReadyStatusChangedRes(param: any) {
    UIManager.Instance.Close("UILoading");
      let response = param[0] as proto.Message.ReadyFlagChangeResponse;
      //console.log("===OnReadyStatusChanged===", response);
      if(response.roomIsReady == 1){
          UIManager.Instance.show("UILoading");
      }
      if(this && this.mMyTeamContent && this.mEnemyTeamContent) {
        for(let i = 0; i < this.mMyTeamContent.children.length; i++){
          let item = this.mMyTeamContent.children[i];
          let script = item.getComponent(UIRoomJoiner);
          if(script.mRoomUser && script.mRoomUser.userId == response.userId){
              script.doReady();
              if (this.playMode == 1 ) {  // if it is normal mode, not technique mode
                script.changeAvatar();
              }
              return;
          }
        }

        for(let i = 0; i < this.mEnemyTeamContent.children.length; i++){
          let item = this.mEnemyTeamContent.children[i];
          let script = item.getComponent(UIRoomJoiner);
          if(script.mRoomUser && script.mRoomUser.userId == response.userId){
              script.doReady();
              if (this.playMode == 1 ) {  // if it is normal mode, not technique mode 
                script.changeAvatar();
              }
              return;
          }
        }
      }
      
  }

  
   async OnBackClick() {  
    // let roomOwnerFlag: boolean = User.Instance.room.userId == User.Instance.user.id;
    UIManager.Instance.show("UILoading");
    RoomService.Instance.SendOutRoom();
  }

  

  async OnClickInvite(event: any) {
      let script = event.target.parent.getComponent(UIRoomJoiner);
      let ui = await UIManager.Instance.show("UIFollow", undefined, false) as UIFollow;
      ui.setNRoom(this.mNRoom);
      UIRoom.inviteTeamType = script.mTeamType;
  } 


  public async OnClickSend() {
    if (!this.contentEditBox.string) {
        TipsManager.Instance.showTips('AAA AAA AAAAAA.');
        return;
    }

    ChatService.Instance.SendChatIdArray(proto.Message.ChatChannel.RoomChat, this.mChatIdArray, Constant.ChatRoomType.Room_);
    this.mChatIdArray = [];
    this.contentEditBox.string = '';
  }


  public async OnClickChatTextIcon() {
      let this_ = this;
      var uiChatReWPrefab = instantiate(this.uiChatReWPrefab);
      if(uiChatReWPrefab != null){    
          var parent = find("UIRoom");
          parent.addChild(uiChatReWPrefab);
          uiChatReWPrefab.setPosition(0, 0);

          // chatReservedWords.parent = find("UIRoom");

          var script = uiChatReWPrefab.getComponent("UIChatReW") as UIChatReW;
          script.init(this.mChatString.string, this.mChatIdArray,  (chatString: string, chatIdArray: []) => {
              uiChatReWPrefab.parent = null;
              uiChatReWPrefab = null;
              this_.contentEditBox.string = '';
              for (let i = 0; i < chatIdArray.length; i++) {
                  let str = '';
                  const item = chatIdArray[i];
                  
                  if(item > this_.mChatDataList.length) {
                      str = Util.getChatContent("[" + (item - this_.mChatDataList.length) + "]", -1)
                  } else {
                      let existItem = this_.mChatDataList.filter((x)=> {
                          return x['id'] == item;
                      })
                      if(existItem.length > 0 ) str = existItem[0]['content'];
                      
                  }
                  if(this_.contentEditBox.getComponent(UITransform).contentSize.width < 250) {
                      this_.contentEditBox.string += str;
                  }
                  // this_.contentEditBox.string += str;
              }
              this_.mChatIdArray = chatIdArray;
              // this_.mChatString.string = chatString;
              // this_.mMessageIdArray = chatIdArray;
          });
      }
  }

  OnTextChangedEnded(param: any) {
      let idString = param._string;
      let tempArray: any = [];
      for (let index = 0; index < idString.length; index++) {
          const element = parseInt(idString[index]);
          if(!Number.isNaN(element)) tempArray.push(idString[index]);
      }
      this.mMessageIdArray = tempArray;
  }
  
  public async OnClickChat() {
    let uiChat = await UIManager.Instance.show("UIChat") as UIChat;
    if (uiChat) {
      let privateNum = ChatManager.Instance.GetPrivateChatMsgNum();

      if (privateNum > 0) {        
        uiChat.ChangeChatChannel(1);
      } else {        
        uiChat.ChangeChatChannel(uiChat.index);
      }
    }
  }

   private async OnZhaoJiButtonClick() {
    let roomId = User.Instance.room.roomId;
    //console.log('点击召集 roomId=' + roomId)
    let dalabaCount = ItemManager.Instance.queryCountByItemType(Constant.ItemType.DALABA);
    if (dalabaCount < 1) {
      let itemDefine = DataUtil.queryItemByType(Constant.ItemType.DALABA);
      if (itemDefine) {
        let confirmObj = await MessageItemBox.Show("购买", itemDefine);
        let this_ = this;
        EventManager.Instance.addListener(EventType.UIMessageItemBox_OnClickYes, function () {
          let count = parseInt(confirmObj.input.string);
          ItemService.Instance.SendItemBuy(3, itemDefine.ID, count);
        }, confirmObj);
        TipsManager.Instance.showTips('召集所需道具不足，请先购买!');
      }
      return;
    }
    ChatService.Instance.SendChat(proto.Message.ChatChannel.Comp, 'AAA AAAAA.', Constant.ChatChannel.Comp, undefined,
      undefined, undefined, undefined, roomId);
  }

  /**
   * 召集成功响应
   */
  private OnZhaoJiSuccess_UI() {
    TipsManager.Instance.showTips('AAAAA AAAAA.');
  }

  

  
}

