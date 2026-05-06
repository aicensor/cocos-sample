import { _decorator, Node, Label, Sprite, SpriteFrame, Input, Material, UITransform } from 'cc';
import { User } from '../../Models/User';
import { DataManager } from '../../Managers/DataManager';
import { CharacterDefine } from '../../Data/CharacterDefine';
import proto from '../../../Proto/proto.js';
import { ListViewItem } from '../Common/ListView/ListViewItem';
import { UICharacter } from './UICharacter';
import { UIManager } from '../../../../Scripts/UI/Common/UIManager';
import { LoadResUtil } from '../../../../Scripts/Utils/LoadResUtil';
import { DateUtil } from '../../Utils/DateUtil';
import { EventManager } from '../Common/Event/EventManager';
import { EventType } from '../Common/Event/EventType';
const { ccclass, property } = _decorator;


@ccclass('UICharacterSelectItem')
export class UICharacterSelectItem extends ListViewItem {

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

    @property([SpriteFrame])
    public mDefinedBorderImgs: Array<SpriteFrame> = [];
    @property(Sprite)
    public mBorderImg: Sprite;

    @property(Node)
    public mMask: Node;

    private maskWidth = 149;
    private maskHeight = 196;

    private glowEffectTimer:any;


    public define: CharacterDefine = null as unknown as CharacterDefine;
    private state: number = 0; //status 0、locked 1、unlocked  2、selected 
    private isLock: boolean = false;
    public tCharacterId: number = 0;  //已解锁角色配置id

    start() {
        this.node.on(Input.EventType.TOUCH_END, this.onClick, this);
    }

    onEnable() {
        this.node.on(Input.EventType.TOUCH_END, this.onTouchEnd2, this);
        EventManager.Instance.addListener(EventType.OnClickListViewItem, this.OnClickItem, this);
        EventManager.Instance.addListener(EventType.OnSwitchCharacter_UI, this.OnSwitchCharacter_UI, this);

        // EventManager.Instance.addListener(EventType.OnClickListViewItem, this.OnDoubleClickItem, this);
    }

    private lastTapTime = 0;
    private readonly doubleTapThreshold = 300; // milliseconds for double click detection

    private onTouchEnd2(touch: Touch) {
        const now = Date.now();
        if (now - this.lastTapTime < this.doubleTapThreshold) {
            this.doubleClick();
            this.lastTapTime = 0; // reset after double tap
        } else {
            // this.owner.ClearAllSelect();
            // this.OnPointerClick();
            this.lastTapTime = now;
            this.singleClick();
        }
    }

    private singleClick(): void {
        EventManager.Instance.dispatch(EventType.OnClickListViewItem, this.define.ID);
    }
    private doubleClick(): void {
        // console.log('double click');
        EventManager.Instance.dispatch(EventType.OnDoubleClickListViewItem, this.define.ID);
    }

    private OnClickItem(selectedIndex: any) {
        if (selectedIndex == this.define.ID) {
            this.drawBorder(true);
        } else  {
            this.drawBorder(false);
        }
    }

    OnSwitchCharacter_UI() {
        this.drawBorder(false);
    }

    public async SetItemInfo(define: CharacterDefine, isSelected: boolean): Promise<void> {
        // console.log('SetItemInfo=');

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
                this.characterImg.grayscale = false;
                this.mDurationNode.getChildByName('dayLabel').getComponent(Label).string = DateUtil.getCustomDate2(define['duration']) + "";
            }else{
                this.isLock = true;
                // this.mPurchaseMarks.active = false;  
                this.mTrialMarks.active = false;  
                this.mDurationNode.active = false;
                this.unlockNode.active = false;
                this.characterImg.grayscale = false;
            }

            // Added by kky1106
            this.mIsNewNode.active = define.IsNew == 1;

            await this.drawBorder(isSelected);

        } catch (err) {
            //console.log(err)
        }
    }

    async drawBorder(isSelected: boolean) {
        this.mBorderImg.node.active = User.Instance.user.character?.cid == this.define.ID || isSelected;
        if (User.Instance.user.character?.cid == this.define.ID) {
            this.mBorderImg.spriteFrame = this.mDefinedBorderImgs[0];
            this.setAnim();
        } else if (isSelected) {
            this.mBorderImg.spriteFrame = this.mDefinedBorderImgs[1];
            this.clearAnim();
        } else {
            this.clearAnim();
        }
        // console.log('drawBorder this.define.ID=' ,this.define.ID ,' ', this.mBorderImg.node.active);
    }

    setAnim() {
        clearInterval(this.glowEffectTimer);
        this.glowEffectTimer = setInterval(() => {
            this.maskWidth = this.maskWidth > 193 ? 149 : this.maskWidth + 1;
            this.maskHeight = this.maskHeight > 240 ? 196 : this.maskHeight + 1;
            this.mMask?.getComponent(UITransform)?.setContentSize(this.maskWidth++, this.maskHeight++);
        }, 50);
    }

    clearAnim() {
        clearInterval(this.glowEffectTimer);
        this.mMask?.getComponent(UITransform)?.setContentSize(193, 240);
    }



    onDestroy() {
        EventManager.Instance.removeAll(this);
    }

}
