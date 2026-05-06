import { UIWindow } from "../Common/UIWindow";
import { _decorator, Component, Node, Label, Sprite, SpriteFrame, loader, resources, director, Font, Prefab, instantiate, Button, sys, Input, find, Color } from 'cc';
import { MessageBox } from '../Common/MessageBox';
import { UISystemConfig } from '../UISystemConfig';
import { User } from '../../Models/User';
import { DataManager } from '../../Managers/DataManager';
import { TabView } from '../Common/TabView/TabView';
import { EventManager } from '../Common/Event/EventManager';
import { EventType } from '../Common/Event/EventType';
import { CharacterDefine } from '../../Data/CharacterDefine';
import proto from '../../../Proto/proto.js';
import { ListView } from '../Common/ListView/ListView';
import { ListViewItem } from '../Common/ListView/ListViewItem';
import { UserService } from "../../Services/UserService";
import { UIPromote } from "../UIPromote/UIPromote";
import { RankManager } from "../../Managers/RankManager";
import { FollowManager } from "../../Managers/FollowManager";
import { UIChat } from "../Chat/UIChat";
import { Util } from "../../Utils/Util";
import { SkillType } from "../Battle/enums/SkillType";
import { UIInputBox } from "../Common/UIInputBox";
import { InputBox } from "../Common/InputBox";
import { WxGame } from "../../Platform/WxGame";
import { TipsManager } from "../TipsManager";
import { UISkillDescPanel } from "../SkillDescPanel/UISkillDescPanel";
import { SkillDefine } from "../../Data/SkillDefine";
import { LoadResUtil } from "../../../../Scripts/Utils/LoadResUtil";
import { UIManager } from "../../../../Scripts/UI/Common/UIManager";
import { Constant } from "../../../../Scripts/Utils/Constant";
import { SoundDefine } from "../../../../Scripts/Sound/SoundDefine";
import { SoundManager } from "../../../../Scripts/Sound/SoundManager";
import { Loading } from "../Common/Loading";
import { UILoading } from "../Common/UILoading";
import List from "../Common/ScrollView/List";
import { UINickName } from "./UINickName";
import { UIAvatar } from "./UIAvatar";
import { UIMain } from "../UIMain";

const { ccclass, property } = _decorator;

@ccclass('UICharacterDetail')
export class UICharacterDetail extends UIWindow {

    @property(Label)
    public titleLabel = null as unknown as Label;
    @property(Sprite)
    public avatarSprite = null as unknown as Sprite;
    @property(Label)
    public nicknameLabel = null as unknown as Label;
    @property(Label)
    public userLvLabel = null as unknown as Label;
    @property(Label)
    public userExpLabel = null as unknown as Label;
    @property(Sprite)
    public genderSprite = null as unknown as Sprite;
    // added by vincent at 2025/09/22
    // @property(Button)
    // public editNameButton = null as unknown as Button;
    @property(Node)
    public fansNode = null as unknown as Node;
    @property(Node)
    public followNode = null as unknown as Node;
    @property(Node)
    public visitorNode = null as unknown as Node;
    @property(Node)
    public banChatNode = null as unknown as Node;
    @property(Node)
    public winNode = null as unknown as Node;
    @property(Node)
    public winPctNode = null as unknown as Node;
    @property(Node)
    public mvpNode = null as unknown as Node;
    @property(Node)
    public totalCountNode = null as unknown as Node;
    @property(Node)
    public gradeNode = null as unknown as Node;
    @property(Label)
    public herosTitleLabel = null as unknown as Label;
    @property(Node)
    public heroUseSpriteNode = null as unknown as Node;
    @property([Sprite])
    public heroUseSpriteList = [];

    @property(Label)
    public powerLabel = null as unknown as Label;
    @property(Sprite)
    public characterBodySprite = null as unknown as Sprite;
    @property(Label)
    public characterNameLabel = null as unknown as Label;
    @property(Sprite)
    public characterTypeSprite = null as unknown as Sprite;

