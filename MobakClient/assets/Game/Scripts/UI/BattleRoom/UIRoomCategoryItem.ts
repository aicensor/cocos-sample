import { _decorator, Button, Color, Component, Input, Label, Node, Sprite } from 'cc';
import { LoadResUtil } from 'db://assets/Scripts/Utils/LoadResUtil';
import { ListViewItem } from '../Common/ListView/ListViewItem';
const { ccclass, property } = _decorator;

@ccclass('UIRoomCategoryItem')
export class UIRoomCategoryItem extends ListViewItem {
    @property(Label)
    private mTitle: Label = null as unknown as Label;

    public mPrefabName: string = 'UIRoomCategoryItem' as unknown as string;

    // start() {
        
    // }

    // update(deltaTime: number) {
        
    // }

    public init(title: string, count: number) {
        this.mTitle.string = title;
        // this.node.children[2].active = (count > 0);
    }

    onEnable() {
        this.node.on(Input.EventType.TOUCH_END, this.onTouchEnd2, this);
    }

    private onTouchEnd2(touch: Touch) {
        this.OnPointerClick();
    }

    // public onSelected(selected: boolean): void {
    //     //console.log('OnRoomCategoryItem======' + selected)
    //     if (selected) {  //
    //         // Todo...
    //         this.mBgSprite.spriteFrame = LoadResUtil.getPictures('button1');
    //         this.mPlayerCount.color = new Color(0, 0, 0);
    //     } else {
    //         this.mBgSprite.spriteFrame = LoadResUtil.getPictures('bg_room_category_item');
    //         this.mPlayerCount.color = new Color(251, 241, 209);
    //     }
    // }

    // setItemInfo(index: number, players: number) {
    //     this.mJoinCount.string = 100* index + "";
    //     this.mPlayerCount.string = players + "AA";
        
    //     if ( index == 0) {
    //         this.onSelected(true);
    //         this.OnPointerClick();
    //     }
    //     this.mRoomId = index + 1;
    // }
}


