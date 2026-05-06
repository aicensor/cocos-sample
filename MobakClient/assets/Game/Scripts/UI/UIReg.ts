
import { _decorator, Component, Node, EditBox, director, ProgressBar } from 'cc';
import { MessageBox } from './Common/MessageBox';
import { UserService } from '../Services/UserService';
import { Util } from '../Utils/Util';
const { ccclass, property } = _decorator;

@ccclass('UIReg')
export class UIReg extends Component {

    @property(EditBox)
    private userName:EditBox;

    @property(EditBox)
    private password:EditBox;

    // @property(ProgressBar)
    // private progressBar:ProgressBar;
    
    private timer=null;
    private currentPos:number=0;  //当前位置时间
    private witeTime:number=10; //等待时间

    public reg(){
        // //console.log('reg')
        // let userName2 = this.userName.string;
        // let password2 = this.password.string;
        // //console.log('userName2='+userName2+",password2="+password2)
        if (!this.userName.string) { 
            MessageBox.Show("AAAA AAAAAA.");
            return;
        }
        if (!this.password.string) {
            MessageBox.Show("AAA AAAAAA.");
            return;
        }
        // SoundManager.Instance.PlaySound(SoundDefine.SFX_UI_Click);
        UserService.Instance.SendRegister(this.userName.string, this.password.string);
        
        // this.progressBar.node.active = true;
        // this.currentPos = this.witeTime;
        // let this_ = this;
        // clearInterval(this.timer);
        // this.timer=setInterval(function(){
        //     this_.currentPos --;
        //     if(this_.currentPos < 0){
        //         this_.currentPos = this_.witeTime;
        //         this_.progressBar.node.destroy();
        //         clearInterval(this_.timer);
        //         return;
        //     }
        //     this_.progressBar.progress = this_.currentPos / this_.witeTime;
        // }, 1000);
    }

    public back(){
        Util.IsLogin = false;
        director.loadScene(/*'Loading'*/'UIMain');
    }

   
    start () {
    //    this.progressBar.node.active = false;
    }

    // update (deltaTime: number) {
    //     // [4]
    // }
}
