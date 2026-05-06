import { _decorator, Component, Node, Sprite, Label, Color, Animation } from 'cc';
import { UIManager } from '../../../../Scripts/UI/Common/UIManager';
import { LoadResUtil } from '../../../../Scripts/Utils/LoadResUtil';
import { DataManager } from '../../Managers/DataManager';
import { User } from '../../Models/User';
import { RoomService } from '../../Services/RoomService';
import { TipsService } from '../../Services/TipsService';
import { UserService } from '../../Services/UserService';
import { UIWindow } from '../Common/UIWindow';
const { ccclass, property } = _decorator;

@ccclass('UIRoomJoiner')
export class UIRoomJoiner extends UIWindow {    

    @property(Sprite)
    private mUserAvatar: Sprite;

    @property(Label)
    private mNickName: Label;

    @property(Label)
    private mGeneralLevel: Label;

    @property(Sprite)
    private mGeneralAvatar: Sprite;

    @property(Node)
    private mStatusNode: Node;

    @property(Node)
    private mStatusNode1: Node;

    @property(Node)
    private mStatusNode2: Node;

    @property(Node)
    private mReadyBtn: Node;

    @property(Node)
    private mInviteBtn: Node;

    @property(Node)
    private lvBlueBg: Node;

    @property(Node)
    private lvRedBg: Node;

    public mCountDown = 30;

    public mRoomUser: any;

    public mTeamType = 0;

    private mUserId = -1 as Number;

    onEnable() {

    }

    doEmpty (matchType: number | undefined) {
        this.mNickName.node.parent.active = false;
        this.mGeneralLevel.node.active = false;
        this.mStatusNode.active = false;
        this.mGeneralAvatar.node.active = false;
        this.mUserAvatar.node.active = false;
        this.mInviteBtn.active = (matchType == 2);
        this.lvBlueBg.active = false;
        this.lvRedBg.active = false;
    }

    setBlue(){
        this.mTeamType = 1;
        let color = new Color(0, 173, 255);
        this.node.children[1].getComponent(Sprite).color = color;
        this.mNickName.node.parent.getComponent(Sprite).color = color;
        this.mUserAvatar.node.parent.parent.getComponent(Sprite).color = color;
        this.lvBlueBg.active = true;
        this.lvRedBg.active = false;
    }

