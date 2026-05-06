import { _decorator, Button, Component, Input, instantiate, Label, Node, Sprite, SpriteFrame } from 'cc';
import { LoadResUtil } from 'db://assets/Scripts/Utils/LoadResUtil';
import { DataManager } from '../../Managers/DataManager';
import { UIManager } from 'db://assets/Scripts/UI/Common/UIManager';
import { UIRoom } from '../Room/UIRoom';
import { ListViewItem } from '../Common/ListView/ListViewItem';
import { EventManager } from '../Common/Event/EventManager';
import { EventType } from '../Common/Event/EventType';
import { UserService } from '../../Services/UserService';
import { MatchService } from '../../Services/MatchService';
import { User } from '../../Models/User';
import { MessageBox } from '../Common/MessageBox';
import { TipsManager } from '../TipsManager';
const { ccclass, property } = _decorator;
/**
 * Author: Vincent Valentine
 * Created At: 2025/10/18
 * Description: This is used for control the ui invitation room category item in the main page.
 */
@ccclass('UIBattleRoomItem')
export class UIBattleRoomItem extends Component {
    
    @property(Label)
    public mJoinCount: Label = null as unknown as Label;

    @property(Sprite)
    public mPriceFrame: Sprite = null as unknown as Sprite;

    @property(Sprite)
    public mTrainSprite: Sprite = null as unknown as Sprite;

    private mRoomPrice: number = null as unknown as number;

    private mRoomTypeId: number = null as unknown as number;

    private spriteFrameString: string = null as unknown as string;

    private mPlayerNum: number = null as unknown as number;

    @property(Node)
    private mPersonNode: Node  = null as unknown as Node;

    public init(roomType: any) {
        this.mPlayerNum = roomType.playerNum;
        this.setItemInfo(roomType);
    }

    setItemInfo(roomType: any) {
        this.mRoomTypeId = roomType.id;
        this.mRoomPrice = roomType.roomPrice;
        
        if(roomType.roomPrice == 0){
            this.node.getChildByName('priceSprite').getComponent(Sprite).enabled = false;
            this.node.getComponent(Sprite).spriteFrame = LoadResUtil.getPictures("trainingBg");
            this.node.getChildByName('inviteBtn').getComponent(Button).enabled = false;
            this.node.getChildByName('inviteBtn').getComponent(Sprite).enabled = false;
            this.node.getChildByName('inviteBtn').getChildByName('Label').getComponent(Label).enabled = false;
            this.mJoinCount.enabled = false;
        } else if(roomType.iconPath.length > 0){
            UserService.Instance.downloadImage("roomscore", roomType.iconPath, this.mPriceFrame);{}
        }
        this.node.getChildByName('progress').getChildByName('Layout').removeAllChildren();
        if(roomType.roomPrice !== 0) {
            for (let i = 0; i < roomType.playerNum; i++) {
                let item = instantiate(this.mPersonNode);
                item.active = true;
                let parent = this.node.getChildByName('progress').getChildByName('Layout');
                parent.addChild(item);
            }
        }

        this.mJoinCount.string = UserService.Instance.numformat(roomType.cnt) + 'A';
        
    }

     // Added by kky1106
    private async onClickRoomType(event: any, matchType: number){
        if(this.mRoomPrice == 0){
            MatchService.Instance.SendStartMatch(this.mRoomTypeId, 1);
        }else{
            if( Number(User.Instance.user.coin) < this.mRoomPrice ) {
                TipsManager.Instance.showTips('AAA AAAAA.');
            } else {
                /*
                    matchType = 1:AAA
                    matchType = 0:AAA
                */
                MatchService.Instance.SendStartMatch(this.mRoomTypeId, matchType);            
            }            
        }
    }

    // added by vincent at 30/10/2025
    // private async onClickInviteTeamStart() {
    //     if( Number(User.Instance.user.coin) < this.mRoomPrice ) {
    //         TipsManager.Instance.showTips('AAA AAAAA.');
    //     } else {
    //         MatchService.Instance.SendStartMatch(this.mRoomTypeId, 2);
    //         let uiRoom = await UIManager.Instance.show("UIRoom", undefined, false) as UIRoom;
    //         await uiRoom.show(this.mRoomTypeId, this.mRoomPrice, this.mPlayerNum,  this.spriteFrameString, true);
    //     }
    // }   
    // ---end
}