    @property(Label)
    public characterLevelLable = null as unknown as Label;
    @property(Label)
    public characterExpLabel = null as unknown as Label;

    @property(Label)
    public attNameLabel = null as unknown as Label;
    @property(Label)
    public attLabel = null as unknown as Label;
    @property(Label)
    public attSpotLabel = null as unknown as Label;
    @property(Label)
    public defNameLabel = null as unknown as Label;
    @property(Label)
    public defLabel = null as unknown as Label;
    @property(Label)
    public defSpotLabel = null as unknown as Label;
    @property(Label)
    public hpNameLabel = null as unknown as Label;
    @property(Label)
    public hpLabel = null as unknown as Label;
    @property(Label)
    public hpSpotLabel = null as unknown as Label;
    @property(Label)
    public criNameLabel = null as unknown as Label;
    @property(Label)
    public criLabel = null as unknown as Label;
    @property(Label)
    public criSpotLabel = null as unknown as Label;
    @property(Label)
    public resuNameLabel = null as unknown as Label;
    @property(Label)
    public resuLabel = null as unknown as Label;
    @property(Label)
    public resuSpotLabel = null as unknown as Label;
    @property(Label)
    public speedNameLabel = null as unknown as Label;
    @property(Label)
    public speedLabel = null as unknown as Label;
    @property(Label)
    public speedSpotLabel = null as unknown as Label;
    @property(Label)
    public huiHpNameLabel: Label = null;
    @property(Label)
    public huiHpLabel: Label = null;
    @property(Label)
    public huiHpSpotLabel: Label = null;
    @property(Label)
    public cdNameLabel = null as unknown as Label;
    @property(Label)
    public cdLabel = null as unknown as Label;
    @property(Label)
    public cdSpotLabel = null as unknown as Label;
    @property(Label)
    public skillTitleLabel = null as unknown as Label;
    @property([Sprite])
    public skillSpriteArr: Array<Sprite> = [];

    @property(Node)
    public otherGroup = null as unknown as Node;
    @property(Button)
    public priChatButton = null as unknown as Button;
    @property(Node)
    public cancelFollowButton = null as unknown as Node;
    @property(Node)
    public followButton = null as unknown as Node;

    @property(TabView)
    public mTab = null as unknown as TabView;

    @property(Node)
    public mUINickNameNode = null as unknown as Node;


    private userId: number = 0;
    private tCharacterId: number = 0;
    private user: proto.Message.NUser = null as unknown as proto.Message.NUser;

    // nickname    
    @property(Node)
    public mNickNameListMain: Node;

    @property(Node)
    public mNickNameItem: Node;

    @property(Node)
    public mRightPanel: Node;

    // avatar    
    @property(Node)
    public mAvatarListMain: Node = null as unknown as Node;
    @property(Node)
    private mAvatarItem: Node;

    private mNickNameArray = [];

    @property(Label)
    private mAvatarLabel = null as unknown as Label;
    @property(Label)
    private mNickNameLabel = null as unknown as Label;

    @property(Label)
    private mAvatarCount = null as unknown as Label;
    @property(Label)
    private mNickNameCount = null as unknown as Label;        

    private index: number = -1;
    private mOwnAvatarArr = [];
    private mOwnNickArr = [];
    private mTabInited = [0, 0];

    public mContext: UIMain;

    private oldAvatar = null;
    private oldNick = null;


    public setContext(context: UIMain){
        this.mContext = context;
        this.mRightPanel.children[0].active = true;
        this.mRightPanel.children[1].active = false;
    }

