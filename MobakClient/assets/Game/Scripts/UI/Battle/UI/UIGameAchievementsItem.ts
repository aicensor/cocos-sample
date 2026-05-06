import { _decorator, Component, Node, Prefab, Label, Sprite, SpriteFrame, RichText, Color, Material, SpriteAtlas, instantiate} from 'cc';
import { ListViewItem } from '../../Common/ListView/ListViewItem';
import { EventManager } from '../../Common/Event/EventManager';
import { UIGameAchievements } from './UIGameAchievements';
import { Creature } from '../Enities/Creature';
import { DataManager } from '../../../Managers/DataManager';
import { CharacterDefine } from '../../../Data/CharacterDefine';
import { User } from '../../../Models/User';
import { TeamType2 } from '../enums/TeamType2';
import { UserInfoVo } from '../../../Vo/UserInfoVo';
import { BattleGlobal } from '../Utils/BattleGlobal';
import { UserInfoVo2 } from '../../../Vo/UserInfoVo2';
import { LookRecordType } from '../enums/LookRecordType';
import { UIShowItem } from '../../UIShowItem';
import { HashMap } from '../../../../../Scripts/Utils/HashMap';
import { LoadResUtil } from '../../../../../Scripts/Utils/LoadResUtil';
import { UserService } from '../../../Services/UserService';
import { CharacterManager } from '../Managers/CharacterManager';
const { ccclass, property } = _decorator;

@ccclass('UIGameAchievementsItem')
export class UIGameAchievementsItem extends ListViewItem {

    @property(Label)
    public renTouLabel: Label = null;
    @property(Label)
    public zhengWangLabel: Label = null;
    @property(Label)
    public zhuGongLabel: Label = null;
    @property(Sprite)
    public avatarSprite: Sprite = null;
    @property(Label)
    public lvLabel: Label = null;
    @property(Label)
    public nickNameLabel: Label = null;
    // @property(Label)
    // public fenSiCountLabel: Label = null;
    // @property(Label)
    // public tanMuCountLabel: Label = null;
    @property(Label)
    public powerLabel: Label = null;
    // @property(Label)
    // public defLabel: Label = null;
    @property(Label)
    public hpLabel: Label = null;
    // @property(Label)
    // public combatIncomeText: Label = null;

    // @property(Label)
    // public useSportsItemsText: Label = null;

    @property(RichText)
    public incomeTextContent = null as unknown as RichText;

    @property(RichText)
    public useItemTextContent = null as unknown as RichText;

    @property(SpriteFrame)
    public otherBgSpriteFrame: SpriteFrame = null;


    @property(Sprite)
    public scoreBg: Sprite = null;
    @property(Label)
    public scoreLabel: Label = null;
    @property(Material)
    public redMaterial : Material;
    @property(Material)
    public blueMaterial : Material;
    @property(SpriteFrame)
    public redBlock : SpriteFrame;
    @property(SpriteFrame)
    public blueBlock : SpriteFrame;
    @property(SpriteFrame)
    public redBlockMy : SpriteFrame;
    @property(SpriteFrame)
    public blueBlockMy: SpriteFrame;
    @property(Sprite)
    public itemBlock : Sprite;
    @property(Label)
    public incomeText : Label;
    @property(Label)
    public useItemText : Label;
    @property(Sprite)
    public characterImgBlock : Sprite;
    @property(Sprite)
    public KDAIcons : Sprite;
    @property(Sprite)
    public powerIcon: Sprite;
    @property(Sprite)
    public characterLvBg: Sprite;
    @property([SpriteFrame])
    public ScoreBgDefines: Array<SpriteFrame> = [];
    @property([SpriteFrame])
    public KDAImgDefines: Array<SpriteFrame> = [];
    @property([SpriteFrame])
    public PowerIconDefines: Array<SpriteFrame> = [];
    @property([SpriteFrame])
    public CharacterBlockDefines: Array<SpriteFrame> = [];
    @property([SpriteFrame])
    public LvBgDefines: Array<SpriteFrame> = [];

    @property(Node)
    public mUseItemsContent : Node;

    @property(Node)
    public mUseItem : Node;


