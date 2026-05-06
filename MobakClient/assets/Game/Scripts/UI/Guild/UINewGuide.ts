import { _decorator, Button, Node, Color, Sprite, Label, find } from 'cc'
import { UIWindow } from '../Common/UIWindow'
import { EventManager } from '../Common/Event/EventManager'
import proto from '../../../Proto/proto.js'
import { NetClient } from "../../Network/NetClient"
import { LogUtil } from "../../Log/LogUtil"
import { EventType } from "../Common/Event/EventType";
import { Util } from "../../Utils/Util"
import { User } from '../../Models/User'
import { TipsManager } from '../TipsManager'
import { UIShowItem } from '../UIShowItem'
import { DataManager } from '../../Managers/DataManager'
import { DataUtil } from '../../Utils/DataUtil'
import { UserService } from '../../Services/UserService'
import { sys } from 'cc'
import { MatchService } from '../../Services/MatchService'
import { UICharacterSelect } from '../UICharacterDetail/UICharacterSelect'
import { UIManager } from '../../../../Scripts/UI/Common/UIManager'
const { ccclass, property } = _decorator;

@ccclass('UINewGuide')
export class UINewGuide extends UIWindow {

    public async OnClickSwitch() {
        this.Close();
        let uiCharacter = await UIManager.Instance.show("UICharacterSelect") as UICharacterSelect;
        if (uiCharacter) {
            uiCharacter.SendCharacter(User.Instance.user.character?.cid);
        }
    }

    onDestroy() {
        //console.log('UINewGuide onDestroy')
    }
}