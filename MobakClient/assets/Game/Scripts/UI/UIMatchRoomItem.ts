import { _decorator, Component, instantiate, Label, Layout, Node, Sprite } from 'cc';
import { ListViewItem } from './Common/ListView/ListViewItem';
import { UIUserItem } from './UIUserItem';
import { LoadResUtil } from 'db://assets/Scripts/Utils/LoadResUtil';
import { UserService } from '../Services/UserService';
import { BattleGlobal } from './Battle/Utils/BattleGlobal';
const { ccclass, property } = _decorator;
/**
 * @Author vincent valentine
 * @description match item.
 */
@ccclass('UIMatchRoomItem')
export class UIMatchRoomItem extends ListViewItem {

    @property(Node)
    private matchViewerList = null as unknown as Node;

    @property(Node)
    private userItem = null as unknown as Node;

    @property(Sprite)
    private priceSprite = null as unknown as Sprite;

    private mUserList: any = [];

    private roomTypeId: number = -1;

    private userId: number = -1;

    start() {

    }

    update(deltaTime: number) {
        
    }

    SetItemInfo(param: any, index:number) {

    }

    public init(param: any) {
        this.matchViewerList.removeAllChildren();
        console.log("UIMatchRoomItem.param", param);

        this.roomTypeId = param.roomId;

        if(param.priceIconPath !== undefined && param.priceIconPath.length  > 0) {
            UserService.Instance.downloadImage("roomscore", param.priceIconPath, this.priceSprite);
        } else {
            LoadResUtil.getPictures('icon_room_train');
        }


        let tempArray = [];
        tempArray = param.my;
        this.userId = param.my[0].userId;
        this.mUserList = [...tempArray, ...param.enemy];
        for (let i = 0; i < this.mUserList.length; i++) {
            let item = instantiate(this.userItem);
            item.active = true;
            item.getComponent(UIUserItem).init(this.mUserList[i]);
            item.setScale(1 + (10-this.mUserList.length)*0.03, 1 + (10-this.mUserList.length)*0.03, 1 + (10-this.mUserList.length)*0.03);
            item.getChildByName("name").getComponent(Label).fontSize = (10 - this.mUserList.length)*1.7;
            this.matchViewerList.addChild(item);
        }

        if(this.mUserList.length > 4) 
        {
            let pos  = this.matchViewerList.getPosition();
            // pos.y += 30;
            this.matchViewerList.setPosition(pos.x, pos.y + 43);
        }
        // reset the padding according to the count list.
        this.matchViewerList.getComponent(Layout).spacingX = (10 - this.mUserList.length)*5;
    }


    // click event when user clicks the item to watch the match.
    OnClickItem() {
        console.log("UIMatchRoomItem.click: {roomTypeId}", this.roomTypeId);
        BattleGlobal.targetLiveUserId = this.userId;
        if(this.roomTypeId) {
            UserService.Instance.OnMatchViewRequest(this.roomTypeId);
        }
    }
}


