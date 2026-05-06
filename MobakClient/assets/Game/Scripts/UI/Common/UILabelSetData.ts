import { _decorator, Component, Node, Sprite, Label, SpriteFrame, RichText } from 'cc';
import { EventManager } from './Event/EventManager';
import { EventType } from './Event/EventType';
const { ccclass, property } = _decorator;


@ccclass('UILabelSetData')
export class UILabelSetData extends Component {

    onLoad() {
        //console.log('UILabelSetData onLoad')
        EventManager.Instance.addListener(EventType.OnNodeTipsManagerSetData, this.setData, this);
    }


    public setData(param:any){
        param = param[0];
        let msg = param[0];
        //console.log('UILabelSetData setData msg='+msg)
        let richText = this.getComponent(RichText);
        if(richText){
            richText.string = msg;
        }
        let label = this.getComponent(Label);
        if(label){
            label.string = msg;
        }
    }

}