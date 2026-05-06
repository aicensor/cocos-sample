
import { _decorator, Component, Node, Label, Sprite, RichText, Layout, UITransform, Input } from 'cc';
import proto from '../../../Proto/proto.js';
import { User } from '../../Models/User';
import { DataManager } from '../../Managers/DataManager';
import { UICharacterDetail } from '../UICharacterDetail/UICharacterDetail';
import { Util } from '../../Utils/Util';
import { RoomService } from '../../Services/RoomService';
import { log } from 'cc';
import { UserService } from '../../Services/UserService';
import { UIHistoryRecord } from '../HistoryRecord/UIHistoryRecord';
import { LoadResUtil } from '../../../../Scripts/Utils/LoadResUtil';
import { UIManager } from '../../../../Scripts/UI/Common/UIManager';
import { LocalStorageUtil } from '../../Utils/LocalStorageUtil';

const { ccclass, property } = _decorator;

@ccclass('UIOtherMyUserItem')
export class UIOtherMyUserItem extends Component {

    @property(Sprite)
    public avatarSprite = null as unknown as Sprite;
    @property(Label)
    public levelLabel = null as unknown as Label;
    @property(Label)
    public nickNameLabel = null as unknown as Label;
    @property(RichText)
    public contentRichText = null as unknown as RichText;  //弹幕内容
    @property(Node)
    public zhaoJiNode: Node = null;  //房间召集
    @property(Node)
    public bubbleNode: Node = null;  //弹幕
    @property(RichText)
    public zhaoJiContentRichText: RichText = null  //召集内容
    @property(Node)
    public zhaoJiSprite: Node = null;  //房间召集背景
    private chatMessage = null as unknown as proto.Message.IChatMessage;
    private userId: number;

    start() {
        this.avatarSprite.node.on(Input.EventType.TOUCH_END, this.avatarClick, this);
    }

