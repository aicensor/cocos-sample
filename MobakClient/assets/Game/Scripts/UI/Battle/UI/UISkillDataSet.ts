import { _decorator, Component, Node, EditBox } from 'cc';
import { DataManager } from '../../../Managers/DataManager';
import { TipsManager } from '../../TipsManager';
const { ccclass, property } = _decorator;

@ccclass('UISkillDataSet')
export class UISkillDataSet extends Component {

    @property(EditBox)
    public skillDataContent: EditBox = null


    

    onLoad(){
    }

    public show(){
        this.node.active = true;
    }

    public hide(){
        this.node.active = false;
    }

    public isActive() {
        return this.node.active;
    }

    /**
     * 保存数据
     */
    public SaveData(){
        if(this.skillDataContent.string){       
            DataManager.Instance.skills = JSON.parse(this.skillDataContent.string);    
            this.hide();
            // TipsManager.Instance.showTips('AAAA');    
        }
    }


    start() {

    }

    update(deltaTime: number) {
        
    }
}


