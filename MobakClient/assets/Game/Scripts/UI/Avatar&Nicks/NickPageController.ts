import { _decorator, Component, Node, instantiate, ScrollView, Vec2 } from 'cc';
import { UIManager } from '../../../../Scripts/UI/Common/UIManager';
import { User } from '../../Models/User';
import { AvatarListItem } from './AvatarListItem';
import { NickListItem } from './NickListItem';
const { ccclass, property } = _decorator;

@ccclass('NickPageController')
export class NickPageController extends Component {

    @property(ScrollView)
    public mScrollView: ScrollView;

    @property(Node)
    public mContent: Node;

    @property(Node)
    public mItem: Node;

    private mOwnNickArr: any[];

    private mK: number = 0;
    private mInfoList: any[];

    setOwnNickArr (ownNickArr: any[]) {
        this.mOwnNickArr = ownNickArr;
    }

    Init (infoList: any[], sortFunc: (a: any, b: any) => number){        
        infoList.sort(sortFunc);    
        this.mInfoList = infoList;
        this.mK = 0;
        this.doRunTimer(100);
        UIManager.Instance.Close("UILoading");
    }

    drawGroupList (k: number, context: any){
        for(let i = k; i < k + 50; i++){
            if(i < context.mInfoList.length){
                let item = instantiate(context.mItem);
                let script = item.getComponent(NickListItem);
                script.Init(context.mInfoList[i]);
                let isPurchaseOne = false;
                let ownNickNames = User.Instance.ownNicknameStr.split('/');
                for (let index = 0; index < ownNickNames.length; index++) {
                    if (context.mInfoList[i].name == ownNickNames[index]) {
                        isPurchaseOne = true;
                        break;
                    }
                }
                script.checkPurchaseMark(isPurchaseOne);
                // if(!script.mInfo.status || script.mInfo.status == 0)script.checkPurchaseMark();
                item.active = true;
                context.mContent.addChild(item);
            }else{
                break;
            }            
        }
    }

    async doRunTimer (timer: number){
        // //console.log("===doRunTimer===" + this.mK + " : " + this.mInfoList.length);
        if(this.mK >= this.mInfoList.length)return;

        let _this = this;
        setTimeout(function(){
            _this.drawGroupList(_this.mK, _this);
            _this.mK += 50;
            _this.doRunTimer(1000);
        }, timer);
    }

    

    async doSort(infoList: any[], sortFunc: (a: any, b: any) => number){        
        infoList.sort(sortFunc);
        // //console.log("===doSort in NickPage===" + JSON.stringify(infoList));
        this.refreshList(infoList);        
        UIManager.Instance.Close("UILoading");
    }

    async refreshList(infoList: any[]){
        this.mContent.removeAllChildren();
        this.mInfoList = infoList;
        this.mScrollView.scrollToPercentVertical(1, 0.1);
        this.mK = 0;
        this.doRunTimer(100);

        // console.log("this.mContent.children.length" + this.mContent.children.length);

        // this.mContent.removeAllChildren();
        // for (let i = 0; i < infoList.length; i++) {
        //     let item = instantiate(this.mItem);
        //     let script = item.getComponent(NickListItem);
        //     script.Init(infoList[i]);
        //     let isPurchaseOne = false;
        //     let ownNickNames = User.Instance.ownNicknameStr.split('/');
        //     for (let index = 0; index < ownNickNames.length; index++) {
        //         if (infoList[i].name == ownNickNames[index]) {
        //             isPurchaseOne = true;
        //             break;
        //         }
        //     }
        //     script.checkPurchaseMark(isPurchaseOne);     
        //     // if(!script.mInfo.status || script.mInfo.status == 0)script.checkPurchaseMark();
        //     item.active = true;
        //     this.mContent.addChild(item);
        // }

        // for(let i = 0; i < this.mContent.children.length; i++){
        //     let item = this.mContent.children[i];
        //     if (infoList[i] == null) continue;
        //     let script = item.getComponent(NickListItem);
        //     script.Init(infoList[i]);
        //     let isPurchaseOne = false;
        //     let ownNickNames = User.Instance.ownNicknameStr.split('/');
        //     for (let index = 0; index < ownNickNames.length; index++) {
        //         if (infoList[i].name == ownNickNames[index]) {
        //             isPurchaseOne = true;
        //             break;
        //         }
        //     }
        //     script.checkPurchaseMark(isPurchaseOne);
        //     // if (isPurchaseOne) {
        //     //     script.checkPurchaseMark(true);
        //     // } else {
        //     //     script.checkPurchaseMark(false);
        //     // }
        //     // if(!script.mInfo.status || script.mInfo.status == 0)script.checkPurchaseMark(true);
        // }
        // this.mScrollView.scrollToPercentVertical(1, 0.1);
        // UIManager.Instance.Close("UILoading");
    }

    checkPurchasedMark (id: string){
        for(let i = 0; i < this.mContent.children.length; i++){
            let script = this.mContent.children[i].getComponent(NickListItem);
            // script.checkPurchaseMark(true);
            if(script.mInfo !== undefined && script.mInfo.id == id){
                // script.mInfo.status = 0;
                script.checkPurchaseMark(true);
                script.isPurchased = true;
                if(User.Instance.ownNicknameStr.length == 0)User.Instance.ownNicknameStr = script.mInfo.name + "/";
                else User.Instance.ownNicknameStr += script.mInfo.name + "/";
                break;
            } else {
                // script.checkPurchaseMark(false);
            }          
        }
    }
}


