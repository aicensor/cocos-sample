/**
 * ItemGraph.ts – Draws an item‑combination tree.
 * Works on Cocos Creator 2.x and 3.x.
 */

import {
    _decorator, Component, Node, Sprite, SpriteFrame,
    Label, Graphics, Color,
    UITransform
} from 'cc';
import { LoadResUtil } from 'db://assets/Scripts/Utils/LoadResUtil';
import { DataManager } from '../../Managers/DataManager';
import { UIShop } from './UIShop';
import { UIBattleShopItemInfo } from './UIBattleShopItemInfo';
import { UIShopDetailItem } from './UIShopDetailItem';
import { UIBattleShopItemDetail } from './UIBattleShopItemDetail';
import { EventManager } from '../Common/Event/EventManager';
import { EventType } from '../Common/Event/EventType';
import { UIBattleShop } from './UIBattleShop';
const { ccclass, property } = _decorator;

@ccclass('ItemGraph2')
export class ItemGraph2 extends Component {
    /** SpriteFrames indexed by item ID (index = ID). */
    @property(Node)
    TopChild: Node;
    @property([Node])
    TwoChilds: Node[] = [];
    @property([Node])
    ThreeChilds: Node[] = [];
    @property(Graphics)
    graphics: Graphics;

    @property(UIBattleShopItemDetail)
    uiBattleShopItemDetail : UIBattleShopItemDetail;
    

    /** Distance in pixels between two vertical levels. */
    @property
    stepY: number = 120;

    iconSize: number = 30;

    public uiShop : UIShop;

    // -----------------------------------------------------------------
    // Lifecycle hook – build the tree once when the node is added
    // -----------------------------------------------------------------
    onLoad() {
        EventManager.Instance.addListener(EventType.OnBattleItemClick, this.OnBattleItemClick, this)
    }

    start() {
        this.DrawItemTree(-1);
    }

    OnBattleItemClick(param : any) {
        let isDrawItemGraph = param[2];
        if (!isDrawItemGraph) return;
        let itemId = param[1];
        this.DrawItemTree(itemId);        
    }

    DrawItemTree(id: number) {
        console.log('draw item - id : ', id);
        let this_ = this;
        let item = DataManager.Instance.battleItems[id];

        // this.setItemInfo(this.TopChild, id);
        this.TopChild.getComponent(UIBattleShopItemInfo).SetItemInfo(item, false, false, false);
        // this.TopChild.getChildByName('icon').getComponent(Sprite).spriteFrame = LoadResUtil.getPictures(item.Icon);
        // this.TopChild.getChildByName('name').getComponent(Label).string = item.Name;
        // this.TopChild.getChildByName('price').getComponent(Label).string = item.Price + '';

        // if (!Array.isArray(item.RecipeIds)) return 0;

        let recipeLength = !Array.isArray(item?.RecipeIds) ? 0 : item.RecipeIds.length;
        if (recipeLength == 0) {
            this.TwoChilds.forEach(node => {
                node.active = false;
            })
            this.ThreeChilds.forEach(node => {
                node.active = false;
            })
            this.node.getChildByName('top-two-line').active = false;
            this.node.getChildByName('top-three-line').active = false;
        } else if (recipeLength == 1) {

        } else if (recipeLength ==2) {
            // item.RecipeIds.forEach(itemId => {
            //     this_.TwoChilds
            // })
            // this.TwoChilds.forEach((node: Node, i: number) => {
            //     node.active = true;
            //     this_.setItemInfo(node, item.RecipeIds[i]);
            // })
            this.TwoChilds[0].active = true;
            this.TwoChilds[1].active = true;
            this.setItemInfo(this.TwoChilds[0], item.RecipeIds[0]);
            this.setItemInfo(this.TwoChilds[1], item.RecipeIds[1]);
            this.ThreeChilds[0].active = false;
            this.ThreeChilds[1].active = false;
            this.ThreeChilds[2].active = false;
            this.node.getChildByName('top-two-line').active = true;
            this.node.getChildByName('top-three-line').active = false;
            // this.ThreeChilds.forEach(node => {
            //     node.active = false;
            // })
        } else if (recipeLength == 3) {
            this.TwoChilds[0].active = false;
            this.TwoChilds[1].active = false;
            this.ThreeChilds[0].active = true;
            this.ThreeChilds[1].active = true;
            this.ThreeChilds[2].active = true;
            this.setItemInfo(this.ThreeChilds[0], item.RecipeIds[0]);
            this.setItemInfo(this.ThreeChilds[1], item.RecipeIds[1]);
            this.setItemInfo(this.ThreeChilds[2], item.RecipeIds[2]);
            this.node.getChildByName('top-two-line').active = false;
            this.node.getChildByName('top-three-line').active = true;
        }
    }

