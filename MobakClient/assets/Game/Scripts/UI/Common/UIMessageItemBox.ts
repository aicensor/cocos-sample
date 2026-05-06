
import { _decorator, Component, Node, Sprite, SpriteFrame, Button, Label, director, EditBox } from 'cc';
import { MessageBoxType } from './MessageBox';
import { EventManager } from './Event/EventManager';
import { EventType } from './Event/EventType';
import { LogUtil } from '../../Log/LogUtil';
import { Util } from '../../Utils/Util';
import { ItemDefine } from '../../Data/ItemDefine';
import { User } from '../../Models/User';
import { LoadResUtil } from '../../../../Scripts/Utils/LoadResUtil';
import { UserService } from '../../Services/UserService';
const { ccclass, property } = _decorator;

@ccclass('UIMessageItemBox')
export class UIMessageItemBox extends Component {

    @property(Label)
    public title: Label = null as unknown as Label;
    @property(Sprite)
    public itemIcon: Sprite = null as unknown as Sprite;
    @property(Label)
    public itemName: Label = null as unknown as Label;
    @property(Label)
    public itemPrice: Label = null as unknown as Label;
    @property(EditBox)
    public input: EditBox = null as unknown as EditBox;
    @property(Button)
    public ButtonAdd: Button = null as unknown as Button;
    @property(Button)
    public ButtonDec: Button = null as unknown as Button;
    @property(Node)
    public ButtonMaxAdd: Node = null as unknown as Node;
    @property(Node)
    public ButtonMax2Add: Node = null as unknown as Node;
    @property(Node)
    public ButtonMinDec: Node = null as unknown as Node;
    @property(Node)
    public ButtonMin2Dec: Node = null as unknown as Node;
    @property(Button)
    public buttonYes: Button = null as unknown as Button;
    @property(Button)
    public buttonNo: Button = null as unknown as Button;
    @property(Label)
    public buttonYesTitle: Label = null as unknown as Label;
    @property(Label)
    public buttonNoTitle: Label = null as unknown as Label;

    private itemDefine = null as unknown as ItemDefine;

    private isBag: boolean;

    start() {
    }

    public Init(title: string, itemDefine: ItemDefine, isBag: boolean): void {
        LogUtil.log('UIMessageItemBox:Init', itemDefine, isBag)
        this.isBag = isBag;
        this.itemDefine = itemDefine;
        this.title.string = title;
        this.itemIcon.spriteFrame = LoadResUtil.getPictures(itemDefine.Icon1);
        this.itemName.string = itemDefine.Name;
        let inputStr = this.input.string;
        if (!inputStr || inputStr == '0') {
            inputStr = '1';
            this.input.string = '1';
        }
        if (!isBag) {
            this.ButtonMaxAdd.active = false;
            this.ButtonMax2Add.active = false;
            this.ButtonMinDec.active = false;
            this.ButtonMin2Dec.active = false;
            this.itemPrice.string = UserService.Instance.numformat(Number(inputStr) * (itemDefine.Price));
        } else {
            this.ButtonMaxAdd.active = true;
            this.ButtonMax2Add.active = true;
            this.ButtonMinDec.active = true;
            this.ButtonMin2Dec.active = true;
            this.itemPrice.string = UserService.Instance.numformat(Number(inputStr) * (itemDefine.SellPrice));

        }
        this.buttonYesTitle.string = "AA";
        this.buttonNoTitle.string = "AA";

        Util.playOpenAni(this.node, true);
        director.getScene()?.addChild(this.node);
        // SoundManager.Instance.PlaySound(SoundDefine.SFX_Message_Info);
    }

