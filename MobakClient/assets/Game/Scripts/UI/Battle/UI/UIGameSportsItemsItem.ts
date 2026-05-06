import { _decorator, Component, Node, Prefab, Label, Sprite, SpriteFrame, RichText, input, Input } from 'cc';
import { ListViewItem } from '../../Common/ListView/ListViewItem';
import { EventManager } from '../../Common/Event/EventManager';
import { UIGameAchievements } from './UIGameAchievements';
import { Creature } from '../Enities/Creature';
import { DataManager } from '../../../Managers/DataManager';
import { CharacterDefine } from '../../../Data/CharacterDefine';
import { User } from '../../../Models/User';
import { TeamType2 } from '../enums/TeamType2';
import { AchievementVo } from '../Vo/AchievementVo';
import { BattleManager } from '../Managers/BattleManager';
import { OptType } from '../enums/OptType';
import { Util } from '../../../Utils/Util';
import { BattleData } from '../Utils/BattleData';
import { EventType } from '../../Common/Event/EventType';
import { Buff } from '../Models/Buff';
import { UIGameSportsItems } from './UIGameSportsItems';
import { LoadResUtil } from '../../../../../Scripts/Utils/LoadResUtil';
import { NetConfig } from '../../../Network/NetConfig';
import { Constant } from 'db://assets/Scripts/Utils/Constant';
const { ccclass, property } = _decorator;

@ccclass('UIGameSportsItemsItem')
export class UIGameSportsItemsItem extends ListViewItem {

    @property(Sprite)
    public imgSprite: Sprite = null;
    @property(Label)
    public countLabel: Label = null;

    @property(Sprite)
    public overlay: Sprite = null;
    @property(Label)
    public cdText: Label = null;
    @property(Node)
    public disableNode: Node = null;  //禁用图片节点 
    @property(Sprite)
    public kuangSprite: Sprite = null;

    
    public sportsItem: AchievementVo = null;

    private buffDefineIdArr: Array<number> = null;
    private buff: Buff = null;
    private isShowTips:boolean = false;
    private uiGameSportsItems:UIGameSportsItems;
    // private itemDefine: any;
    private itemUseCd: number = 0;

    private countDownDuration: number = 0;

    public isCanUse: Boolean = false;

    onLoad() {
        this.node.on(Node.EventType.TOUCH_START, this.OnTouchStart, this)
        this.node.on(Node.EventType.TOUCH_END, this.OnTouchEnd, this)
        EventManager.Instance.addListener(EventType.OnBattleGameIn, this.OnBattleGameIn, this);
        // this.overlay.enabled = false;
        // this.cdText.enabled = false;
        this.setStatus(false);
        EventManager.Instance.addListener(EventType.OnDisableSkillUpdate, this.RefreshDisabledSkill, this);
        EventManager.Instance.addListener(EventType.OnBattleGameIn, this.RefreshDisabledSkill, this);
    }



     /**
     * 刷新禁用技能
     */
    private RefreshDisabledSkill(){
        let currentCharacter = BattleManager.Instance.currentCharacter;
        if(currentCharacter){
          this.disableNode.active = currentCharacter.battleAttribute.CanDisableSkillCount > 0;
        }
    }

    private OnBattleGameIn() {
        let this_ = this;
        EventManager.Instance.addListener(EventType.DoAddBuff, function (param: any) {
            let buff = param[0] as Buff;
            if (buff && this_.buffDefineIdArr && this_.buffDefineIdArr.indexOf(buff.Define.ID) != -1) {
                this_.buff = buff;
            }
        }, BattleManager.Instance.currentCharacter);
    }


    private OnTouchStart(e) {
        if (!this.sportsItem || this.sportsItem.count < 1 || (this.buff && (this.buff.Define.Duration - this.buff.time) > 0)) {
            if(this.isShowTips){
                this.uiGameSportsItems.tipsNode.active = true;
            }
            return;
        }
        Util.btnTouchStartAni(this.node);
    }

    /**
     * 技能按钮触摸结束
     */
    private OnTouchEnd(e) {
        if (!this.IsCanUse()){
            return;
        }
        this.countDownDuration = 50;
        //console.log('UIGameSportsItemsItem OnTouchEnd time='+(this.buff ? (this.buff.Define.Duration - this.buff.time) :'') + '，count='+(this.sportsItem.count))
        if (!this.sportsItem || this.sportsItem.count < 1 || (this.buff && (this.buff.Define.Duration - this.buff.time) > 0)) {
            if(this.isShowTips){
                this.uiGameSportsItems.tipsNode.active = false;
            }
            return;
        }
        Util.btnTouchEndAni(this.node);
        BattleData.frameHandle.opt = OptType.SportsItem;
        BattleData.frameHandle.optValue1 = this.sportsItem.itemId;
    }

