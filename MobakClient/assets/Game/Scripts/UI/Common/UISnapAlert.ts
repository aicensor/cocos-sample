import { _decorator, Component, Node, instantiate, Label } from 'cc';
import { UIManager } from '../../../../Scripts/UI/Common/UIManager';
import { Util } from '../../Utils/Util';
import { UIMain } from '../UIMain';
import { UISnapAlertItem } from './UISnapAlertItem';
import { UIWindow } from './UIWindow';
const { ccclass, property } = _decorator;

@ccclass('UISnapAlert')
export class UISnapAlert extends UIWindow {

    @property(Node)
    private mItem: Node;

    @property(Node)
    private mContent: Node;

    // start() {

    // }

    // update(deltaTime: number) {
        
    // }

    private mContext: UIMain = null;
    
    showSnap (mode: number, request: any = null){
        if(this.mContent.children.length == 3){
            this.mContent.removeChild(this.mContent.children[0]);
        }

        let item = instantiate(this.mItem);
        let script = item.getComponent("UISnapAlertItem") as UISnapAlertItem;
        script.Init(mode, request);
        item.setPosition(0, 0);
        item.active = true;
        this.mContent.addChild(item);
        Util.playOpenAni(item, true);

        let _this = this;
        setTimeout(function(){
            _this.mContent.removeChild(item);
            item.destroy();
            if(_this.mContent.children.length == 0){
                _this.mContext.mSnapAlert = null;
                UIManager.Instance.Close("UISnapAlert");
            }
        }, 9000 + this.mContent.children.length*1000);
    }



    setContext(context: UIMain){
        this.mContext = context;
    }

}


