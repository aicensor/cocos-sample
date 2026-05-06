import { _decorator, Node, Label, Sprite, SpriteFrame, Input, Material } from 'cc';
import { User } from '../../Models/User';
import { DataManager } from '../../Managers/DataManager';
import { CharacterDefine } from '../../Data/CharacterDefine';
import proto from '../../../Proto/proto.js';
import { ListViewItem } from '../Common/ListView/ListViewItem';
import { UICharacter } from '../UICharacterDetail/UICharacter';
import { UIManager } from '../../../../Scripts/UI/Common/UIManager';
import { LoadResUtil } from '../../../../Scripts/Utils/LoadResUtil';
import { DateUtil } from '../../Utils/DateUtil';
const { ccclass, property } = _decorator;


@ccclass('UICharacterShopItem')
export class UICharacterShopItem extends ListViewItem {

    @property(Sprite)
    public characterImg = null as unknown as Sprite;

    @property(Label)
    public nameLabel = null as unknown as Label;

    @property(Node)
    public mPurchaseMarks = null as unknown as Node;
    @property(Node)
    public mTrialMarks = null as unknown as Node;
    @property(Node)
    public mDurationNode = null as unknown as Node;
    @property(Node)
    public mIsNewNode = null as unknown as Node;
    @property(Node)
    public unlockNode = null as unknown as Node;
    // @property(Material)
    // public mExperienceMaterail = null as unknown as Material;
    // @property(Material)
    // public mPurchasedMaterial = null as unknown as Material;
    // @property(Material)
    // public mLockedSprite = null as unknown as Material;
    @property(Sprite)
    public mCharacterTypeSprite: Sprite;


    private define: CharacterDefine = null as unknown as CharacterDefine;
    private state: number = 0; //status 0、locked 1、unlocked  2、selected 
    private isLock: boolean = false;
    private tCharacterId: number = 0;  //已解锁角色配置id

    start() {
        this.node.on(Input.EventType.TOUCH_END, this.onClick, this);
    }


    /**
     * @description this function lets the user to watch the detail information whether the user purchased the hero or not.
     * @date 04/11/2025
     * @Author Vincent Valentine
     */
    public async onItemClick() {
        // if( this.state == 0 ) {
            let character = DataManager.Instance.characters[this.tCharacterId]
            let lockCharacter = {};
            let power = (character.ATT * 15 + character.DEF * 10 + character.HP * 15 + character.CRI * 5 + character.RESU * 3
                + character.Speed * 3 + character.cd * 3 + character.HUIHP * 3);

            lockCharacter['tid'] = character.ID;
            lockCharacter['att'] = character.ATT;
            lockCharacter['cPower'] = power;
            lockCharacter['cid'] = character.ID;
            lockCharacter['cri'] = character.CRI;
            lockCharacter['def'] = character.DEF;
            lockCharacter['hp'] = character.HP;
            lockCharacter['huiHp'] = character.HUIHP;
            lockCharacter['level'] = 1;
            lockCharacter['levelExp'] = 1;
            lockCharacter['speedValue'] = character.Speed;
            lockCharacter['unLockCoin'] = character.UnlockCoin;
            lockCharacter['userId'] = User.Instance.user.id;

            let uiCharacter  = await UIManager.Instance.show("UICharacter") as UICharacter;
            // //console.log("===UICharacterItem OnClick===" + JSON.stringify(character));
            if(uiCharacter) {
                // uiCharacter.SendCharacter(User.Instance.user.id, this.tCharacterId, false, lockCharacter);
                uiCharacter.Init(this.define, this.isLock);
            }
        // } else {
        //     let uiCharacter  = await UIManager.Instance.show("UICharacter") as UICharacter;
        //     if(uiCharacter) {
        //         uiCharacter.SendCharacter(User.Instance.user.id, this.tCharacterId);
        //     }
        // }
    }


    public async SetItemInfo(define: CharacterDefine): Promise<void> {
        try {
            this.define = define;
            this.tCharacterId = define.ID;
            this.nameLabel.string = define.Name;
            //console.log("===CharacterShopItem===" + define.UpperBodyImg)
            this.characterImg.spriteFrame = LoadResUtil.getPictures(define.UpperBodyImg);

            let isPurchased: boolean = false; //是否解锁
            let isTrial = false;

            let unLockCharacters = User.Instance.user.unLockCharacters;
            let trialCharacters = User.Instance.user.trialCharacters;


            for (let i = 0; i < unLockCharacters.length; i++) {
                let unLockCharacter = unLockCharacters[i] as proto.Message.UnLockCharacter;
                if (define.ID == unLockCharacter.cid) {  //已解锁
                    isPurchased = true;
                    // this.tCharacterId = trialCharacter.cid;
                    break;
                }
            }

            for (let i = 0; i < trialCharacters.length; i++) {
                let trialCharacter = trialCharacters[i] as proto.Message.NTrialCharacter;
                if (define.ID == trialCharacter.cid) {  //已解锁
                    isTrial = true;
                    define['duration'] = trialCharacter.duration;
                    // this.tCharacterId = trialCharacter.cid;
                    break;
                }
            }
            this.mCharacterTypeSprite.spriteFrame = LoadResUtil.getCharacterTypePicture(define.Type);

            if(isPurchased){
                this.isLock = false;
                // this.mPurchaseMarks.active = true;  
                this.mTrialMarks.active = false;  
                this.mDurationNode.active = false;  
                this.unlockNode.active = false;       
                // this.characterImg.grayscale = true;   
            }else if(isTrial){
                this.isLock = true;                
                // this.mPurchaseMarks.active = false;   
                this.mTrialMarks.active = true;   
                this.unlockNode.active = false; 
                this.mDurationNode.active = true;
                // this.characterImg.grayscale = false;

                // this.mDurationNode.getChildByName('bg').getComponent(Sprite).customMaterial = this.mExperienceMaterail;
                // this.mDurationNode.getChildByName('dayLabel').getComponent(Label).customMaterial = this.mExperienceMaterail;
                // this.mDurationNode.getChildByName('dayLabel2').getComponent(Label).customMaterial = this.mExperienceMaterail;
                // this.nameLabel.customMaterial = this.mExperienceMaterail;
                // this.characterImg.grayscale = false;
                this.mDurationNode.getChildByName('dayLabel').getComponent(Label).string = DateUtil.getCustomDate2(define['duration']) + "";
            }else{
                this.isLock = true;
                // this.mPurchaseMarks.active = false;  
                this.mTrialMarks.active = false;  
                this.mDurationNode.active = false;
                this.unlockNode.active = true;
                // this.characterImg.grayscale = false;
            }

            // Added by kky1106
            this.mIsNewNode.active = define.IsNew == 1;
            // ---end

            // Blocked by kky1106
            //role 1:AAA 2: AAA 3: AAA
            // let characterType = DataManager.Instance.characters[define.ID].Type;
            // let characterTypeIcon = 'zhanShiIcon';
            // if (characterType == 2) {
            //     characterTypeIcon = 'defendIcon';
            // } else if (characterType == 3) {
            //     characterTypeIcon = 'faShiIcon';
            // }
            // this.typeImg.spriteFrame = LoadResUtil.getPictures(characterTypeIcon);
            // ---end

        } catch (err) {
            //console.log(err)
        }
    }

    onDestroy() {

    }

}
