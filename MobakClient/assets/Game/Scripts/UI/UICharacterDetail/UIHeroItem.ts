import { _decorator, Component, Input, Label, Material, Node, Sprite, SpriteFrame, UITransform } from 'cc';
import { ListViewItem } from '../Common/ListView/ListViewItem';
import { CharacterDefine } from '../../Data/CharacterDefine';
import { LoadResUtil } from 'db://assets/Scripts/Utils/LoadResUtil';
import { User } from '../../Models/User';
import { EventManager } from '../Common/Event/EventManager';
import { DateUtil } from '../../Utils/DateUtil';
import { UserService } from "../../Services/UserService";

const { ccclass, property } = _decorator;

@ccclass('UIHeroItem')
export class UIHeroItem extends ListViewItem {

    @property(Sprite)
    public heroImg:Sprite = null as unknown as Sprite;

    @property(Label)
    public nameLabel: Label = null as unknown as Label;
    @property(Sprite)
    public selectedImg: Sprite = null as unknown as Sprite;
    @property(Sprite)
    public selectedNowImg: Sprite = null as unknown as Sprite;
    @property(Sprite)
    public experienceSprite: Sprite = null as unknown as Sprite;
    @property(Sprite)
    public blackBgSprite: Sprite;

    private define: CharacterDefine = null as unknown as CharacterDefine;

    public tCharacterId: number = 0;

    @property(Material)
    public material: Material = null as unknown as Material;

    private finishSelect:boolean = false;

    start() {

    }

    update(deltaTime: number) {
        
    }

    onEnable() {
        this.node.on(Input.EventType.TOUCH_END, this.onTouchEnd2, this);
    }
    

    private lastTapTime = 0;
    private readonly doubleTapThreshold = 300; // milliseconds for double click detection

    private onTouchEnd2(touch: Touch) {
        const now = Date.now();
        if (now - this.lastTapTime < this.doubleTapThreshold) {
            this.doubleClick();
            this.lastTapTime = 0; // reset after double tap
        } else {
            this.OnPointerClick();
            this.lastTapTime = now;
        }
    }

    private doubleClick(): void {
        UserService.Instance.SendSwitchCharacter(this.tCharacterId);
        // console.log('doubleClick triggered for character ID:', this.tCharacterId);
    }
    
    public onSelected(selected: boolean): void {
        console.log('selected=' + selected)
        if (this.finishSelect)return;
        if (selected) {  //预选
            this.selectedNowImg.node.active = true;
        } else if (this.selectedNowImg) {
            this.selectedNowImg.node.active = false;
        }
    }

