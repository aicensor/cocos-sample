
import { _decorator, Component, Node, Label, ParticleSystem2D } from 'cc';
import { Util } from '../../Utils/Util';
const { ccclass, property } = _decorator;

@ccclass('UITips')
export class UITips extends Component {

    @property(Node)
    public labelNode: Node = null as unknown as Node;
    @property(Node)
    public particle2dNode: Node = null as unknown as Node;
    @property(Node)
    public bgNode: Node = null as unknown as Node;

    private particle2d: ParticleSystem2D;
    public isAddScene:boolean = false; //是否已经添加到场景的
    public isShowParticle2d:boolean = false;  //是否显示2d粒子

    start() {
        //屏幕适配
        Util.ScreenAdapt(this.node);
    }

    /**
     * 设置标签文字
     * @param str 
     */
    public set LabelText(str: string) {
        (this.labelNode.getComponent(Label) as Label).string = str;
    }

    public startParticle2d(): void {
        if(this.particle2dNode){
            this.particle2d = this.particle2dNode.getComponent(ParticleSystem2D);
            if(this.particle2d){
                this.particle2d.resetSystem();
            }
        }
    }

}