    public async SetItemInfo(chatMessage: proto.Message.IChatMessage, enterFontCount: number) {
        console.log("UIOtherMyUserItem.chatMessage", chatMessage);
        this.chatMessage = chatMessage;
        if (chatMessage.fromCCharacterId) {
            this.userId = chatMessage.fromId;
            this.levelLabel.string = '' + chatMessage.fromLevel + "A";
            this.nickNameLabel.string = chatMessage.fromName;
            if(chatMessage.fromAvatar == "avatar_male" || chatMessage.fromAvatar == "avatar_female")this.avatarSprite.spriteFrame = LoadResUtil.getPictures(chatMessage.fromAvatar);
            else UserService.Instance.downloadImage("avatar", chatMessage.fromAvatar, this.avatarSprite);
            // if (chatMessage.fromAvatar) {
            //     // this.avatarSprite.spriteFrame = LoadResUtil.getPictures(DataManager.Instance.characters[chatMessage.fromCCharacterId].Avatar);
            //     // this.avatarSprite.spriteFrame = LoadResUtil.getPictures(User.Instance.user.avatar);
            //     UserService.Instance.downloadImage("avatar", chatMessage.fromAvatar, this.avatarSprite);
            //     // LoadResUtil.getAndSetRemoteImage(chatMessage.fromAvatar, this.avatarSprite);
            // } else {
            //     UserService.Instance.downloadImage("avatar", User.Instance.user.avatar, this.avatarSprite);
            //     // this.avatarSprite.spriteFrame = LoadResUtil.getPictures(DataManager.Instance.characters[chatMessage.fromCCharacterId].Avatar);
            // }

        } else if (chatMessage.toCCharacterId) {
            this.userId = chatMessage.toId;
            this.levelLabel.string = '' + chatMessage.toLevel + "A";
            this.nickNameLabel.string = chatMessage.toName;

            if(chatMessage.toAvatar == "avatar_male" || chatMessage.toAvatar == "avatar_female")this.avatarSprite.spriteFrame = LoadResUtil.getPictures(chatMessage.toAvatar);
            else UserService.Instance.downloadImage("avatar", chatMessage.toAvatar, this.avatarSprite);


            // if (chatMessage.toAvatar) {
            //     this.avatarSprite.spriteFrame = LoadResUtil.getPictures(DataManager.Instance.characters[chatMessage.toCCharacterId].Avatar);
            //     LoadResUtil.getAndSetRemoteImage(chatMessage.toAvatar, this.avatarSprite);
            // } else {
            //     this.avatarSprite.spriteFrame = LoadResUtil.getPictures(DataManager.Instance.characters[chatMessage.toCCharacterId].Avatar);
            // }
        }
        if (chatMessage.zjRoomId > 0) {  //房间召集
            this.zhaoJiNode.active = true;
            this.bubbleNode.active = false;
            this.zhaoJiContentRichText.string = chatMessage.msg;

            //动态计算聊天item高度
            let offset: number = -20;
            // let bubbleLayout: Layout = this.zhaoJiSprite.getComponent(Layout);  //弹幕布局组件
            // bubbleLayout.updateLayout();
            let bubbleUt: UITransform = this.zhaoJiSprite.getComponent(UITransform);  //弹幕变换组件
            let itemUt = this.node.parent.getComponent(UITransform);  //item
            itemUt.height = this.zhaoJiSprite.position.y + bubbleUt.height + offset;  //更新item高度
            // console.warn(chatMessage.msg+'==='+itemUt.height)
        } else { //弹幕
            if (this.zhaoJiNode) {
                this.zhaoJiNode.active = false;
            }
            this.bubbleNode.active = true;
            let userId = this.chatMessage.recordUserId;
            if (userId && userId > 0) {
                enterFontCount = -1;
            }
            var chatData = LocalStorageUtil.GetItem(LocalStorageUtil.CHAT_LIST);
            var chatDataList = [];
            var chatItemArray = [];
            if(chatData != null)chatDataList = JSON.parse(chatData);
            for (let index = 0; index < chatDataList.length; index++) {
                const item = chatDataList[index];
                chatItemArray.push(item);
            }
            let chatString = '';
            if (typeof chatMessage.msg !== 'string') {
                for (let index = 0; index < chatMessage.msg.length; index++) {
                    let str:any = [];
                    const item = chatMessage.msg[index];
                    if( item > chatDataList.length ) {
                        chatString += Util.getChatContent("[" + (item - chatDataList.length) + "]", enterFontCount)
                    } else {
                        str = chatItemArray.filter((x)=> {
                            return x['id'] == item;
                        })
                        if(str.length > 0) chatString += str[0]['content'] + "  ";
                    }
                    
                    
                }
            } else {
                chatString = chatMessage.msg + "";
            }
            let tempArray = chatMessage.msg?.filter((item)=> {
                return item >= chatDataList.length
            });

            
            this.contentRichText.string = Util.getChatContent(chatString, enterFontCount);
            // for (let k = 0; k < tempArray.length; k++) {
            //     const element = tempArray[k];
            //     this.contentRichText.string += Util.getChatContent("[" + (element - chatDataList.length) + "]", enterFontCount);
            // }
            // this.contentRichText.string = Util.getChatContent(chatString, enterFontCount);

            //动态计算聊天item高度
            let offset: number = 20;
            let bubbleLayout: Layout = this.bubbleNode.getComponents(Layout)[1];  //弹幕布局组件
            bubbleLayout.updateLayout();
            let bubbleUt: UITransform = this.bubbleNode.getComponent(UITransform);  //弹幕变换组件
            let itemUt = this.node.parent.getComponent(UITransform);  //item
            itemUt.height = this.bubbleNode.position.y + bubbleUt.height + offset;  //更新item高度
            // console.warn(chatMessage.msg+'==='+itemUt.height)
        }
    }

    /**
     * 头像点击
     */
    private async avatarClick() {
        //console.log('avatarClick')
        let uiCharacterDetail = await UIManager.Instance.show("UICharacterDetail") as UICharacterDetail;
        if (uiCharacterDetail) {
            uiCharacterDetail.SendCharacterDetail(this.userId, 0);
        }
    }

    /**
     * 加入房间点击
     */
    private joinRoomClick() {
        let zjRoomId = this.chatMessage.zjRoomId;
        //console.log('加入房间点击 = ' + zjRoomId)
        if (User.Instance.room && zjRoomId == User.Instance.room.roomId) {
            UIManager.Instance.Close("UIChat");
            UIManager.Instance.show("UIRoom");
        } else {
            RoomService.Instance.SendAddRoomRequest(zjRoomId);
        }
    }

    private async onQueryHistoryRecord() {
        let userId = this.chatMessage.recordUserId;
        if (userId && userId > 0) {
            //console.log('查看战绩点击 = ' + userId)
            let uiHistoryRecord = await UIManager.Instance.show("UIHistoryRecord") as UIHistoryRecord;
            UserService.Instance.SendQueryHistoryRecordList(userId);
        }
    }
}
