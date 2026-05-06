import { _decorator, Component, Node, Sprite, SpriteFrame, Button, Label, director, EventHandler } from 'cc';
import { TabButton } from './TabButton';
import { EventManager } from '../Event/EventManager';
import { EventType } from '../Event/EventType';
import { UICharacterShop } from '../../UICharacterShop/UICharacterShop';
import { TipsManager } from '../../TipsManager';
import { User } from '../../../Models/User';
import { CustomTabButton } from './CustomTabButton';
const { ccclass, property } = _decorator;

@ccclass('CustomTabView')
export class CustomTabView extends Component {

    @property([CustomTabButton])
    public tabButtons: Array<CustomTabButton> = [] as unknown as Array<CustomTabButton>;  //切换按钮节点

    @property([Node])
    public tabPages: Array<Node> = [] as unknown as Array<Node>;  //页面节点

    public owner = null as unknown as any;   //所属对象
    public isSelectedRepeatDispatch: boolean = false;  //是否重复派发选中事件

    public index: number = -1;
    public defaultIndex: number = 0;
    public canSelectTab: boolean = true;
    public canSelectTabString: string = '';

    onEnable() {
        for (let i = 0; i < this.tabButtons.length; i++) {
            this.tabButtons[i].tabView = this;
            this.tabButtons[i].tabIndex = i;
        }
        //console.log('onEnable SelectTab ' + this.defaultIndex);
        let this_ = this;
        setTimeout(function () {
            this_.SelectTab(this_.defaultIndex);
        }, 200)
    }

    public SelectTab(index: number): void {
        //房主拦截
        if (!this.canSelectTab && User.Instance.room && User.Instance.room.userId == User.Instance.user.id) {
            TipsManager.Instance.showTips(this.canSelectTabString);
            return;
        }
        let dispatchFlag: boolean = false;
        if (this.index != index) {
            this.index = index;
            // //console.log('tabButtons.length='+this.tabButtons.length)
            if(this.tabButtons){
                for (let i = 0; i < this.tabButtons.length; i++) {
                    // //console.log('SelectTab===========', this.tabButtons[i])
                    this.tabButtons[i].SelectBtn(i == index);
                    if (this.tabPages.length > 0) {
                        this.tabPages[i].active = (i == index);
                    }
                }
            }
            dispatchFlag = true;
        }

        // if (this.isSelectedRepeatDispatch || dispatchFlag) {
        //     //console.log('dispatchObj index=' + index)
        //     if (this.owner) {
        //         EventManager.Instance.dispatchObj(EventType.TabView_OnTabSelect, this.owner, index);
        //     }
        // }
    }

    public SelectTabForse(index: number): void {
        if (this.owner) {
            //console.log('SelectTabForse index=', index)
            EventManager.Instance.dispatchObj(EventType.TabView_OnTabSelect, this.owner, index);
        }
    }
}