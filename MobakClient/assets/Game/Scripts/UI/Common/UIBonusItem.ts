import { _decorator, animation, Button, Component, Label, Node, Layout, Sprite } from 'cc';
import { ListViewItem } from './ListView/ListViewItem';
import { view, macro, UITransform, Animation } from 'cc';
import { LoadResUtil } from 'db://assets/Scripts/Utils/LoadResUtil';
import { User } from '../../Models/User';
const { ccclass, property } = _decorator;

@ccclass('UIBonusItem')
export class UIBonusItem extends ListViewItem {

    @property(Label)
    private mDate: Label = null;

    @property(Label)
    private mDate2: Label = null;

    // @property(Node)
    // private mButton: Node = null as unknown as Node;
    public animationController: animation.AnimationController;  //动画控制器
    @property(Label)
    private mCoinAmountLabel: Label = null as unknown as Label;

    @property(Node)
    private mReceiveNode: Node;


    start() {
    }

    // setItemInfo(index: number, date: string, defaultScore: number, incrementReward: number, birthDayReward:  number, holidayReward: number,  loginDays?: any, isReceived?: boolean) {
    setItemInfo(day: number, coinAmount: number) {
        this.mDate.string = day + '';
        this.mDate2.string = day != User.Instance.mMaxLoginDays ? day + 'AAAAA' : day + 'AAAAAAA';
        this.animationController = this.node.getComponent(animation.AnimationController);
        this.mCoinAmountLabel.string = coinAmount + '';

        this.mReceiveNode.active = true;
        if (day == User.Instance.loginDays) {
            if (User.Instance.alreadyGetTodayReward) {
                this.mReceiveNode.getChildByName('receiveBtn').active = false;
                this.mReceiveNode.getChildByName('doneBtn').active = true;
            } else {
                this.mReceiveNode.getChildByName('receiveBtn').active = true;
                this.mReceiveNode.getChildByName('doneBtn').active = false;
            }
        } else {
            this.mReceiveNode.getChildByName('receiveBtn').active = false;
            this.mReceiveNode.getChildByName('doneBtn').active = false;
        }
    }

    updateReceiveBtnState() {
        if (this.mDate.string == User.Instance.loginDays + '') {
            if (User.Instance.alreadyGetTodayReward) {
                this.mReceiveNode.getChildByName('receiveBtn').active = false;
                this.mReceiveNode.getChildByName('doneBtn').active = true;
            } else {
                this.mReceiveNode.getChildByName('receiveBtn').active = true;
                this.mReceiveNode.getChildByName('doneBtn').active = false;
            }
        } else {
            this.mReceiveNode.getChildByName('receiveBtn').active = false;
            this.mReceiveNode.getChildByName('doneBtn').active = false;
            console.log("===========wrong loginDays update");
        }
    }

    setLastItem() {
        this.node.getChildByName('Panel').active = false;
    }

    removeTite (date: number) { 
        this.mDate.node.parent.active = false;
        this.mDate2.string = date + "AAA\nAAAA";
        
        this.mCoinAmountLabel.string = (date-1)*User.Instance.mLoginRewardIncrement + User.Instance.mFirstLoginDayReward + "A";
    }
}


