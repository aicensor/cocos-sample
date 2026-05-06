import { _decorator, Component, Node, Label, Sprite } from 'cc';
import { User } from '../Models/User';
import { UserService } from '../Services/UserService';
const { ccclass, property } = _decorator;

/*
    Author: beast
    CreatedAt: 2025.10.25.
*/

@ccclass('UserScript')
export class UserScript extends Component {

    @property(Label)
    public nicknameText: Label = null as unknown as Label;

    @property(Label)
    public levelText: Label = null as unknown as Label;

    @property(Label)
    public expText: Label = null as unknown as Label;

    @property(Sprite)
    public expProcessBar: Sprite;    

    @property(Label)
    public mCoinLabel: Label = null as unknown as Label;

    public Init() {
        this.nicknameText.string = User.Instance.user.nickname;
        this.mCoinLabel.string = UserService.Instance.numformat(User.Instance.user.coin);
    }

    // start() {

    // }

    // update(deltaTime: number) {
        
    // }
}


