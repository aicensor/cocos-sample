
import { _decorator, Component, Node, Label, Button, Vec3 } from 'cc';
import { UIWindow } from '../Common/UIWindow';
import { DataManager } from '../../Managers/DataManager';
import { TipsManager } from '../TipsManager';
import { MatchService } from '../../Services/MatchService';
import { DateUtil } from '../../Utils/DateUtil';
import { EventManager } from '../Common/Event/EventManager';
import { EventType } from '../Common/Event/EventType';
const { ccclass, property } = _decorator;

@ccclass('UIMatchWait')
export class UIMatchWait extends UIWindow {

    @property(Label)
    private matchNum = null as unknown as Label;
    @property(Button)
    private cancelMatchBtn: Button = null;

    private timer = null;
    private num: number = 1;
    private startTime: number = 0;
    private posVec3 = new Vec3();

    onLoad() {
        this.posVec3.set(this.node.position);
    }

    onEnable() {
        this.startTime = Date.now();
        this.updateTime();
        let this_ = this;
        this.timer = setInterval(function () {
            this_.updateTime();
        }, 1000)
    }

    onDisable() {
        clearInterval(this.timer);
    }

    /**
     * 调整位置
     */
    public show(isCancelMatchBtnFlag: boolean, xOffset: number = 0, yOffset: number = 0) {
        this.cancelMatchBtn.node.active = isCancelMatchBtnFlag;
        let pos = this.posVec3;
        this.node.setPosition(pos.x + xOffset, pos.y + yOffset, pos.z);
    }

    private updateTime() {
        this.num = parseInt((Date.now() - this.startTime) / 1000 + '') + 1;
        this.matchNum.string = DateUtil.convertSecondsToMS(this.num);
        //匹配超时
        if (DataManager.Instance.gameConfig.MaxMatchTime <= this.num - 1) {
            clearInterval(this.timer);
            this.Close();
        }
    }

    /**
     * 点击取消匹配
     */
    OnClickCancelMatch() {
        MatchService.Instance.SendCancelMatch();
    }

    onDestroy() {
        clearInterval(this.timer);
    }


}
