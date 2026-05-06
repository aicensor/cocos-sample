import { _decorator, Component, Label, Node, Sprite } from 'cc';
import { LoadResUtil } from 'db://assets/Scripts/Utils/LoadResUtil';
import { UserService } from '../Services/UserService';
const { ccclass, property } = _decorator;

@ccclass('UIUserItem')
export class UIUserItem extends Component {

    @property(Sprite)
    private userAvatar: Sprite = null as unknown as Sprite;


    @property(Label)
    private userName: Label = null as unknown as Label;

    start() {

    }

    update(deltaTime: number) {
        
    }

    public init(param: any) {
        if(param.nickName) {
            this.userName.string = param.nickName;
        }

        if(param.user && param.user.avatar) {
           UserService.Instance.drawAvatar(param.user.avatar, this.userAvatar);
        }
    }
}


