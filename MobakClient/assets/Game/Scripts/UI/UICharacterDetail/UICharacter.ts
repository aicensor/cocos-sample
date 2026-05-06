import { UIWindow } from "../Common/UIWindow";
import { _decorator, Node, Label, Sprite, Input } from 'cc';
import { MessageBox, MessageBoxType } from '../Common/MessageBox';
import { User } from '../../Models/User';
import { DataManager } from '../../Managers/DataManager';
import { EventManager } from '../Common/Event/EventManager';
import { EventType } from '../Common/Event/EventType';
import proto from '../../../Proto/proto.js';
import { UserService } from "../../Services/UserService";
import { Util } from "../../Utils/Util";
import { SkillType } from "../Battle/enums/SkillType";
import { SkillDefine } from "../../Data/SkillDefine";
import { UISkillDescPanel } from "../SkillDescPanel/UISkillDescPanel";
import { LoadResUtil } from "../../../../Scripts/Utils/LoadResUtil";
import { UIManager } from "../../../../Scripts/UI/Common/UIManager";
const { ccclass, property } = _decorator;

@ccclass('UICharacter')
export class UICharacter extends UIWindow {

    @property(Label)
    public titleLabel = null as unknown as Label;
    @property(Label)
    public levelLabel = null as unknown as Label;
    @property(Label)
    public expLabel = null as unknown as Label;

    @property(Label)
    public powerLabel = null as unknown as Label;
    @property(Sprite)
    public characterBodySprite = null as unknown as Sprite;
    @property(Label)
    public characterNameLabel = null as unknown as Label;
    @property(Sprite)
    public characterTypeSprite = null as unknown as Sprite;

    @property(Label)
    public attNameLabel = null as unknown as Label;
    @property(Label)
    public attLabel = null as unknown as Label;
    @property(Label)
    public attSpotLabel = null as unknown as Label;
    @property(Label)
    public defNameLabel = null as unknown as Label;
    @property(Label)
    public defLabel = null as unknown as Label;
    @property(Label)
    public defSpotLabel = null as unknown as Label;
    @property(Label)
    public hpNameLabel = null as unknown as Label;
    @property(Label)
    public hpLabel = null as unknown as Label;
    @property(Label)
    public hpSpotLabel = null as unknown as Label;
    @property(Label)
    public criNameLabel = null as unknown as Label;
    @property(Label)
    public criLabel = null as unknown as Label;
    @property(Label)
    public criSpotLabel = null as unknown as Label;
    @property(Label)
    public resuNameLabel = null as unknown as Label;
    @property(Label)
    public resuLabel = null as unknown as Label;
    @property(Label)
    public resuSpotLabel = null as unknown as Label;
    @property(Label)
    public speedNameLabel = null as unknown as Label;
    @property(Label)
    public speedLabel = null as unknown as Label;
    @property(Label)
    public speedSpotLabel = null as unknown as Label;
    @property(Label)
    public huiHpNameLabel: Label = null;
    @property(Label)
    public huiHpLabel: Label = null;
    @property(Label)
    public huiHpSpotLabel: Label = null;
    @property(Label)
    public cdNameLabel = null as unknown as Label;
    @property(Label)
    public cdLabel = null as unknown as Label;
    @property(Label)
    public cdSpotLabel = null as unknown as Label;
    @property(Label)
    public skillTitleLabel = null as unknown as Label;
    @property([Sprite])
    public skillSpriteArr:Array<Sprite> = [];

    @property(Node)
    public switchHero = null as unknown as Node;

    @property(Node)
    public unlockBtn = null as unknown as Node;

    @property(Node)
    public purchasedBtn = null as unknown as Node;

    @property(Node)
    public priceNode = null as unknown as Node;

    private userId: number = 0;
    private tCharacterId: number = 0;
    private unLockCoin: number = 0;

    @property(Label)
    public mUnlockCoin = null as unknown as Label;

    start2() {
        //console.log('UICharacter start2')
        EventManager.Instance.addListener(EventType.OnCharacterDetail_UI, this.OnCharacterDetail_UI, this);
    }


