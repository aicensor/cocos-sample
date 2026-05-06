import { _decorator, Component, Node, Sprite, Label, Color } from 'cc';
import { UIManager } from '../../../../Scripts/UI/Common/UIManager';
import { LoadResUtil } from '../../../../Scripts/Utils/LoadResUtil';
import { User } from '../../Models/User';
import { NetConfig } from '../../Network/NetConfig';
import { UserService } from '../../Services/UserService';
import { EventManager } from '../Common/Event/EventManager';
import { EventType } from '../Common/Event/EventType';
import { MessageBox, MessageBoxType } from '../Common/MessageBox';
import { TipsManager } from '../TipsManager';
const { ccclass, property } = _decorator;

@ccclass('NickListItem')
export class NickListItem extends Component {
    
    @property(Node)
    public mNewNode: Node;   

    @property(Label)
    public mNickLabel: Label;

    @property(Label)
    public mPriceLabel: Label;

    @property(Node)
    public mPurchasedMark: Node; 

    @property(Node)
    public mPurchasedHighLight: Node; 

    public mInfo: any;

    public isPurchased: boolean;

    Init(info: any){
        if (info == null) return;        
        this.mInfo = info;
        this.mPriceLabel.string = UserService.Instance.numformat((info?.price || -1));
        this.mPriceLabel.color = (!info.priceType)?new Color(255, 255, 255):new Color(31, 84, 255);
        this.mNickLabel.string = info.name;

        this.node.children[1].children[0].children[0].children[0].active = (!info.priceType);
        this.node.children[1].children[0].children[0].children[1].active = (info.priceType && info.priceType == 1);

        if(info.isNew && info.isNew == 1)this.mNewNode.active = true;
        else this.mNewNode.active = false;
    }

    async OnClickNick (){
        console.log("this.mInfo.name", this.mInfo.name);
        if(User.Instance.ownNicknameStr.indexOf(this.mInfo.name + "/") >= 0){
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
            UserService.Instance.SendBuyNickRequest(_this.mInfo.id);
        }, confirmObj);
        
    }

    async checkPurchaseMark (toogle:boolean = true){
        this.mPurchasedMark.active = toogle;
        this.mPurchasedHighLight.active = toogle;
        // if(!toogle) {
        //     this.mPurchasedMark.active = false;
        // } else {
        //     this.mPurchasedMark.active = true;
        // }
    }
}


