import { _decorator, Sprite, Component, Color } from 'cc';
import { ListViewItem } from '../Common/ListView/ListViewItem';
import { UserService } from '../../Services/UserService';
import { LoadResUtil } from '../../../../Scripts/Utils/LoadResUtil';
import { User } from '../../Models/User';
const { ccclass, property } = _decorator;

@ccclass('UIAvatar')
export class UIAvatar extends Component{

    @property(Sprite)
    private mAvatarSprite: Sprite;
    public mName = "avatar_male";

    async setItemInfo(name: string) {                
        this.mName = name;
        // //console.log("===setItemInfo===" + this.mName);
        if(this.mName == "avatar_male" || this.mName == "avatar_female"){
            this.mAvatarSprite.spriteFrame = LoadResUtil.getPictures(this.mName);
        }else{
            UserService.Instance.downloadImage("avatar", this.mName, this.mAvatarSprite);
        }

        this.doSelect(User.Instance.user.avatar == this.mName);
    }

    doSelect (selected: boolean) { 
        if(selected)this.node.getComponent(Sprite).color = new Color(255, 0, 0);
        else this.node.getComponent(Sprite).color = new Color(255, 255, 255);
    }

    
}