    onEnable() {
        //console.log('===UICharacterDetail onEnable===')
        EventManager.Instance.addListener(EventType.OnFollowRes_UI, this.OnFollowRes_UI, this);
        EventManager.Instance.addListener(EventType.OnCharacterDetail_UI, this.OnCharacterDetail_UI, this);
        EventManager.Instance.addListener(EventType.OnUpdateNicknameSuccess_UI, this.OnUpdateNicknameSuccess_UI, this);
        EventManager.Instance.addListener(EventType.TabView_OnTabSelect, this.OnTabSelect, this);

        this.mOwnAvatarArr =  User.Instance.ownAvatarStr.split("/");        
        // console.log("===ownAvatarArr===" + this.mOwnAvatarArr);
        this.mOwnNickArr =  User.Instance.ownNicknameStr.split("/");        
        //console.log("===ownNickArr===" + this.mOwnNickArr);    
        this.mTabInited = [0, 0];
        this.oldAvatar = User.Instance.user.avatar;
        this.oldNick = User.Instance.user.nickname;
        this.refreshAvatars();

    }

    protected onLoad(): void {
        this.mTab.owner = this; 
        EventManager.Instance.addListener(EventType.OnSwitchAvatarAndNick, this.OnSwitchAvatarAndNickRefreshUI, this);
    }

    /**
     * 打开个人主页
     * @param userId  用户id 
     * @param tCharacterId  角色配置id
     */
    public async SendCharacterDetail(userId: number, tCharacterId: number) {
        await UIManager.Instance.show("UILoading") as UILoading; // Added by kky1106

        //console.log('SendCharacterDetail userId=' + userId + '，tCharacterId=' + tCharacterId);
        this.userId = userId;
        this.tCharacterId = tCharacterId;
        UserService.Instance.SendCharacterDetail(this.userId, this.tCharacterId);
        if (this.userId != User.Instance.user.id) {
            this.otherGroup.active = true;
            //console.log("======UiCharacterDetail.node", this.node);
            // this.node.getChildByName("Panel").getChildByName("TabView").active = false;
            // this.node.getChildByName("Panel").getChildByName("Hero").active = true;
        } else {
            this.otherGroup.active = false;
            // this.node.getChildByName("Panel").getChildByName("TabView").active = true;
            // this.node.getChildByName("Panel").getChildByName("Hero").active = false;
            // this.OnCharacterDetail_UI(null);
        }
    }

