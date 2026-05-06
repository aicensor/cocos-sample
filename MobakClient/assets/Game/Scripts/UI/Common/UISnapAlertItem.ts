import { _decorator, Component, Node, Sprite, Label } from 'cc';
import { RoomService } from '../../Services/RoomService';
import { UserService } from '../../Services/UserService';
const { ccclass, property } = _decorator;

@ccclass('UISnapAlertItem')
export class UISnapAlertItem extends Component {
    @property(Sprite)
    private mAvatarSprite: Sprite;

    @property(Label)
    private mMessageLabel: Label;
    @property(Label)
    private mUserId: Label

    private mRequest: any;

    Init (mode: number, request: any = null) {
        this.node.children[0].active = (mode == 0);
        this.node.children[1].active = (mode == 1);

        this.mRequest = request;
        if(request != null){
            let roomType = RoomService.Instance.getRoomType(request.roomTypeId);
            let message = request.fromNickName + "AAA " + request.roomId + "AA(" + roomType.roomPrice + "A," + roomType.playerNum + "AA)AA AAA AAAAAAA.";
            this.mMessageLabel.string = message;
            UserService.Instance.drawAvatar(request.fromAvatar, this.mAvatarSprite);
            this.mUserId.string = request.fromNickName;
        }
    }

    OnClockAccept (){
        RoomService.Instance.SendInviteResponse(true, this.mRequest);
    }

    OnClickCancel (){
        this.node.active = false;
        RoomService.Instance.SendInviteResponse(false, this.mRequest);
    }
}


