import { _decorator, Component, Node, Sprite, Label, SpriteFrame, Color } from 'cc';
import { Creature } from '../Enities/Creature';
import { DataManager } from '../../../Managers/DataManager';
import { CharacterManager } from '../Managers/CharacterManager';
import { EventManager } from '../../Common/Event/EventManager';
import { EventType } from '../../Common/Event/EventType';
import { BattleManager } from '../Managers/BattleManager';
import { BattleService } from '../../../Services/BattleService';
const { ccclass, property } = _decorator;
import proto from '../../../../Proto/proto.js';
import { BattleGlobal } from '../Utils/BattleGlobal';
import { UIMinimapManager } from '../Minimap/UIMinimapManager';
import { LoadResUtil } from '../../../../../Scripts/Utils/LoadResUtil';

@ccclass('UIMingLingTips')
export class UIMingLingTips extends Component {

    @property([SpriteFrame])
    public allMingLingSpriteList: Array<SpriteFrame> = [];
    @property([Label])
    public allMingLingLabelList: Array<Label> = [];
    @property(Sprite)
    public avatarSprite: Sprite = null;
    @property(Sprite)
    public mingLingSprite: Sprite = null;
    @property(Label)
    public mingLingLabel: Label = null;

    @property(Sprite)
    public haoDeBtnSprite: Sprite = null;    //好的按钮

    @property([Sprite])
    private haoDeSpriteArr: Array<Sprite> = [];  //好的节点集合
    @property([Sprite])
    private haoDeAvatarArr: Array<Sprite> = [];  //好的头像集合

    private haoDeUserIdList: Array<number> = [];  //好的用户id集合
    private mingLingNum: number; //命令号
    private fromId: number;  //发起人

    onLoad() {
        //console.log('UIMingLingTips onLoad')
        EventManager.Instance.addListener(EventType.OnNodeTipsManagerSetData, this.setData, this);
    }

    show() {
        this.haoDeUserIdList = [];
        //发起人不是自己才显示好的按钮
        this.haoDeBtnSprite.node.active = (this.fromId != BattleManager.Instance.currentCharacter.user.id);

        for (let j = 0; j < this.haoDeSpriteArr.length; j++) {
            let haoDeSprite = this.haoDeSpriteArr[j];
            haoDeSprite.node.active = false;
        }
    }

    onDisable() {
        this.haoDeBtnSprite.node.active = false;
    }

    /**
    * 点击好的
    */
    private OnClickHaoDe() {
        let userId = BattleManager.Instance.currentCharacter.user.id;
        BattleService.Instance.SendMingLing(this.mingLingNum, userId);
        this.haoDeBtnSprite.node.active = false;
    }

    update(deltaTime: number) {

    }

    /**
     * 添加好的用户
     * @param mingLing
     * @param userId 
     */
    public addHaoDeUserId(mingLing: number, userId: number): boolean {
        // if (this.mingLingNum == mingLing && this.haoDeUserIdList.indexOf(userId) == -1) {
            
        //     return true;
        // }
        // return false;
        this.haoDeUserIdList.push(userId);
            this.RefreshHaoDeUI(userId, mingLing);
            return true;
    }

    /**
     * 刷新好的UI
     */
    private async RefreshHaoDeUI(userId: number, mingLing: number = null) {
        console.log("mingling", mingLing);
        //console.log('RefreshHaoDeUI userId=' + userId)
        let character = CharacterManager.Instance.queryCharacter(userId);
        if (!character) {
            return;
        }
        let color = new Color().fromHEX(BattleGlobal.friendColor);
        this.node.active = true;
        this.avatarSprite.spriteFrame = LoadResUtil.getPictures(character.characterDefine.Avatar);
        this.mingLingSprite.spriteFrame = this.allMingLingSpriteList[mingLing - 1];
        this.allMingLingLabelList[mingLing - 1].node.active = true;
        console.log("this.allMinglingLableList", this.allMingLingLabelList);
        for (let i = 0; i < this.allMingLingLabelList.length; i++) {
            const element = this.allMingLingLabelList[i];
            if(mingLing == (i + 1)) {
                element.node.active = true;
            } else {
                element.node.active = false;
            }
            
        }
        // for (let j = 0; j < this.haoDeSpriteArr.length; j++) {
            // let haoDeSprite = this.haoDeSpriteArr[j];
        //     if (!haoDeSprite.node.active) {
        //         haoDeSprite.color = color;
        //         this.haoDeAvatarArr[j].spriteFrame = LoadResUtil.getPictures(character.characterDefine.Avatar);

        //         haoDeSprite.node.active = true;
        //         break;
        //     }
        // }
    }

    public async setData(param: any) {
        param = param[0];
        let fromId: number = this.fromId = param[0];
        let mingLing: number = this.mingLingNum = param[1];
        this.show();
        //console.log('UIMingLingTips setData fromId=' + fromId + '，mingLing=' + mingLing)
        let character = CharacterManager.Instance.queryCharacter(fromId);
        if (!character) {
            return;
        }
        //加载头像
        this.avatarSprite.spriteFrame = LoadResUtil.getPictures(character.characterDefine.Avatar);
        this.mingLingSprite.spriteFrame = this.allMingLingSpriteList[mingLing - 1];
        for(let i = 0; i < this.allMingLingLabelList.length; i++){
          let n = this.allMingLingLabelList[i];
          n.node.active = (i == mingLing - 1);
        }
        
        //角色发送命令播放特效
        UIMinimapManager.Instance.characterMingLingPlayEffect(mingLing == 3 ? 2 : 1);
    }


}


