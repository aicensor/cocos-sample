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

const { ccclass, property } = _decorator;

@ccclass('UINewGuide2')
export class UINewGuide2 extends UIWindow {

    public async OnClickStartMatch() {
        this.Close();
        // MatchService.Instance.SendStartMatch(0);
        
    }

    onDestroy() {
        //console.log('UINewGuide onDestroy')
    }
}