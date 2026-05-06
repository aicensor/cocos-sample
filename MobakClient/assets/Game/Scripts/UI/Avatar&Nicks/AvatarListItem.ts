import { _decorator, Component, Node, Sprite, Label, Color, LabelOutline } from 'cc';
import { UIManager } from '../../../../Scripts/UI/Common/UIManager';
import { LoadResUtil } from '../../../../Scripts/Utils/LoadResUtil';
import { User } from '../../Models/User';
import { UserService } from '../../Services/UserService';
import { EventManager } from '../Common/Event/EventManager';
import { EventType } from '../Common/Event/EventType';
import { MessageBox, MessageBoxType } from '../Common/MessageBox';
import { TipsManager } from '../TipsManager';
const { ccclass, property } = _decorator;

@ccclass('AvatarListItem')
export class AvatarListItem extends Component {
    
    @property(Sprite)
    public mAvatarSprite: Sprite;

    @property(Node)
    public mNewNode: Node;

    @property(Label)
    public mPriceLabel: Label;

    @property(Label)
    public mRemainsLabel: Label;

    @property(Node)
    public mPurchasedMark: Node;

    @property(Node)
    public mPurchasedHighlight: Node;
    
    @property(Node)
    public lockImg: Node;

    public mInfo: any;

    public isPurchased: boolean;

    Init(info: any){
        this.mInfo = info;
        this.mPriceLabel.string = info.price?UserService.Instance.numformat(info.price):"0";
        // this.mPriceLabel.color = (!info.priceType)?new Color(255, 184, 0):new Color(116, 149, 255);
        if(info.remain == undefined) info.remain = 0;
        this.mRemainsLabel.string = info.remain?info.remain:"AA";
        if (this.mRemainsLabel.string == '0') {
            this.mRemainsLabel.string = 'AA';
        }
        UserService.Instance.downloadImage("avatar", info.name, this.mAvatarSprite);
        
        this.node.getChildByName('Price').getChildByName('goldIcon').active = (!info.priceType);
        this.node.getChildByName('Price').getChildByName('diamondIcon').active = (info.priceType && info.priceType == 1);
        // this.node.children[1].children[0].active = (!info.priceType);
        // this.node.children[1].children[1].active = (info.priceType && info.priceType == 1);

        if(info.isNew && info.isNew == 1)this.mNewNode.active = true;
        else this.mNewNode.active = false;

    }

    async OnClickAvatar (){
        if(User.Instance.ownAvatarStr.indexOf(this.mInfo.name + "/") >= 0){
            TipsManager.Instance.showTips("AA AAAAAAA.");      
            return;
        }

        let message = "AA AAAAAAA.\n" + (this.mInfo.priceType?"AA ":"AA ") + UserService.Instance.numformat(this.mInfo.price) + "AA AAAAA.";
        let _this = this;
        let confirmObj = await MessageBox.Show(message , "", MessageBoxType.Confirm);
        EventManager.Instance.addListener(EventType.UIMessageBox_OnClickYes, function () {        
            if((_this.mInfo.priceType && User.Instance.user.diamond < _this.mInfo.price) || (User.Instance.user.coin < _this.mInfo.price)){
                TipsManager.Instance.showTips((_this.mInfo.priceType?"AA":"AA") + "A AAAAA. AAA AAAA AA AAAAAA.");
                return;
            }
            UIManager.Instance.show("UILoading");
            UserService.Instance.SendBuyAvatarRequest(_this.mInfo.id);
        }, confirmObj);
        
    }

    checkPurchaseMark (){
        this.mPurchasedMark.active = true;
        this.mNewNode.active = false;
        // this.mAvatarSprite.grayscale = true;
        this.lockImg.active = false;
        // this.mPurchasedHighlight.active = true;
        // this.node.getChildByName("Price").getChildByName("goldIcon").getComponent(Sprite).grayscale = true;
        // this.node.getChildByName("Price").getChildByName("diamondIcon").getComponent(Sprite).grayscale = true;
        // this.node.getChildByName("Remains").getChildByName("icon").getComponent(Sprite).grayscale = true;
        this.mPriceLabel.color = new Color(150, 150, 150);
        this.mRemainsLabel.color = new Color(150, 150, 150);

    }

    async removePurchaseMark() {
        this.mPurchasedMark.active = false;
        this.mAvatarSprite.grayscale = false;
        this.lockImg.active = true;
        // this.mPurchasedHighlight.active = false;
        // this.node.getChildByName("Price").getChildByName("goldIcon").getComponent(Sprite).grayscale = false;
        // this.node.getChildByName("Price").getChildByName("diamondIcon").getComponent(Sprite).grayscale = false;
        // this.node.getChildByName("Remains").getChildByName("icon").getComponent(Sprite).grayscale = false;
        this.mPriceLabel.color = new Color(255, 255, 255);
        this.mRemainsLabel.color = new Color(255, 255, 255);

    }

    async reduceRemains() {
        let remains = parseInt(this.mInfo.remain);
        remains --;
        if(remains < 0)remains = 0;
        if(remains == undefined) remains = 0;
        this.mInfo.remain = "" + remains;
        this.mRemainsLabel.string = this.mInfo.remain == '0' ? 'AA' : this.mInfo.remain;
    }
}


