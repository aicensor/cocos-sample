import { _decorator, Component, Node, Sprite, SpriteFrame, Button, Label, director, EventHandler, Color, Material } from 'cc';
import { TabView } from './TabView';
import { EventManager } from '../Event/EventManager';
import { LoadResUtil } from '../../../Utils/LoadResUtil';
import { CustomTabView } from './CustomTabView';
const { ccclass, property } = _decorator;

@ccclass('CustomTabButton')
export class CustomTabButton extends Component {
    @property(SpriteFrame)
    public activeSpriteFrame: SpriteFrame = null as unknown as SpriteFrame;     //选中状态图片
    @property(SpriteFrame)
    private normalSpriteFrame: SpriteFrame = null as unknown as SpriteFrame;  //未选中图片

    @property(Label)
    public tabName: Label = null as unknown as Label;     //选中状态文字颜色


    public tabView: CustomTabView = null as unknown as CustomTabView;

    public tabIndex: number = 0;
    public selected: boolean = false;

    private tabSprite: Sprite = null as unknown as Sprite;  //图片对象
    private btn: Button = null as unknown as Button;  //按钮
    
    // Use this for initialization
    start() {
        this.tabSprite = this.getComponent(Sprite) as Sprite;
        this.btn = this.getComponent(Button) as Button;

        if(!this.normalSpriteFrame){
            this.normalSpriteFrame = this.tabSprite.spriteFrame as SpriteFrame;
        }

        this.getComponent(Button)?.clickEvents.push(EventManager.Instance.createButtonClickEvent(this.node, "CustomTabButton", "OnClick"));
    }

    public SelectBtn(select: boolean): void {
        if (!this.node.active) {
            return;
        }
        // //console.log('SelectBtn select===', select, this.tabIndex)
        if(this.tabSprite){
            this.btn.normalSprite = this.tabSprite.spriteFrame = select ? this.activeSpriteFrame : null;
        }
        
        if (this.tabName) {
            if (select) {
                this.tabName.color = new Color(250, 230, 183);
            } else {
                this.tabName.color = new Color(60, 59, 55);
            }
        }
    }

    public async OnClick(): Promise<void> {
        if(this.tabView){
            this.tabView.SelectTab(this.tabIndex);
        }
    }
}