    setUserInfo(owner: any, type: number, roomUser: any, isRed: boolean, isFull: boolean){
        this.mRoomUser = roomUser;
        
        this.mNickName.node.parent.active = true;
        this.mGeneralLevel.node.active = true;
        // this.mStatusNode.active = (type == 1);
        this.mGeneralAvatar.node.active = true;
        this.mUserAvatar.node.active = true;
        if(roomUser) this.mUserId = roomUser.userId;
        if(!isRed){
            let color = new Color(31, 95, 191);
            this.node.children[1].getComponent(Sprite).color = color;
            this.mNickName.node.parent.getComponent(Sprite).color = new Color(31, 95, 191, 190);
            this.mUserAvatar.node.parent.parent.getComponent(Sprite).color = new Color(31, 95, 191, 190);
            this.lvBlueBg.active = true;
            this.lvRedBg.active = false;
        }else{
            let color = new Color(183, 51, 51);
            this.node.children[1].getComponent(Sprite).color = color;
            this.mNickName.node.parent.getComponent(Sprite).color = new Color(183, 51, 51, 190);
            this.mUserAvatar.node.parent.parent.getComponent(Sprite).color = new Color(183, 51, 51, 190);
            this.lvBlueBg.active = false;
            this.lvRedBg.active = true;
        }
        // if (roomUser.cCharacterId == -1) {

        // } else {
        //     this.mGeneralAvatar.spriteFrame = LoadResUtil.getPictures(DataManager.Instance.characters[roomUser.cCharacterId].UpperBodyImg);
        // }
        // UserService.Instance.drawAvatar(roomUser.user.avatar, this.mUserAvatar);
        this.mNickName.string = roomUser.nickName;
        if (owner.playMode == 1) {
            this.mGeneralLevel.string = roomUser.user.character.level + "A";        
        } else {
            this.mGeneralLevel.string = owner.techModeLv + 'A';
        }

        if(roomUser.isReady == 0){
            UserService.Instance.drawAvatar(roomUser.user.avatar, this.mGeneralAvatar);

            this.mReadyBtn.active = (isFull && User.Instance.user.id == roomUser.userId) 
            
            if(isFull){
                this.mStatusNode.active = true;
                this.mStatusNode1.active = true;
                this.mStatusNode1.getComponent(Label).string = "AAA"                
                this.mStatusNode2.getComponent(Label).horizontalAlign = 0;                
                if(type == 1){
                    this.mStatusNode2.active = true;
                    this.mStatusNode1.getComponent(Label).horizontalAlign = 2;
                    this.mStatusNode2.getComponent(Label).string = " " + this.mCountDown;
                }else{
                    this.mStatusNode2.active = false;
                    this.mStatusNode1.getComponent(Label).horizontalAlign = 1;
                }
            }else{
                this.mStatusNode1.active = false;
                this.mStatusNode2.getComponent(Label).horizontalAlign = 1;

                this.mStatusNode2.active = true;
                this.mStatusNode2.getComponent(Label).string = this.mCountDown + "";
            }   
            if(type == 1)this.schedule(this.doCountDown, 1);
        }else{
            this.doReady();
            if (owner.playMode == 1) {
                this.changeAvatar();
            } else {
                UserService.Instance.drawAvatar(roomUser.user.avatar, this.mGeneralAvatar);
            }
        }        
    }

    
    // setTopbarUser(type: number, roomUser: any, isRed: boolean, isFull: boolean){
    setTopbarUser(type: number | undefined, roomUser: any, isRed: boolean, isFull: boolean | undefined){
        this.mRoomUser = roomUser;
        this.mStatusNode.active = false;
        this.mStatusNode1.active = false;
        this.mStatusNode2.active = false;
        this.mReadyBtn.active = false;
        this.mUserAvatar.node.active = false;
        
        this.mNickName.node.parent.active = true;
        this.mGeneralLevel.node.active = true;
        // this.mStatusNode.active = (type == 1);
        this.mGeneralAvatar.node.active = true;
        // this.mUserAvatar.node.active = true;
        if(isRed){
            let color = new Color(0, 173, 255);
            this.node.children[1].getComponent(Sprite).color = color;
            this.node.children[0].getComponent(Sprite).color = color;
            this.mNickName.node.parent.getComponent(Sprite).color = color;
            // this.mUserAvatar.node.parent.parent.getComponent(Sprite).color = color;
        }else{
            let color = new Color(221, 1, 27);
            this.node.children[1].getComponent(Sprite).color = color;
            this.node.children[0].getComponent(Sprite).color = color;
            this.mNickName.node.parent.getComponent(Sprite).color = color;
            // this.mUserAvatar.node.parent.parent.getComponent(Sprite).color = color;
        }

        if (roomUser.cCharacterId == -1) {

        } else {
            this.mGeneralAvatar.spriteFrame = LoadResUtil.getPictures(DataManager.Instance.characters[roomUser.cCharacterId].Avatar);
        }
        UserService.Instance.drawAvatar(roomUser.user.avatar, this.mUserAvatar);
        this.mNickName.string = roomUser.nickName;
        this.mGeneralLevel.string = roomUser.user.character.level + "A";        

        // if(roomUser.isReady == 0){
            // this.mReadyBtn.active = (isFull && User.Instance.user.id == roomUser.userId) 
            
            // if(isFull){
            //     this.mStatusNode.active = true;
            //     // this.mStatusNode1.active = true;
            //     this.mStatusNode1.getComponent(Label).string = "AAA"                
            //     this.mStatusNode2.getComponent(Label).horizontalAlign = 0;                
            //     if(type == 1){
            //         this.mStatusNode2.active = true;
            //         this.mStatusNode1.getComponent(Label).horizontalAlign = 2;
            //         this.mStatusNode2.getComponent(Label).string = " " + this.mCountDown;
            //     }else{
            //         this.mStatusNode2.active = false;
            //         this.mStatusNode1.getComponent(Label).horizontalAlign = 1;
            //     }
            // }else{
            //     this.mStatusNode1.active = false;
            //     this.mStatusNode2.getComponent(Label).horizontalAlign = 1;

            //     this.mStatusNode2.active = true;
            //     this.mStatusNode2.getComponent(Label).string = this.mCountDown + "";
            // }   
        //     if(type == 1)this.schedule(this.doCountDown, 1);
        // }else{
        //     this.doReady();
        // }        
    }

    setTopBarCharacter(cid:any, type:any) {
        if (DataManager.Instance.characters[cid] == null) return;
        this.mGeneralAvatar.spriteFrame = LoadResUtil.getPictures(DataManager.Instance.characters[cid].Avatar);
        if (type == 1) {        // 1 : click  2 : select
            this.mGeneralAvatar.grayscale = true;
        } 
        if (type == 2) {
            this.mGeneralAvatar.grayscale = false;
        }
    }

    addAnimation() {
        this.schedule(() => {
            // this.node.children[0].getComponent(Animation).play('anim_heart');
            this.getComponent(Animation).play('anim_heart');
        }, 1, 10, 0);
        // this.getComponent(Animation).play("anim_heart");
    }

    doCountDown (){
        if(this.mCountDown > 0){
            this.mCountDown--;
            if(this.mStatusNode1.active)this.mStatusNode2.getComponent(Label).string = "  " + this.mCountDown;
            else this.mStatusNode2.getComponent(Label).string = "" + this.mCountDown;
            if(this.mCountDown == 0)this.unschedule(this.doCountDown);
        }        
    }

    onClickReady(target:any){
        let roomUser : any;
        if(target) {
            roomUser = target.target.parent.getComponent(UIRoomJoiner) as UIRoomJoiner
        }
        if(this.mUserId !== -1 && (roomUser.mUserId == this.mUserId))  {
            UIManager.Instance.show("UILoading");
            RoomService.Instance.SendReadyStatus(true);
        } else {
            return;
        }
        
    }

    async doReady () {
        this.unschedule(this.doCountDown);
        this.mReadyBtn.active = false;
        this.mStatusNode1.getComponent(Label).horizontalAlign = 1;
        this.mStatusNode1.getComponent(Label).string = "AAA";
        this.mStatusNode2.active = false;
    }

    async changeAvatar() {
        this.mGeneralAvatar.spriteFrame = LoadResUtil.getPictures(DataManager.Instance.characters[this.mRoomUser?.cCharacterId]?.UpperBodyImg);
    }
}


