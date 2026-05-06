import { ListViewItem } from "../Common/ListView/ListViewItem";

import { _decorator, Component, Node, Prefab, Label, Sprite, SpriteFrame, Button, Input, Color, System } from 'cc';
import { UIWindow } from '../Common/UIWindow';
import { User } from '../../Models/User';
import proto from '../../../Proto/proto.js';
import { EventManager } from "../Common/Event/EventManager";
import { ListView } from "../Common/ListView/ListView";
import { DataManager } from "../../Managers/DataManager";
import { UIFollow } from "./UIFollow";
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
import { EventType } from "../Common/Event/EventType";
import { UIChat } from "../Chat/UIChat";
import { ChatManager } from "../../Managers/ChatManager";
import { UIManager } from "../../../../Scripts/UI/Common/UIManager";
import { Constant } from "../../../../Scripts/Utils/Constant";
import { LoadResUtil } from "../../../../Scripts/Utils/LoadResUtil";
import { Loading } from "../Common/Loading";
import { UILoading } from "../Common/UILoading";
const { ccclass, property } = _decorator;

@ccclass('UIFollowItem')
export class UIFollowItem extends ListViewItem {

  @property(Sprite)
  public imgSprite = null as unknown as Sprite;
  @property(Label)
  public nickNameLabel = null as unknown as Label;
  @property(Label)
  public statusLabel = null as unknown as Label;
  @property(Label)
  public levelLabel = null as unknown as Label;
  @property(Node)
  public inviteButton = null as unknown as Node;
  @property(Node)
  public chatButton = null as unknown as Node;
  @property(Node)
  public cancelFollowButton = null as unknown as Node;
  @property(Node)
  public followButton = null as unknown as Node;
  @property(Node)
  public redPoint = null as unknown as Node;


  @property(Node)
  public mAcceptButton = null as unknown as Node;

  @property(Node)
  public mRejectButton = null as unknown as Node;


  private index: number = 0;

  public user: proto.Message.NUser = null as unknown as proto.Message.NUser;

  // added by vincent. this param is the parent's property.
  private mRoomTypeId: number = null as unknown as number;

  public startTime: number = Date.now();
  onLoad() {
    if (this.index == 0) {
      //console.log('onLoad index=' + this.index)
    }
    // this.node.on(Input.EventType.TOUCH_END, this.onClick, this);   // blocked by iro
    EventManager.Instance.addListener(EventType.OnFollowRes_UI, this.OnFollowRes_UI, this);
    // EventManager.Instance.addListener(EventType.OnChangeRedNum, this.OnChangeRedNum, this);
    // this.OnChangeRedNum();
  }

  public async onClick() {   
    let uiCharacterDetail = await UIManager.Instance.show("UICharacterDetail") as UICharacterDetail;
    if (uiCharacterDetail) {
      // uiCharacterDetail.showCharacterInfoPanel();
      uiCharacterDetail.SendCharacterDetail(this.user.id, -1);  // modified by iro
    }    
  }