    private async OnCharacterDetail_UI(param: any) {
        
        UIManager.Instance.Close("UILoading"); // Added by kky1106

        let user: proto.Message.NUser = null;        
        let response = param[0] as proto.Message.CharacterDetailResponse;
        user = response.user as proto.Message.NUser;
        
        this.user = user;
        this.nicknameLabel.string = user.nickname;
        
        if( User.Instance.user.id !== response.user.id) {
            this.mRightPanel.children[0].active = false;
            this.mRightPanel.children[1].active = true;
        } else {
            this.mRightPanel.children[0].active = true;
            this.mRightPanel.children[1].active = false;
        }
        if(this.user.avatar == "avatar_male" || this.user.avatar == "avatar_female"){
            this.avatarSprite.spriteFrame = LoadResUtil.getPictures(this.user.avatar);
        }else{  
            UserService.Instance.downloadImage("avatar", this.user.avatar, this.avatarSprite);
        }

        this.userLvLabel.string = "AAAA " + (user.userLevel || 0) + "A";
        // this.userExpLabel.string = 'AA ' + (user.character?.exp || 0) + '/' + (user.character?.levelExp || 0);

        this.characterLevelLable.string = (user.character?.level || 0) + 'A';
        this.characterExpLabel.string = 'AA ' + (user.character?.exp || 0) + '/' + (user.character?.levelExp || 0);
        this.attLabel.string = '' + user.character?.att;
        this.attSpotLabel.string = '+' + (user.character?.attSpot || 0);
        this.defLabel.string = '' + user.character?.def;
        this.defSpotLabel.string = '+' + (user.character?.defSpot || 0);
        this.hpLabel.string = '' + user.character?.hp;
        this.hpSpotLabel.string = '+' + (user.character?.hpSpot || 0);
        this.criLabel.string = Util.toFixed(user.character?.cri, 1) + "%";
        this.criSpotLabel.string = '+' + (user.character?.criSpot || 0);
        this.resuLabel.string = Util.toFixed(user.character?.resu, 1) + "%";
        this.resuSpotLabel.string = '+' + (user.character?.resuSpot || 0);
        this.speedLabel.string = Util.toFixed((user.character?.speed || 0), 1) + "%";
        this.speedSpotLabel.string = '+' + (user.character?.speedSpot || 0);
        this.cdLabel.string = Util.toFixed(user.character?.cd, 1) + "%";
        this.cdSpotLabel.string = '+' + (user.character?.cdSpot || 0);
        this.huiHpLabel.string = Util.toFixed(user.character?.huiHp, 1) + "%";
        this.huiHpSpotLabel.string = '+' + (user.character?.huiHpSpot || 0);

        //战绩
        this.winNode.getChildByName('Label').getComponent(Label).string = '' + user.vicCount + "A";
        this.winPctNode.getChildByName('Label').getComponent(Label).string = '' + Util.toFixed((user.vicCount / user.fightCount * 100), 0) + '%';
        this.mvpNode.getChildByName('Label').getComponent(Label).string = '' + user.mvpCount + "A";
        this.totalCountNode.getChildByName('Label').getComponent(Label).string = '' + user.fightCount + "A";

        //粉丝数 关注数
        this.fansNode.getChildByName('countLabel').getComponent(Label).string = user.fansCount + '';
        this.followNode.getChildByName('countLabel').getComponent(Label).string = user.followCount + '';

        //常用英雄暂时只设置当前的
        for (let i = 0; i < 5; i++) {
            let imgNode = this.heroUseSpriteNode.getChildByName(`Hero${i + 1}Img`);
            imgNode.active = false;
        }
        if (user.useHeroList.length > 0) {
            for (let i = 0; i < user.useHeroList.length; i++) {
                let imgNode = this.heroUseSpriteNode.getChildByName(`Hero${i + 1}Img`);
                let cid = user.useHeroList[i];
                this.heroUseSpriteList[i].spriteFrame = LoadResUtil.getPictures(DataManager.Instance.characters[cid].Avatar);
                imgNode.active = true;
            }
        } else {
            this.heroUseSpriteList[0].spriteFrame = LoadResUtil.getPictures(DataManager.Instance.characters[user.character?.cid].Avatar);
            let imgNode = this.heroUseSpriteNode.getChildByName(`Hero1Img`);
            imgNode.active = true;
        }


        this.powerLabel.string = UserService.Instance.numformat(user.character?.cPower) + '';
        this.characterBodySprite.spriteFrame = LoadResUtil.getPictures(DataManager.Instance.characters[user.character?.cid].UpperBodyImg);
        this.characterNameLabel.string = DataManager.Instance.characters[user.character?.cid].Name;
        
        this.characterTypeSprite.spriteFrame = LoadResUtil.getCharacterTypePicture(DataManager.Instance.characters[user.character?.cid].Type);   // TODO need to unblock it

        this.priChatButton.node.active = user.isFollow;
        this.cancelFollowButton.active = user.isFollow;//关注和取关的显示
        this.followButton.active = !user.isFollow;
        

        // added by vincent at 2025/09/22
        // this.editNameButton.node.active = (user.id == User.Instance.user.id);  //自己
        this.titleLabel.string = (user.id == User.Instance.user.id) ? 'AAAAA' : user.nickname;

        let skillMap = DataManager.Instance.skills[user.character?.cid];
        let index = 0;
        for (var skillId in skillMap) {
            let define = skillMap[skillId];
            if (!define.Type || define.Type.toString() == SkillType[SkillType.Normal]) {
                continue;
            }
            let sprite = this.skillSpriteArr[index];
            sprite.spriteFrame = LoadResUtil.getPictures(define.Icon);

            sprite.node.off(Input.EventType.TOUCH_START);
            sprite.node.off(Input.EventType.TOUCH_END)
            sprite.node.off(Input.EventType.TOUCH_CANCEL)

            sprite.node.on(Input.EventType.TOUCH_START, this.OnTouchStart.bind(this, define), this);
            sprite.node.on(Input.EventType.TOUCH_END, this.OnTouchEnd, this)
            sprite.node.on(Input.EventType.TOUCH_CANCEL, this.OnTouchEnd, this)
            index++;
        }
    }

