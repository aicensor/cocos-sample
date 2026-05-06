import { _decorator, director, find, Sprite, Label, ParticleSystem2D } from 'cc';
import { UIWindow } from './Common/UIWindow';
import { EventManager } from './Common/Event/EventManager';
import { DataManager } from '../Managers/DataManager';
import { AchievementVo } from './Battle/Vo/AchievementVo';
import { SoundDefine } from '../../../Scripts/Sound/SoundDefine';
import { SoundManager } from '../../../Scripts/Sound/SoundManager';
import { LoadResUtil } from '../../../Scripts/Utils/LoadResUtil';
import { UserService } from '../Services/UserService';
const { ccclass, property } = _decorator;

@ccclass('UIShowItem')
export class UIShowItem extends UIWindow {
    private particle2d: ParticleSystem2D;

    start() {
        this.particle2d = find(`Particle2D`, this.node).getComponent(ParticleSystem2D);
    }

    onEnable() {
        for (let i = 1; i < 11; i++) {
            let itemNode = find(`Panel/Scroll/grid/UIShowItem${i}`, this.node);
            itemNode.active = false;
        }
    }

    public async SetItemInfo(id: number, num: number) {
        let titleNode = find(`Panel/Title`, this.node);
        titleNode.getComponent(Label).string = 'AA';

        let itemNode = find(`Panel/Scroll/grid/UIShowItem0`, this.node);
        itemNode.getChildByName('imgSprite').getComponent(Sprite).spriteFrame = LoadResUtil.getPictures(DataManager.Instance.items[id].Icon1);
        // itemNode.getChildByName('countLabel').getComponent(Label).string = `x${num}`;
        itemNode.getChildByName('itemName').getComponent(Label).string = DataManager.Instance.items[id].Name + 'x' + UserService.Instance.numformat(num);

        // SoundManager.Instance.PlaySound(SoundDefine.SFX_Success);
        this.startParticle2d();
    }

    public async SetItemInfoList(title:string, itemList:Array<AchievementVo>) {
        let titleNode = find(`Panel/Title`, this.node);
        titleNode.getComponent(Label).string = title;

        for (let i = 0; i < itemList.length; i++) {
            let itemObj = itemList[i];
            let itemDefine = DataManager.Instance.items[itemObj.itemId];
            let itemNode = find(`Panel/Scroll/grid/UIShowItem${i}`, this.node);
            itemNode.active = true;
            itemNode.getChildByName('imgSprite').getComponent(Sprite).spriteFrame = LoadResUtil.getPictures(itemDefine.Icon1);
            // itemNode.getChildByName('countLabel').getComponent(Label).string = `x${num}`;
            if(itemObj.itemId !== 23) {
                itemNode.getChildByName('itemName').getComponent(Label).string = itemDefine.Name + `x${itemObj.count}`;
            } else {
                if(itemObj.count > 0) {
                    itemNode.getChildByName('itemName').getComponent(Label).string = itemDefine.Name + "+" + itemObj.count;
                } else if(itemObj.count < 0){
                    itemNode.getChildByName('itemName').getComponent(Label).string = itemDefine.Name + itemObj.count;
                } else {
                    itemNode.active = false;
                    this.node.active = false;
                    return;
                }
                
            }
            
        }

        // SoundManager.Instance.PlaySound(SoundDefine.SFX_Success);
        this.startParticle2d();
    }

    public startParticle2d(): void {
        if(!this.particle2d){
            this.particle2d = find(`Particle2D`, this.node).getComponent(ParticleSystem2D);
        }
        this.particle2d.resetSystem();
    }

    onDestroy() {
        //console.log('onDestroy');
        EventManager.Instance.removeAll(this);
    }
}


