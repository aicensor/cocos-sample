import { _decorator, Component, Node, Prefab, Label, Sprite, SpriteFrame, RichText } from 'cc';
const { ccclass, property } = _decorator;
import proto from '../../../../Proto/proto.js';
import { DataManager } from '../../../Managers/DataManager';
import { UIBattleChat } from './../UIBattleChat';
import { User } from '../../../Models/User';
import { BattleGlobal } from './../Utils/BattleGlobal';
import { BattleMode } from './../enums/BattleMode';
import { EventManager } from '../../Common/Event/EventManager';
import { EventType } from '../../Common/Event/EventType';

@ccclass('UIQuickMessageItem')
export class UIQuickMessageItem extends Component{
    
    @property(Label)
    public contentLabel:Label=null;

    private mId: number = -1;
    private uiBattleChat:UIBattleChat;

    start() {
        this.node.on(Node.EventType.TOUCH_END, this.onClick, this);
    }

    private onClick(){
        this.uiBattleChat.sendMsg(this.mId);
        EventManager.Instance.dispatch(EventType.OnClickQuickMessage);
    }
    
    public SetItemInfo(msg:String,  index:number, uiBattleChat:UIBattleChat){
        console.log("UIQuickMessageItem.msg", msg);
        this.contentLabel.string = msg['content'];
        this.mId = msg['id'];
        this.uiBattleChat = uiBattleChat;
    }

    onDestroy() {
        this.node.off(Node.EventType.TOUCH_END, this.onClick, this);
    }
   
}