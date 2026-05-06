
import { _decorator, Component, Node, Rect, Sprite, Vec3, Color, Label, EventTouch, UITransform } from 'cc';
import { DataManager } from '../../../Managers/DataManager';
import { User } from '../../../Models/User';
import { TeamType2 } from '../enums/TeamType2';
import { BattleManager } from '../Managers/BattleManager';
import { MinimapBoxVo } from '../../../Vo/MinimapBoxVo';
import { Creature } from '../Enities/Creature';
import { BattleGlobal } from '../Utils/BattleGlobal';
import { CreatureType } from '../enums/CreatureType';
import proto from '../../../../Proto/proto.js';
import { BattleService } from '../../../Services/BattleService';
import { Constant } from '../../../../../Scripts/Utils/Constant';
import { LoadResUtil } from '../../../../../Scripts/Utils/LoadResUtil';
const { ccclass, property } = _decorator;

@ccclass('UIMinimapCreature')
export class UIMinimapCreature extends Component {

    @property(Sprite)
    private avatarImgSprite: Sprite = null;//我方使用
    @property(Sprite)
    private avatarImgSprite2: Sprite = null;//敌对使用
    @property(Sprite)
    private avatarBgSprite: Sprite = null;
    @property(Label)
    private time: Label = null;


    public creature: Creature = null;
    public minimapBoxVo: MinimapBoxVo = null;

    public lastX: number = -1; //上次x
    public lastZ: number = -1; //上次z

    onLoad() {
        this.hide();
    }

    /**
     * 设置信息
     * @param creature 
     * @param minimapBoxVo 
     */
    public async SetItemInfo(creature: Creature, minimapBoxVo: MinimapBoxVo) {
        this.creature = creature;
        this.minimapBoxVo = minimapBoxVo;

        if (this.creature.creatureType === CreatureType.Character) {   // 角色
            /* 更换背景颜色 */
            if (creature.user.id === User.Instance.user.id) {          // 我自己
                this.avatarBgSprite.color = new Color().fromHEX(BattleGlobal.myColor);

                /* NEW: use sibling index instead of deprecated priority */
                this.node.setSiblingIndex(999);   // 0 → back, higher → front

            } else if (creature.teamType2 === BattleManager.Instance.currentCharacter?.teamType2) {  // 友队
                this.avatarBgSprite.color = new Color().fromHEX(BattleGlobal.friendColor);
            } else {                                                   // 敌对
                this.avatarBgSprite.color = new Color().fromHEX(BattleGlobal.enemyColor);
            }

            /* 加载头像 */
            this.avatarImgSprite.spriteFrame =
                LoadResUtil.getPictures(
                    DataManager.Instance.characters[creature.user.character.cid].Avatar
                );

        } else { // 怪物
            const characterClass = creature.characterDefine.Class;
            if (
                characterClass === Constant.CharacterClass.Soldier ||
                characterClass === Constant.CharacterClass.ShuiJin ||
                characterClass === Constant.CharacterClass.Fyt ||
                characterClass === Constant.CharacterClass.CallMonster   // 镖车、小兵、水晶、防御塔、召唤怪物
            ) {
                if (creature.teamType2 === BattleManager.Instance.currentCharacter?.teamType2) {  // 友队
                    if (this.avatarBgSprite) {
                        this.avatarBgSprite.color = new Color().fromHEX(BattleGlobal.friendColor);
                    }
                } else {   // 敌对
                    if (this.avatarBgSprite) {
                        this.avatarBgSprite.color = new Color().fromHEX(BattleGlobal.enemyColor);
                    } else {
                        this.avatarImgSprite2.spriteFrame = this.avatarImgSprite.spriteFrame;
                    }
                }
            }
        }
    }

    update() {
        if (this.creature && this.minimapBoxVo) {
            if (this.creature.IsDeath) {  //死亡
                this.hide();
            } else {
                this.show();
            }
            let currentX = this.creature.renderPosition.x;
            let currentZ = this.creature.renderPosition.z;
            let zAngle = this.creature.creatureType == CreatureType.Character ? (this.creature.logicRotation.y + 90) : undefined;
            this.updatePos(currentX, currentZ, zAngle);  //更新位置
        }
    }

    /**
     * 更新怪物出现时间
     * @param time 
     */
    public updateTime(time: number, minimapBoxVo: MinimapBoxVo) {
        this.minimapBoxVo = minimapBoxVo;
        let color = this.avatarImgSprite.color;
        if (time == 0) {
            this.time.enabled = false;
            this.avatarImgSprite.color = new Color(color.r, color.g, color.b, 255);
        } else {
            this.time.enabled = true;
            this.time.string = time + '';
            this.avatarImgSprite.color = new Color(color.r, color.g, color.b, 140);
        }
    }

    /**
     * 更新位置
     */
    public updatePos(currentX: number, currentZ: number, zAngle?: number) {
        //位置没发生变动不用更新
        if (currentX == this.lastX && currentZ == this.lastZ) {
            return;
        }

        //获取角色在包围盒的x、y位置
        let relaX = -(currentX - this.minimapBoxVo.x) + this.minimapBoxVo.width / 2;
        let relaY = -(currentZ - this.minimapBoxVo.z) + this.minimapBoxVo.height / 2;

        //获取角色在包围盒的x、y比例
        let pivoX = relaX / this.minimapBoxVo.width;
        let pivoY = relaY / this.minimapBoxVo.height;

        this.node.setPosition(this.minimapBoxVo.minimapWidth * pivoY - this.minimapBoxVo.minimapWidth / 2,
            this.minimapBoxVo.minimapHeight * pivoX - this.minimapBoxVo.minimapHeight / 2, this.node.position.z)
        if (zAngle) {
            if (this.avatarBgSprite) {
                this.avatarBgSprite.node.setRotationFromEuler(0, 0, zAngle + 45);
            }
        }
        this.lastX = currentX;
        this.lastZ = currentZ;
    }

    /**
     * 显示
     */
    public show() {
        for (let node of this.node.children) {
            node.active = true;
        }
    }

    /**
     * 隐藏
     */
    public hide() {
        for (let node of this.node.children) {
            node.active = false;
        }
    }

    /**
    * 生物点击
    * @param param 
    */
    public OnCreatureClick(param: EventTouch) {
        let targetNode = param.target as Node;
        let targetUIMinimapCreature = targetNode.getComponent(UIMinimapCreature);
        if (targetUIMinimapCreature.creature) {
            BattleService.Instance.SendCreatureClick(targetUIMinimapCreature.creature.entityId);
        }
    }

}