    /**
     * 打开自己的英雄详情页
     * @param userId  用户id 
     * @param tCharacterId  角色配置id
     */
    public SendCharacter(userId: number, tCharacterId: number, showSelect: boolean = false, lockParam: any = null) {
        this.start2();
        //console.log('SendCharacter userId=' + userId + '，tCharacterId=' + tCharacterId);
        this.userId = userId;
        this.tCharacterId = tCharacterId;

        
        if (this.tCharacterId != User.Instance.user.character.cid) {
            // UserService.Instance.SendCharacterDetail(this.userId, this.tCharacterId);
            
            if(lockParam !== null) {
                this.switchHero.active = false;
                this.unlockBtn.active = true;
                this.OnCharacterDetail_UI(null, lockParam)
            } else  {
                UserService.Instance.SendCharacterDetail(this.userId, this.tCharacterId);
                this.unlockBtn.active = false;
                this.switchHero.active = false;
            }
        } else {
            UserService.Instance.SendCharacterDetail(this.userId, this.tCharacterId);
            this.switchHero.active = false;
            this.OnCharacterDetail_UI(null);
        }
    }

    public async Init(define: any, isLock: boolean) {
        //console.log("===CharacterShopItem Detail Init===" + define.ID);
        this.tCharacterId = define.ID;
        // this.levelLabel.string = 'AA' + (character['level'] || 0);
        // this.expLabel.string = 'AA' + (character['exp'] || 0) + '/' + (character['levelExp'] || 0);
        let power = (define.ATT * 15 + define.DEF * 10 + define.HP * 15 + define.CRI * 5 + define.RESU * 3
            + define.Speed * 3 + define.cd * 3 + define.HUIHP * 3);

        this.attLabel.string = define.ATT;
        // this.attSpotLabel.string = '+' + (character['attSpot'] || 0);
        this.defLabel.string = define.DEF;
        // this.defSpotLabel.string = '+' + (character['defSpot'] || 0);
        this.hpLabel.string = define.HP
        // this.hpSpotLabel.string = '+' + (character['hpSpot'] || 0);
        this.criLabel.string = define.CRI + "%";
        // this.criSpotLabel.string = '+' + (character['criSpot'] || 0);
        this.resuLabel.string = define.RESU + "%";
        // this.resuSpotLabel.string = '+' + (character['resuSpot'] || 0);
        this.speedLabel.string = define.Speed  + "%";
        // this.speedSpotLabel.string = '+' + (character['speedSpot'] || 0);
        this.cdLabel.string = define.cd + "%";
        // this.cdSpotLabel.string = '+' + (character['cdSpot'] || 0);
        this.huiHpLabel.string = define.HUIHP + "%";
        // this.huiHpSpotLabel.string = '+' + (character['huiHpSpot'] || 0);

        if( define.UnlockCoin > 0 ) {
            this.mUnlockCoin.string = UserService.Instance.numformat(Math.round(define.UnlockCoin));
            this.unLockCoin = define.UnlockCoin;
            this.mUnlockCoin.node.parent.children[0].active = true;
            
        } else {
            this.mUnlockCoin.string = "AA";
            this.mUnlockCoin.node.parent.children[0].active = false;
            this.unlockBtn.active = false;
        }

        this.unlockBtn.active = isLock;
        this.purchasedBtn.active = !isLock;
        // this.priceNode.active = isLock;


        this.powerLabel.string = UserService.Instance.numformat(Math.round(power));
        this.characterBodySprite.spriteFrame = LoadResUtil.getPictures(DataManager.Instance.characters[define.ID].UpperBodyImg);
        this.characterNameLabel.string = DataManager.Instance.characters[define.ID].Name;

        this.characterTypeSprite.spriteFrame = LoadResUtil.getCharacterTypePicture(DataManager.Instance.characters[define.ID].Type);

        let skillMap = DataManager.Instance.skills[define.ID];
        let index = 0;
        for (var skillId in skillMap) {
            let define = skillMap[skillId];
            if (!define.Type || define.Type.toString() == SkillType[SkillType.Normal]) {
                continue;
            }
            let sprite = this.skillSpriteArr[index];
            sprite.spriteFrame = LoadResUtil.getPictures(define.Icon);

            sprite.node.off(Input.EventType.TOUCH_START);
            sprite.node.off(Input.EventType.TOUCH_END)
            sprite.node.off(Input.EventType.TOUCH_CANCEL)

            sprite.node.on(Input.EventType.TOUCH_START, this.OnTouchStart.bind(this, define), this);
            sprite.node.on(Input.EventType.TOUCH_END, this.OnTouchEnd, this)
            sprite.node.on(Input.EventType.TOUCH_CANCEL, this.OnTouchEnd, this)
            
            index++;
        }
    }

