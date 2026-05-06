import { _decorator, Component, Node, Sprite, Label, Color } from 'cc';
import { Creature } from '../Enities/Creature';
import { MathUtil } from '../../../Utils/MathUtil';
import { BattleGlobal } from '../Utils/BattleGlobal';
import { TeamType2 } from '../enums/TeamType2';
import { BattleManager } from '../Managers/BattleManager';
import { User } from '../../../Models/User';
import { LoadResUtil } from '../../../../../Scripts/Utils/LoadResUtil';
const { ccclass, property } = _decorator;

@ccclass('UIPlayerItem')
export class UIPlayerItem extends Component {

    @property(Sprite)
    public icon: Sprite = null;
    @property(Sprite)
    public overlay: Sprite = null;
    @property(Sprite)
    public outIcon: Sprite = null;
    @property(Label)
    public surplusTimeText: Label = null;  //复活剩余时间

    private character: Creature;
    private isMyTeam: boolean = false;   //是否友队

    start() {
    }


    onUpdate(deltaTime: number) {
        if (!this.character) return;
        if (this.character.IsDeath) {
            if (!this.overlay.enabled) this.overlay.enabled = true;
            if (!this.surplusTimeText.enabled) this.surplusTimeText.enabled = true;
            let surplusDieWaitTime = MathUtil.frameToSecond2(this.character.surplusDieWaitFrame);
            // this.overlay.fillRange = DataManager.Instance.gameConfig.dieWaitTime / surplusDieWaitTime;
            this.surplusTimeText.string = Math.ceil(surplusDieWaitTime) + '';
            // //console.log('cd ='+this.surplusTimeText.string)
            if (!this.isMyTeam) {
                this.node.active = true;
                this.setStatus(true);
            }
        }
        else {
            if (this.overlay.enabled) this.overlay.enabled = false;
            if (this.surplusTimeText.enabled) this.surplusTimeText.enabled = false;
            if (!this.isMyTeam) {
                this.node.active = false;
                this.setStatus(false);
            }
        }
        if (this.character.reqToOutRoom) {
            this.node.active = true;
            this.outIcon.node.active = true;
            this.icon.node.active = true;
        } else {
            this.outIcon.node.active = false;
        }
    }

    public async SetItem(character: Creature) {
        this.character = character;
        let sprite = this.node.getComponent(Sprite);
        sprite.color = BattleGlobal.getCreatureColor(character);    
        if (character.teamType2 == BattleManager.Instance.currentCharacter.teamType2) {  //友队
            this.isMyTeam = true;
        } else {
            this.isMyTeam = false;
        }
        if (this.icon != null) {
            this.icon.spriteFrame = LoadResUtil.getPictures(this.character.characterDefine.Avatar);
        }
        this.icon.grayscale = this.isMyTeam ? false : true;
        this.node.active = true;
        this.setStatus(true);
    }

    public setStatus(active:boolean){
        this.icon.node.active = active;
        this.overlay.node.active = active;
        this.surplusTimeText.node.active = active;
    }

}