    private async OnTouchStart(define: SkillDefine) {
        //console.log('OnTouchStart=' + define.Name)
        let uiSkillDescPanel = await UIManager.Instance.show("UISkillDescPanel", undefined, false) as UISkillDescPanel;
        if (uiSkillDescPanel) {
            uiSkillDescPanel.show(define, undefined, 150, 0);
        }
    }

    private async OnTabSelect(param: any) {
        let index = param[0];
        if (this.index == index) {
            return;
        }
        this.index = index;
        //console.log("===UICharacterDetail TabSelect index=====", this.index);
        
        if( index == 0) {
            this.mAvatarLabel.color = new Color(255, 255, 255);
            this.mNickNameLabel.color = new Color(0, 0, 0);

            if(this.mTabInited[0] == 0){
                this.refreshAvatars();
            }  
        } else {
            this.refreshNicknames();
        }
    }

    refreshAvatars() {
        // this.mNickNameList.node.active = false;
        // this.mNickNameList.numItems = 0;
        this.mAvatarListMain.removeAllChildren();
        for(let i = 0; i < this.mOwnAvatarArr.length; i++){
            if(this.mOwnAvatarArr[i].length > 0){
                let item = instantiate(this.mAvatarItem);
                let script = item.getComponent(UIAvatar);
                item.active = true;
                script.setItemInfo(this.mOwnAvatarArr[i]);
                this.mAvatarListMain.addChild(item);
            }                
        }
        this.mTabInited[0] = 1;
        this.mAvatarCount.string = (this.mOwnAvatarArr.length-1) + "";

        this.mNickNameCount.string = (this.mOwnNickArr.length-1) + "";
    }

    refreshNicknames() {
        this.mAvatarLabel.color = new Color(0, 0, 0);
        this.mNickNameLabel.color = new Color(255, 255, 255);
        if(this.mTabInited[1] == 0){
            this.mNickNameListMain.removeAllChildren();
            for(let i = 0; i < this.mOwnNickArr.length; i++){
                if(this.mOwnNickArr[i].length > 0){
                    let item = instantiate(this.mNickNameItem);
                    let script = item.getComponent(UINickName);
                    item.active = true;
                    script.setItemInfo(this.mOwnNickArr[i]);
                    this.mNickNameListMain.addChild(item);
                }                
            }
            this.mTabInited[1] = 1;
            this.mNickNameCount.string = (this.mOwnNickArr.length-1) + "";
        } 
    }

    private OnTouchEnd() {
        UIManager.Instance.Close('UISkillDescPanel');
    }

    private nicknameInputObj: UIInputBox;
    

    /**
     * 修改头像昵称成功响应
     */
    private OnUpdateNicknameSuccess_UI() {
        if (this.nicknameInputObj) {
            this.nicknameInputObj.Close();
            // SoundManager.Instance.PlaySound(SoundDefine.SFX_Success);
            this.nicknameLabel.string = User.Instance.user.nickname;
            if (User.Instance.user.avatar) {
                this.avatarSprite.spriteFrame = LoadResUtil.getPictures(DataManager.Instance.characters[User.Instance.user.character?.cid].Avatar);
                LoadResUtil.getAndSetRemoteImage(User.Instance.user.avatar, this.avatarSprite);
            } else {
                this.avatarSprite.spriteFrame = LoadResUtil.getPictures(DataManager.Instance.characters[User.Instance.user.character?.cid].Avatar);
            }
        }
    }

