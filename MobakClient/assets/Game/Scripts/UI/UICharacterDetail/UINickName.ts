import { Color, Label, Sprite, _decorator } from 'cc';
import { User } from '../../Models/User';
import { UserService } from '../../Services/UserService';
import { ListViewItem } from '../Common/ListView/ListViewItem';
const { ccclass, property } = _decorator;

@ccclass('UINickName')
export class UINickName extends ListViewItem {
    @property(Label)
    private mNameLabel: Label;    

    public mName = "avatar_male";   

    async setItemInfo(name: string){
        this.mName = name;

        this.doSelect(this.mName == User.Instance.user.nickname);
        this.mNameLabel.string = this.mName;    
        if(this.mName.length == 0)this.node.active = false;
    }

    doSelect (selected: boolean) { 
        if(selected)this.node.children[0].getComponent(Sprite).color = new Color(255, 0, 0);
        else this.node.children[0].getComponent(Sprite).color = new Color(255, 255, 255);
    }
}