  public async SetItemInfo(user: proto.Message.NUser) {
    //console.log("UIFollowItem.SetItemInfo: {user}", user);
    if (!user) {
      return;
    }
    this.user = user;
    
    if (user.avatar) {
      if(user.avatar == "avatar_male" || user.avatar == "avatar_female")this.imgSprite.spriteFrame = LoadResUtil.getPictures(user.avatar);
      else UserService.Instance.downloadImage("avatar", user.avatar, this.imgSprite);
    }

    this.nickNameLabel.string = user.nickname;
    if (user.status) {
      if (user.userStatus == proto.Message.UserStatus.Normal) {
        this.statusLabel.string = 'AA';
        this.statusLabel.color = new Color(30, 255, 0);
      } else if (user.userStatus == proto.Message.UserStatus.Game) {
        let roomType = RoomService.Instance.getRoomType(user.roomTypeId);
        if (roomType?.roomPrice == 0) {
          this.statusLabel.string = 'AAA(' + roomType?.playerNum + "A," + 'AAA)';
        } else {
          this.statusLabel.string = 'AAA(' + roomType?.playerNum + "A," + roomType?.roomPrice + "A," + user.roomId + "AA)";
        }
        this.statusLabel.color = new Color(255, 240, 0);
      } else if (user.userStatus == proto.Message.UserStatus.Room) {
        let roomType = RoomService.Instance.getRoomType(user.roomTypeId);
        if (roomType?.roomPrice == 0) {
          this.statusLabel.string = 'AAA(' + roomType?.playerNum + "A," + 'AAA)';
        } else {
          this.statusLabel.string = 'AAA(' + roomType?.playerNum + "A," + roomType?.roomPrice + "A," + user.roomId + "AA)";
        }
        this.statusLabel.color = new Color(0, 224, 255);
      } else {
        this.statusLabel.string = 'AA';
        this.statusLabel.color = new Color(30, 255, 0);
      }
    } else {
      this.statusLabel.string = 'AAA';
      this.statusLabel.color = new Color(174, 174, 174);
    }

    // if ( roomTypeId ) {
    //   this.mRoomTypeId = roomTypeId;
    // }


    this.levelLabel.string = user.userLevel + "A";
    this.cancelFollowButton.active = false;
    this.followButton.active = false;
    this.chatButton.active = false;
    this.inviteButton.active = false;
    

    // if (isRoom) {
    //   this.inviteButton.active = user.status;
    // } else if (isTuiJian) {
    //   // Blocked by kky1106
    //   // this.cancelFollowButton.active = user.isFollow;
    //   // this.followButton.active = !user.isFollow;
    //   // ---end

    //   // Added by kky1106
    //   this.cancelFollowButton.active = false;
    //   this.followButton.active = true;
    //   // ---end
    // } else {
    //   // this.chatButton.active = true;  // Blocked by kky1106

    //   // Added by kky1106
    //   this.cancelFollowButton.active = true;
    //   this.followButton.active = false;
    //   // ---end
    // }

  }

  /**
   * 消息数量改变
   */
  private OnChangeRedNum() {
    if (!this.user) {
      this.redPoint.active = false;
      return;
    }
    let userMsgNum = ChatManager.Instance.privateUserNum.get(this.user.id) || 0;
    this.redPoint.active = userMsgNum > 0;
  }

  // /**
  //    * 邀请点击
  //    */
  // OnInviteClick() {    
  //   RoomService.Instance.SendInviteRequest(this.user.id, this.user.nickname, UIRoom.inviteTeamType, this.mRoomTypeId);
  // }

  /**
   * 点击关注
   */
  public async OnClickFollow() {
    let currentMilliseconds = Date.now();
    let interval = currentMilliseconds - this.startTime;
    console.log("===vincent: interval===", interval);
    if( interval/1000 > 5) {
      FollowManager.Instance.SendFollow(this.user.id, true);
      this.startTime = currentMilliseconds;
    } else {
      TipsManager.Instance.showTips("5AA AAA AAAA AAAA.");
    }
    
  };

  /**
  * 点击取消关注
  */
  public async OnClickCancelFollow() {
    FollowManager.Instance.SendFollow(this.user.id, false);
  }

  /**
  * 关注/取消关注响应
  */
  private OnFollowRes_UI(param: any) {
    let response = param[0] as proto.Message.FollowResponse;
    if (response.result == Constant.Result.Success) {
      // this.cancelFollowButton.active = FollowManager.Instance.isFollow;
      // this.followButton.active = !FollowManager.Instance.isFollow;
      FollowManager.Instance.OnUserFollowChange(response.user as proto.Message.NUser);
    }
  }

  /**
   * 点击私聊聊天
   */
  public async OnClickChat() {
    let uiChat = await UIManager.Instance.show("UIChat") as UIChat;
    if (uiChat) {
      uiChat.ChangeChatChannel(1, this.user);
      // UIManager.Instance.Close("UIFollow");
    }
  }

  onDestroy() {
    //console.log('onDestroy')
    EventManager.Instance.removeAll(this);
  }

  public onClickAccept() {
    UserService.Instance.SendFollowAccept(User.Instance.user.id, this.user.id, true);
  }

  public onClickReject(){
    UserService.Instance.SendFollowAccept(User.Instance.user.id, this.user.id, false);
  }

}