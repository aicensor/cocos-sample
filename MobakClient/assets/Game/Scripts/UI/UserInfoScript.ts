import { _decorator, Component, Node, Label, Sprite } from 'cc';
import { LoadResUtil } from '../../../Scripts/Utils/LoadResUtil';
import { User } from '../Models/User';
import { UserService } from '../Services/UserService';
const { ccclass, property } = _decorator;

/*
    Author: beast
    CreatedAt: 2025.10.25.
*/

@ccclass('UserInfoScript')
export class UserInfoScript extends Component {

    @property(Sprite)
    public avatarSprite: Sprite = null as unknown as Sprite;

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

    @property(Label)
    public mDiamondLabel: Label = null as unknown as Label;

    public Init() {
        if (User.Instance.user.avatar == "avatar_male" || User.Instance.user.avatar == "avatar_female") {
            this.avatarSprite.spriteFrame = LoadResUtil.getPictures(User.Instance.user.avatar);
        } else {
            UserService.Instance.downloadImage("avatar", User.Instance.user.avatar, this.avatarSprite);
        }

        this.nicknameText.string = User.Instance.user.nickname;
        this.mCoinLabel.string = UserService.Instance.numformat(User.Instance.user.coin);
        this.mDiamondLabel.string = UserService.Instance.numformat(User.Instance.user.diamond);

        this.levelText.string = User.Instance.user.userBattleLv + "A" || 0 + "A";
        this.expText.string = (User.Instance.user.userBattleExp || 0) + '/' + (User.Instance.user.userBattleLvExp || 0);
        if ((User.Instance.user.userBattleExp || 0) == 0) {
            this.expProcessBar.fillRange = 0.01;
        } else {
            this.expProcessBar.fillRange = User.Instance.user.userBattleExp / User.Instance.user.userBattleLvExp;
        }
    }

    public OnUserCoinChange(param: any) {
        this.mCoinLabel.string = UserService.Instance.numformat(User.Instance.user.coin);
    }

    public OnUserDiamondChange(param: any) {
        this.mDiamondLabel.string = UserService.Instance.numformat(User.Instance.user.diamond);
    }

    public OnUserBattleExpChange(param: any) {
        this.expText.string = (User.Instance.user.userBattleExp || 0) + '/' + (User.Instance.user.userBattleLvExp || 0);
        this.expProcessBar.fillRange = User.Instance.user.userBattleExp / User.Instance.user.userBattleLvExp;
        if ((User.Instance.user.userBattleExp || 0) == 0) {
          this.expProcessBar.fillRange = 0.01;
        } else {
          this.expProcessBar.fillRange = User.Instance.user.userBattleExp / User.Instance.user.userBattleLvExp;
        }
    }

    public OnUserBattleLvChange(param: any) {
        this.levelText.string = User.Instance.user.userBattleLv + "A" || 0 + "A";
    }

    // public OnUserVipLevelUpExpChange(param: any) {

    // }



    public OnCharacterExpChange(param: any) {
        // this.expText.string = (param || 0) + '/' + (1000);
        // this.expProcessBar.fillRange = param / 1000;

    }


    public OnCharacterLevelChange(param: any) {
    }

    public OnUpdateNicknameSuccess_UI() {
        this.nicknameText.string = User.Instance.user.nickname;
    }

    public OnUpdateAvatarSuccess_UI() {
        if (User.Instance.user.avatar == "avatar_male" || User.Instance.user.avatar == "avatar_female") {
            this.avatarSprite.spriteFrame = LoadResUtil.getPictures(User.Instance.user.avatar);
        } else {
            UserService.Instance.downloadImage("avatar", User.Instance.user.avatar, this.avatarSprite);
        }

    }
}


