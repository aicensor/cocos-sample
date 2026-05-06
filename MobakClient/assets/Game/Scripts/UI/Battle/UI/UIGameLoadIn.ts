
import { _decorator, Component, Node, Label } from 'cc';
const { ccclass, property } = _decorator;

@ccclass('UIGameLoadIn')
export class UIGameLoadIn extends Component {


    onLoad(){
      this.show();
    }
 
    start () {
        
    }

    /**
     * 显示
     */
    public show(){
      this.node.active = true;
    }

    /**
     * 隐藏
     */
    public hide(){
      this.node.active = false;
    }

    /**
     * 判断是否已显示
     */
    public isShow(){
      return this.node.active;
    }
  
}