    // added by vincent at 4/11/2025
    public async UnLockCharacter() {
        let message = "AAA AAAAA AA " + UserService.Instance.numformat(this.unLockCoin) + "AA AAAAA.\n AA AAAAAAA?";
        let confirmObj = await MessageBox.Show(message, "AAAA", MessageBoxType.Confirm, "AA", "AA");
        let this_ = this;
        EventManager.Instance.addListener(EventType.UIMessageBox_OnClickYes, function () {
            UserService.Instance.SendUnLock(this_.tCharacterId);
        }, confirmObj);


        EventManager.Instance.addListener(EventType.UIMessageBox_OnClickNo, function () {
            // this_.SendInviteResponse(false, request);
            // User.Instance.user = this_.tempUser;
        }, confirmObj);


    }

    public async OnCharacterDetail_UI(param: any, lockParam: any = null) {
        //console.log("===OnCharacterDetail_UI===" + param + " : " + lockParam);
        let user = null;
        let character = {};
        if (param == null) {
            user = User.Instance.user;
            character = User.Instance.user.character;
            if(lockParam != null) {
                character = lockParam;
            }
        } else {
            let response = param[0] as proto.Message.CharacterDetailResponse;
            user = response.user as proto.Message.NUser;
            character = user.character;
        }

        // this.levelLabel.string = 'AA' + (character?.level || 0);
        // this.expLabel.string = 'AA' + (user.character?.exp || 0) + '/' + (user.character?.levelExp || 0);

        // this.attLabel.string = '' + user.character?.att;
        // this.attSpotLabel.string = '+' + (user.character?.attSpot || 0);
        // this.defLabel.string = '' + user.character?.def;
        // this.defSpotLabel.string = '+' + (user.character?.defSpot || 0);
        // this.hpLabel.string = '' + user.character?.hp;
        // this.hpSpotLabel.string = '+' + (user.character?.hpSpot || 0);
        // this.criLabel.string = Util.toFixed(user.character?.cri, 1) + "%";
        // this.criSpotLabel.string = '+' + (user.character?.criSpot || 0);
        // this.resuLabel.string = Util.toFixed(user.character?.resu, 1) + "%";
        // this.resuSpotLabel.string = '+' + (user.character?.resuSpot || 0);
        // this.speedLabel.string = Util.toFixed((user.character?.speed || 0), 1) + "%";
        // this.speedSpotLabel.string = '+' + (user.character?.speedSpot || 0);
        // this.cdLabel.string = Util.toFixed(user.character?.cd, 1) + "%";
        // this.cdSpotLabel.string = '+' + (user.character?.cdSpot || 0);
        // this.huiHpLabel.string = Util.toFixed(user.character?.huiHp, 1) + "%";
        // this.huiHpSpotLabel.string = '+' + (user.character?.huiHpSpot || 0);
        // if( user.character.unLockCoin ) {
        //     this.mUnlockCoin.string = user.character?.unLockCoin + "";
        //     this.unLockCoin = user.character?.unLockCoin;
        // }


        // this.powerLabel.string = user.character?.cPower;
        // this.characterBodySprite.spriteFrame = LoadResUtil.getPictures(DataManager.Instance.characters[user.character?.cid].UpperBodyImg2);
        // this.characterNameLabel.string = DataManager.Instance.characters[user.character?.cid].Name;
        // //角色类型1战士 2法师 3射手 4刺客
        // let characterType = DataManager.Instance.characters[user.character?.cid].Type;
        // let characterTypeIcon = 'zhanShiIcon';
        // if (characterType == 2) {
        //     characterTypeIcon = 'faShiIcon';
        // } else if (characterType == 3) {
        //     characterTypeIcon = 'ciKeIcon';
        // } else if (characterType == 4) {
        //     characterTypeIcon = 'sheShouIcon';
        // }
        // this.characterTypeSprite.spriteFrame = LoadResUtil.getPictures(characterTypeIcon);

        // let skillMap = DataManager.Instance.skills[user.character?.cid];
        // let index = 0;
        // for (var skillId in skillMap) {
        //     let define = skillMap[skillId];
        //     if (!define.Type || define.Type.toString() == SkillType[SkillType.Normal]) {
        //         continue;
        //     }
        //     let sprite = this.skillSpriteArr[index];
        //     sprite.spriteFrame = LoadResUtil.getPictures(define.Icon);

        //     sprite.node.off(Input.EventType.TOUCH_START);
        //     sprite.node.off(Input.EventType.TOUCH_END)
        //     sprite.node.off(Input.EventType.TOUCH_CANCEL)

        //     sprite.node.on(Input.EventType.TOUCH_START, this.OnTouchStart.bind(this, define), this);
        //     sprite.node.on(Input.EventType.TOUCH_END, this.OnTouchEnd, this)
        //     sprite.node.on(Input.EventType.TOUCH_CANCEL, this.OnTouchEnd, this)
            
        //     index++;
        // }

        this.levelLabel.string = 'AA' + (character['level'] || 0);
        this.expLabel.string = 'AA' + (character['exp'] || 0) + '/' + (character['levelExp'] || 0);

        this.attLabel.string = '' + character['att'];
        this.attSpotLabel.string = '+' + (character['attSpot'] || 0);
        this.defLabel.string = '' + character['def'];
        this.defSpotLabel.string = '+' + (character['defSpot'] || 0);
        this.hpLabel.string = '' + character['hp'];
        this.hpSpotLabel.string = '+' + (character['hpSpot'] || 0);
        this.criLabel.string = Util.toFixed(character['cri'], 1) + "%";
        this.criSpotLabel.string = '+' + (character['criSpot'] || 0);
        this.resuLabel.string = Util.toFixed(character['resu'], 1) + "%";
        this.resuSpotLabel.string = '+' + (character['resuSpot'] || 0);
        this.speedLabel.string = Util.toFixed((character['speed'] || 0), 1) + "%";
        this.speedSpotLabel.string = '+' + (character['speedSpot'] || 0);
        this.cdLabel.string = Util.toFixed(character['cd'], 1) + "%";
        this.cdSpotLabel.string = '+' + (character['cdSpot'] || 0);
        this.huiHpLabel.string = Util.toFixed(character['huiHp'], 1) + "%";
        this.huiHpSpotLabel.string = '+' + (character['huiHpSpot'] || 0);

        if( character['unLockCoin'] ) {
            this.mUnlockCoin.string = UserService.Instance.numformat(character['unLockCoin']);
            this.unLockCoin = character['unLockCoin'];
        } else {
            this.mUnlockCoin.string = "AA";
            this.unLockCoin = 0;
        }


        this.powerLabel.string = character['cPower'];
        this.characterBodySprite.spriteFrame = LoadResUtil.getPictures(DataManager.Instance.characters[character['cid']].UpperBodyImg2);
        this.characterNameLabel.string = DataManager.Instance.characters[character['cid']].Name;

        this.characterTypeSprite.spriteFrame = LoadResUtil.getCharacterTypePicture(DataManager.Instance.characters[character['cid']].Type);

        let skillMap = DataManager.Instance.skills[character['cid']];
        let index = 0;
        for (var skillId in skillMap) {
            let define = skillMap[skillId];
            if (!define.Type || define.Type.toString() == SkillType[SkillType.Normal]) {
                continue;
            }
            let sprite = this.skillSpriteArr[index];
            sprite.spriteFrame = LoadResUtil.getPictures(define.Icon);

            sprite.node.off(Input.EventType.TOUCH_START);
            sprite.node.off(Input.EventType.TOUCH_END)
            sprite.node.off(Input.EventType.TOUCH_CANCEL)

            sprite.node.on(Input.EventType.TOUCH_START, this.OnTouchStart.bind(this, define), this);
            sprite.node.on(Input.EventType.TOUCH_END, this.OnTouchEnd, this)
            sprite.node.on(Input.EventType.TOUCH_CANCEL, this.OnTouchEnd, this)
            
            index++;
        }


    }

    private async OnTouchStart(define:SkillDefine){
        //console.log('OnTouchStart='+define.Name)
        let uiSkillDescPanel = await UIManager.Instance.show("UISkillDescPanel", undefined, false) as UISkillDescPanel;
        if(uiSkillDescPanel){
            uiSkillDescPanel.show(define, undefined, -80, 0);  
        }
    }
    
    private OnTouchEnd(){
        UIManager.Instance.Close('UISkillDescPanel');
    }

    /**
     * 切换英雄
     */
    private SwitchCharacter() {
        //console.log('SwitchCharacter')
        UserService.Instance.SendSwitchCharacter(this.tCharacterId);
    }

    /**
     * 切换英雄成功响应
     */
    private OnSwitchCharacter_UI() {
        this.Close();
    }

    onDestroy() {
        EventManager.Instance.removeAll(this);
    }
}