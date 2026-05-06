import { _decorator, Node, tween, Button, Label, Sprite, Color } from 'cc';
import { UIWindow } from '../Common/UIWindow';
import { NetClient } from '../../Network/NetClient';
import { EventManager } from '../Common/Event/EventManager';
import { EventType } from '../Common/Event/EventType';
import proto from '../../../Proto/proto.js'
import { Util } from '../../Utils/Util';
import { DataManager } from '../../Managers/DataManager';
import { UIShowItem } from '../UIShowItem';
import { User } from '../../Models/User';
import { TipsManager } from '../TipsManager';
import { sys } from 'cc';
import { SoundDefine } from '../../../../Scripts/Sound/SoundDefine';
import { SoundManager } from '../../../../Scripts/Sound/SoundManager';
import { UIManager } from '../../../../Scripts/UI/Common/UIManager';
import { Constant } from '../../../../Scripts/Utils/Constant';
import { LoadResUtil } from '../../../../Scripts/Utils/LoadResUtil';
import AdManager from '../../../../Scripts/Platform/Sdk/AdManager';
import { UserService } from '../../Services/UserService';
const { ccclass, property } = _decorator;

@ccclass('UIDraw')
export class UIDraw extends UIWindow {
    @property(Node)
    public items: Node[] = [];//8个item 
    @property(Node)
    public arrow: Node = null; // 箭头节点
    @property(Label)
    public leftNum: Label = null; // 剩余数量
    @property(Node)
    public btnDraw: Node = null; // 抽奖按钮节点
    @property(Node)
    public btnVideoDraw: Node = null; // 看视频抽奖按钮节点

    private rotateDuration: number = 5; // 旋转持续时间（秒）
    private rotateCircle: number = 5; // 旋转几圈
    private awardList: string[] = []; // 奖品列表


    onEnable() {
        //显示道具列表
        this.onShowItemInfo();
        //已抽奖的数据置灰
        this.setItemGrayed();
        //验证抽奖剩余次数
        this.onCheckCount();
        //监听抽奖响应
        EventManager.Instance.addListener(EventType.OnDrawResponse, this.OnDrawResponse, this)

        this.enableBtnDraw(User.Instance.drawIndexList.length == 0);
    }

    enableBtnDraw (enabled: boolean){
        if(enabled){
            this.btnDraw.getComponent(Sprite).grayscale = false;
            this.btnDraw.getComponent(Button).interactable = true;
            this.btnDraw.children[0].getComponent(Label).color = new Color(0, 0, 0);
        }else{
            this.btnDraw.getComponent(Sprite).grayscale = true;
            this.btnDraw.getComponent(Button).interactable = false;
            this.btnDraw.children[0].getComponent(Label).color = new Color(163, 163, 163);
        }
    }

    start() {
        
    }


    // 显示数据
    private async onShowItemInfo() {
        let drawList = DataManager.Instance.gameConfig["DrawList"];
        this.awardList = drawList.split("|");
        for (let i = 0; i < this.awardList.length; i++) {
            const [key, value] = this.awardList[i].split(":");
            if (DataManager.Instance.items[key] == undefined) {
                console.log("=====undefined item icon2 id is : {} key is : {}", i, key);
            } else {
                let picture = LoadResUtil.getPictures(DataManager.Instance.items[key].Icon2) != undefined ? LoadResUtil.getPictures(DataManager.Instance.items[key].Icon2) : LoadResUtil.getPictures(DataManager.Instance.items[key].Icon);
                this.items[i].getChildByName("Sprite").getComponent(Sprite).spriteFrame = picture;
                this.items[i].getChildByName("Label").getComponent(Label).string = 'x' + UserService.Instance.numformat(parseInt(value));//${DataManager.Instance.items[key].Name}x${value}
            }
            
        }
    }


    //中奖道具置灰
    private setItemGrayed(): void {
        let leftCount = 1;
        for (let i = 0; i < this.items.length; i++) {
            if (User.Instance.drawIndexList.indexOf(i) !== -1) {
                this.items[i].getChildByName("Sprite").getComponent(Sprite).grayscale = true
                // this.items[i].getChildByName("Sprite-Get").active = true;
                leftCount--;
            }
        }
        // this.leftNum.string = User.Instance.drawIndexList.length + '/1';
    }


