import { _decorator, Component, Node, Material, MeshRenderer, EventTouch } from 'cc';
const { ccclass, property } = _decorator;

@ccclass('DissolveEffect')
export class DissolveEffect extends Component {
     
    // @property
    delayTime = 1;//4.2;

    // @property([Material])
    public mats:Material[] = [];

    _mat:Material;
    _startTime:number = 0;
    _playTime:number = 0;
    start() {
        // this.play();
    }
    

    /**
     * 播放溶解特效
     * @param timeS 
     */
   public play(timeS:number=0){
        // this._playTime = timeS;
        // this._startTime = Date.now() + this.delayTime*1000;
        // this.setDissolveThreshold(0.0);
    }

    update(deltaTime: number) {
        if(this._startTime && this._playTime && this._startTime < Date.now()){
            let timeElapsed = (Date.now() - this._startTime)/1000.0;
            let factor = timeElapsed / this._playTime;
            if(factor >= 1.0 || factor < 0){
                factor = 1.0;
                this._startTime = 0;
                this._playTime = 0;
            }
            // //console.log('DissolveEffect update')
            this.setDissolveThreshold(factor);
        }
    }

    private setDissolveThreshold(factor:number){
        for(let i = 0; i < this.mats.length; ++i){
            this.mats[i].setProperty('dissolveThreshold', factor);
        }
    }

    /**
     * 显示
     */
    public show(){
        // this.play(0);
        this.node.active = true;
    }

    /**
     * 隐藏
     */
    public hide(){
        // this.play(-1);
        this.node.active = false;
    }

    // added by kky1106 for ram test
    onDestroy () {
        console.log("===DissolveEffect Destroyed===");
        this.mats = [];
    }
    // ---end
}

