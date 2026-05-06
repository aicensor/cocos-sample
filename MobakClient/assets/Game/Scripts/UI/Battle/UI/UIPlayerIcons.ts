import { _decorator, Component, Node, instantiate } from 'cc';
import { Creature } from '../Enities/Creature';
import { EventManager } from '../../Common/Event/EventManager';
import { EventType } from '../../Common/Event/EventType';
import { Buff } from '../Models/Buff';
import { UIBuffItem } from './UIBuffItem';
import { UIPlayerItem } from './UIPlayerItem';
import { CharacterManager } from '../Managers/CharacterManager';
import { TeamType2 } from '../enums/TeamType2';
import { BattleMode } from '../enums/BattleMode';
import { BattleGlobal } from '../Utils/BattleGlobal';
import { BattleManager } from '../Managers/BattleManager';
import { UserService } from '../../../Services/UserService';
import { User } from '../../../Models/User';
const { ccclass, property } = _decorator;

@ccclass('UIPlayerIcons')
export class UIPlayerIcons extends Component {


    @property([UIPlayerItem])
    public uiPlayerItemList:Array<UIPlayerItem> = [];


    onLoad() {
        for(let i = 0; i < this.uiPlayerItemList.length; i++){
            let uiPlayerItem = this.uiPlayerItemList[i];
            uiPlayerItem.node.active = false;
            uiPlayerItem.setStatus(false);
        }
    }

    public async init(){
        if(BattleGlobal.battleMode != BattleMode.Battle){    //对局模式
            return;
        }
        let myTeamIndex:number = 0;
        let enemyTeamIndex:number = 3;
        let characterList = CharacterManager.Instance.characterList;
        for(let i = 0; i < characterList.length; i++){
            let character = characterList[i];
            if (character?.teamType2 == BattleManager.Instance.currentCharacter?.teamType2) {     // my team
                let uiPlayerItem = this.uiPlayerItemList[myTeamIndex];
                await uiPlayerItem.SetItem(character);
                myTeamIndex++;
            } else {                            // enemy team
                let uiPlayerItem = this.uiPlayerItemList[enemyTeamIndex];
                await uiPlayerItem.SetItem(character);
                enemyTeamIndex++;
            }
            
            // if(character.teamType2 == BattleManager.Instance.currentCharacter.teamType2){  //友队
            //     let uiPlayerItem = this.uiPlayerItemList[blueTeamIndex];
            //     await uiPlayerItem.SetItem(character);
            //     // uiPlayerItem.node.active = true;
            //     // uiPlayerItem.setStatus(true);
            //     blueTeamIndex++;
            // }else {
            //     let uiPlayerItem = this.uiPlayerItemList[redTeamIndex];
            //     await uiPlayerItem.SetItem(character);
            //     redTeamIndex++;
            // }
        }
    }

    update(dt:number){
        for(let i = 0; i < this.uiPlayerItemList.length; i++){
            let uiPlayerItem = this.uiPlayerItemList[i];
            uiPlayerItem.onUpdate(dt);
        }
    }

    onDestroy(){

    }

    
}


