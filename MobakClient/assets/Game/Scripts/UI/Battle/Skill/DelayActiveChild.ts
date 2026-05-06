
import { _decorator, Component, Node, CCFloat } from 'cc';
import { BattleGlobal } from '../Utils/BattleGlobal';
const { ccclass, property } = _decorator;

/**
 * 子节点控制
 */
@ccclass('DelayActiveChild')
export class DelayActiveChild extends Component {

    @property(Node)
    public child:Node;
    @property(CCFloat)
    public delayTime:number;  //延时显示时间

    @property(CCFloat)
    public delayHideTime:number = -1;  //延时隐藏时间， 小于0则不隐藏

    onEnable(){
        this.ActiveChild(false);
        let this_  = this;
        setTimeout(function(){
            this_.ActiveChild(true);
        }, this.delayTime * 1000)
       
      if(this.delayHideTime > 0){
        setTimeout(function(){
          this_.ActiveChild(false);
        }, this.delayHideTime * 1000)
      }
    }

    start () { 
        
    }

    private ActiveChild(active:boolean)
    {
        if (this.child != null && this.child != this.node)
        {
            this.child.active=active;
            if(active){
                console.log("***DelayActiveChild***")
                BattleGlobal.playParticleEffect(this.child);
            }
        }
    }

}
