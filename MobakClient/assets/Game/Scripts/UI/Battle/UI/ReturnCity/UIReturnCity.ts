import { _decorator, Component, Node, Label, ProgressBar } from 'cc';
import { Buff } from '../../Models/Buff';
const { ccclass, property } = _decorator;

@ccclass('UIReturnCity')
export class UIReturnCity extends Component {


    @property(ProgressBar)
    public progressBar:ProgressBar;

    private buff:Buff;

    public show(buff:Buff){
      this.buff = buff;
      this.currentTime = 0;
      this.node.active = true;
    }

    public hide(){
      this.node.active = false;
    }

    private currentTime:number = 0;
    update(dt: number) {
        if(this.buff){
          this.currentTime += dt * 1000;
          if(this.currentTime > this.buff.time){
            this.currentTime = this.buff.time;
          }
          this.progressBar.progress = this.currentTime / this.buff.Define.Duration;
        }
    }
}


