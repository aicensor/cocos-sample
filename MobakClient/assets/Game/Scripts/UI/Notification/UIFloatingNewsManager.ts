import { _decorator, Component, Node, sys, instantiate } from 'cc';
import { UIFloatingNewsItem } from './UIFloatingNewsItem';
import { User } from '../../Models/User';
const { ccclass, property } = _decorator;

/*
    @Author: kky1106
    @Created At: 2025.11.2
    @Description: AAA AAAAAAAAA
*/  

@ccclass('UIFloatingNewsManager')
export class UIFloatingNewsManager extends Component {
    private mDT: number = 0;
    public mIsInited: boolean;

    @property(Node)
    public mNotificationItem: Node;

    private mCandidates: any[];

    start() {
        // //console.log("===UIFloatingNewsManager start===");

    }

    public Init (notiArr: []){
        this.mCandidates = [];
        this.node.removeAllChildren();
        for(var i = 0; i < notiArr.length; i++){
            let noti = notiArr[i];
            // //console.log("===Noti Init===" + i + " : " + noti["subTitle"] + " : " + noti["startTime"] + " : " + noti["interval"]);
            if(noti["startTime"] > 0){
                this.addNotification(noti);
            }
        }
        this.mIsInited = true;
    }
    
    public addNotification (noti: any){
        if(User.Instance.getServerTime(sys.now()) > noti["startTime"]){
            this.addNotificationItem(noti);
        }else{
            this.mCandidates.push(noti);
        }
    }

    private addNotificationItem (noti: any){
        let item = instantiate(this.mNotificationItem);
        let script = item.getComponent(UIFloatingNewsItem);
        script.Init(noti);
        this.node.addChild(item);
    }

    update(deltaTime: number) {
        this.mDT += deltaTime;       
        
        if(this.mIsInited && this.mDT > 2){
            this.mDT = 0;
            // //console.log("===UIFloatingNewsManager update===");
            let willRemoves = [];
            for(var i = 0; i < this.node.children.length; i++){
                let item = this.node.children[i];
                let prevNewsItem = this.node.children[this.getPrevIndex(i)];
                let script = item.getComponent(UIFloatingNewsItem);
                let prevScript = prevNewsItem.getComponent(UIFloatingNewsItem);

                if(!script.isMoving()){
                    if((!prevScript.isMoving() || prevScript.isRevealAll())){
                        script.setMoving(true);
                    }else if(script.isEnd()){
                        willRemoves.push(item);
                    }
                }
            }

            for(var i = 0; i < willRemoves.length; i++) {
                this.node.removeChild(willRemoves[i]);
            }
        }

    }

    private checkCandidates() {
        for(var i = 0; i < this.mCandidates.length; i++){
            let noti = this.mCandidates[i];
            if(User.Instance.getServerTime(sys.now()) > noti["startTime"]){
                this.addNotificationItem(noti);
            }
        }
    }

    private getPrevIndex(index:number){
        if(index == 0)return this.node.children.length-1;
        return index-1;
    }

    private getNextIndex(index:number){
        if(index == this.node.children.length - 1)return 0;
        return index + 1;
    }
}


