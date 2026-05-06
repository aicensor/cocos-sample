import { _decorator, Component, Node, Sprite, Label, SpriteFrame, Color } from 'cc';
import { BattleManager } from '../Managers/BattleManager';
import { UIGameOver } from '../UIGameOver';
import { LookRecordType } from '../enums/LookRecordType';
import { TeamType2 } from '../enums/TeamType2';
import { BattleGlobal } from '../Utils/BattleGlobal';
import { BattleSoundTipsManager } from '../Managers/BattleSoundTipsManager';
import { User } from '../../../Models/User';
import { SoundDefine } from '../../../../../Scripts/Sound/SoundDefine';
import { UIManager } from '../../../../../Scripts/UI/Common/UIManager';
const { ccclass, property } = _decorator;

@ccclass('UIGameEnd')
export class UIGameEnd extends Component {

    @property(Sprite) 
    public victoryImg:Sprite=null;    //图片

    @property(Sprite) 
    public loseImg:Sprite=null;    //图片

    @property(Label)
    public label:Label=null;  //文本

    @property(Sprite)
    public labelSprite:Sprite=null;  //文本

    @property([SpriteFrame]) 
    public spriteFrameArr:Array<SpriteFrame>=[];    //图片集合
    
    start() {

    }

    /**
     * 打开
     */
    public open(){
        let isVictory = (BattleManager.Instance.currentCharacter.teamType2 == TeamType2.Blue ? BattleGlobal.blueGameIsVictory : !BattleGlobal.blueGameIsVictory)
        this.victoryImg.node.active = isVictory ? true : false;
        this.loseImg.node.active = isVictory ? false : true;
        // this.victoryImg.spriteFrame = isVictory ? this.spriteFrameArr[0] : this.spriteFrameArr[1];
        this.labelSprite.spriteFrame = isVictory? this.spriteFrameArr[2] : this.spriteFrameArr[3];
        this.label.color = isVictory? new Color(255, 255, 255) : new Color(0, 0, 0);
        this.node.active = true;
        if(isVictory){
          BattleSoundTipsManager.Instance.PlaySound(SoundDefine.victory);
        }else{
          BattleSoundTipsManager.Instance.PlaySound(SoundDefine.fail);
        }
    }

    /**
     * 关闭
     */
    public close(){
        this.ToGameOver();
        this.node.active = false;
    }

    public async ToGameOver(){
        //打开游戏结束场景
        let uiGameOver = await UIManager.Instance.show("UIGameOver") as UIGameOver;
        if (uiGameOver) {
          User.Instance.room = null;
          uiGameOver.openHandle(LookRecordType.GameSettlement);
        }  
      }

    
}