    public IsCanUse() {
        if (this.overlay.enabled == true) {
            return false;
        }
        return true;
        // this.isCanUse = true;
        // return this.isCanUse;
    }

    public async SetItemInfo(sportsItem:AchievementVo,uiGameSportsItems:UIGameSportsItems, isShowTips:boolean = false){      
        this.sportsItem = sportsItem;
        this.uiGameSportsItems = uiGameSportsItems;
        this.isShowTips = isShowTips;
        let itemDefine = DataManager.Instance.items[sportsItem.itemId];
        if(itemDefine) {
            this.imgSprite.spriteFrame = LoadResUtil.getPictures(itemDefine.Icon3);
            this.countLabel.string = sportsItem.count + '';
            this.buffDefineIdArr = itemDefine.Buff;
            this.itemUseCd = itemDefine.UseCD;
        }
        
        console.log("==========set itemUseCd" + this.itemUseCd);
    }

    update(deltaTime: number) {
        // if (this.isCanUse) {
            this.countDownDuration += 16.667;
        // }
        if((!this.buff || (this.itemUseCd * 1000 - this.countDownDuration) < 1) && this.sportsItem){

            if(this.sportsItem.count < 1){
                this.overlay.fillRange = 1;
                this.overlay.enabled = true;
            }else{
                this.overlay.enabled = false;
            }
            this.cdText.enabled = false;
            return;
        }
        if (!this.buff) return;
        // let syTime = (this.itemUseCd * 1000 - this.buff.time);
        let syTime = this.countDownDuration;
        // let syTime = Math.round(this.countDownDuration);
        // console.log("==========item times cdTime" + this.countDownDuration);
        // console.log("==========item times time" + this.buff.time);
        // console.log("=========syTime : " + ((this.itemUseCd * 1000 - this.buff.time) + ''));
        // console.log("=========syTime : " + syTime);

        if (syTime > 0) {
            if (!this.overlay.enabled) this.overlay.enabled = true;
            if (!this.cdText.enabled) this.cdText.enabled = true;

            this.overlay.fillRange = 1- syTime / (this.itemUseCd * 1000 + 0.1);
            this.cdText.string = this.itemUseCd - Math.ceil(syTime / 1000) + '';
            // //console.log('cd ='+this.cdText.string)
        }
        else {
            if (this.overlay.enabled) this.overlay.enabled = false;
            if (this.cdText.enabled) this.cdText.enabled = false;
        }
        

        // if((!this.buff || (this.buff.Define.Duration - this.buff.time) < 1) && this.sportsItem){
        //     if(this.sportsItem.count < 1){
        //         this.overlay.fillRange = 1;
        //         this.overlay.enabled = true;
        //     }else{
        //         this.overlay.enabled = false;
        //     }
        //     this.cdText.enabled = false;
        //     return;
        // }
        // if (!this.buff) return;
        // let syTime = (this.buff.Define.Duration - this.buff.time);
        // if (syTime > 0) {
        //     if (!this.overlay.enabled) this.overlay.enabled = true;
        //     if (!this.cdText.enabled) this.cdText.enabled = true;

        //     this.overlay.fillRange = syTime / this.buff.Define.Duration;
        //     this.cdText.string = Math.ceil(syTime / 1000) + '';
        //     // //console.log('cd ='+this.cdText.string)
        // }
        // else {
        //     if (this.overlay.enabled) this.overlay.enabled = false;
        //     if (this.cdText.enabled) this.cdText.enabled = false;
        // }
    }

    public setStatus(active:boolean){
        this.imgSprite.node.active = active;
        this.countLabel.node.active = active;
        this.overlay.node.active = active;
        this.cdText.node.active = active;
        if(!active){
            this.disableNode.active = false;
        }
        this.kuangSprite.node.active = active;
        if (Constant.IsTestHeroMode) {
            this.node.active = false;
        } else {
            this.node.active = active;
        }
    }


    onDestroy() {
        //console.log('onDestroy')
        EventManager.Instance.removeAll(this);
        this.node.off(Node.EventType.TOUCH_START, this.OnTouchStart, this)
        this.node.off(Node.EventType.TOUCH_END, this.OnTouchEnd, this)
    }

}