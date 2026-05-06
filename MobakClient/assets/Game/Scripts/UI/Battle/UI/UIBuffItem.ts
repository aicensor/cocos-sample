import { _decorator, Component, Node, Sprite, Label } from 'cc';
import { Buff } from '../Models/Buff';
import { LoadResUtil } from '../../../../../Scripts/Utils/LoadResUtil';
const { ccclass, property } = _decorator;

@ccclass('UIBuffItem')
export class UIBuffItem extends Component {

    @property(Sprite)
    public icon: Sprite = null;
    // @property(Sprite)
    // public overlay:Sprite=null;
    // @property(Label)
    // public cdText:Label=null;

    private buff: Buff;

    start() {

    }

    update(deltaTime: number) {
        // if (!this.buff) return;
        // if(this.buff.time > 0)
        // {
        //     if (!this.overlay.enabled) this.overlay.enabled = true;
        //     if (!this.cdText.enabled) this.cdText.enabled = true;

        //     this.overlay.fillRange = this.buff.time / this.buff.Define.Duration;
        //     this.cdText.string = Math.ceil((this.buff.Define.Duration - this.buff.time) / 1000)+'';
        //     // //console.log('cd ='+this.cdText.string)
        // }
        // else
        // {
        //     if (this.overlay.enabled) this.overlay.enabled = false;
        //     if (this.cdText.enabled) this.cdText.enabled = false;
        // }
    }

    public SetItem(buff: Buff) {
        this.buff = buff;
        if (this.icon != null) {
            this.icon.spriteFrame = LoadResUtil.getPictures(this.buff.Define.Icon);
        }
    }
}


