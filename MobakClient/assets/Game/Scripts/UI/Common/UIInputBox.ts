
import { _decorator, Component, Node, Sprite, SpriteFrame, Button, Label, director, EditBox, sys } from 'cc';
import { MessageBoxType } from './MessageBox';
import { EventManager } from './Event/EventManager';
import { EventType } from './Event/EventType';
import { LogUtil } from '../../Log/LogUtil';
import { Util } from '../../Utils/Util';
import { WxGame } from '../../Platform/WxGame';
import { DouYingGame } from '../../Platform/DouYinGame';
import { qqGame } from '../../Platform/qqGame';
import { Constant } from '../../../../Scripts/Utils/Constant';
import { User } from '../../Models/User';
import { UIManager } from '../../../../Scripts/UI/Common/UIManager';
const { ccclass, property } = _decorator;

@ccclass('UIInputBox')
export class UIInputBox extends Component {

    @property(Label)
    public title: Label = null as unknown as Label;
    @property(Label)
    public tips: Label = null as unknown as Label;
    @property(Label)
    public message: Label = null as unknown as Label;
    @property(Button)
    public buttonYes: Button = null as unknown as Button;
    @property(Button)
    public buttonName: Button = null as unknown as Button;  //同步平台按钮
    @property(Label)
    public buttonNameLabel: Label = null as unknown as Label;
    @property(EditBox)
    public input: EditBox = null as unknown as EditBox;
    @property(Label)
    public buttonYesTitle: Label = null as unknown as Label;

    public emptyTips: string = null as unknown as string;

    start() {
    }

    public Init(title: string, message: string, btnOK: string = "", btnCancel: string = "", emptyTips: string = "", isShowSyncBtn: boolean = false): void {
        LogUtil.log('UIInputBox:Init')
        if (title) this.title.string = title;
        this.message.string = message;
        this.tips.string = '';
        this.emptyTips = emptyTips;

        if (Constant.isQQ || sys.platform == Constant.WECHAT_GAME || sys.platform == Constant.BYTEDANCE_MINI_GAME) {
            if (isShowSyncBtn && sys.platform == Constant.WECHAT_GAME) {
                this.buttonNameLabel.string = '同步微信';
            }
            this.buttonName.node.active = true;
            this.buttonYes.node.active = true;
        } else {
            this.buttonName.node.active = false;
            this.buttonYes.node.active = true;
        }

        Util.playOpenAni(this.node, true);
        director.getScene()?.addChild(this.node);
    }

    public OnClickYes(): void {
        // //console.log('OnClickYes')
        this.tips.string = "";
        let inputStr = this.input.string;
        if (!inputStr && inputStr != '0') {
            this.tips.string = this.emptyTips;
            return;
        }

        // SoundManager.Instance.PlaySound(SoundDefine.SFX_UI_Confirm);
        let tips = EventManager.Instance.dispatchObj(EventType.UIInputBox_OnClickYes, this, inputStr);
        //console.log('tips=' + tips)
        if (tips && tips != 'close') {
            this.tips.string = tips;
            return;
        }
        if (tips == 'close') {
            this.Destroy();
        }
    }

    public OnClickNo(): void {
        //console.log('OnClickNo')
        // SoundManager.Instance.PlaySound(SoundDefine.SFX_UI_Win_Close);
        EventManager.Instance.dispatchObj(EventType.UIInputBox_OnClickNo, this);
        this.Destroy();
    }

    /**
   * 点击同步平台名字
   */
    public OnPlatFormNameButtonClick() {
        if (Constant.isQQ) {
            qqGame.getqqNameAvatar();
        } else if (sys.platform == Constant.WECHAT_GAME) {
            WxGame.getWxNameAvatar();
        } else if (sys.platform == Constant.BYTEDANCE_MINI_GAME) {
            DouYingGame.getDouyingNameAvatar();
        }
    }

    public Close(): void {
        this.Destroy();
    }

    private Destroy(): void {
        Util.playCloseAni(this.node, true);
        director.getScene()?.removeChild(this.node);
        this.destroy();
        EventManager.Instance.removeAll(this);
        if (User.Instance.user.newGuild == 0) {
            UIManager.Instance.show("UINewGuide"); // Blocked by kky1106
        }
    }
}
