import { SoundDefine } from "../../../../../Scripts/Sound/SoundDefine";
import { SoundManager } from "../../../../../Scripts/Sound/SoundManager";
import { BattleState } from "../enums/BattleState";
import { BattleGlobal } from "../Utils/BattleGlobal";
import { RandomUtil } from "../Utils/RandomUtil";
import { BattleManager } from "./BattleManager";

/**
 * 战斗声音提示管理器
 */
export class BattleSoundTipsManager {
    public static Instance: BattleSoundTipsManager = new BattleSoundTipsManager();

    private path: string = "Battle/";
    private soundTipsTimer = null;

    public Init(){
        //播放英雄说话音效
        let this_ = this;
        let index = 0;
      this.soundTipsTimer = setInterval(function(){
        let currentCharacter = BattleManager.Instance?.currentCharacter;
        if(!currentCharacter || currentCharacter.IsDeath || currentCharacter.BattleState == BattleState.InBattle){
            return;
        }
        let battleSoundTipsArr = currentCharacter.characterDefine.BattleSoundTipsArr;
        if(battleSoundTipsArr && battleSoundTipsArr.length > 0){
          if(index >= battleSoundTipsArr.length){
            index = 0;
          }
          this_.PlaySound(this_.path + battleSoundTipsArr[index], false, undefined, 2);
          index++;
        }
      }, BattleGlobal.battleSoundTipsTime);

    } 

    public Clear(){
        clearInterval(this.soundTipsTimer);
    }

    /**
     * 播放战斗音效
     * @param path 音效路径
     * @param isGameEndPlay 游戏结束是否可以播放
     * @param isPlayBgSound 是否播放背景音效
     * @param volumeScale 音量缩放
     * @returns 
     */
    public PlaySound(path: string, isGameEndPlay:boolean = true, isPlayBgSound:boolean = false, volumeScale: number = 1){
      if((!isGameEndPlay && BattleGlobal.isGameEndFlag) || BattleManager.Instance?.uiBattle.isOpenUIEnterGameLoad() /*|| !BattleGlobal.isNormalPlay*/){
        return;
      }
      if(isPlayBgSound){  //播放背景音效
        // SoundManager.Instance.PlaySound(SoundDefine.BattleBgSound);  
      }
      // SoundManager.Instance.playOneShot(path, volumeScale);
    }


}