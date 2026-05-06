import { _decorator, Component, Node, Label, Button } from 'cc';
import { UIWindow } from '../Common/UIWindow';
import { DataManager } from '../../Managers/DataManager';
import { TipsManager } from '../TipsManager';
import { MatchService } from '../../Services/MatchService';
import { NetConfig } from '../../Network/NetConfig';
const { ccclass, property } = _decorator;

@ccclass('UINetReconnect')
export class UINetReconnect extends UIWindow {


    @property(Label)
    private contentLabel:Label = null;

    start () {
      
    }

    /**
     * 设置内容
     * @param reconnectCount 重连次数
     */
    public SetContent(reconnectCount:number){
        this.contentLabel.string = "AAAA("+reconnectCount+'/'+NetConfig.maxReconnectCount+")";
    }

    public SetContentAll(str: string) {
        this.contentLabel.string = str;
    }

    onDestroy(){

    }
}