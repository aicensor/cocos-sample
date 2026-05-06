import { _decorator, Component, Node, Sprite, Label, Color, SpriteFrame } from 'cc';
import { EventManager } from '../../Common/Event/EventManager';
import { EventType } from '../../Common/Event/EventType';
import { CharacterManager } from '../Managers/CharacterManager';
import { CreatureManager } from '../Managers/CreatureManager';
import { BattleGlobal } from '../Utils/BattleGlobal';
import { DataManager } from '../../../Managers/DataManager';
import { UIMinimapEffectsManager } from './UIMinimapEffectsManager';
import { LoadResUtil } from '../../../../../Scripts/Utils/LoadResUtil';
const { ccclass, property } = _decorator;

@ccclass('CreatureClickUI')
export class CreatureClickUI extends Component {

    @property(Sprite)
    public avatarBgSprite: Sprite = null;
    @property(Sprite)
    public avatarSprite: Sprite = null;

    @property(Sprite)
    public enemyBgSprite: Sprite = null;
    @property(Sprite)
    public enemySprite: Sprite = null;

    @property(Sprite)
    public imgSprite: Sprite = null;
    @property(Label)
    public label: Label = null;

    @property([SpriteFrame])
    private imgSpriteArr: Array<SpriteFrame> = [];  //图片集合



    onLoad() {
      EventManager.Instance.addListener(EventType.OnNodeTipsManagerSetData, this.setData, this);
    }

    public setData(param: any) {
        param = param[0];
        console.log('CreatureClickUI', param)
        let fromId = param[0];
        let msg = param[1];
        let entityId = msg.replace('[creatureClick]','');
        let character = CharacterManager.Instance.queryCharacter(fromId);
        let creature = CreatureManager.Instance.GetCreature(entityId);
        if(!character || !creature){
            return;
        }

        let friendColor = new Color().fromHEX(BattleGlobal.friendColor);
        let enemyColor = new Color().fromHEX(BattleGlobal.enemyColor);
        //我方玩家
        this.avatarBgSprite.color = friendColor;
        this.avatarSprite.spriteFrame = LoadResUtil.getPictures(character.characterDefine.Avatar);
        //对方
        this.enemySprite.spriteFrame = LoadResUtil.getPictures(creature.characterDefine.Avatar);
        if(creature.teamType2 == character.teamType2){  //自己队伍的
            this.enemyBgSprite.color = friendColor;
            this.label.string = '保护';
            this.imgSprite.spriteFrame = this.imgSpriteArr[0];
            UIMinimapEffectsManager.Instance.playEffect(3, creature.minimapCharacterNode);  //播放特效
        }else{  //敌队
            this.enemyBgSprite.color = enemyColor;
            this.label.string = '击杀';
            this.imgSprite.spriteFrame = this.imgSpriteArr[1];
            UIMinimapEffectsManager.Instance.playEffect(4, creature.minimapCharacterNode);  //播放特效
        }
        
        
    }

    update(deltaTime: number) {
        
    }
}


