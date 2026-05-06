import { _decorator, Component, Node, Label, UITransform, sys, Layout } from 'cc';
import { User } from '../../Models/User';
const { ccclass, property } = _decorator;

/*
    @Author: kky1106
    @Created At: 2025.11.2
    @Description: AAA AAAAAA
*/    
@ccclass('UIFloatingNewsItem')
export class UIFloatingNewsItem extends Component {
    private mDT: number = 0;
    private mWidth = 0;
    private mDuration: number = 0;
    private mDistance: number = 0;
    private mStartPos = 0;
    private mIsMoving = false;

    @property(Node)
    public mNewIcon: Node;

    @property(Label)
    public mContentLabel: Label;

    private mNoti: any;

    private mEndtime: number;

    start() {        
    }

    Init (noti: any) {
        this.mNoti = noti;
        this.mNewIcon.active = this.mNoti["interval"] > 0;
        this.mContentLabel.string = this.mNoti["subTitle"];
        
        this.mEndtime = this.mNoti["startTime"] + this.mNoti["interval"] * 3600 * 1000;

        this.node.getComponent(Layout).updateLayout();
        
        this.mWidth = 16*this.mContentLabel.string.length + (this.mNewIcon.active?35:0);
        this.mDistance = 1377 + this.mWidth;
        this.mDuration = this.mDistance/10;    
        this.mStartPos = this.node.getPosition().x;

        // //console.log("===UIFloatingNewsItem start===" + this.mWidth + " : " + this.mDuration);
    }

    update(deltaTime: number) {
        // this.mDT += deltaTime;       
        
        // if(this.mDT > 0.3){
        //     this.mDT = 0;
        //     //console.log("===UIFloatingNewsItem update===");
        // }

        if(this.mIsMoving){
            this.node.setPosition(this.node.getPosition().x - 1, this.node.getPosition().y);
            if(Math.abs(this.node.getPosition().x - this.mStartPos) >= this.mDistance){
                this.node.setPosition(this.mStartPos, this.node.getPosition().y);
                this.mIsMoving = false;
            }
        }
        
    }

    public isMoving(){
        return this.mIsMoving;
    }

    public setMoving(moving:boolean){
        this.mIsMoving = moving;
    }

    public isRevealAll() {
        let endPos = this.node.getPosition().x + this.mWidth;
        if(endPos < this.mStartPos)return true;
        return false;
    }

    public isEnd(){
        let nowTime = User.Instance.getServerTime(sys.now());
        if(nowTime > this.mEndtime)return true;
    }
}