    /**
     * 点击关注
     */
    public async OnClickFollow() {
        FollowManager.Instance.SendFollow(this.user.id, true);
        let fansCount = Number(this.fansNode.getChildByName('countLabel').getComponent(Label).string) + 1;
        this.fansNode.getChildByName('countLabel').getComponent(Label).string = fansCount + "";
    }

    /**
     * 点击取消关注
     */
    public async OnClickCancelFollow() {
        FollowManager.Instance.SendFollow(this.user.id, false);
    }

    /**
     * 关注/取消关注响应
     */
    private OnFollowRes_UI(param: any) {
        let response = param[0] as proto.Message.FollowResponse;
        this.priChatButton.node.active = FollowManager.Instance.isFollow;
        this.cancelFollowButton.active = FollowManager.Instance.isFollow;
        this.followButton.active = !FollowManager.Instance.isFollow;
        //粉丝数 关注数
        // this.fansNode.getChildByName('countLabel').getComponent(Label).string = response.user.fansCount + '';
        // this.followNode.getChildByName('countLabel').getComponent(Label).string = response.user.followCount + '';
        FollowManager.Instance.OnUserFollowChange(response.user as proto.Message.NUser);
    }

    /**
     * 点击私聊
     */
    public async OnClickPrivateChat() {
        let uiChat = await UIManager.Instance.show("UIChat") as UIChat;
        if (uiChat) {
            uiChat.ChangeChatChannel(1, this.user);
            this.Close();
        }
    }

    onDestroy() {
        EventManager.Instance.removeAll(this);
    }



    async OnClickAvatarItem (event: any) {
        let selectedScript = event.target.getComponent(UIAvatar);
        for(let i = 0; i < this.mAvatarListMain.children.length; i++){
            let script = this.mAvatarListMain.children[i].getComponent(UIAvatar);
            script.doSelect(selectedScript.mName == script.mName);
        }

        if(selectedScript.mName == "avatar_male" || selectedScript.mName == "avatar_female"){
            this.avatarSprite.spriteFrame = LoadResUtil.getPictures(selectedScript.mName);
        }else{  
            UserService.Instance.downloadImage("avatar", selectedScript.mName, this.avatarSprite);
        }

        User.Instance.user.avatar = selectedScript.mName;
        this.mContext.OnUpdateAvatarSuccess_UI();
    }

    async OnClickNicknameItem (event: any) {
        let selectedScript = event.target.getComponent(UINickName);
        for(let i = 0; i < this.mNickNameListMain.children.length; i++){
            let script = this.mNickNameListMain.children[i].getComponent(UINickName);
            script.doSelect(selectedScript.mName == script.mName);
        }
        this.nicknameLabel.string = selectedScript.mName;
        User.Instance.user.nickname = selectedScript.mName;
        this.mContext.OnUpdateNicknameSuccess_UI();
    }

    private OnSwitchAvatarAndNickRefreshUI(param: any){
        //console.log("===OnSwitchAvatarAndNickRefreshUI===" + param[0].avatarName + " : " + param[0].nickname);
        User.Instance.user.nickname = param[0].nickname;
        User.Instance.user.avatar = param[0].avatarName;       
    }

    public Hide(): void {
        //console.log("===UICharacterDetail Hide===");
        let avatar = null;
        let nick = null;
        if(this.oldAvatar != User.Instance.user.avatar)avatar = User.Instance.user.avatar;
        if(this.oldNick != User.Instance.user.nickname)nick = User.Instance.user.nickname;
        if(avatar != null || nick != null){
            UserService.Instance.SendSwitchAvatarAndNickRequest(avatar, nick);
        }
        
        UIManager.Instance.Close("UICharacterDetail");
    } 

    public showCharacterInfoPanel (){
        this.mRightPanel.children[0].active = false;
        this.mRightPanel.children[1].active = true;
    }

}