    // private nodeBgSprite: Sprite = null;
    private itemBg : any;
    onLoad() {
        // this.nodeBgSprite = this.node.getComponent(Sprite) as Sprite;
        this.itemBg = this.node.getChildByName("bg");

        // test code

        // ---end
    }

    public async SetItemInfo(userInfoVo: UserInfoVo, selected: boolean = false, index: number = -1, uiGameAchievements: UIGameAchievements, lookRecordType: LookRecordType, userId:any) {
        let blueColor = new Color(14, 229, 252);
        let redColor = new Color(238, 63, 68);
        let whiteColor = new Color(255, 255, 255);

        if (userInfoVo.teamType2 == TeamType2.Red) {

            // this.powerLabel.color = redColor;
            // this.renTouLabel.color = redColor;
            // this.zhengWangLabel.color = redColor;
            // this.zhuGongLabel.color = redColor;
            // this.incomeText.customMaterial = this.redMaterial;
            // this.useItemText.customMaterial = this.redMaterial;
            this.scoreBg.spriteFrame = this.ScoreBgDefines[1];
            // this.KDAIcons.spriteFrame = this.KDAImgDefines[1];
            this.powerIcon.spriteFrame = this.PowerIconDefines[1];
            this.characterLvBg.spriteFrame = this.LvBgDefines[1];
            if (userInfoVo.userId == User.Instance.user.id) {
                this.itemBlock.spriteFrame = this.redBlockMy;
                this.nickNameLabel.color = redColor // red color
                this.characterImgBlock.spriteFrame = this.CharacterBlockDefines[3];
            } else {
                this.itemBlock.spriteFrame = this.redBlock;
                this.nickNameLabel.color = whiteColor;
                this.characterImgBlock.spriteFrame = this.CharacterBlockDefines[1];

            }
        } else {
            // this.powerLabel.color = blueColor;
            // this.renTouLabel.color = blueColor;
            // this.zhengWangLabel.color = blueColor;
            // this.zhuGongLabel.color = blueColor;

            // this.incomeText.customMaterial = this.blueMaterial;
            // this.useItemText.customMaterial = this.blueMaterial;
            // this.characterImgBlock.spriteFrame = this.blueBlock;
            this.scoreBg.spriteFrame = this.ScoreBgDefines[0];
            // this.KDAIcons.spriteFrame = this.KDAImgDefines[0];
            this.powerIcon.spriteFrame = this.PowerIconDefines[0];
            this.characterLvBg.spriteFrame = this.LvBgDefines[0];
            if (userInfoVo.userId == User.Instance.user.id) {
                this.nickNameLabel.color = blueColor // blue color
                this.itemBlock.spriteFrame = this.blueBlockMy;
                this.characterImgBlock.spriteFrame = this.CharacterBlockDefines[2];

            } else {
                this.nickNameLabel.color = whiteColor;
                this.itemBlock.spriteFrame = this.blueBlock;
                this.characterImgBlock.spriteFrame = this.CharacterBlockDefines[0];
            }
        }
        let userInfoOtherDataMap = BattleGlobal.battleRecordData[1] as HashMap;
        let userInfoVo2 = userInfoOtherDataMap.get(userInfoVo.userId) as UserInfoVo2;
        let characterDefine = DataManager.Instance.characters[userInfoVo2.cId];

        this.renTouLabel.string = userInfoVo.renTou + '';
        this.zhengWangLabel.string = userInfoVo.zhenWang + '';
        this.zhuGongLabel.string = userInfoVo.zhuGong + '';
        this.avatarSprite.spriteFrame = LoadResUtil.getPictures(characterDefine.Avatar);
        this.lvLabel.string = userInfoVo2.level + '';
        this.nickNameLabel.string = userInfoVo2.nickname;
        // this.fenSiCountLabel.string = (userInfoVo2.fenSiCount || 0) + '';
        // this.tanMuCountLabel.string = userInfoVo2.barrageCount + '';
        this.powerLabel.string = UserService.Instance.numformat(userInfoVo2.power);
        // this.defLabel.string = userInfoVo2.def + '';
        if (this.hpLabel) {
            this.hpLabel.node.active = false;
            if (lookRecordType == 1) {
                this.hpLabel.string = UserService.Instance.numformat(userInfoVo2.nowHp < 0 ? 0 : userInfoVo2.nowHp) + '/' + UserService.Instance.numformat(userInfoVo2.hp);
                this.hpLabel.node.active = true;
            }
        }

        // for(var i = 0; i < 8; i++){
        //     let item = instantiate(this.mUseItem);
        //     item.children[2].getComponent(Label).string = "3";
        //     this.mUseItemsContent.addChild(item);
        //     item.active = true;
        // }

        //战斗收益
        let combatIncomeStr = '';
        for (let i = 0; i < userInfoVo.achievementList.length; i++) {
            let achievementObj = userInfoVo.achievementList[i];
            let itemDefine = DataManager.Instance.items[achievementObj.itemId];
            // if(achievementObj.count > 0) {
            //     combatIncomeStr += itemDefine.Name + "＋" + achievementObj.count + "";
            // } else if(achievementObj.count < 0) {
            //     combatIncomeStr += itemDefine.Name + achievementObj.count + "";
            // }


        }
        // this.combatIncomeText.string = combatIncomeStr;
        let items = userInfoVo2.items;
        //使用道具
        // let useSportsItemStr = '';
        // this.mUseItemsContent.removeAllChildren();
        // for (let i = 0; i < userInfoVo.useSportsItemList.length; i++) {
        //     let useSportsItemObj = userInfoVo.useSportsItemList[i];
        //     let itemDefine = DataManager.Instance.items[useSportsItemObj.itemId];
        //     useSportsItemStr += itemDefine.Name + "-" + useSportsItemObj.count + ' ';

        //     let item = instantiate(this.mUseItem);
        //     item.children[2].getComponent(Label).string = '-' + useSportsItemObj.count;
        //     item.children[1].getComponent(Sprite).spriteFrame = LoadResUtil.getPictures(itemDefine.Icon);
        //     this.mUseItemsContent.addChild(item);
        //     item.active = true;
        // }
        
        this.mUseItemsContent.removeAllChildren();
        for (let i = 0; i < items.length; i++) {
            const itemId = items[i];
            let itemDefine = DataManager.Instance.battleItems[itemId];
            let item = instantiate(this.mUseItem);
            item.children[2].getComponent(Label).string = '';
            item.children[1].getComponent(Sprite).spriteFrame = LoadResUtil.getPictures(itemDefine.Icon);
            this.mUseItemsContent.addChild(item);
            item.active = true;
        }
        // this.useSportsItemsText.string = useSportsItemStr;

        // this.incomeTextContent.string = '<color=#00ff00>' + combatIncomeStr + '</color> </br> <color=#FFEB00>' + useSportsItemStr + '</color>';
        this.incomeTextContent.string = combatIncomeStr;
        // this.useItemTextContent.string = useSportsItemStr;

        // this.nodeBgSprite.color = new Color(82, 255, 0);
        // this.itemBg.color = new Color(82, 255, 0);
        // if (userInfoVo.userId != userId) {  //不是自己
        //     if (this.itemBg) {
        //         this.itemBg.color = new Color(255, 255, 255);
        //         this.itemBg.spriteFrame = this.otherBgSpriteFrame;
        //     }
        // }

        if (lookRecordType == LookRecordType.GameSettlement || lookRecordType == LookRecordType.HistoryRecord) {  //游戏结算或历史战绩
            if (userInfoVo.isVictory && userInfoVo.isMvp && CharacterManager.Instance.characterList.length == 6) {
                this.scoreBg.spriteFrame = userInfoVo.teamType2 == TeamType2.Red ? this.ScoreBgDefines[3] : this.ScoreBgDefines[2];
            }
            // this.scoreBg.spriteFrame = userInfoVo.isMvp && userInfoVo.isVictory ? (userInfoVo.teamType2 == TeamType2.Red ? this.ScoreBgDefines[3] : this.ScoreBgDefines[2]); // Blocked by kky1106
            this.scoreLabel.string = userInfoVo.score + '';
        } else {
            this.scoreBg.node.active = false;
            this.scoreLabel.node.active = false;
        }
        //console.log('barrageCount='+userInfoVo.user.barrageCount)
    }

    onDestroy() {
        //console.log('onDestroy')
        EventManager.Instance.removeAll(this);
    }

}