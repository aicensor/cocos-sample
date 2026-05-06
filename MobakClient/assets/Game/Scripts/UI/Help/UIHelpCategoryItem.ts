import { _decorator, Color, Component, Input, Label, Node, Sprite, sys } from 'cc';
import { ListViewItem } from '../Common/ListView/ListViewItem';
import { LoadResUtil } from 'db://assets/Scripts/Utils/LoadResUtil';
import { UserService } from '../../Services/UserService';
import { User } from '../../Models/User';
import { Constant } from 'db://assets/Scripts/Utils/Constant';
import { EventManager } from '../Common/Event/EventManager';
import { EventType } from '../Common/Event/EventType';
import { UILoading } from '../Common/UILoading';
import { UIManager } from 'db://assets/Scripts/UI/Common/UIManager';
const { ccclass, property } = _decorator;

@ccclass('UIHelpCategoryItem')
export class UIHelpCategoryItem extends ListViewItem {
    @property(Sprite)
    private mBgSprite: Sprite = null as unknown as Sprite;

    @property(Label)
    private mTitle: Label = null as unknown as Label;

    public mRoomId: number = 1 as unknown as number;

    public mPrefabName: string = 'UIHelpCategoryItem' as unknown as string;

    public itemInfo: any = null;


    start() {

    }

    update(deltaTime: number) {
        
    }

    onEnable() {
        this.node.on(Input.EventType.TOUCH_END, this.onTouchEnd2, this);
    }

    private onTouchEnd2(touch: Touch) {
        this.OnPointerClick();
    }

    public onSelected(selected: boolean): void {
        if (selected) {  //
            // Todo...
            this.mBgSprite.spriteFrame = LoadResUtil.getPictures('button1');
            this.mTitle.color = new Color(0, 0, 0);
        } else {
            this.mBgSprite.spriteFrame = LoadResUtil.getPictures('unSelectTab');
            this.mTitle.color = new Color(251, 241, 209);
        }
    }

    public setItemInfo(item: any, index: number) {
        if(item) this.mTitle.string = item + "";
        if(index == 0) this.OnPointerClick(true);
    }

    OnItemClick(event: any) {
        UIManager.Instance.show("UILoading");
        let item = null;
        let title = event.target.getChildByName('title').getComponent(Label).string;
        let helpData = sys.localStorage.getItem(Constant.KEY_HELP);
        let helpDataList = [];
        if(helpData != null) helpDataList = JSON.parse(helpData);
        if(helpDataList) {
            item = helpDataList.find((i) => {
                return i.name == title;
            })

            if(item) {
                EventManager.Instance.dispatch(EventType.OnDownloadHelpImg, item.url);
            }
            
        }
    }
}


