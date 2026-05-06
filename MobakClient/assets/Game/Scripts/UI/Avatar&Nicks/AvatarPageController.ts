import { _decorator, Component, Node, instantiate, Layout, ScrollBar, ScrollView, Vec2 } from 'cc';
import { UIManager } from '../../../../Scripts/UI/Common/UIManager';
import { User } from '../../Models/User';
import { AvatarListItem } from './AvatarListItem';
const { ccclass, property } = _decorator;

@ccclass('AvatarPageController')
export class AvatarPageController extends Component {

    @property(ScrollView)
    public mScrollView: ScrollView;

    @property(Node)
    public mContent: Node;

    @property(Node)
    public mItem: Node;

    private mOwnAvatarArr: any[];

    private mK: number = 0;
    private mInfoList: any[];

    setOwnAvatarArr (ownAvatarArr: any[]){
        this.mOwnAvatarArr = ownAvatarArr;
    }

    Init (infoList: any[], sortFunc: (a: any, b: any) => number){        
        infoList.sort(sortFunc);    
        this.InitList(infoList);
    }

    InitList(infoList: any[]){
        this.mContent.removeAllChildren();
        this.mInfoList = infoList;
        this.mK = 0;
        this.doRunTimer(100);
        UIManager.Instance.Close("UILoading");
    }

    drawGroupList (k: number, context: any){
        for(let i = k; i < k + 30; i++){
            if(i < context.mInfoList.length){
                let item = instantiate(context.mItem);
                let script = item.getComponent(AvatarListItem);
                script.Init(context.mInfoList[i]);
                let isPurchaseOne = 0;
                let ownAvatarArr = User.Instance.ownAvatarStr.split("/");
                for(let j = 0; j < ownAvatarArr.length; j++){
                    if(script.mInfo.name == ownAvatarArr[j]){
                        isPurchaseOne = 1;
                        break;
                    }
                }
                if (isPurchaseOne) {
                    script.checkPurchaseMark();
                } else {
                    script.removePurchaseMark();
                }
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
            _this.mK += 30;
            _this.doRunTimer(1000);
        }, timer);
    }

    async doSort(infoList: any[], sortFunc: (a: any, b: any) => number){        
        infoList.sort(sortFunc);
        // console.log("===doSort in AvatarPage===" + JSON.stringify(infoList));
        this.refreshList(infoList);
        // this.mScrollView.scrollToTop();
        UIManager.Instance.Close("UILoading");
    }

    async refreshList(infoList: any[]){
        // this.mContent.removeAllChildren();
        this.mInfoList = infoList;
        this.InitList(infoList);
        
        // for(let i = 0; i < this.mContent.children.length; i++){
        //     let item = this.mContent.children[i];
        //     let script = item.getComponent(AvatarListItem);
        //     script.Init(infoList[i]);
        //     let isPurchaseOne = 0;
        //     let ownAvatarArr = User.Instance.ownAvatarStr.split("/");
        //     for(let j = 0; j < ownAvatarArr.length; j++){
        //         if(script.mInfo.name == ownAvatarArr[j]){
        //             isPurchaseOne = 1;
        //             break;
        //         }
        //     }
        //     if (isPurchaseOne) {
        //         script.checkPurchaseMark();
        //     } else {
        //         script.removePurchaseMark();
        //     }
        //     item.active = true;
        //     // this.mContent.addChild(item);
        // }
        this.mScrollView.scrollToPercentVertical(1, 0.1);
        UIManager.Instance.Close("UILoading");
    }

    checkPurchasedMark (id: string){
        this.mOwnAvatarArr.push(id);
        for(let i = 0; i < this.mContent.children.length; i++){
            let script = this.mContent.children[i].getComponent(AvatarListItem);
            if(script.mInfo.id == id){
                script.checkPurchaseMark();
                script.isPurchased = true;
                script.reduceRemains();
                if(User.Instance.ownAvatarStr.length == 0)User.Instance.ownAvatarStr = script.mInfo.name + "/";
                else User.Instance.ownAvatarStr += script.mInfo.name + "/";
                break;
            }            
        }
    }    
}