    //验证抽奖是否大于5次
    private onCheckCount(): void {
        // if (User.Instance.drawIndexList.length >= 1) {            
        //     // this.checkOfShow(this.btnDraw);            
        //     this.checkOfShow(this.btnVideoDraw);
        //     return
        // }

        this.leftNum.string = User.Instance.drawIndexList.length + '/1';
        this.enableBtnDraw(User.Instance.drawIndexList.length == 0);
    }

    //抽奖按钮显示或禁用
    private checkOfShow(btn: Node): void {
        btn.getComponent(Sprite).grayscale = true;
    }


    //普通抽奖
    private onDrawButtonClick(): void {
        // if (User.Instance.drawIndexList.length >= 1) {
        //     TipsManager.Instance.showTips("");
        //     return;
        // }
        this.btnDraw.getComponent(Button).interactable = false;
        if(User.Instance.drawIndexList.length !== 0) {
            TipsManager.Instance.showTips("AA AAA AA AAAAAAA.");
            return;
        } 

        let message = new proto.Message.NetMessage();
        message.Request = { drawReq: {} };
        NetClient.Instance.SendMessage(message);
    }


    //看视频抽奖
    private onDrawVideoButtonClick(): void {
        if (User.Instance.drawIndexList.length >= 5) {
            return;
        }

        AdManager.Instance.ShowRewardedVideoAd(() => {
            let message = new proto.Message.NetMessage();
            message.Request = {
                drawReq: {
                    isDouble: true
                }
            };
            NetClient.Instance.SendMessage(message);
            if (!AdManager.Instance.isdebug) {
                if (sys.platform == Constant.BYTEDANCE_MINI_GAME) {
                    // SoundManager.Instance.PlayMusic(SoundDefine.Music_Douyin);
                } else {
                    // SoundManager.Instance.PlayMusic(SoundDefine.Music_Game);
                }
            }
        }, () => { });
    }


    //抽奖奖品数据响应
    private OnDrawResponse(param: any): void {
        let response = param[0];
        User.Instance.drawIndexList = response?.drawIndexList ?? [];
        let index = User.Instance.drawIndexList[User.Instance.drawIndexList.length - 1];
        //console.log('OnDrawResponse:', index, User.Instance.drawIndexList);
        if (index >= 0 && index <= 7) {
            this.onStartDraw(index, response.isDouble);
        }
    }


    //开始抽奖动画
    private onStartDraw(targetIndex: number = 0, isDouble: boolean): void {
        //console.log("===onStartDraw===");
        this.arrow.active = true;
        this.arrow.angle = -45; // 将箭头角度设置为-45度 因为指定的是第一个箭头的位置
        //先锁定按钮不可用
        // this.btnDraw.getComponent(Button).enabled = false;
        // this.btnVideoDraw.getComponent(Button).enabled = false;

        const totalRotation = 360 * this.rotateCircle; // 设置旋转的总圈数， 代表圈数
        const itemAngle = 45; // 计算每个item之间的角度差
        const targetAngle = -targetIndex * itemAngle - totalRotation; // 计算目标角度（加上总旋转角度）- totalRotation是顺时针转动 + totalRotation是逆时针转动
        // 使用缓动函数 https://easings.net/
        tween(this.arrow)
            .by(this.rotateDuration, { angle: targetAngle }, { easing: 'quintOut' })
            .call(() => {
                this.setItemGrayed();
                this.onShowItem(targetIndex, isDouble);
                this.onCheckCount();
                this.arrow.active = false;
            })
            .start();

        //恢复按钮可用
        // this.btnDraw.getComponent(Button).enabled = true;
        // this.btnVideoDraw.getComponent(Button).enabled = false;
    }


    //打开道具显示页面
    private async onShowItem(index: number, isDouble: boolean) {
        await UIManager.Instance.show("UIShowItem");
        for (let i = 0; i < this.awardList.length; i++) {
            let pair = this.awardList[i];
            const [key, value] = pair.split(":");
            if (i == index) {
                let uiShowItem = await UIManager.Instance.show("UIShowItem") as UIShowItem;
                if (uiShowItem) {
                    uiShowItem.SetItemInfo(parseInt(key), isDouble ? parseInt(value) * 2 : parseInt(value));
                }
            }
        }
    }

}


