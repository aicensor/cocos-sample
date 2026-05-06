
import { _decorator, Component, Node, Sprite, SpriteFrame, Button, Label, director, EditBox } from 'cc';
import { MessageBoxType } from './MessageBox';
import { EventManager } from './Event/EventManager';
import { EventType } from './Event/EventType';
import { LogUtil } from '../../Log/LogUtil';
import { Util } from '../../Utils/Util';
import { ItemDefine } from '../../Data/ItemDefine';
import { User } from '../../Models/User';
import { TipsManager } from '../TipsManager';
import { LoadResUtil } from '../../../../Scripts/Utils/LoadResUtil';
const { ccclass, property } = _decorator;

@ccclass('UIShangJiaItemBox')
export class UIShangJiaItemBox extends Component {

    @property(Label)
    public title: Label = null as unknown as Label;
    @property(Sprite)
    public itemIcon: Sprite = null as unknown as Sprite;
    @property(Label)
    public itemName: Label = null as unknown as Label;
    @property(EditBox)
    public inputCount: EditBox = null;  //数量
    @property(EditBox)
    public onePriceInput: EditBox = null;  //一口价
    @property(EditBox)
    public biddingPriceInput: EditBox = null;  //起拍价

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
        
    start() {
    }

    public Init(title: string, itemDefine: ItemDefine): void {
        LogUtil.log('UIMessageItemBox:Init', itemDefine)
        this.itemDefine = itemDefine;
        this.title.string = title;
        this.itemIcon.spriteFrame = LoadResUtil.getPictures(itemDefine.Icon1);
        this.itemName.string = itemDefine.Name;
        let inputStr = this.inputCount.string;
        if (!inputStr || inputStr == '0') {
            inputStr = '1';
            this.inputCount.string = '1';
        }
        this.buttonYesTitle.string = "AA";
        this.buttonNoTitle.string = "AA";

        Util.playOpenAni(this.node, true);
        director.getScene()?.addChild(this.node);
        // SoundManager.Instance.PlaySound(SoundDefine.SFX_Message_Info);
        this.setJyPrice();  //设置建议价格
    }

    /**
     * 设置建议价格
     * 一口价建议就是商店价格*数量
     * 起拍价建议就是销售价格*数量
     */
    private setJyPrice(){
        let price = this.itemDefine.Price;
        let inputStr = this.inputCount.string;
        let count:number = 0;
        if (!inputStr || inputStr == '0') {
            count = 1;
        }else{
            count = Number(inputStr);
        }
        this.onePriceInput.string = (price * count) + '';
        let biddingPrice = (this.itemDefine.SellPrice * count);
        this.biddingPriceInput.string =  biddingPrice + '';
    }

    public OnClickAdd(): void {
        //console.log('OnClickAdd')
        let inputStr = this.inputCount.string;
        if (!inputStr || Number(inputStr) <= 0) {
            inputStr = '1';
        }else{
            let maxCount = this.getMaxItemCount();
            let currentCount = (Number(inputStr) + 1);
            if(currentCount > maxCount){
                currentCount = maxCount;
            }
            inputStr = '' + currentCount;
        }
        this.inputCount.string = inputStr;
        // SoundManager.Instance.PlaySound(SoundDefine.SFX_UI_Confirm);
        this.setJyPrice();  //设置建议价格
    }

    public OnClickDec(): void {
        //console.log('OnClickDec')
        let inputStr = this.inputCount.string;
        if (!inputStr || Number(inputStr) <= 1) {
            inputStr = '1';
        }else{
            inputStr = '' + (Number(inputStr) - 1);
        }
        this.inputCount.string = inputStr;
        // SoundManager.Instance.PlaySound(SoundDefine.SFX_UI_Confirm);
        this.setJyPrice();  //设置建议价格
    }

    public OnClickAddMax(): void {
        //console.log('OnClickAddMax')
        let inputStr = this.inputCount.string;
        if (!inputStr || inputStr == '0') {
            inputStr = '1';
        }
        this.inputCount.string = '' + this.getMaxItemCount();
        // SoundManager.Instance.PlaySound(SoundDefine.SFX_UI_Confirm);
        this.setJyPrice();  //设置建议价格
    }

    /**
     * 获取商品最大数量
     * @returns 
     */
    private getMaxItemCount():number{
        let bagItemList = User.Instance.user.bag;
        if(bagItemList){
            for (let i = 0; i < bagItemList.length; i++) {
                let bagItem = bagItemList[i];
                if (bagItem.type == this.itemDefine.Type) {
                   return bagItem.count;
                }
            }
        }
        return 1;
    }

    public OnClickDecMin(): void {
        //console.log('OnClickDecMin')
        this.inputCount.string = '1';
        // SoundManager.Instance.PlaySound(SoundDefine.SFX_UI_Confirm);
        this.setJyPrice();  //设置建议价格
    }

    public OnClickYes(): void {
        // //console.log('OnClickYes')
        let inputStr = this.inputCount.string;
        if (!inputStr || inputStr == '0') {
            inputStr = '1';
        }
        let onePriceStr = this.onePriceInput.string;
        let biddingPriceStr = this.biddingPriceInput.string;

        // SoundManager.Instance.PlaySound(SoundDefine.SFX_UI_Confirm);
        let tips = EventManager.Instance.dispatchObj(EventType.UIMessageItemBox_OnClickYes, this, inputStr, onePriceStr, biddingPriceStr);
        if(tips){
            TipsManager.Instance.showTips(tips);
        }else{
            this.Destroy();
        }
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