    setItemInfo(node:Node, itemId: number) {
        let item = DataManager.Instance.battleItems[itemId];
        node.getChildByName('itemInfo').getComponent(UIBattleShopItemInfo).SetItemInfo(item, false, false, false);
        // node.getChildByName('ItemInfo').getChildByName('icon').getComponent(Sprite).spriteFrame = LoadResUtil.getPictures(item.Icon);
        // node.getChildByName('ItemInfo').getChildByName('name').getComponent(Label).string = item.Name;
        // node.getChildByName('ItemInfo').getChildByName('price').getComponent(Label).string = item.Price + '';

        let recipeLength = !Array.isArray(item.RecipeIds) ? 0 : item.RecipeIds.length;
        if (recipeLength == 0) {
            node.getChildByName('ChildNodes').getChildByName('itemInfo1').active = false;
            node.getChildByName('ChildNodes').getChildByName('itemInfo2').active = false;
            node.getChildByName('single-line').active = false;
            node.getChildByName('plus-line').active = false;
        } else if (recipeLength == 1) {
            node.getChildByName('ChildNodes').getChildByName('itemInfo1').active = true;
            node.getChildByName('ChildNodes').getChildByName('itemInfo2').active = false;

            let childItem = DataManager.Instance.battleItems[item.RecipeIds[0]];
            node.getChildByName('ChildNodes').getChildByName('itemInfo1').getComponent(UIBattleShopItemInfo).SetItemInfo(childItem, false, false, false);
            
            // node.getChildByName('ChildNodes').getChildByName('ItemInfo1').getChildByName('icon').getComponent(Sprite).spriteFrame = LoadResUtil.getPictures(childItem.Icon);
            // node.getChildByName('ChildNodes').getChildByName('ItemInfo1').getChildByName('name').getComponent(Label).string = childItem.Name;
            // node.getChildByName('ChildNodes').getChildByName('ItemInfo1').getChildByName('price').getComponent(Label).string = childItem.Price + '';

        } else if (recipeLength == 2) {
            node.getChildByName('single-line').active = true;
            node.getChildByName('plus-line').active = true;
            node.getChildByName('ChildNodes').getChildByName('itemInfo1').active = true;
            node.getChildByName('ChildNodes').getChildByName('itemInfo2').active = true;

            let childItem = DataManager.Instance.battleItems[item.RecipeIds[0]];
            node.getChildByName('ChildNodes').getChildByName('itemInfo1').getComponent(UIBattleShopItemInfo).SetItemInfo(childItem, false, false, false);

            // node.getChildByName('ChildNodes').getChildByName('ItemInfo1').getChildByName('icon').getComponent(Sprite).spriteFrame = LoadResUtil.getPictures(childItem.Icon);
            // node.getChildByName('ChildNodes').getChildByName('ItemInfo1').getChildByName('name').getComponent(Label).string = childItem.Name;
            // node.getChildByName('ChildNodes').getChildByName('ItemInfo1').getChildByName('price').getComponent(Label).string = childItem.Price + '';

            let childItem2 = DataManager.Instance.battleItems[item.RecipeIds[1]];
            node.getChildByName('ChildNodes').getChildByName('itemInfo2').getComponent(UIBattleShopItemInfo).SetItemInfo(childItem2, false, false, false);

            // node.getChildByName('ChildNodes').getChildByName('ItemInfo2').getChildByName('icon').getComponent(Sprite).spriteFrame = LoadResUtil.getPictures(childItem2.Icon);
            // node.getChildByName('ChildNodes').getChildByName('ItemInfo2').getChildByName('name').getComponent(Label).string = childItem2.Name;
            // node.getChildByName('ChildNodes').getChildByName('ItemInfo2').getChildByName('price').getComponent(Label).string = childItem2.Price + '';

        } else if (recipeLength == 3) {
            node.getChildByName('ChildNodes').getChildByName('itemInfo1').active = false;
            node.getChildByName('ChildNodes').getChildByName('itemInfo2').active = false;
            node.getChildByName('single-line').active = false;
            node.getChildByName('plus-line').active = false;
        }
    }

    onDestroy() {
        EventManager.Instance.removeAll(this);
    }

}
