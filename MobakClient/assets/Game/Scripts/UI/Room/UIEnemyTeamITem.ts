import { _decorator, Component, find, Label, Node, Sprite } from 'cc';
import { LoadResUtil } from 'db://assets/Scripts/Utils/LoadResUtil';
import { DataManager } from '../../Managers/DataManager';
import { RoomService } from '../../Services/RoomService';
const { ccclass, property } = _decorator;

@ccclass('UIEnemyTeamITem')
export class UIEnemyTeamITem extends Component {
    @property(Sprite)
    private mUserAvatarSprite: Sprite = null as unknown as Sprite;
    @property(Node)
    private mUserId: Node = null as unknown as Node;
    @property(Node)
    private mUserLvl: Node = null as unknown as Node;

    @property(Node)
    private mReadyBtn: Node = null as unknown as Node;

    @property(Node)
    private mReadyStatusSprite: Node = null as unknown as Node;
    public isReady: boolean = false;

    start() {

    }

    update(deltaTime: number) {
        
    }

    public setItemInfo(info: any) {
        let readyButton = find('ready', this.node);
        let readyStatusSprite = find('statusSprite', this.node);
        if ( info !== undefined) {
            this.mUserAvatarSprite.spriteFrame = LoadResUtil.getPictures(DataManager.Instance.characters[info.user.character?.cid].Avatar);
        
            this.mUserId.getChildByName('Label').getComponent(Label).string = info.user['nickname'];
            this.mUserId.active = true;

            this.mUserLvl.getChildByName('Label').getComponent(Label).string = info.user.character.level + 'A';
            this.mUserLvl.active = true;
            if( info.isReady !== undefined ) {
                if (info.isReady) {
                    readyButton.active = false;
                    readyStatusSprite.active = true;
                } else {
                    readyButton.active = true;
                    readyStatusSprite.active = false;
                }
            } else {
                readyButton.active = true;
                readyStatusSprite.active = false;
            }
        }
    }

    public readyStatusChage() {
        this.isReady = true;
        RoomService.Instance.SendReadyStatus(true);
    }

}


