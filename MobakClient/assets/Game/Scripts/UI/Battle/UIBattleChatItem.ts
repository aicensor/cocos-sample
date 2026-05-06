import { _decorator, Component, Node, Prefab, Label, Sprite, SpriteFrame, RichText } from 'cc';
const { ccclass, property } = _decorator;
import proto from '../../../Proto/proto.js';
import { DataManager } from '../../Managers/DataManager';
import { UIBattleChat } from './UIBattleChat';
import { User } from '../../Models/User';
import { BattleGlobal } from './Utils/BattleGlobal';
import { BattleMode } from './enums/BattleMode';

@ccclass('UIBattleChatItem')
export class UIBattleChatItem extends Component {

    @property(RichText)
    public contentRichText = null as unknown as RichText;

    public SetItemInfo(chatMessage: proto.Message.IChatMessage, index: number) {
        this.contentRichText.string = BattleGlobal.getBattleMsgContent(chatMessage, -1, index);
    }


}