    public OnClickAdd(): void {
        let inputStr = this.input.string;
        //console.log('OnClickAdd inputStr', inputStr)
        if (!inputStr || inputStr == '0') {
            inputStr = '1';
        }
        this.input.string = '' + (Number(inputStr) + 1);
        if (this.isBag) {
            let bagItemList = User.Instance.user.bag;
            let maxCount = 1;
            for (let i = 0; i < bagItemList.length; i++) {
                let bagItem = bagItemList[i];
                if (bagItem.type == this.itemDefine.Type) {
                    maxCount = bagItem.count;
                    break;
                }
            }
            this.input.string = '' + (Number(inputStr) + 1 > maxCount ? maxCount : Number(inputStr) + 1);
            inputStr = this.input.string;
            this.itemPrice.string = UserService.Instance.numformat(Number(inputStr) * (this.itemDefine.SellPrice));
        } else {
            inputStr = this.input.string;
            this.itemPrice.string = UserService.Instance.numformat(Number(inputStr) * (this.itemDefine.Price));
            if (Number(this.itemPrice.string) > Number(User.Instance.user.coin)) {
                this.input.string = UserService.Instance.numformat(Number(inputStr) - 1);
            }
            inputStr = this.input.string;
            this.itemPrice.string = UserService.Instance.numformat(Number(inputStr) * (this.itemDefine.Price));
        }
        // SoundManager.Instance.PlaySound(SoundDefine.SFX_UI_Confirm);
    }

    public OnClickDec(): void {
        let inputStr = this.input.string;
        //console.log('OnClickDec inputStr', inputStr)
        this.input.string = '' + (Number(inputStr) - 1 <= 0 ? 1 : Number(inputStr) - 1);
        inputStr = this.input.string;
        if (this.isBag) {
            this.itemPrice.string = UserService.Instance.numformat(Number(inputStr) * (this.itemDefine.SellPrice));
        } else {
            this.itemPrice.string = UserService.Instance.numformat(Number(inputStr) * (this.itemDefine.Price));
        }

        // SoundManager.Instance.PlaySound(SoundDefine.SFX_UI_Confirm);
    }

    public OnClickAddMax(): void {
        //console.log('OnClickAddMax')
        let inputStr = this.input.string;
        if (!inputStr || inputStr == '0') {
            inputStr = '1';
        }
        let bagItemList = User.Instance.user.bag;
        for (let i = 0; i < bagItemList.length; i++) {
            let bagItem = bagItemList[i];
            if (bagItem.type == this.itemDefine.Type) {
                this.input.string = '' + bagItem.count;
                break;
            }
        }
        inputStr = this.input.string;
        this.itemPrice.string = UserService.Instance.numformat(Number(inputStr) * (this.itemDefine.SellPrice));
        // SoundManager.Instance.PlaySound(SoundDefine.SFX_UI_Confirm);
    }

    public OnClickDecMin(): void {
        //console.log('OnClickDecMin')
        this.input.string = '1';
        let inputStr = this.input.string;
        this.itemPrice.string = UserService.Instance.numformat(Number(inputStr) * (this.itemDefine.SellPrice));
        // SoundManager.Instance.PlaySound(SoundDefine.SFX_UI_Confirm);
    }

    public OnClickYes(): void {
        // //console.log('OnClickYes')
        let inputStr = this.input.string;
        if (!inputStr || inputStr == '0') {
            inputStr = '1';
        }
        // SoundManager.Instance.PlaySound(SoundDefine.SFX_UI_Confirm);
        EventManager.Instance.dispatchObj(EventType.UIMessageItemBox_OnClickYes, this);
        this.Destroy();
    }

    public OnClickNo(): void {
        //console.log('OnClickNo' + this.uuid)
        // SoundManager.Instance.PlaySound(SoundDefine.SFX_UI_Win_Close);
        EventManager.Instance.dispatchObj(EventType.UIMessageItemBox_OnClickNo, this);
        this.Destroy();
    }

    private Destroy(): void {
        Util.playCloseAni(this.node, true);
        let this_ = this;
        setTimeout(function () {
            this_.destroy();
        }, 1000)
        EventManager.Instance.removeAll(this);
    }
}