    public async SetItemInfo(define: CharacterDefine): Promise<void> {
        try {
            if( define !== undefined ) {
                console.log("==========defined");
                this.node.active = true;
                
                this.heroImg.node.active = true;
                this.nameLabel.node.active = true;

                this.heroImg.spriteFrame = LoadResUtil.getPictures(define.UpperBodyImg);
                // let uiTransform = this.heroImg.node.getComponent(UITransform) as unknown as UITransform;
                // uiTransform.width = 92;
                // uiTransform.height = 122;
                this.define = define;
                this.nameLabel.string = define.Name;
                this.tCharacterId = define.ID;
                this.selectedNowImg.node.active = false;
                
                if ( User.Instance.user.character?.cid == define.ID) {
                    this.selectedImg.node.active = true;
                    this.heroImg.node.getComponent(Sprite).grayscale = true;
                } else {
                    this.selectedImg.node.active = false;
                }
                
                //console.log("===UiHeroItem setItemInfo===" + define['duration'] );
                if( define['duration'] !== undefined) {
                    // this.experienceSprite.node.active = true;
                    // this.node.getChildByName("image").getComponent(Sprite).grayscale = true;
                    this.node.getChildByName('durationCircle').active = true;
                    this.node.getChildByName('durationLabel').getComponent(Label).string = DateUtil.getCustomDate(define['duration']) + "AA";
                    this.node.getChildByName('durationLabel').getComponent(Label).node.active = true;
                    // this.node.getChildByName('name').getComponent(Label).customMaterial = this.material;
                    this.node.getChildByName('name').getComponent(Label).node.active = true;
                } else {
                    // this.experienceSprite.node.active = false;
                    this.node.getChildByName("image").getComponent(Sprite).grayscale = false;
                    this.node.getChildByName('durationCircle').active = false;
                    this.node.getChildByName('durationLabel').getComponent(Label).string = "";
                    this.node.getChildByName('durationLabel').getComponent(Label).node.active = true;
                }

                if (define.IsNew) {
                    this.blackBgSprite.node.active = false;
                } else {
                    this.blackBgSprite.node.active = true;
                }
            } else {
                this.node.active = false;
                // let image = this.node.getChildByName('image').active = false;
                // let title = this.node.getChildByName('title').active = false;
                // let name = this.node.getChildByName('name').active = false;
                // let selectedBg = this.node.getChildByName('selectedBg').active = false;
                // let durationCircle = this.node.getChildByName('durationCircle').active = false;
                // let durationLabel = this.node.getChildByName('durationLabel').active = false;
                // let purchasedBadge = this.node.getChildByName('purchasedBadge').active = false;
                // let selectedBg2 = this.node.getChildByName('selectedBg-001').active = false;
                console.log("==========undefined");
            }
            
        } catch (err) {
            //console.log(err)
        }
    }

    
    public async SetItemInfo2(define: CharacterDefine): Promise<void> {
        try {
            if( define !== undefined ) {
                this.heroImg.spriteFrame = LoadResUtil.getPictures(define.Avatar);
                let uiTransform = this.heroImg.node.getComponent(UITransform) as unknown as UITransform;
                uiTransform.width = 92;
                uiTransform.height = 122;
                this.define = define;
                this.nameLabel.string = define.Name;
                this.tCharacterId = define.ID;
                this.experienceSprite.node.active = false;
                this.node.getChildByName('durationCircle').active = false;
                this.node.getChildByName('durationLabel').getComponent(Label).string = '';
                this.selectedImg.node.active = false;
                this.selectedNowImg.node.active = false;

                if (define.IsNew) {
                    this.blackBgSprite.node.active = false;
                } else {
                    this.blackBgSprite.node.active = true;
                }
                // if ( User.Instance.user.character?.cid == define.ID) {
                //     this.selectedImg.node.active = true;
                //     this.heroImg.node.getComponent(Sprite).grayscale = true;
                // } else {
                //     this.selectedImg.node.active = false;
                // }
                
                //console.log("===UiHeroItem setItemInfo===" + define['duration'] );
                // if( define['duration'] !== undefined) {
                //     this.experienceSprite.node.active = true;
                //     // this.node.getChildByName("image").getComponent(Sprite).grayscale = true;
                //     this.node.getChildByName('durationCircle').active = true;
                //     this.node.getChildByName('durationLabel').getComponent(Label).string = DateUtil.getCustomDate(define['duration']) + "AA";
                //     this.node.getChildByName('name').getComponent(Label).customMaterial = this.material;
                // } else {
                //     this.experienceSprite.node.active = false;
                //     this.node.getChildByName("image").getComponent(Sprite).grayscale = false;
                //     this.node.getChildByName('durationCircle').active = false;
                //     this.node.getChildByName('durationLabel').getComponent(Label).string = "";
                // }
            } else {
                let image = this.node.getChildByName('image').active = false;
                let title = this.node.getChildByName('title').active = false;
                let name = this.node.getChildByName('name').active = false;
                let selectedBg = this.node.getChildByName('selectedBg').active = false;
                let durationCircle = this.node.getChildByName('durationCircle').active = false;
                let durationLabel = this.node.getChildByName('durationLabel').active = false;
                let purchasedBadge = this.node.getChildByName('purchasedBadge').active = false;
                let selectedBg2 = this.node.getChildByName('selectedBg-001').active = false;
            }
            
        } catch (err) {
            //console.log(err)
        }
    }
    
    onDestroy() {
        EventManager.Instance.removeAll(this);
        this.node.off(Node.EventType.TOUCH_END);
        this.node.off(Node.EventType.TOUCH_START);
        this.node.off(Node.EventType.TOUCH_MOVE);
    }

    public setGray() {
        this.heroImg.grayscale = true;
    }

    public setFinishSelect() {
        this.finishSelect = true;
    }

}


