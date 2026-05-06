
import { _decorator, Component, Node, Label, Sprite, SpriteFrame, Input } from 'cc';
import { ChatUserVo } from '../../Vo/ChatUserVo';
import { ListViewItem } from '../Common/ListView/ListViewItem';
import { DataManager } from '../../Managers/DataManager';
import { EventManager } from '../Common/Event/EventManager';
import { EventType } from '../Common/Event/EventType';
import { ChatManager } from '../../Managers/ChatManager';
import { UICharacterDetail } from '../UICharacterDetail/UICharacterDetail';
import { FollowManager } from '../../Managers/FollowManager';
import { LoadResUtil } from '../../../../Scripts/Utils/LoadResUtil';
import { UIManager } from '../../../../Scripts/UI/Common/UIManager';
import { UserService } from '../../Services/UserService';
const { ccclass, property } = _decorator;

@ccclass('UIChatUserItem')
export class UIChatUserItem extends ListViewItem {
  @property(Sprite)
  public avatarSprite = null as unknown as Sprite;
  @property(Label)
  public levelLabel = null as unknown as Label;
  @property(Label)
  public nickNameLabel = null as unknown as Label;
  @property(Node)
  public onLineLabel = null as unknown as Node;
  @property(Node)
  public offLineLabel = null as unknown as Node;
  @property(Node)
  public followLabel = null as unknown as Node;
  @property(Node)
  public redPoint = null as unknown as Node;

  public chatUserVo = null as unknown as ChatUserVo;

  @property(SpriteFrame)
  public selectBgSpriteFrame = null as unknown as SpriteFrame;
  @property(SpriteFrame)
  public normalBgSpriteFrame = null as unknown as SpriteFrame;
  @property(SpriteFrame)
  private nodeBgSprite: Sprite = null as unknown as Sprite;
  public index: number = 0;

  onLoad() {
    this.node.on(Input.EventType.TOUCH_END, this.OnPointerClick, this);
    this.avatarSprite.node.on(Input.EventType.TOUCH_END, this.avatarClick, this);
  }

  start() {
    this.nodeBgSprite = this.node.getComponent(Sprite) as Sprite;
    EventManager.Instance.addListener(EventType.OnChangeRedNum, this.OnChangeRedNum, this);
    this.OnChangeRedNum();
  }

  public onSelected(selected: boolean): void {
    if (this.nodeBgSprite) {
      this.nodeBgSprite.spriteFrame = selected ? this.selectBgSpriteFrame : this.normalBgSpriteFrame;
    }
  }

  public async SetItemInfo(chatUserVo: ChatUserVo, selected: boolean = false, index: number) {

    this.index = index;
    if (!chatUserVo) {
      return;
    }
    chatUserVo.status = FollowManager.Instance.getUserStatus(chatUserVo.userId);
    //console.log('OnUserStatusChange SetItemInfo', chatUserVo.userId, chatUserVo.nickName, chatUserVo.status);
    this.chatUserVo = chatUserVo;
    if(chatUserVo.avatar == "avatar_male" || chatUserVo.avatar == "avatar_female"){
        this.avatarSprite.spriteFrame = LoadResUtil.getPictures(chatUserVo.avatar);
    }else{
        UserService.Instance.downloadImage("avatar", chatUserVo.avatar, this.avatarSprite);
    }
    // this.avatarSprite.spriteFrame = LoadResUtil.getPictures(DataManager.Instance.characters[chatUserVo.cCharacterId].Avatar);
    this.levelLabel.string = '' + chatUserVo.level +"A";
    this.nickNameLabel.string = chatUserVo.nickName;
    this.onLineLabel.active = chatUserVo.status == 0;
    this.offLineLabel.active = chatUserVo.status == 1;
    this.followLabel.active = chatUserVo.status == 2;

    if (selected) {
      this.redPoint.active = false;
      this.OnPointerClick(true);
    }
  }

  /**
   * 消息数量改变
   */
  private OnChangeRedNum() {
    if(!this.chatUserVo){
      this.redPoint.active = false;
      return;
    }
    let userMsgNum = ChatManager.Instance.privateUserNum.get(this.chatUserVo.userId) || 0;
    this.redPoint.active = userMsgNum > 0;
  }

  /**
   * 头像点击
   */
  private async avatarClick() {
    //console.log('avatarClick')
    let uiCharacterDetail = await UIManager.Instance.show("UICharacterDetail") as UICharacterDetail;
    if (uiCharacterDetail) {
      uiCharacterDetail.SendCharacterDetail(this.chatUserVo.userId, this.chatUserVo.userId);
    }
  }

  onDestroy() {
    //console.log('UIChatUserItem onDestroy')
    EventManager.Instance.removeAll(this);
  }
}
